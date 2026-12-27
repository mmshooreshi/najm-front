// server/api/analytics/visitors.get.ts
import { defineEventHandler, getCookie, getHeader, getQuery, createError } from 'h3'
import type { UniqueVisitorDetail, UniqueVisitorSummary } from '../../../types/telemetry.ts'
import { flushBuffer } from '../../utils/telemetryBuffer.ts'
import { getUniqueUserDetail, getUniqueUsersList } from '../../utils/telemetryDb.ts'
import { hydrateEventsFromPocketBase } from '../../utils/telemetryRemote.ts'
import { getOwnerRegistry, registerOwnerSignal } from '../../utils/telemetryOwner.ts'

export default defineEventHandler(async (event): Promise<{
  visitors?: UniqueVisitorSummary[]
  total?: number
  detail?: UniqueVisitorDetail | null
}> => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token =
    getCookie(event, 'pb_admin') ||
    getCookie(event, 'pb_auth') ||
    getHeader(event, 'authorization')?.replace(/^Bearer\s+/i, '')

  if (!token && !isDev) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: Admin authentication required'
    })
  }

  const query = getQuery(event)
  const key = query.key ? String(query.key).trim() : ''

  try {
    await Promise.all([
      flushBuffer(),
      getOwnerRegistry(),
      !key && token ? registerOwnerSignal(event).catch(() => null) : Promise.resolve(null),
      hydrateEventsFromPocketBase()
    ])
  } catch {}

  const limit = query.limit ? Math.min(300, Math.max(1, Number(query.limit))) : 150
  const includeExcluded = query.include_excluded === 'true' || query.include_excluded === '1'
  const excludeAdmin = query.exclude_admin !== 'false' && query.exclude_admin !== '0'
  const excludeFps = query.exclude_fps ? String(query.exclude_fps).split(',').map((s) => s.trim()).filter(Boolean) : []
  const excludePages = query.exclude_pages ? String(query.exclude_pages).split(',').map((s) => s.trim()).filter(Boolean) : []
  const filterUtm = query.filter_utm ? String(query.filter_utm).trim() : undefined
  const timeRange = (query.time_range as any) || undefined
  const since = query.since ? String(query.since) : undefined
  const until = query.until ? String(query.until) : undefined

  if (key) {
    const detail = getUniqueUserDetail(key, {
      includeExcluded: true,
      excludeAdmin: false,
      timeRange,
      since,
      until
    })
    return { detail }
  }

  const reg = await getOwnerRegistry()
  const rawVisitors = getUniqueUsersList({
    limit,
    includeExcluded,
    excludeAdmin,
    excludeFingerprints: excludeFps,
    excludePages,
    filterUtm,
    timeRange,
    since,
    until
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

  return {
    visitors,
    total: visitors.length
  }
})
