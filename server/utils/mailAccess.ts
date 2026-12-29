// server/utils/mailAccess.ts
import type { H3Event } from 'h3'
import { getSuperOrigin, readProfileCookie, resolveVerifiedActor } from '~/server/utils/adminAuth'
import { readAdminDirectory } from '~/server/utils/adminStore'
import { readMailConfigAsync, type MailSystemConfig } from '~/server/utils/mailClient'
import { SHARED_MAILBOXES, SYSTEM_MAILBOXES } from '~/server/utils/mailReadState'

export function resolveAllowedMailboxesForAdmin(
  adminEntry: {
    mailboxAddress?: string | null
    isSuperAdmin?: boolean
    role?: string | null
    sharedMailAccess?: boolean
    allowedMailboxes?: string[] | null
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

  // 1) Personal mailbox of the active admin
  const personal = (adminEntry?.mailboxAddress || '').trim().toLowerCase()
  if (personal) {
    allowedSet.add(personal)
  }

  // 2) Super admin ALWAYS has access to shared team mailboxes (info@, sales@)
  if (isSuper) {
    for (const mb of SHARED_MAILBOXES) allowedSet.add(mb)
  } else if (adminEntry?.sharedMailAccess === true) {
    // Backwards-compat explicit opt-in flag for non-super admins
    for (const mb of SHARED_MAILBOXES) allowedSet.add(mb)
  }

  // 3) Explicitly granted mailboxes configured in Admin Management
  const hasExplicitList = Array.isArray(adminEntry?.allowedMailboxes)
  if (hasExplicitList) {
    for (const raw of adminEntry!.allowedMailboxes!) {
      const mb = String(raw || '').trim().toLowerCase()
      if (mb) allowedSet.add(mb)
    }
  } else if (isSuper) {
    // Default for super admins before they customize checkboxes: include system mailboxes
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
  const verified = resolveVerifiedActor(event)
  const profile = readProfileCookie(event)
  const superOrigin = getSuperOrigin(event)

  // Prefer signed HttpOnly session (also respects impersonation), fall back to profile or superOrigin cookie
  const actor = verified
    ? verified
    : profile
      ? {
          id: String(profile.id || ''),
          email: String(profile.email || ''),
          role: String(profile.role || ''),
          isSuperAdmin: Boolean(profile.isSuperAdmin)
        }
      : superOrigin
        ? {
            id: String(superOrigin.id || ''),
            email: String(superOrigin.email || ''),
            role: String(superOrigin.role || 'owner'),
            isSuperAdmin: true
          }
        : null

  if (!actor) {
    return { cfg, allowedMailboxes: [], adminKey: 'default', isSuperAdmin: false }
  }

  const dir = await readAdminDirectory().catch(() => ({ updatedAt: '', admins: [] }))
  const normEmail = (actor.email || '').trim().toLowerCase()
  const adminEntry = dir.admins.find(
    (a) => a.id === actor.id || (normEmail && a.email.trim().toLowerCase() === normEmail)
  )
  const isSuperAdmin = Boolean(
    actor.isSuperAdmin || adminEntry?.isSuperAdmin || actor.role === 'owner' || adminEntry?.role === 'owner'
  )
  const adminKey = String(adminEntry?.email || actor.email || actor.id || 'default').trim().toLowerCase()

  return {
    cfg,
    allowedMailboxes: resolveAllowedMailboxesForAdmin(adminEntry, cfg, actor),
    adminKey,
    isSuperAdmin
  }
}
