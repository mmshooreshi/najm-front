// server/api/admin/impersonate/stop.post.ts
import { defineEventHandler, getRequestIP, getHeader } from 'h3'
import {
  requireRealSuperAdmin,
  getImpersonateState,
  clearImpersonateCookie,
  setDashProfileCookie
} from '~/server/utils/adminAuth'
import { logAdminActivity } from '~/server/utils/adminStore'
import { buildDefaultPermissionsForRole, getAllowedRoutesFromPermissions } from '~/utils/adminPermissions'

export default defineEventHandler(async (event) => {
  const actor = requireRealSuperAdmin(event)
  const imp = getImpersonateState(event)

  clearImpersonateCookie(event)

  const ownerPerms = buildDefaultPermissionsForRole('owner')
  setDashProfileCookie(event, {
    id: actor.id,
    name: actor.name,
    role: 'owner',
    email: actor.email,
    isSuperAdmin: true,
    isImpersonating: false,
    impersonatedBy: null,
    allowedRoutes: getAllowedRoutesFromPermissions(ownerPerms),
    visualEdit: true,
    permissions: ownerPerms
  })

  if (imp) {
    await logAdminActivity({
      type: 'impersonate_end',
      adminId: imp.targetId,
      adminName: imp.targetName,
      adminEmail: imp.targetEmail,
      role: 'owner',
      detail: `خروج سوپر ادمین (${actor.name}) از نمای POV ${imp.targetName}`,
      actorName: actor.name,
      actorEmail: actor.email,
      ip: getRequestIP(event, { xForwardedFor: true }) || '',
      userAgent: getHeader(event, 'user-agent') || ''
    }).catch(() => {})
  }

  return {
    ok: true,
    redirectTo: '/dash/admins'
  }
})
