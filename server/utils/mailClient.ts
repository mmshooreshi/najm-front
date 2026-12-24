// server/utils/mailClient.ts
import fs from 'node:fs'
import path from 'node:path'

export interface MailSystemConfig {
  jmapUrl: string
  webmailUrl: string
  imapHost: string
  smtpHost: string
  primaryEmail: string
  password: string
  mailboxes: string[]
}

const CONFIG_PATH = path.resolve(process.cwd(), '.data', 'mail_config.json')

const DEFAULT_MAIL_CONFIG: MailSystemConfig = {
  jmapUrl: process.env.MAIL_JMAP_URL || 'https://mail.chapenajm.com/jmap',
  webmailUrl: process.env.MAIL_WEBMAIL_URL || 'https://webmail.chapenajm.com',
  imapHost: process.env.MAIL_IMAP_HOST || 'mail.chapenajm.com',
  smtpHost: process.env.MAIL_SMTP_HOST || 'mail.chapenajm.com',
  primaryEmail: process.env.MAIL_ADMIN_USER || 'info@chapenajm.com',
  password: process.env.MAIL_ADMIN_PASS || '',
  mailboxes: [
    'info@chapenajm.com',
    'sales@chapenajm.com',
    'noreply@chapenajm.com',
    'postmaster@chapenajm.com'
  ]
}

export function readMailConfig(): MailSystemConfig {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'))
      return {
        ...DEFAULT_MAIL_CONFIG,
        ...(raw || {}),
        mailboxes: Array.isArray(raw?.mailboxes) && raw.mailboxes.length > 0 ? raw.mailboxes : DEFAULT_MAIL_CONFIG.mailboxes
      }
    }
  } catch {}
  return { ...DEFAULT_MAIL_CONFIG }
}

export function writeMailConfig(cfg: Partial<MailSystemConfig>): MailSystemConfig {
  const current = readMailConfig()
  const next: MailSystemConfig = {
    ...current,
    ...(cfg || {}),
    password: cfg.password !== undefined && cfg.password !== '' ? cfg.password : current.password
  }
  try {
    const dir = path.dirname(CONFIG_PATH)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2), 'utf-8')
  } catch {}
  return next
}

function buildAuthHeader(email: string, password: string): string {
  return 'Basic ' + Buffer.from(`${email}:${password}`).toString('base64')
}

export async function fetchInboxViaJmap(mailboxEmail?: string, limit = 25) {
  const cfg = readMailConfig()
  const user = mailboxEmail || cfg.primaryEmail
  if (!cfg.jmapUrl || !user || !cfg.password) {
    return {
      ok: false,
      configured: false,
      error: 'اطلاعات اتصال سرور ایمیل (Stalwart JMAP) هنوز تنظیم نشده است.',
      messages: []
    }
  }

  const headers = {
    Authorization: buildAuthHeader(user, cfg.password),
    'Content-Type': 'application/json'
  }

  try {
    const sessionUrl = cfg.jmapUrl.replace(/\/+$/, '') + '/session'
    const session: any = await $fetch(sessionUrl, { headers, timeout: 6000 })
    const accountId = session?.primaryAccounts?.['urn:ietf:params:jmap:mail']
    const apiUrl = session?.apiUrl || cfg.jmapUrl
    if (!accountId) {
      return { ok: false, configured: true, error: 'اکانت JMAP یافت نشد.', messages: [] }
    }

    const queryRes: any = await $fetch(apiUrl, {
      method: 'POST',
      headers,
      timeout: 7000,
      body: {
        using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
        methodCalls: [
          ['Email/query', { accountId, sort: [{ property: 'receivedAt', isAscending: false }], limit }, 'q1'],
          [
            'Email/get',
            {
              accountId,
              '#ids': { resultOf: 'q1', name: 'Email/query', path: '/ids' },
              properties: ['id', 'subject', 'from', 'to', 'receivedAt', 'preview', 'keywords']
            },
            'g1'
          ]
        ]
      }
    })

    const list = queryRes?.methodResponses?.[1]?.[1]?.list || []
    const messages = list.map((m: any) => ({
      id: m.id,
      subject: m.subject || '(بدون موضوع)',
      from: m.from?.[0]?.name || m.from?.[0]?.email || 'ناشناس',
      fromEmail: m.from?.[0]?.email || '',
      to: m.to?.map((t: any) => t.email).join(', ') || user,
      receivedAt: m.receivedAt,
      preview: m.preview || '',
      unread: !m.keywords?.['$seen']
    }))

    return { ok: true, configured: true, messages }
  } catch (err: any) {
    return {
      ok: false,
      configured: true,
      error: err?.message || 'خطا در اتصال به سرور Stalwart JMAP',
      messages: []
    }
  }
}

