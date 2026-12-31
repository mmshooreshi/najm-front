// server/api/analytics/report-token.post.ts
import { defineEventHandler, getCookie, createError } from 'h3'
import { rotateStoredReportToken } from '../../utils/telemetryReport'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const adminCookie = getCookie(event, 'pb_admin') || getCookie(event, 'pb_auth')
  if (!adminCookie && !isDev) {
    throw createError({ statusCode: 401, statusMessage: 'Admin session required' })
  }
  const token = await rotateStoredReportToken()
  return {
    ok: true,
    token,
    note: 'این توکن فقط‌خواندنی است و بدون افشای IP خام، دسترسی کامل به گزارش عمیق (/api/analytics/report)، تک‌تک نشست‌ها (/api/analytics/sessions)، بازدیدکنندگان (/api/analytics/visitors) و رویدادها (/api/analytics/lens) دارد.'
  }
})
