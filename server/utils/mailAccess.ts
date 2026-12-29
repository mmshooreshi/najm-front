// server/utils/mailAccess.ts
import type { H3Event } from 'h3'
import { readProfileCookie } from '~/server/utils/adminAuth'
import { readAdminDirectory } from '~/server/utils/adminStore'
import { readMailConfigAsync, type MailSystemConfig } from '~/server/utils/mailClient'
import { SHARED_MAILBOXES, SYSTEM_MAILBOXES } from '~/server/utils/mailReadState'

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
  const isSuper =
    Boolean(session?.isSuperAdmin) ||
    Boolean(adminEntry?.isSuperAdmin) ||
    session?.role === 'owner' ||
    adminEntry?.role === 'owner'

  // 1) Personal mailbox: ONLY this admin's own mailbox (strict privacy — never exposed to others or super admins)
  const personal = (adminEntry?.mailboxAddress || '').trim().toLowerCase()
  if (personal) {
    allowedSet.add(personal)
  }

  // 2) Shared team mailboxes (info@, sales@): super admins OR explicitly granted / sales / requests view
  const hasRequestsPerm =
    Array.isArray(session?.m?.requests) ? session!.m!.requests.includes('view') : false
  const canSharedMail =
    isSuper ||
    Boolean(adminEntry?.sharedMailAccess) ||
    session?.role === 'sales' ||
    adminEntry?.role === 'sales' ||
    hasRequestsPerm ||
    Boolean(adminEntry?.permissions?.modules?.requests?.view)

  if (canSharedMail) {
    for (const mb of SHARED_MAILBOXES) allowedSet.add(mb)
  }

  // 3) System mailboxes (noreply@, postmaster@): super admins ONLY
  if (isSuper) {
    for (const mb of SYSTEM_MAILBOXES) {
      if ((cfg.mailboxes || []).some((m) => m.trim().toLowerCase() === mb)) {
        allowedSet.add(mb)
      }
    }
  }

  return Array.from(allowedSet)
}

export async function getScopedMailContext(event: H3Event): Promise<{
  cfg: MailSystemConfig
  allowedMailboxes: string[]
  adminKey: string
  isSuperAdmin: boolean
}> {
  const cfg = await readMailConfigAsync()
  const session = readProfileCookie(event)
  if (!session) {
    return { cfg, allowedMailboxes: [], adminKey: 'default', isSuperAdmin: false }
  }

  const dir = await readAdminDirectory().catch(() => ({ updatedAt: '', admins: [] }))
  const normEmail = (session.email || '').trim().toLowerCase()
  const adminEntry = dir.admins.find(
    (a) => a.id === session.id || a.email.trim().toLowerCase() === normEmail
  )
  const isSuperAdmin = Boolean(
    session.isSuperAdmin || adminEntry?.isSuperAdmin || session.role === 'owner' || adminEntry?.role === 'owner'
  )
  const adminKey = String(adminEntry?.email || session.email || session.id || 'default').trim().toLowerCase()

  return {
    cfg,
    allowedMailboxes: resolveAllowedMailboxesForAdmin(adminEntry, cfg, session),
    adminKey,
    isSuperAdmin
  }
}
