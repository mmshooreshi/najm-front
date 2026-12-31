// server/api/analytics/lens.get.ts
import { defineEventHandler, getQuery } from 'h3'
import type { TelemetryLensResponse } from '../../../types/telemetry.ts'
import { flushBuffer } from '../../utils/telemetryBuffer.ts'
import { getElementMetrics, getScrollDensity, getFilteredTelemetryData } from '../../utils/telemetryDb.ts'
import { hydrateEventsFromPocketBase } from '../../utils/telemetryRemote.ts'
import { detectOwnerRequest, getOwnerRegistry, registerOwnerSignal } from '../../utils/telemetryOwner.ts'
import {
  authenticateAnalyticsReadRequest,
  resolveQueryTimeBounds,
  scrubPiiForReadOnlyToken
} from '../../utils/telemetryReadAuth.ts'

export default defineEventHandler(async (event): Promise<TelemetryLensResponse & { owner_status?: any }> => {
  const auth = await authenticateAnalyticsReadRequest(event)

  try {
    await Promise.all([
      flushBuffer(),
      getOwnerRegistry(),
      auth.mode === 'admin' ? registerOwnerSignal(event).catch(() => null) : Promise.resolve(null),
      hydrateEventsFromPocketBase(true, 2)
    ])
  } catch {}

  const query = getQuery(event)
  const targetUrl = query.url ? String(query.url).trim() : ''
  const sessionId = query.session_id ? String(query.session_id).trim() : undefined
  const visitorId = query.visitor_id ? String(query.visitor_id).trim() : undefined
  const timeframeMinutes = query.timeframe ? Number(query.timeframe) : undefined
  const limit = query.limit ? Math.min(5000, Math.max(1, Number(query.limit))) : 500
  const bounds = resolveQueryTimeBounds(query)
  // scope: 'visitors' (default: real non-admin visitors), 'me' (only owner/admin test events), 'all'
  const scope = auth.isReadOnlyToken ? 'visitors' : String(query.scope || 'visitors')

  const excludeAdmin = scope === 'visitors'
  const includeExcluded = scope !== 'visitors'
  const onlyAdmin = scope === 'me'

  const recentLogs = getFilteredTelemetryData({
    targetUrl,
    sessionId,
    visitorId,
    timeframeMinutes,
    since: bounds.since,
    until: bounds.until,
    limit,
    excludeAdmin,
    includeExcluded,
    onlyAdmin
  })

  const elementMetrics = getElementMetrics(targetUrl, {
    excludeAdmin,
    includeExcluded,
    onlyAdmin
  })
  const scrollDensity = getScrollDensity(targetUrl)

  if (auth.isReadOnlyToken) {
    return {
      recent_logs: scrubPiiForReadOnlyToken(recentLogs, true),
      element_metrics: elementMetrics,
      scroll_density: scrollDensity
    }
  }

  const ownerCheck = await detectOwnerRequest(event)
  return {
    recent_logs: recentLogs,
    element_metrics: elementMetrics,
    scroll_density: scrollDensity,
    owner_status: {
      is_recognized: ownerCheck.isOwner,
      visitor_id: ownerCheck.visitorId,
      fingerprint: ownerCheck.fingerprint,
      ip_hash: ownerCheck.ipHash
    }
  }
})
