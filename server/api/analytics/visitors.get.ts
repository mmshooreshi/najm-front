// server/api/analytics/visitors.get.ts
import { defineEventHandler, getQuery } from 'h3'
import type { UniqueVisitorDetail, UniqueVisitorSummary } from '../../../types/telemetry.ts'
import { flushBuffer } from '../../utils/telemetryBuffer.ts'
import { getUniqueUserDetail, getUniqueUsersList } from '../../utils/telemetryDb.ts'
import { hydrateEventsFromPocketBase } from '../../utils/telemetryRemote.ts'
import { getOwnerRegistry, registerOwnerSignal } from '../../utils/telemetryOwner.ts'
import {
  authenticateAnalyticsReadRequest,
  resolveQueryTimeBounds,
  scrubPiiForReadOnlyToken
} from '../../utils/telemetryReadAuth.ts'

export default defineEventHandler(async (event): Promise<{
  visitors?: UniqueVisitorSummary[]
  total?: number
  detail?: UniqueVisitorDetail | null
}> => {
  const auth = await authenticateAnalyticsReadRequest(event)

  const query = getQuery(event)
  const key = query.key ? String(query.key).trim() : ''

  try {
    await Promise.all([
      flushBuffer(),
      getOwnerRegistry(),
      !key && auth.mode === 'admin' ? registerOwnerSignal(event).catch(() => null) : Promise.resolve(null),
      hydrateEventsFromPocketBase()
    ])
  } catch {}

  const limit = query.limit ? Math.min(1000, Math.max(1, Number(query.limit))) : 250
  const includeExcluded = query.include_excluded === 'true' || query.include_excluded === '1'
  const excludeAdmin = query.exclude_admin !== 'false' && query.exclude_admin !== '0'
  const excludeFps = query.exclude_fps ? String(query.exclude_fps).split(',').map((s) => s.trim()).filter(Boolean) : []
  const excludePages = query.exclude_pages ? String(query.exclude_pages).split(',').map((s) => s.trim()).filter(Boolean) : []
  const filterUtm = query.filter_utm ? String(query.filter_utm).trim() : undefined
  const bounds = resolveQueryTimeBounds(query)

  if (key) {
    const detail = getUniqueUserDetail(key, {
      includeExcluded: auth.isReadOnlyToken ? includeExcluded : true,
      excludeAdmin: auth.isReadOnlyToken ? excludeAdmin : false,
      timeRange: bounds.timeRange,
      since: bounds.since,
      until: bounds.until
    })
    return { detail: scrubPiiForReadOnlyToken(detail, auth.isReadOnlyToken) }
  }

  const reg = await getOwnerRegistry()
  const rawVisitors = getUniqueUsersList({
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

  const visitors = rawVisitors.map((v) => {
    const serverAlias =
      v.alias ||
      (v.fingerprint ? reg.aliases?.[v.fingerprint] : undefined) ||
      (v.visitor_id ? reg.aliases?.[v.visitor_id] : undefined)
    const networkLabel = v.ip_hash ? reg.ipMeta?.[v.ip_hash]?.label || null : null
    return {
      ...v,
      alias: serverAlias || undefined,
      network_label: networkLabel
    }
  })

  const cleanVisitors = scrubPiiForReadOnlyToken(visitors, auth.isReadOnlyToken)
  return {
    visitors: cleanVisitors,
    total: cleanVisitors.length
  }
})
