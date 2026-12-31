// server/api/analytics/sessions.get.ts
import { defineEventHandler, getQuery } from 'h3'
import type { SessionSummary, StoredAnalyticsEvent } from '../../../types/telemetry.ts'
import { flushBuffer } from '../../utils/telemetryBuffer.ts'
import { getSessionList, getSessionEvents } from '../../utils/telemetryDb.ts'
import { hydrateEventsFromPocketBase } from '../../utils/telemetryRemote.ts'
import { getOwnerRegistry, registerOwnerSignal } from '../../utils/telemetryOwner.ts'
import {
  authenticateAnalyticsReadRequest,
  resolveQueryTimeBounds,
  scrubPiiForReadOnlyToken
} from '../../utils/telemetryReadAuth.ts'

export default defineEventHandler(async (event): Promise<{
  total: number
  sessions: Array<SessionSummary & { events?: StoredAnalyticsEvent[] }>
}> => {
  const auth = await authenticateAnalyticsReadRequest(event)

  try {
    await Promise.all([
      flushBuffer(),
      getOwnerRegistry(),
      auth.mode === 'admin' ? registerOwnerSignal(event).catch(() => null) : Promise.resolve(null),
      hydrateEventsFromPocketBase()
    ])
  } catch {}

  const query = getQuery(event)
  const hasRangeParam = Boolean(query.preset || query.since || query.until)
  const defaultLimit = hasRangeParam ? 500 : 50
  const limit = query.limit ? Math.min(1000, Math.max(1, Number(query.limit))) : defaultLimit
  const includeExcluded = query.include_excluded === 'true' || query.include_excluded === '1'
  const excludeAdmin = query.exclude_admin !== 'false' && query.exclude_admin !== '0'
  const includeEvents = query.include_events === 'true' || query.include_events === '1' || query.raw === 'true' || query.raw === '1'
  const excludeFps = query.exclude_fps ? String(query.exclude_fps).split(',').map(s => s.trim()).filter(Boolean) : []
  const excludePages = query.exclude_pages ? String(query.exclude_pages).split(',').map(s => s.trim()).filter(Boolean) : []
  const filterUtm = query.filter_utm ? String(query.filter_utm).trim() : undefined
  const bounds = resolveQueryTimeBounds(query)

  const rawSessions = getSessionList({
    limit,
    includeExcluded,
    excludeAdmin,
    excludeFingerprints: excludeFps,
    excludePages,
    filterUtm,
    timeRange: bounds.timeRange,
    since: bounds.since,
    until: bounds.until
  })

  const enriched = includeEvents
    ? rawSessions.map((s) => ({
        ...s,
        events: getSessionEvents(s.session_id)
      }))
    : rawSessions

  const sessions = scrubPiiForReadOnlyToken(enriched, auth.isReadOnlyToken)
  return { total: sessions.length, sessions }
})
