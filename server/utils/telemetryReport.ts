// server/utils/telemetryReport.ts
import { randomBytes, timingSafeEqual } from 'node:crypto'
import type { StoredAnalyticsEvent } from '~/types/telemetry'
import { getTrafficStatsOverview, getSessionList, getFilteredTelemetryData, getUniqueUsersList } from './telemetryDb'
import { buildDeepBehaviorInsights, reportToAiMarkdown } from './telemetryReportDeep'
import { buildDeepSessionDossiers } from './telemetryReportSessions'

export { reportToAiMarkdown }

const PB_SERVER_URL = (process.env.PB_URL || process.env.NUXT_PUBLIC_PB_URL || 'http://188.212.98.234:8090').replace(/\/+$/, '')
const PB_SUPERUSER_TOKEN =
  process.env.PB_SUPERUSER_TOKEN ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'
const REPORT_CONFIG_SLUG = 'analytics_report_config'
const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000 // UTC+03:30 (no DST in Iran)

// Simple in-memory rate limiter (60 req/hour per key)
const rateBuckets = new Map<string, { count: number; resetAt: number }>()
export function checkReportRateLimit(key: string, limit = 60, windowMs = 3600_000) {
  const now = Date.now()
  let b = rateBuckets.get(key)
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + windowMs }
    rateBuckets.set(key, b)
  }
  b.count++
  return {
    allowed: b.count <= limit,
    limit,
    remaining: Math.max(0, limit - b.count),
    resetAt: new Date(b.resetAt).toISOString()
  }
}

let cachedPbToken: { token: string; fetchedAt: number } | null = null

export async function getStoredReportToken(): Promise<string | null> {
  if (cachedPbToken && Date.now() - cachedPbToken.fetchedAt < 60_000) {
    return cachedPbToken.token
  }
  try {
    const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      query: { filter: `slug="${REPORT_CONFIG_SLUG}"` },
      timeout: 6000
    }).catch(() => null)
    const token = res?.items?.[0]?.uiData?.readOnlyToken
    if (typeof token === 'string' && token.length >= 16) {
      cachedPbToken = { token, fetchedAt: Date.now() }
      return token
    }
  } catch {}
  if (process.env.ANALYTICS_REPORT_TOKEN) {
    return process.env.ANALYTICS_REPORT_TOKEN.trim()
  }
  return null
}

export async function rotateStoredReportToken(adminCookieToken?: string | null): Promise<string> {
  const newToken = `najm_ro_${randomBytes(24).toString('hex')}`
  const payload = {
    slug: REPORT_CONFIG_SLUG,
    title: 'Analytics Read-Only Report Config',
    uiData: { readOnlyToken: newToken, updatedAt: new Date().toISOString() }
  }
  const authCandidates = Array.from(
    new Set([PB_SUPERUSER_TOKEN, adminCookieToken || ''].map((t) => t.trim()).filter(Boolean))
  )

  let lastError: any = null
  for (const authHeader of authCandidates) {
    try {
      const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
        headers: { Authorization: authHeader },
        query: { filter: `slug="${REPORT_CONFIG_SLUG}"` },
        timeout: 8000
      }).catch(() => null)

      const items: any[] = Array.isArray(res?.items) ? res.items : []
      const existingId = items[0]?.id
      if (existingId) {
        await $fetch(`${PB_SERVER_URL}/api/collections/pages/records/${existingId}`, {
          method: 'PATCH',
          headers: { Authorization: authHeader },
          body: payload,
          timeout: 8000
        })
        // Clean up any accidental duplicate records
        for (const dup of items.slice(1)) {
          if (dup?.id) {
            await $fetch(`${PB_SERVER_URL}/api/collections/pages/records/${dup.id}`, {
              method: 'DELETE',
              headers: { Authorization: authHeader },
              timeout: 4000
            }).catch(() => {})
          }
        }
      } else {
        await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
          method: 'POST',
          headers: { Authorization: authHeader },
          body: payload,
          timeout: 8000
        })
      }
      cachedPbToken = { token: newToken, fetchedAt: Date.now() }
      return newToken
    } catch (err) {
      lastError = err
    }
  }
  throw lastError || new Error('Failed to store rotated report token in PocketBase')
}

