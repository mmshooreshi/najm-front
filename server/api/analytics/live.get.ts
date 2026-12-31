// server/api/analytics/live.get.ts
import { defineEventHandler, getQuery } from 'h3'
import type { LiveRealTimeStats } from '../../../types/telemetry.ts'
import { flushBuffer } from '../../utils/telemetryBuffer.ts'
import { getLiveRealTimeStats } from '../../utils/telemetryDb.ts'
import { hydrateEventsFromPocketBase } from '../../utils/telemetryRemote.ts'
import { getOwnerRegistry, registerOwnerSignal } from '../../utils/telemetryOwner.ts'
import { authenticateAnalyticsReadRequest, scrubPiiForReadOnlyToken } from '../../utils/telemetryReadAuth.ts'

export default defineEventHandler(async (event): Promise<{ live: LiveRealTimeStats }> => {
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
  const minutes = query.minutes ? Math.min(60, Math.max(1, Number(query.minutes))) : 5
  const onlyAdmin = !auth.isReadOnlyToken && (query.only_admin === 'true' || query.only_admin === '1')
  const excludeAdmin = onlyAdmin ? false : (query.exclude_admin !== 'false' && query.exclude_admin !== '0')
  const includeExcluded = onlyAdmin ? true : (query.include_excluded === 'true' || query.include_excluded === '1')

  const rawLive = getLiveRealTimeStats(minutes, excludeAdmin, includeExcluded, onlyAdmin)
  return { live: scrubPiiForReadOnlyToken(rawLive, auth.isReadOnlyToken) }
})
