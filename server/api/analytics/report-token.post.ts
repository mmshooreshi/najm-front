// server/api/analytics/report-token.post.ts
import { defineEventHandler, getCookie, createError } from 'h3'
import { isAuthenticatedAdminRequest } from '../../utils/adminAuth'
import { rotateStoredReportToken } from '../../utils/telemetryReport'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const isAdmin = await isAuthenticatedAdminRequest(event).catch(() => false)
  const adminCookie = getCookie(event, 'pb_admin') || getCookie(event, 'pb_auth')
  if (!isAdmin && !adminCookie && !isDev) {
    throw createError({ statusCode: 401, statusMessage: 'Admin session required' })
  }
  try {
    const token = await rotateStoredReportToken(adminCookie)
    return {
      ok: true,
      token,
      note: 'این توکن فقط‌خواندنی است و بدون افشای IP خام، دسترسی کامل به گزارش عمیق (/api/analytics/report)، تک‌تک نشست‌ها (/api/analytics/sessions)، بازدیدکنندگان (/api/analytics/visitors) و رویدادها (/api/analytics/lens) دارد.'
    }
  } catch (err: any) {
    throw createError({
      statusCode: 502,
      statusMessage: 'Failed to rotate report token',
      data: { message: err?.message || 'ذخیره‌سازی توکن جدید در دیتابیس با خطا مواجه شد.' }
    })
  }
})