export async function verifyReportBearerToken(provided: string | undefined | null): Promise<boolean> {
  if (!provided) return false
  const expected = await getStoredReportToken()
  if (!expected) return false
  const a = Buffer.from(provided.trim())
  const b = Buffer.from(expected.trim())
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

function parseTehranDateInput(raw: string, endOfDay = false): string {
  const s = raw.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return new Date(`${s}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}+03:30`).toISOString()
  }
  return new Date(s).toISOString()
}

export function resolveTehranReportRange(params: {
  preset?: string
  since?: string
  until?: string
}) {
  const now = new Date()
  const tehranNow = new Date(now.getTime() + TEHRAN_OFFSET_MS)
  // JS getUTCDay(): 0=Sun .. 6=Sat. Iranian week starts on Saturday (6).
  const day = tehranNow.getUTCDay()
  const daysSinceSaturday = (day + 1) % 7

  const startOfThisWeekTehranMs =
    Date.UTC(tehranNow.getUTCFullYear(), tehranNow.getUTCMonth(), tehranNow.getUTCDate() - daysSinceSaturday, 0, 0, 0, 0) -
    TEHRAN_OFFSET_MS

  const preset = (params.preset || (params.since || params.until ? 'custom' : 'last_full_week')).toLowerCase()
  let sinceIso: string
  let untilIso: string

  if (preset === 'custom' && params.since) {
    sinceIso = parseTehranDateInput(params.since, false)
    untilIso = params.until ? parseTehranDateInput(params.until, true) : now.toISOString()
  } else if (preset === 'current_week') {
    sinceIso = new Date(startOfThisWeekTehranMs).toISOString()
    untilIso = now.toISOString()
  } else if (preset === 'last_30_days') {
    sinceIso = new Date(now.getTime() - 30 * 86400_000).toISOString()
    untilIso = now.toISOString()
  } else {
    // last_full_week: Saturday 00:00:00 Tehran -> Friday 23:59:59.999 Tehran
    const prevWeekStartMs = startOfThisWeekTehranMs - 7 * 86400_000
    sinceIso = new Date(prevWeekStartMs).toISOString()
    untilIso = new Date(startOfThisWeekTehranMs - 1).toISOString()
  }

  const fmtTehran = (iso: string) =>
    new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(new Date(iso))

  return {
    preset,
    since: sinceIso,
    until: untilIso,
    since_tehran: fmtTehran(sinceIso),
    until_tehran: fmtTehran(untilIso),
    timezone: 'Asia/Tehran (UTC+03:30)',
    is_complete: new Date(untilIso).getTime() <= now.getTime()
  }
}

function summarizeMetric(values: number[], decimals = 0) {
  if (!values.length) {
    return { mean: null, median_p50: null, p75: null, sample_count: 0 }
  }
  const sorted = [...values].sort((a, b) => a - b)
  const sum = sorted.reduce((acc, v) => acc + v, 0)
  const round = (n: number) => {
    const f = Math.pow(10, decimals)
    return Math.round(n * f) / f
  }
  const mid = Math.floor(sorted.length / 2)
  const median = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]
  const p75Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.75))
  return {
    mean: round(sum / sorted.length),
    median_p50: round(median),
    p75: round(sorted[p75Idx]),
    sample_count: sorted.length
  }
}

