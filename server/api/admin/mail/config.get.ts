// server/api/admin/mail/config.get.ts
import { defineEventHandler, getCookie, getHeader, createError } from 'h3'
import { getScopedMailContext } from '~/server/utils/mailAccess'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const { cfg, allowedMailboxes } = await getScopedMailContext(event)
  // Strict isolation: NEVER fall back to cfg.mailboxes (prevents leaking other people's personal mailboxes)
  const visibleMailboxes = allowedMailboxes

  const safeMailboxConfigs: Record<string, { hasPassword: boolean; displayName: string; signature: string }> = {}
  for (const [mb, ov] of Object.entries(cfg.mailboxConfigs || {})) {
    if (!visibleMailboxes.includes(mb.trim().toLowerCase())) continue
    safeMailboxConfigs[mb] = {
      hasPassword: Boolean(ov?.password),
      displayName: ov?.displayName || '',
      signature: ov?.signature || ''
    }
  }
  return {
    ok: true,
    config: {
      ...cfg,
      primaryEmail: visibleMailboxes[0] || '',
      mailboxes: visibleMailboxes,
      hasPassword: Boolean(cfg.password),
      password: '',
      mailboxConfigs: safeMailboxConfigs
    }
  }
})
