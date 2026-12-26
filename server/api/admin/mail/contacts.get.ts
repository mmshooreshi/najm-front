// server/api/admin/mail/contacts.get.ts
import { defineEventHandler, getCookie, getHeader, createError } from 'h3'
import { readAdminDirectory } from '~/server/utils/adminStore'
import { readMailConfigAsync } from '~/server/utils/mailClient'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const [dir, mailCfg] = await Promise.all([
    readAdminDirectory().catch(() => ({ updatedAt: '', admins: [] })),
    readMailConfigAsync().catch(() => ({ mailboxes: [], mailboxConfigs: {} } as any))
  ])

  const map = new Map<string, string>()
  const add = (email?: string, name?: string) => {
    const e = String(email || '').trim().toLowerCase()
    if (!e || !e.includes('@') || e.includes('noreply') || e.includes('postmaster')) return
    if (!map.has(e) || (!map.get(e) && name)) map.set(e, String(name || '').trim())
  }

  for (const a of dir.admins || []) {
    if (a.mailboxAddress) add(a.mailboxAddress, a.name)
    if (a.email && a.email.endsWith('@chapenajm.com') && !a.email.startsWith('warehouse@')) {
      add(a.email, a.name)
    }
  }
  for (const mb of mailCfg.mailboxes || []) {
    add(mb, mailCfg.mailboxConfigs?.[mb]?.displayName || '')
  }

  return {
    ok: true,
    contacts: Array.from(map.entries()).map(([email, name]) => ({ email, name }))
  }
})
