// server/api/analytics/report.get.ts
import { defineEventHandler, getQuery, setHeader } from 'h3'
import { flushBuffer } from '../../utils/telemetryBuffer'
import { hydrateEventsFromPocketBase } from '../../utils/telemetryRemote'
import { getAllLeads } from '../../utils/leadsStore'
import { getOfflineConversions } from '../../utils/offlineConversions'
import { authenticateAnalyticsReadRequest } from '../../utils/telemetryReadAuth'
import {
  buildAggregatedAnalyticsReport,
  reportToCsv,
  reportToAiMarkdown
} from '../../utils/telemetryReport'

export default defineEventHandler(async (event) => {
  await authenticateAnalyticsReadRequest(event)

  let crmLeadsMeta: Array<{ createdAt: string; sourcePage?: string; sessionId?: string }> = []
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
      .map((l: any) => ({ createdAt: String(l.createdAt), sourcePage: String(l.sourcePage || ''), sessionId: l.telemetrySessionId ? String(l.telemetrySessionId) : undefined }))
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
    includeSessions: q.include_sessions !== '0' && q.include_sessions !== 'false',
    includeVisitors: q.include_visitors !== '0' && q.include_visitors !== 'false',
    includeRawEvents: q.include_events === '1' || q.include_events === 'true' || q.raw === '1' || q.raw === 'true',
    sessionLimit: q.session_limit ? Math.min(2000, Math.max(1, Number(q.session_limit))) : 500,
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