function isPhoneClickEvent(ev: StoredAnalyticsEvent): boolean {
  if (ev.event_name === 'phone_click') return true
  if (ev.event_name === 'sales_handoff') {
    const ch = String(ev.properties?.channel || ev.properties?.type || '').toLowerCase()
    return ch === 'phone' || ch === 'tel' || ch === 'call'
  }
  if (ev.event_name === 'tap' || ev.event_name === 'click' || ev.event_name === 'tap_heat') {
    const target = String(ev.properties?.href || ev.properties?.target || ev.properties?.label || '').toLowerCase()
    return target.includes('tel:')
  }
  if (ev.event_name === 'text_copy' && String(ev.properties?.kind || '') === 'phone') return true
  return false
}

function isWhatsappClickEvent(ev: StoredAnalyticsEvent): boolean {
  if (ev.event_name === 'whatsapp_click') return true
  if (ev.event_name === 'sales_handoff') {
    const ch = String(ev.properties?.channel || ev.properties?.type || '').toLowerCase()
    return ch.includes('whatsapp')
  }
  if (ev.event_name === 'tap' || ev.event_name === 'click' || ev.event_name === 'tap_heat') {
    const target = String(ev.properties?.href || ev.properties?.target || '').toLowerCase()
    return target.includes('wa.me') || target.includes('whatsapp')
  }
  return false
}

function isSuccessfulInquiryEvent(ev: StoredAnalyticsEvent): boolean {
  return ev.event_name === 'consultation_submit' || ev.event_name === 'lead_submitted'
}

