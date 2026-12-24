// server/api/analytics/owner.get.ts
import { defineEventHandler, getCookie, getHeader, createError } from 'h3'
import { detectOwnerRequest, getOwnerRegistry, registerOwnerSignal } from '../../utils/telemetryOwner.ts'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token =
    getCookie(event, 'pb_admin') ||
    getHeader(event, 'authorization')?.replace(/^Bearer\s+/i, '')

  if (!token && !isDev) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: Admin authentication required'
    })
  }

  const reg = token
    ? await registerOwnerSignal(event).catch(() => getOwnerRegistry(true))
    : await getOwnerRegistry(true)

  const check = await detectOwnerRequest(event)

  return {
    ok: true,
    current_actor: {
      is_recognized: check.isOwner,
      has_admin_cookie: check.hasAdminCookie,
      visitor_id: check.visitorId,
      fingerprint: check.fingerprint,
      ip_hash: check.ipHash
    },
    registry: reg
  }
})
