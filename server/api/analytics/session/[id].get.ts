// server/api/analytics/session/[id].get.ts
import { defineEventHandler, getCookie, getHeader, getRouterParam, createError } from 'h3'
import type { SessionDetail } from '../../../../types/telemetry.ts'
import { flushBuffer } from '../../../utils/telemetryBuffer.ts'
import { getSessionList, getSessionEvents } from '../../../utils/telemetryDb.ts'
import { hydrateEventsFromPocketBase } from '../../../utils/telemetryRemote.ts'
import { getOwnerRegistry } from '../../../utils/telemetryOwner.ts'

export default defineEventHandler(async (event): Promise<SessionDetail> => {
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

  try {
    await Promise.all([
      flushBuffer(),
      getOwnerRegistry(),
      hydrateEventsFromPocketBase()
    ])
  } catch {}

  const sessionId = getRouterParam(event, 'id')
  if (!sessionId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Session ID is required'
    })
  }

  const events = getSessionEvents(sessionId)
  const summaries = getSessionList({ limit: 200, includeExcluded: true, excludeAdmin: false })
  const summary = summaries.find(s => s.session_id === sessionId) || {
    session_id: sessionId,
    first_seen: events[0]?.timestamp || new Date().toISOString(),
    last_seen: events[events.length - 1]?.timestamp || new Date().toISOString(),
    duration_sec: 0,
    page_count: new Set(events.map(e => e.url)).size,
    event_count: events.length,
    tap_count: events.filter(e => e.event_name === 'tap_heat').length,
    referrer: events[0]?.referrer || null,
    device_type: 'unknown',
    user_agent: events[0]?.user_agent || null,
    fingerprint: events[0]?.fingerprint || null,
    utm_source: null,
    utm_medium: null,
    utm_campaign: null,
    search_query: null,
    source_type: 'direct',
    pages: Array.from(new Set(events.map(e => e.url)))
  }

  return {
    session_id: sessionId,
    summary,
    events
  }
})