export function buildAggregatedAnalyticsReport(options: {
  preset?: string
  since?: string
  until?: string
  includeExcluded?: boolean
  excludeAdmin?: boolean
  withComparison?: boolean
  includeSessions?: boolean
  includeVisitors?: boolean
  includeRawEvents?: boolean
  sessionLimit?: number
  crmLeadsMeta?: Array<{ createdAt: string; sourcePage?: string; sessionId?: string }>
  offlineConversions?: Array<{ channel: string; source: string; count: number; timestamp: string }>
}) {
  const range = resolveTehranReportRange({
    preset: options.preset,
    since: options.since,
    until: options.until
  })

  const includeExcluded = Boolean(options.includeExcluded)
  const excludeAdmin = options.excludeAdmin !== false

  const overview = getTrafficStatsOverview({
    includeExcluded,
    excludeAdmin,
    since: range.since,
    until: range.until
  })

  const sessions = getSessionList({
    limit: 5000,
    includeExcluded,
    excludeAdmin,
    since: range.since,
    until: range.until
  })

  // Pull raw filtered events in the exact [since, until] window for separate conversion & p50/p75 vitals
  const allEvents = getFilteredTelemetryData({
    limit: 50000,
    since: range.since,
    until: range.until,
    includeExcluded,
    excludeAdmin
  }).filter((ev) => ev.timestamp >= range.since && ev.timestamp <= range.until)

  const phoneSessions = new Set<string>()
  const whatsappSessions = new Set<string>()
  const inquirySessions = new Set<string>()
  const phoneOrInquirySessions = new Set<string>()
  const anyConversionSessions = new Set<string>()

  let phoneClicksCount = 0
  let whatsappClicksCount = 0
  let inquirySubmitsCount = 0

  const ttfbVals: number[] = []
  const lcpVals: number[] = []
  const inpVals: number[] = []
  const clsVals: number[] = []
  const pageVitals = new Map<string, { ttfb: number[]; lcp: number[] }>()

  for (const ev of allEvents) {
    const sid = ev.session_id
    if (isPhoneClickEvent(ev)) {
      phoneClicksCount++
      phoneSessions.add(sid)
      phoneOrInquirySessions.add(sid)
      anyConversionSessions.add(sid)
    }
    if (isWhatsappClickEvent(ev)) {
      whatsappClicksCount++
      whatsappSessions.add(sid)
      anyConversionSessions.add(sid)
    }
    if (isSuccessfulInquiryEvent(ev)) {
      inquirySubmitsCount++
      inquirySessions.add(sid)
      phoneOrInquirySessions.add(sid)
      anyConversionSessions.add(sid)
    }
    if (ev.event_name === 'field_perf') {
      const metric = String(ev.properties?.metric || '').toUpperCase()
      const val = Number(ev.properties?.value)
      if (!Number.isNaN(val) && val >= 0) {
        const cleanUrl = (ev.url || '/').split('?')[0] || '/'
        const pv = pageVitals.get(cleanUrl) || { ttfb: [], lcp: [] }
        if (metric === 'TTFB') {
          ttfbVals.push(val)
          pv.ttfb.push(val)
        } else if (metric === 'LCP') {
          lcpVals.push(val)
          pv.lcp.push(val)
        } else if (metric === 'INP') {
          inpVals.push(val)
        } else if (metric === 'CLS') {
          clsVals.push(val)
        }
        pageVitals.set(cleanUrl, pv)
      }
    }
  }

  // Ensure every session is represented in breakdowns (including unknown)
  const sourceMap = new Map<string, number>()
  const landingMap = new Map<string, number>()
  const deviceMap = new Map<string, number>()
  for (const s of sessions) {
    const src = (s.referrer && s.referrer.trim()) ? s.referrer.trim() : 'direct'
    const rawLanding = s.entry_page || s.page_trail?.[0] || s.pages?.[0] || (typeof s.attribution?.landing_page === 'string' ? s.attribution.landing_page : '')
    const landing = (rawLanding && rawLanding.trim()) ? (rawLanding.split('?')[0].trim() || '/') : '/'
    const dev = (s.device_type && s.device_type.trim()) ? s.device_type.trim() : 'unknown'
    sourceMap.set(src, (sourceMap.get(src) || 0) + 1)
    landingMap.set(landing, (landingMap.get(landing) || 0) + 1)
    deviceMap.set(dev, (deviceMap.get(dev) || 0) + 1)
  }

  const toBreakdown = (m: Map<string, number>) =>
    Array.from(m.entries())
      .map(([key, count]) => ({
        key,
        sessions: count,
        percentage: sessions.length > 0 ? Math.round((count / sessions.length) * 1000) / 10 : null
      }))
      .sort((a, b) => b.sessions - a.sessions)

  const slowestPages = Array.from(pageVitals.entries())
    .map(([url, v]) => ({
      url,
      ttfb_mean_ms: summarizeMetric(v.ttfb, 0).mean,
      ttfb_median_ms: summarizeMetric(v.ttfb, 0).median_p50,
      lcp_mean_ms: summarizeMetric(v.lcp, 0).mean,
      lcp_median_ms: summarizeMetric(v.lcp, 0).median_p50,
      sample_count: v.ttfb.length + v.lcp.length
    }))
    .filter((p) => p.sample_count > 0)
    .sort((a, b) => (b.ttfb_median_ms || b.lcp_median_ms || 0) - (a.ttfb_median_ms || a.lcp_median_ms || 0))
    .slice(0, 10)

  const totalSessions = overview.total_sessions
  const hasData = totalSessions > 0 || allEvents.length > 0

  // Cross-link authoritative PII-free CRM leads & manually logged offline conversions in [since, until]
  const sinceMs = new Date(range.since).getTime()
  const untilMs = new Date(range.until).getTime()
  const crmLeadsInWindow = (options.crmLeadsMeta || []).filter((l) => {
    const t = new Date(l.createdAt).getTime()
    return Number.isFinite(t) && t >= sinceMs && t <= untilMs
  })
  const crmInquiriesCount = crmLeadsInWindow.length
  // Join CRM leads to their telemetry session so the session is flagged converted
  const crmLinkedSessions = new Set<string>()
  for (const l of crmLeadsInWindow) {
    if (l.sessionId) {
      crmLinkedSessions.add(l.sessionId)
      anyConversionSessions.add(l.sessionId)
      phoneOrInquirySessions.add(l.sessionId)
    }
  }

  const offlineInWindow = (options.offlineConversions || []).filter((o) => {
    const t = new Date(o.timestamp).getTime()
    return Number.isFinite(t) && t >= sinceMs && t <= untilMs
  })
  let offlinePhoneCount = 0
  let offlineWhatsappCount = 0
  let offlineTotalCount = 0
  const offlineBySource = new Map<string, number>()
  for (const o of offlineInWindow) {
    const c = Math.max(1, Number(o.count) || 1)
    offlineTotalCount += c
    if (o.channel === 'phone_call') offlinePhoneCount += c
    else if (o.channel === 'whatsapp') offlineWhatsappCount += c
    offlineBySource.set(o.source || 'unknown', (offlineBySource.get(o.source || 'unknown') || 0) + c)
  }

  const verifiedInquirySessions = Math.max(inquirySessions.size, crmInquiriesCount)
  const verifiedInquiryEvents = Math.max(inquirySubmitsCount, crmInquiriesCount)
  const verifiedPhoneOrInquiry = Math.max(phoneOrInquirySessions.size, verifiedInquirySessions) + offlineTotalCount
  const effectiveConversionRate =
    totalSessions > 0 ? Math.min(100, Math.round((verifiedPhoneOrInquiry / totalSessions) * 1000) / 10) : null

  let comparison: any = null
  if (options.withComparison) {
    const spanMs = Math.max(60_000, new Date(range.until).getTime() - new Date(range.since).getTime())
    const prevSince = new Date(new Date(range.since).getTime() - spanMs - 1).toISOString()
    const prevUntil = new Date(new Date(range.since).getTime() - 1).toISOString()
    const prevOverview = getTrafficStatsOverview({
      includeExcluded,
      excludeAdmin,
      since: prevSince,
      until: prevUntil
    })
    const pctDelta = (cur: number, prev: number) => {
      if (prev === 0) return cur > 0 ? 100 : 0
      return Math.round(((cur - prev) / prev) * 1000) / 10
    }
    comparison = {
      prev_since: prevSince,
      prev_until: prevUntil,
      prev_unique_visitors: prevOverview.unique_visitors,
      prev_sessions: prevOverview.total_sessions,
      prev_pageviews: prevOverview.total_pageviews,
      unique_visitors_delta_pct: pctDelta(overview.unique_visitors, prevOverview.unique_visitors),
      sessions_delta_pct: pctDelta(overview.total_sessions, prevOverview.total_sessions),
      pageviews_delta_pct: pctDelta(overview.total_pageviews, prevOverview.total_pageviews)
    }
  }

  const deepBehavior = buildDeepBehaviorInsights({
    sessions,
    allEvents,
    anyConversionSessions,
    phoneOrInquirySessions,
    slowestPages,
    overview
  })

  const includeSessions = options.includeSessions !== false
  const includeVisitors = options.includeVisitors !== false
  const sessionLimit = Math.min(2000, Math.max(1, Number(options.sessionLimit || 500)))
  const deepDossiers = includeSessions
    ? buildDeepSessionDossiers({
        sessions: sessions.slice(0, sessionLimit),
        allEvents,
        includeRawEvents: Boolean(options.includeRawEvents),
        crmLinkedSessions
      })
    : null

  const visitorsDetail = includeVisitors
    ? getUniqueUsersList({
        limit: Math.min(1000, sessionLimit),
        includeExcluded,
        excludeAdmin,
        since: range.since,
        until: range.until
      }).map((v) => ({ ...v, ip: null }))
    : undefined

  return {
    meta: {
      schema_version: '3.0',
      generated_at: new Date().toISOString(),
      pii_free: true,
      bots_excluded: true,
      admin_excluded: excludeAdmin,
      range,
      has_data: hasData,
      deep_capabilities: {
        sessions_included: includeSessions,
        visitors_included: includeVisitors,
        raw_events_included: Boolean(options.includeRawEvents),
        query_flags: 'preset=current_week|last_full_week|last_30_days, since=YYYY-MM-DD, until=YYYY-MM-DD, include_events=1, session_limit=500, format=json|md|csv',
        token_accessible_endpoints: [
          '/api/analytics/report?preset=current_week&include_events=1',
          '/api/analytics/sessions?preset=current_week&include_events=1',
          '/api/analytics/session/:session_id',
          '/api/analytics/visitors?preset=current_week',
          '/api/analytics/visitors?key=:actor_short_id',
          '/api/analytics/lens?url=/about&preset=current_week',
          '/api/analytics/traffic?preset=current_week',
          '/api/analytics/live?minutes=15'
        ]
      }
    },
    comparison,
    deep_behavior: deepBehavior,
    ...(deepDossiers ? {
      friction_and_intent: deepDossiers.friction_and_intent,
      sessions_detail: deepDossiers.sessions_detail
    } : {}),
    ...(visitorsDetail ? { visitors_detail: visitorsDetail } : {}),
    overview: {
      unique_visitors: hasData ? overview.unique_visitors : null,
      sessions: hasData ? overview.total_sessions : null,
      pageviews: hasData ? overview.total_pageviews : null,
      bounce_rate_pct: totalSessions > 0 ? overview.bounce_rate_pct : null,
      avg_duration_seconds: totalSessions > 0 ? overview.avg_duration_sec : null
    },
    conversions: {
      phone_clicks: {
        events: hasData ? phoneClicksCount : null,
        unique_sessions: hasData ? phoneSessions.size : null
      },
      successful_inquiries: {
        events: hasData ? verifiedInquiryEvents : null,
        unique_sessions: hasData ? verifiedInquirySessions : null,
        crm_verified_count: crmInquiriesCount,
        note: 'Cross-verified against real CRM submitted leads (PII-free count) and telemetry consultation_submit events.'
      },
      whatsapp_clicks: {
        events: hasData ? whatsappClicksCount : null,
        unique_sessions: hasData ? whatsappSessions.size : null
      },
      offline_manual: {
        total: offlineTotalCount,
        phone_calls: offlinePhoneCount,
        whatsapp: offlineWhatsappCount,
        by_source: Object.fromEntries(offlineBySource.entries())
      },
      sessions_with_phone_or_inquiry: hasData ? verifiedPhoneOrInquiry : null,
      phone_or_inquiry_conversion_rate_pct: effectiveConversionRate,
      sessions_with_any_conversion: hasData ? Math.max(anyConversionSessions.size, verifiedInquirySessions) + offlineTotalCount : null
    },
    breakdowns: {
      by_source: toBreakdown(sourceMap),
      by_landing_page: toBreakdown(landingMap),
      by_device: toBreakdown(deviceMap)
    },
    performance_web_vitals: {
      ttfb_ms: summarizeMetric(ttfbVals, 0),
      lcp_ms: summarizeMetric(lcpVals, 0),
      inp_ms: summarizeMetric(inpVals, 0),
      cls: summarizeMetric(clsVals, 3),
      slowest_pages: slowestPages,
      methodology: {
        ttfb: 'Measured via browser Navigation Timing (responseStart - requestStart), reflecting server processing + edge/CDN + network.',
        lcp: 'Measured via web-vitals Largest Contentful Paint (field_perf), reflecting TTFB + HTML/CSS/JS execution + hero font/image loading.',
        aggregation: 'Both arithmetic mean and median (p50) / p75 are provided; null indicates zero samples in the selected window.'
      }
    },
    definitions: {
      unique_visitors: 'Distinct non-bot, non-admin visitor actors (resolved by visitor_id, fingerprint, or ip_hash) active in the window.',
      sessions: 'Distinct session_id values with at least one non-excluded event in the window.',
      pageviews: 'Total page_view events in the window.',
      bounce_rate_pct: 'Percentage of sessions with only 1 page_view and < 10s dwell/engagement.',
      avg_duration_seconds: 'Mean active session duration in seconds across sessions in the window.',
      missing_vs_zero: 'null indicates no data/samples available for that metric; 0 indicates verified zero count.'
    }
  }
}

