// server/api/admin/impersonate/start.post.ts
import { defineEventHandler, readBody, createError, getRequestIP, getHeader } from 'h3'
import {
  requireRealSuperAdmin,
  setImpersonateCookie,
  setDashProfileCookie
} from '~/server/utils/adminAuth'
import { findAdminById, logAdminActivity } from '~/server/utils/adminStore'
import {
  getAllowedRoutesFromPermissions,
  getFirstAllowedRoute,
  normalizePermissions
} from '~/utils/adminPermissions'

export default defineEventHandler(async (event) => {
  const actor = requireRealSuperAdmin(event)
  const body = await readBody(event)
  const targetId = String(body?.adminId || '').trim()

  if (!targetId) {
    throw createError({ statusCode: 400, statusMessage: 'شناسه ادمین هدف الزامی است.' })
  }

  const target = await findAdminById(targetId)
  if (!target) {
    throw createError({ statusCode: 404, statusMessage: 'ادمین موردنظر یافت نشد.' })
  }
  if (target.isSuperAdmin || target.id === actor.id) {
    throw createError({ statusCode: 400, statusMessage: 'امکان ورود به نمای POV برای حساب سوپر ادمین وجود ندارد.' })
  }

  const permissions = normalizePermissions(target.permissions, target.role)
  const allowedRoutes = getAllowedRoutesFromPermissions(permissions)
  const defaultRoute = getFirstAllowedRoute(permissions, '/dash')

  setImpersonateCookie(event, {
    targetId: target.id,
    targetEmail: target.email,
    targetName: target.name,
    originId: actor.id,
    originEmail: actor.email,
    originName: actor.name
  })

  setDashProfileCookie(event, {
    id: target.id,
    name: target.name,
    role: target.role,
    email: target.email,
    isSuperAdmin: false, // View strictly as target admin inside POV (even if target has wide perms)
    isImpersonating: true,
    impersonatedBy: {
      id: actor.id,
      name: actor.name,
      email: actor.email
    },
    allowedRoutes,
    visualEdit: permissions.visualEdit,
    permissions
  })

  await logAdminActivity({
    type: 'impersonate_start',
    adminId: target.id,
    adminName: target.name,
    adminEmail: target.email,
    role: target.role,
    detail: `ورود سوپر ادمین (${actor.name}) به نمای POV ${target.name}`,
    actorName: actor.name,
    actorEmail: actor.email,
    ip: getRequestIP(event, { xForwardedFor: true }) || '',
    userAgent: getHeader(event, 'user-agent') || ''
  }).catch(() => {})

  return {
    ok: true,
    target: {
      id: target.id,
      name: target.name,
      role: target.role,
      email: target.email
    },
    redirectTo: defaultRoute
  }
})
