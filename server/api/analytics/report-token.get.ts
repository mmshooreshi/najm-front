// server/api/analytics/report-token.get.ts
import { defineEventHandler, getCookie, createError } from 'h3'
import { isAuthenticatedAdminRequest } from '../../utils/adminAuth'
import { getStoredReportToken } from '../../utils/telemetryReport'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const isAdmin = await isAuthenticatedAdminRequest(event).catch(() => false)
  const adminCookie = getCookie(event, 'pb_admin') || getCookie(event, 'pb_auth')
  if (!isAdmin && !adminCookie && !isDev) {
    throw createError({ statusCode: 401, statusMessage: 'Admin session required' })
  }
  const token = await getStoredReportToken()
  return {
    configured: Boolean(token),
    masked: token ? `${token.slice(0, 10)}...${token.slice(-4)}` : null,
    endpoint: '/api/analytics/report',
    endpoints: [
      '/api/analytics/report',
      '/api/analytics/sessions',
      '/api/analytics/session/:id',
      '/api/analytics/visitors',
      '/api/analytics/lens',
      '/api/analytics/traffic',
      '/api/analytics/live'
    ]
  }
})
