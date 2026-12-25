// server/api/admin/activity/ping.post.ts
import { defineEventHandler, readBody, getCookie, getRequestIP, getHeader } from 'h3'
import { readProfileCookie, getImpersonateState } from '~/server/utils/adminAuth'
import {
  readAdminDirectory,
  saveAdminDirectory,
  logAdminActivity
} from '~/server/utils/adminStore'
import type { DashRoleId } from '~/utils/dashRoles'

export default defineEventHandler(async (event) => {
  const token = getCookie(event, 'pb_admin')
  if (!token) return { ok: false, skipped: 'unauthenticated' }

  // Do NOT pollute real admin analytics when super admin is viewing POV
  const imp = getImpersonateState(event)
  if (imp) return { ok: true, skipped: 'impersonating' }

  const profile = readProfileCookie(event)
  if (!profile || profile.isImpersonating) return { ok: true, skipped: 'impersonating' }

  const body = await readBody(event).catch(() => ({}))
  const section = String(body?.path || '/dash').slice(0, 120)
  if (!section.startsWith('/dash')) return { ok: true, skipped: 'non-dash' }

  const adminId = String(profile.id || profile.email || 'owner')
  const adminName = String(profile.name || 'مدیر')
  const adminEmail = String(profile.email || '')
  const role = (profile.role || 'owner') as DashRoleId

  await logAdminActivity({
    type: 'section_visit',
    adminId,
    adminName,
    adminEmail,
    role,
    section,
    ip: getRequestIP(event, { xForwardedFor: true }) || '',
    userAgent: getHeader(event, 'user-agent') || ''
  }).catch(() => {})

  // Lightweight update to lastSeenAt & lastSection
  try {
    const dir = await readAdminDirectory()
    const target = dir.admins.find(
      (a) =>
        a.id === adminId ||
        (adminEmail && a.email.trim().toLowerCase() === adminEmail.trim().toLowerCase())
    )
    if (target) {
      const now = new Date().toISOString()
      target.lastSeenAt = now
      if (!target.lastLoginAt) {
        target.lastLoginAt = now
      }
      if (!target.loginCount || target.loginCount < 1) {
        target.loginCount = 1
      }
      target.lastSection = section
      await saveAdminDirectory(dir)
    }
  } catch {}

  return { ok: true }
})
