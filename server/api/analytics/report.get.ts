// server/api/analytics/report.get.ts
import { defineEventHandler, getCookie, getHeader, getQuery, setHeader, createError } from 'h3'
import { flushBuffer } from '../../utils/telemetryBuffer'
import { hydrateEventsFromPocketBase } from '../../utils/telemetryRemote'
import { getAllLeads } from '../../utils/leadsStore'
import { getOfflineConversions } from '../../utils/offlineConversions'
import {
  verifyReportBearerToken,
  checkReportRateLimit,
  buildAggregatedAnalyticsReport,
  reportToCsv,
  reportToAiMarkdown
} from '../../utils/telemetryReport'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const adminCookie = getCookie(event, 'pb_admin') || getCookie(event, 'pb_auth')
  const bearer = getHeader(event, 'authorization')?.replace(/^Bearer\s+/i, '').trim()

  const bearerOk = bearer ? await verifyReportBearerToken(bearer) : false
  if (!adminCookie && !bearerOk && !isDev) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: Valid read-only Bearer token or admin session required'
    })
  }

  const rate = checkReportRateLimit(bearer ? `tok:${bearer.slice(0, 12)}` : 'admin')
  setHeader(event, 'X-RateLimit-Limit', String(rate.limit))
  setHeader(event, 'X-RateLimit-Remaining', String(rate.remaining))
  setHeader(event, 'X-RateLimit-Reset', rate.resetAt)
  if (!rate.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: 'Rate limit exceeded (60 requests/hour). Please retry after reset.'
    })
  }

  let crmLeadsMeta: Array<{ createdAt: string; sourcePage?: string }> = []
  let offlineEntries: any[] = []
  try {
    const [, , leads, offline] = await Promise.all([
      flushBuffer(),
      hydrateEventsFromPocketBase(),
      getAllLeads().catch(() => []),
      getOfflineConversions().catch(() => [])
    ])
    // Strictly PII-free projection: only timestamps & non-personal source page
    crmLeadsMeta = (Array.isArray(leads) ? leads : [])
      .filter((l: any) => l && l.createdAt && !/^(test|sample|تست|آزمایش)/i.test(String(l.name || '')))
      .map((l: any) => ({ createdAt: String(l.createdAt), sourcePage: String(l.sourcePage || '') }))
    offlineEntries = Array.isArray(offline) ? offline : []
  } catch {}

  const q = getQuery(event)
  const report = buildAggregatedAnalyticsReport({
    preset: q.preset ? String(q.preset) : undefined,
    since: q.since ? String(q.since) : undefined,
    until: q.until ? String(q.until) : undefined,
    includeExcluded: q.include_excluded === '1' || q.include_excluded === 'true',
    excludeAdmin: q.exclude_admin !== '0' && q.exclude_admin !== 'false',
    withComparison: q.compare !== '0',
    crmLeadsMeta,
    offlineConversions: offlineEntries
  })

  setHeader(event, 'Cache-Control', 'no-store')

  const fmt = String(q.format || '').toLowerCase()
  if (fmt === 'csv') {
    setHeader(event, 'Content-Type', 'text/csv; charset=utf-8')
    setHeader(event, 'Content-Disposition', `attachment; filename="najm-analytics-${report.meta.range.preset}.csv"`)
    return reportToCsv(report)
  }
  if (fmt === 'md' || fmt === 'markdown') {
    setHeader(event, 'Content-Type', 'text/markdown; charset=utf-8')
    setHeader(event, 'Content-Disposition', `attachment; filename="najm-analytics-ai-${report.meta.range.preset}.md"`)
    return reportToAiMarkdown(report)
  }

  return report
})