export async function sendEmailViaJmap(to: string, subject: string, textBody: string, fromEmail?: string) {
  const cfg = readMailConfig()
  const user = fromEmail || cfg.primaryEmail
  if (!cfg.jmapUrl || !user || !cfg.password) {
    return { ok: false, error: 'اطلاعات اتصال سرور ایمیل تنظیم نشده است.' }
  }

  const headers = {
    Authorization: buildAuthHeader(user, cfg.password),
    'Content-Type': 'application/json'
  }

  try {
    const sessionUrl = cfg.jmapUrl.replace(/\/+$/, '') + '/session'
    const session: any = await $fetch(sessionUrl, { headers, timeout: 6000 })
    const accountId = session?.primaryAccounts?.['urn:ietf:params:jmap:mail']
    const apiUrl = session?.apiUrl || cfg.jmapUrl
    if (!accountId) return { ok: false, error: 'اکانت JMAP یافت نشد.' }

    const res: any = await $fetch(apiUrl, {
      method: 'POST',
      headers,
      timeout: 8000,
      body: {
        using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail', 'urn:ietf:params:jmap:submission'],
        methodCalls: [
          ['Mailbox/get', { accountId, properties: ['id', 'role'] }, 'mb1'],
          ['Identity/get', { accountId }, 'id1']
        ]
      }
    })

    const mailboxes = res?.methodResponses?.[0]?.[1]?.list || []
    const draftsMb = mailboxes.find((m: any) => m.role === 'drafts')?.id || mailboxes[0]?.id
    const sentMb = mailboxes.find((m: any) => m.role === 'sent')?.id
    const identityId = res?.methodResponses?.[1]?.[1]?.list?.[0]?.id

    if (!draftsMb || !identityId) {
      return { ok: false, error: 'صندوق ارسال یا هویت فرستنده در JMAP یافت نشد.' }
    }

    const mailboxIds: Record<string, boolean> = { [draftsMb]: true }
    const sendRes: any = await $fetch(apiUrl, {
      method: 'POST',
      headers,
      timeout: 8000,
      body: {
        using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail', 'urn:ietf:params:jmap:submission'],
        methodCalls: [
          [
            'Email/set',
            {
              accountId,
              create: {
                draft1: {
                  mailboxIds,
                  from: [{ email: user }],
                  to: [{ email: to }],
                  subject,
                  bodyValues: { body1: { value: textBody, charset: 'utf-8' } },
                  textBody: [{ partId: 'body1', type: 'text/plain' }]
                }
              }
            },
            'e1'
          ],
          [
            'EmailSubmission/set',
            {
              accountId,
              create: {
                sub1: {
                  identityId,
                  emailId: '#draft1'
                }
              },
              onSuccessUpdateEmail: sentMb
                ? { '#sub1': { [`mailboxIds/${draftsMb}`]: null, [`mailboxIds/${sentMb}`]: true } }
                : undefined
            },
            's1'
          ]
        ]
      }
    })

    const created = sendRes?.methodResponses?.[1]?.[1]?.created?.sub1
    return { ok: Boolean(created), data: sendRes }
  } catch (err: any) {
    return { ok: false, error: err?.message || 'ارسال ایمیل ناموفق بود.' }
  }
}
