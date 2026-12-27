// server/utils/mailAccess.ts
import type { H3Event } from 'h3'
import { readProfileCookie } from '~/server/utils/adminAuth'
import { readAdminDirectory } from '~/server/utils/adminStore'
import { readMailConfigAsync, type MailSystemConfig } from '~/server/utils/mailClient'

export function resolveAllowedMailboxesForAdmin(
  adminEntry: {
    mailboxAddress?: string | null
    isSuperAdmin?: boolean
    role?: string | null
    sharedMailAccess?: boolean
    permissions?: { modules?: { requests?: { view?: boolean } } } | null
  } | null | undefined,
  cfg: MailSystemConfig,
  session?: { isSuperAdmin?: boolean; role?: string | null; m?: Record<string, string[]> } | null
): string[] {
  const allowedSet = new Set<string>()

  // 1) Personal mailbox of the active admin
  const personal = (adminEntry?.mailboxAddress || '').trim().toLowerCase()
  if (personal) {
    allowedSet.add(personal)
  }

  // 2) Shared sales/info mailboxes only for super admins or anyone explicitly granted access
  const hasRequestsPerm =
    Array.isArray(session?.m?.requests) ? session!.m!.requests.includes('view') : false
  const canSharedMail =
    Boolean(session?.isSuperAdmin) ||
    Boolean(adminEntry?.isSuperAdmin) ||
    Boolean(adminEntry?.sharedMailAccess) ||
    session?.role === 'owner' ||
    session?.role === 'sales' ||
    adminEntry?.role === 'owner' ||
    adminEntry?.role === 'sales' ||
    hasRequestsPerm ||
    Boolean(adminEntry?.permissions?.modules?.requests?.view)

  if (canSharedMail) {
    allowedSet.add('info@chapenajm.com')
    allowedSet.add('sales@chapenajm.com')
  }

  // Fallback if admin had no personal mailbox and no shared access
  if (allowedSet.size === 0 && cfg.primaryEmail) {
    allowedSet.add(cfg.primaryEmail.trim().toLowerCase())
  }

  return Array.from(allowedSet)
}

export async function getScopedMailContext(event: H3Event): Promise<{
  cfg: MailSystemConfig
  allowedMailboxes: string[]
}> {
  const cfg = await readMailConfigAsync()
  const session = readProfileCookie(event)
  if (!session) {
    return { cfg, allowedMailboxes: [] }
  }

  const dir = await readAdminDirectory().catch(() => ({ updatedAt: '', admins: [] }))
  const normEmail = (session.email || '').trim().toLowerCase()
  const adminEntry = dir.admins.find(
    (a) => a.id === session.id || a.email.trim().toLowerCase() === normEmail
  )

  return {
    cfg,
    allowedMailboxes: resolveAllowedMailboxesForAdmin(adminEntry, cfg, session)
  }
}
