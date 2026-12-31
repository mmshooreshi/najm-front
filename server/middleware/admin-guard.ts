// server/middleware/admin-guard.ts
// Central authentication gate for every privileged API route.
// Previously ~45 /api/admin/* handlers had no auth check at all (e.g. /api/admin/requests
// leaked every customer lead publicly) and the rest only checked that *some* pb_admin
// cookie existed. This guard validates a signed session before any handler runs.
import { defineEventHandler, createError, getHeader, getRequestURL } from 'h3'
import { isAuthenticatedAdminRequest } from '~/server/utils/adminAuth'
import { verifyReportBearerToken } from '~/server/utils/telemetryReport'

const PUBLIC_ADMIN_ROUTES = new Set([
  '/api/admin/login',
  '/api/admin/logout'
])

// Read-only analytics endpoints accessible by admin session OR valid najm_ro_... Bearer token
const READABLE_ANALYTICS_PREFIXES = [
  '/api/analytics/traffic',
  '/api/analytics/live',
  '/api/analytics/session',
  '/api/analytics/sessions',
  '/api/analytics/lens',
  '/api/analytics/visitors'
]

// Mutation / config analytics routes remain strictly admin-only
const ADMIN_ONLY_ANALYTICS_PREFIXES = [
  '/api/analytics/exclude-device',
  '/api/analytics/offline-conversion',
  '/api/analytics/report-token',
  '/api/analytics/owner'
]

export default defineEventHandler(async (event) => {
  if (import.meta.dev) return
  const path = getRequestURL(event).pathname.replace(/\/+$/, '')

  const isAdminApi = path.startsWith('/api/admin/') || path === '/api/admin'
  const isReadableAnalytics = event.method === 'GET' && READABLE_ANALYTICS_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))
  const isAdminOnlyAnalytics = ADMIN_ONLY_ANALYTICS_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))
  if (!isAdminApi && !isReadableAnalytics && !isAdminOnlyAnalytics) return
  if (PUBLIC_ADMIN_ROUTES.has(path)) return
  if (event.method === 'OPTIONS') return

  if (await isAuthenticatedAdminRequest(event)) return

  if (isReadableAnalytics) {
    const bearer = getHeader(event, 'authorization')?.replace(/^Bearer\s+/i, '').trim()
    if (bearer && (await verifyReportBearerToken(bearer))) {
      return
    }
  }
  throw createError({
    statusCode: 401,
    statusMessage: 'Unauthorized',
    data: { message: 'لطفاً ابتدا وارد پنل مدیریت شوید.' }
  })
})
