// server/api/admin/mail/status.get.ts
import { defineEventHandler, getCookie, getHeader, createError } from 'h3'
import dns from 'node:dns/promises'
import { readMailConfigAsync } from '~/server/utils/mailClient'

const EXPECTED_VPS_IP = '188.212.98.234'

async function checkDnsRecords() {
  const checks = {
    aRecord: false,
    mxRecord: false,
    spfRecord: false,
    dmarcRecord: false
  }
  try {
    const aRes = await dns.resolve4('mail.chapenajm.com')
    checks.aRecord = aRes.includes(EXPECTED_VPS_IP)
  } catch {}

  try {
    const mxRes = await dns.resolveMx('chapenajm.com')
    checks.mxRecord = mxRes.some((r) => r.exchange.toLowerCase().includes('mail.chapenajm.com'))
  } catch {}

  try {
    const txtRes = await dns.resolveTxt('chapenajm.com')
    const flat = txtRes.map((arr) => arr.join(''))
    checks.spfRecord = flat.some((t) => t.toLowerCase().includes('v=spf1') && t.toLowerCase().includes('mail.chapenajm.com'))
  } catch {}

  try {
    const dmarcRes = await dns.resolveTxt('_dmarc.chapenajm.com')
    const flat = dmarcRes.map((arr) => arr.join(''))
    checks.dmarcRecord = flat.some((t) => t.toLowerCase().includes('v=dmarc1'))
  } catch {}

  const ok = checks.aRecord && checks.mxRecord && checks.spfRecord && checks.dmarcRecord
  return { ok, checks }
}

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const cfg = await readMailConfigAsync()
  const dnsStatus = await checkDnsRecords()

  // Step 2: Check Stalwart JMAP server reachability
  let serverReachable = false
  let serverDetail = ''
  const sessionUrl = (cfg.jmapUrl || 'https://mail.chapenajm.com/jmap').replace(/\/+$/, '') + '/session'

  try {
    const res = await fetch(sessionUrl, { method: 'GET', signal: AbortSignal.timeout(4500) })
    // 401 Unauthorized or 200 OK both prove Stalwart JMAP endpoint is live over HTTPS
    if (res.status === 200 || res.status === 401) {
      serverReachable = true
      serverDetail = `HTTP ${res.status}`
    } else {
      serverDetail = `HTTP ${res.status}`
    }
  } catch (err: any) {
    serverDetail = err?.message || 'اتصال برقرار نشد'
  }

  // Step 3: Check mailbox credentials against JMAP
  let authOk = false
  let authDetail = ''
  const hasPassword = Boolean(cfg.password)
  if (serverReachable && hasPassword && cfg.primaryEmail) {
    try {
      const authHeader = 'Basic ' + Buffer.from(`${cfg.primaryEmail}:${cfg.password}`).toString('base64')
      const res = await fetch(sessionUrl, {
        method: 'GET',
        headers: { Authorization: authHeader },
        signal: AbortSignal.timeout(4500)
      })
      if (res.ok) {
        const json: any = await res.json().catch(() => null)
        if (json?.primaryAccounts?.['urn:ietf:params:jmap:mail']) {
          authOk = true
          authDetail = 'متصل'
        } else {
          authDetail = 'اکانت JMAP یافت نشد'
        }
      } else {
        authDetail = `خطای احراز هویت (${res.status})`
      }
    } catch (err: any) {
      authDetail = err?.message || 'خطا در تست ورود'
    }
  } else if (!hasPassword) {
    authDetail = 'گذرواژه تنظیم نشده است'
  }

  const complete = dnsStatus.ok && serverReachable && authOk

  return {
    ok: true,
    complete,
    steps: {
      dns: dnsStatus,
      server: { ok: serverReachable, detail: serverDetail, url: cfg.jmapUrl },
      auth: { ok: authOk, hasPassword, detail: authDetail, primaryEmail: cfg.primaryEmail }
    }
  }
})
