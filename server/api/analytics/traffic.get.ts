// server/api/analytics/traffic.get.ts
import { defineEventHandler, getQuery } from 'h3'
import type { TrafficStatsOverview } from '../../../types/telemetry.ts'
import { flushBuffer } from '../../utils/telemetryBuffer.ts'
import { getTrafficStatsOverview } from '../../utils/telemetryDb.ts'
import { hydrateEventsFromPocketBase, getTelemetrySyncHealth } from '../../utils/telemetryRemote.ts'
import { getOwnerRegistry, registerOwnerSignal } from '../../utils/telemetryOwner.ts'
import { authenticateAnalyticsReadRequest, resolveQueryTimeBounds } from '../../utils/telemetryReadAuth.ts'

export default defineEventHandler(async (event): Promise<{ stats: TrafficStatsOverview; sync_health?: any }> => {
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
  const includeExcluded = query.include_excluded === 'true' || query.include_excluded === '1'
  const excludeAdmin = query.exclude_admin !== 'false' && query.exclude_admin !== '0'
  const excludeFps = query.exclude_fps ? String(query.exclude_fps).split(',').map(s => s.trim()).filter(Boolean) : []
  const excludePages = query.exclude_pages ? String(query.exclude_pages).split(',').map(s => s.trim()).filter(Boolean) : []
  const filterUtm = query.filter_utm ? String(query.filter_utm).trim() : undefined
  const bounds = resolveQueryTimeBounds(query)

  const stats = getTrafficStatsOverview({
    includeExcluded,
    excludeAdmin,
    excludeFingerprints: excludeFps,
    excludePages,
    filterUtm,
    timeRange: bounds.timeRange,
    since: bounds.since,
    until: bounds.until
  })

  return { stats, sync_health: getTelemetrySyncHealth() }
})
