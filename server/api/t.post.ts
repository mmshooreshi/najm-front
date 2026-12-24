// server/api/t.post.ts
import { randomUUID } from 'node:crypto'
import { defineEventHandler, readBody, getRequestHeader } from 'h3'
import type { ClientTelemetryPayload, StoredAnalyticsEvent } from '../../types/telemetry.ts'
import { enqueueEvents, flushBuffer } from '../utils/telemetryBuffer.ts'
import { syncEventsToPocketBase } from '../utils/telemetryRemote.ts'
import { detectOwnerRequest, isBotUserAgent, registerOwnerSignal } from '../utils/telemetryOwner.ts'

export default defineEventHandler(async (event) => {
  try {
    const userAgent = getRequestHeader(event, 'user-agent') || null
    if (isBotUserAgent(userAgent)) {
      return { ok: true, count: 0, bot: true }
    }

    let rawPayload = await readBody(event)

    // Handle beacon sendings formatted as stringified JSON
    if (typeof rawPayload === 'string') {
      try {
        rawPayload = JSON.parse(rawPayload)
      } catch {
        return { ok: false, error: 'Invalid JSON body' }
      }
    }

    if (!rawPayload) {
      return { ok: true, count: 0 }
    }

    const rawEvents: ClientTelemetryPayload[] = Array.isArray(rawPayload)
      ? rawPayload
      : [rawPayload]

    if (rawEvents.length === 0) {
      return { ok: true, count: 0 }
    }

    const firstEv = rawEvents[0] as any
    const payloadVisitorId = firstEv?.visitor_id ? String(firstEv.visitor_id) : null
    const payloadFingerprint = firstEv?.fingerprint ? String(firstEv.fingerprint) : null

    const ownerCheck = await detectOwnerRequest(event, {
      visitorId: payloadVisitorId,
      fingerprint: payloadFingerprint
    })

    // If admin cookie is present on this client, persist this browser/device/IP to PocketBase owner registry
    if (ownerCheck.hasAdminCookie) {
      await registerOwnerSignal(event, {
        visitorId: ownerCheck.visitorId,
        fingerprint: ownerCheck.fingerprint
      }).catch(() => {})
    }

    // Detect Region from Cloudflare / Vercel / proxy headers
    const cfCountry =
      getRequestHeader(event, 'x-vercel-ip-country') ||
      getRequestHeader(event, 'cf-ipcountry') ||
      getRequestHeader(event, 'x-country-code') ||
      getRequestHeader(event, 'x-country')
    const rawCity =
      getRequestHeader(event, 'x-vercel-ip-city') ||
      getRequestHeader(event, 'cf-ipcity') ||
      getRequestHeader(event, 'x-geo-city')
    const cfCity = rawCity ? decodeURIComponent(rawCity) : ''

    const clientIp = ownerCheck.ip
    let region = 'ایران'
    if (clientIp === '127.0.0.1' || clientIp === '::1' || clientIp.startsWith('192.168.') || clientIp.startsWith('10.')) {
      region = 'شبکه داخلی (Local)'
    } else if (cfCity && cfCountry) {
      const cityFa = cfCity === 'Tehran' ? 'تهران' : cfCity === 'Isfahan' ? 'اصفهان' : cfCity === 'Shiraz' ? 'شیراز' : cfCity === 'Mashhad' ? 'مشهد' : cfCity
      region = `${cityFa} (${cfCountry})`
    } else if (cfCountry) {
      region = cfCountry === 'IR' ? 'ایران (IR)' : cfCountry
    }

    const headerReferer = getRequestHeader(event, 'referer') || null
    const storedRecords: StoredAnalyticsEvent[] = []

    for (const item of rawEvents) {
      if (!item || !item.event_name) continue
      const evVisitorId = (item as any).visitor_id || ownerCheck.visitorId || null
      const evFingerprint = (item as any).fingerprint || ownerCheck.fingerprint || null
      const isAdminEvent = Boolean(ownerCheck.isOwner || (item as any).is_admin || (item as any).is_excluded)

      storedRecords.push({
        id: randomUUID(),
        event_name: String(item.event_name),
        session_id: String(item.session_id || 'anonymous'),
        visitor_id: evVisitorId,
        timestamp: item.timestamp || new Date().toISOString(),
        url: item.url || '/',
        referrer: item.referrer !== undefined ? item.referrer : headerReferer,
        ip_hash: ownerCheck.ipHash,
        ip: clientIp,
        region,
        user_agent: userAgent,
        fingerprint: evFingerprint,
        is_admin: isAdminEvent,
        is_excluded: isAdminEvent,
        properties: item.properties || {}
      })
    }

    if (storedRecords.length > 0) {
      enqueueEvents(storedRecords)
      await Promise.all([
        flushBuffer().catch(() => 0),
        syncEventsToPocketBase(storedRecords).catch(() => {})
      ])
    }

    return { ok: true, count: storedRecords.length, owner: ownerCheck.isOwner }
  } catch (err: any) {
    console.error('[Telemetry:Ingest] Ingestion error:', err)
    return { ok: false, error: err?.message || 'Internal error' }
  }
})