export function reportToCsv(report: ReturnType<typeof buildAggregatedAnalyticsReport>): string {
  const rows: string[][] = [
    ['section', 'metric', 'value', 'extra'],
    ['meta', 'since_utc', report.meta.range.since, report.meta.range.since_tehran],
    ['meta', 'until_utc', report.meta.range.until, report.meta.range.until_tehran],
    ['meta', 'is_complete', String(report.meta.range.is_complete), report.meta.range.timezone],
    ['overview', 'unique_visitors', String(report.overview.unique_visitors ?? ''), ''],
    ['overview', 'sessions', String(report.overview.sessions ?? ''), ''],
    ['overview', 'pageviews', String(report.overview.pageviews ?? ''), ''],
    ['overview', 'bounce_rate_pct', String(report.overview.bounce_rate_pct ?? ''), ''],
    ['overview', 'avg_duration_seconds', String(report.overview.avg_duration_seconds ?? ''), ''],
    ['conversions', 'phone_click_sessions', String(report.conversions.phone_clicks.unique_sessions ?? ''), `events=${report.conversions.phone_clicks.events ?? ''}`],
    ['conversions', 'successful_inquiry_sessions', String(report.conversions.successful_inquiries.unique_sessions ?? ''), `events=${report.conversions.successful_inquiries.events ?? ''}`],
    ['conversions', 'whatsapp_click_sessions', String(report.conversions.whatsapp_clicks.unique_sessions ?? ''), `events=${report.conversions.whatsapp_clicks.events ?? ''}`],
    ['conversions', 'sessions_with_phone_or_inquiry', String(report.conversions.sessions_with_phone_or_inquiry ?? ''), `rate_pct=${report.conversions.phone_or_inquiry_conversion_rate_pct ?? ''}`],
    ['performance', 'ttfb_median_ms', String(report.performance_web_vitals.ttfb_ms.median_p50 ?? ''), `mean=${report.performance_web_vitals.ttfb_ms.mean ?? ''};samples=${report.performance_web_vitals.ttfb_ms.sample_count}`],
    ['performance', 'lcp_median_ms', String(report.performance_web_vitals.lcp_ms.median_p50 ?? ''), `mean=${report.performance_web_vitals.lcp_ms.mean ?? ''};samples=${report.performance_web_vitals.lcp_ms.sample_count}`],
    ['performance', 'inp_median_ms', String(report.performance_web_vitals.inp_ms.median_p50 ?? ''), `mean=${report.performance_web_vitals.inp_ms.mean ?? ''};samples=${report.performance_web_vitals.inp_ms.sample_count}`],
    ['performance', 'cls_median', String(report.performance_web_vitals.cls.median_p50 ?? ''), `mean=${report.performance_web_vitals.cls.mean ?? ''};samples=${report.performance_web_vitals.cls.sample_count}`]
  ]

  for (const item of report.breakdowns.by_source) {
    rows.push(['by_source', item.key, String(item.sessions), `${item.percentage ?? ''}%`])
  }
  for (const item of report.breakdowns.by_landing_page) {
    rows.push(['by_landing_page', item.key, String(item.sessions), `${item.percentage ?? ''}%`])
  }
  for (const item of report.breakdowns.by_device) {
    rows.push(['by_device', item.key, String(item.sessions), `${item.percentage ?? ''}%`])
  }
  for (const p of report.performance_web_vitals.slowest_pages) {
    rows.push(['slowest_page', p.url, String(p.ttfb_median_ms ?? ''), `lcp_median=${p.lcp_median_ms ?? ''};samples=${p.sample_count}`])
  }

  return '\uFEFF' + rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n')
}
