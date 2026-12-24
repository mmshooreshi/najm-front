// server/api/analytics/lens.get.ts
import { defineEventHandler, getCookie, getHeader, getQuery, createError } from 'h3'
import type { TelemetryLensResponse } from '../../../types/telemetry.ts'
import { flushBuffer } from '../../utils/telemetryBuffer.ts'
import { getElementMetrics, getScrollDensity, getFilteredTelemetryData } from '../../utils/telemetryDb.ts'
import { hydrateEventsFromPocketBase } from '../../utils/telemetryRemote.ts'
import { detectOwnerRequest, getOwnerRegistry, registerOwnerSignal } from '../../utils/telemetryOwner.ts'

export default defineEventHandler(async (event): Promise<TelemetryLensResponse & { owner_status?: any }> => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token =
    getCookie(event, 'pb_admin') ||
    getHeader(event, 'authorization')?.replace(/^Bearer\s+/i, '')

  if (!token && !isDev) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: Admin authentication required'
    })
  }

  try {
    await Promise.all([
      flushBuffer(),
      getOwnerRegistry(),
      token ? registerOwnerSignal(event).catch(() => null) : Promise.resolve(null),
      hydrateEventsFromPocketBase(true, 2)
    ])
  } catch {}

  const query = getQuery(event)
  const targetUrl = query.url ? String(query.url).trim() : ''
  const sessionId = query.session_id ? String(query.session_id).trim() : undefined
  const visitorId = query.visitor_id ? String(query.visitor_id).trim() : undefined
  const timeframeMinutes = query.timeframe ? Number(query.timeframe) : undefined
  // scope: 'visitors' (default: real non-admin visitors), 'me' (only owner/admin test events), 'all'
  const scope = String(query.scope || 'visitors')

  const excludeAdmin = scope === 'visitors'
  const includeExcluded = scope !== 'visitors'
  const onlyAdmin = scope === 'me'

  const recentLogs = getFilteredTelemetryData({
    targetUrl,
    sessionId,
    visitorId: onlyAdmin && visitorId ? visitorId : undefined,
    timeframeMinutes,
    limit: 150,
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
