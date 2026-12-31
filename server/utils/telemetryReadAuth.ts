// server/utils/telemetryReadAuth.ts
import { getCookie, getHeader, setHeader, createError, type H3Event } from 'h3'
import { isAuthenticatedAdminRequest } from './adminAuth'
import { verifyReportBearerToken, checkReportRateLimit, resolveTehranReportRange } from './telemetryReport'

export interface AnalyticsReadAuthResult {
  mode: 'admin' | 'readonly_token' | 'dev'
  isReadOnlyToken: boolean
}

export async function authenticateAnalyticsReadRequest(event: H3Event): Promise<AnalyticsReadAuthResult> {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const isAdmin = await isAuthenticatedAdminRequest(event).catch(() => false)
  const legacyCookie = Boolean(getCookie(event, 'pb_admin') || getCookie(event, 'pb_auth'))
  const bearer = getHeader(event, 'authorization')?.replace(/^Bearer\s+/i, '').trim()
  const bearerOk = bearer ? await verifyReportBearerToken(bearer) : false

  if (!isAdmin && !bearerOk && !isDev && !legacyCookie) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: Valid read-only Bearer token or admin session required'
    })
  }

  const isReadOnlyToken = Boolean(bearerOk && !isAdmin)
  const rateKey = isReadOnlyToken && bearer ? `tok:${bearer.slice(0, 16)}` : 'admin'
  const rate = checkReportRateLimit(rateKey, isReadOnlyToken ? 300 : 1200)
  setHeader(event, 'X-RateLimit-Limit', String(rate.limit))
  setHeader(event, 'X-RateLimit-Remaining', String(rate.remaining))
  setHeader(event, 'X-RateLimit-Reset', rate.resetAt)
  setHeader(event, 'Cache-Control', 'no-store')

  if (!rate.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Rate limit exceeded (${rate.limit} requests/hour). Please retry after reset.`
    })
  }

  if (isAdmin || legacyCookie) return { mode: 'admin', isReadOnlyToken: false }
  if (bearerOk) return { mode: 'readonly_token', isReadOnlyToken: true }
  return { mode: 'dev', isReadOnlyToken: false }
}

export function resolveQueryTimeBounds(query: Record<string, any>): {
  timeRange?: any
  since?: string
  until?: string
} {
  const preset = query.preset ? String(query.preset).trim() : ''
  const rawSince = query.since ? String(query.since).trim() : undefined
  const rawUntil = query.until ? String(query.until).trim() : undefined
  if (preset || (rawSince && /^\d{4}-\d{2}-\d{2}$/.test(rawSince)) || (rawUntil && /^\d{4}-\d{2}-\d{2}$/.test(rawUntil))) {
    const resolved = resolveTehranReportRange({
      preset: preset || undefined,
      since: rawSince,
      until: rawUntil
    })
    return { since: resolved.since, until: resolved.until }
  }
  return {
    timeRange: (query.time_range as any) || undefined,
    since: rawSince,
    until: rawUntil
  }
}

export function scrubPiiForReadOnlyToken<T>(payload: T, isReadOnlyToken: boolean): T {
  if (!isReadOnlyToken || !payload || typeof payload !== 'object') return payload
  if (Array.isArray(payload)) {
    return payload.map((item) => scrubPiiForReadOnlyToken(item, true)) as unknown as T
  }
  const copy: Record<string, any> = {}
  for (const [k, v] of Object.entries(payload as Record<string, any>)) {
    if (k === 'ip') {
      copy[k] = null
    } else if (v && typeof v === 'object') {
      copy[k] = scrubPiiForReadOnlyToken(v, true)
    } else {
      copy[k] = v
    }
  }
  return copy as T
}
