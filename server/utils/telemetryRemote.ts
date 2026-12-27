// server/utils/telemetryRemote.ts
import type { StoredAnalyticsEvent } from '~/types/telemetry'
import { insertBatch } from './telemetryDb'

const PB_SERVER_URL = (process.env.PB_URL || 'http://188.212.98.234:8090').replace(/\/+$/, '')
const PB_SUPERUSER_TOKEN =
  process.env.PB_SUPERUSER_TOKEN ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'

const COLLECTION_NAME = 'telemetry_events'
const LEGACY_SLUG = 'telemetry-events'

let collectionStatus: 'unknown' | 'collection' | 'legacy' = 'unknown'
let ensurePromise: Promise<'collection' | 'legacy'> | null = null
let inflightHydratePromise: Promise<number> | null = null
let lastHydrateAt = 0
let lastSyncAt = 0
let legacyMigrated = false
let pendingRetryQueue: StoredAnalyticsEvent[] = []
const MAX_RETRY_QUEUE = 1000

export function getTelemetrySyncHealth() {
  return {
    mode: collectionStatus,
    pendingRetryCount: pendingRetryQueue.length,
    lastHydrateAt,
    lastSyncAt
  }
}

function recordToEvent(r: any): StoredAnalyticsEvent | null {
  if (!r || !r.event_name) return null
  let props = r.properties
  if (typeof props === 'string') {
    try { props = JSON.parse(props) } catch { props = {} }
  }
  return {
    id: String(r.event_id || r.id),
    event_name: String(r.event_name),
    session_id: String(r.session_id || 'anonymous'),
    visitor_id: r.visitor_id ? String(r.visitor_id) : null,
    timestamp: String(r.timestamp || r.created || new Date().toISOString()),
    url: String(r.url || '/'),
    referrer: r.referrer ? String(r.referrer) : null,
    ip_hash: String(r.ip_hash || ''),
    ip: r.ip ? String(r.ip) : null,
    region: r.region ? String(r.region) : null,
    user_agent: r.user_agent ? String(r.user_agent) : null,
    fingerprint: r.fingerprint ? String(r.fingerprint) : null,
    is_admin: Boolean(r.is_admin),
    is_excluded: Boolean(r.is_excluded),
    properties: props && typeof props === 'object' ? props : {}
  }
}

async function ensureTelemetryCollection(): Promise<'collection' | 'legacy'> {
  if (collectionStatus !== 'unknown') return collectionStatus
  if (ensurePromise) return ensurePromise

  ensurePromise = (async () => {
    try {
      // 1. Check if collection already exists
      const checkRes = await fetch(`${PB_SERVER_URL}/api/collections/${COLLECTION_NAME}`, {
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        signal: AbortSignal.timeout(3500)
      }).catch(() => null)

      if (checkRes?.ok) {
        collectionStatus = 'collection'
        return 'collection'
      }

      if (checkRes && checkRes.status === 404) {
        // 2. Try creating collection using PocketBase v0.23+ fields schema
        const v23Body = {
          name: COLLECTION_NAME,
          type: 'base',
          listRule: null,
          viewRule: null,
          createRule: null,
          updateRule: null,
          deleteRule: null,
          fields: [
            { name: 'event_id', type: 'text', required: true },
            { name: 'event_name', type: 'text', required: true },
            { name: 'session_id', type: 'text', required: true },
            { name: 'visitor_id', type: 'text' },
            { name: 'timestamp', type: 'text', required: true },
            { name: 'url', type: 'text', required: true },
            { name: 'referrer', type: 'text' },
            { name: 'ip_hash', type: 'text' },
            { name: 'ip', type: 'text' },
            { name: 'region', type: 'text' },
            { name: 'user_agent', type: 'text' },
            { name: 'fingerprint', type: 'text' },
            { name: 'is_admin', type: 'bool' },
            { name: 'is_excluded', type: 'bool' },
            { name: 'properties', type: 'json' }
          ],
          indexes: [
            `CREATE UNIQUE INDEX idx_te_eid ON ${COLLECTION_NAME} (event_id)`,
            `CREATE INDEX idx_te_ts ON ${COLLECTION_NAME} (timestamp)`,
            `CREATE INDEX idx_te_sid ON ${COLLECTION_NAME} (session_id)`,
            `CREATE INDEX idx_te_vid ON ${COLLECTION_NAME} (visitor_id)`
          ]
        }

        let createRes = await fetch(`${PB_SERVER_URL}/api/collections`, {
          method: 'POST',
          headers: { Authorization: PB_SUPERUSER_TOKEN, 'Content-Type': 'application/json' },
          body: JSON.stringify(v23Body),
          signal: AbortSignal.timeout(4500)
        }).catch(() => null)

        if (createRes && !createRes.ok) {
          // 3. Fallback for PocketBase v0.22 schema format
          const v22Body = {
            name: COLLECTION_NAME,
            type: 'base',
            schema: [
              { name: 'event_id', type: 'text', required: true },
              { name: 'event_name', type: 'text', required: true },
              { name: 'session_id', type: 'text', required: true },
              { name: 'visitor_id', type: 'text' },
              { name: 'timestamp', type: 'text', required: true },
              { name: 'url', type: 'text', required: true },
              { name: 'referrer', type: 'text' },
              { name: 'ip_hash', type: 'text' },
              { name: 'ip', type: 'text' },
              { name: 'region', type: 'text' },
              { name: 'user_agent', type: 'text' },
              { name: 'fingerprint', type: 'text' },
              { name: 'is_admin', type: 'bool' },
              { name: 'is_excluded', type: 'bool' },
              { name: 'properties', type: 'json' }
            ]
          }
          createRes = await fetch(`${PB_SERVER_URL}/api/collections`, {
            method: 'POST',
            headers: { Authorization: PB_SUPERUSER_TOKEN, 'Content-Type': 'application/json' },
            body: JSON.stringify(v22Body),
            signal: AbortSignal.timeout(4500)
          }).catch(() => null)
        }

        if (createRes?.ok) {
          collectionStatus = 'collection'
          void migrateLegacyBlobToCollection().catch(() => {})
          return 'collection'
        }
        // Only fall back to legacy when collection creation explicitly returned an error response
        collectionStatus = 'legacy'
        return 'legacy'
      }
    } catch {}

    // Keep 'unknown' on transient timeouts so subsequent requests can retry collection mode
    return 'legacy'
  })().finally(() => {
    ensurePromise = null
  })

  return ensurePromise
}

async function fetchLegacyBlob(): Promise<{ id: string | null; events: StoredAnalyticsEvent[]; duplicates: string[] }> {
  try {
    const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      query: { filter: `slug="${LEGACY_SLUG}"`, perPage: 10 },
      timeout: 4500
    }).catch(() => null)

    const items = Array.isArray(res?.items) ? res.items : []
    if (items.length === 0) return { id: null, events: [], duplicates: [] }

    const primary = items[0]
    const duplicates = items.slice(1).map((i: any) => i.id).filter(Boolean)
    let uiData = primary.uiData
    if (typeof uiData === 'string') {
      try { uiData = JSON.parse(uiData) } catch {}
    }
    const events = Array.isArray(uiData?.events) ? uiData.events : []
    return { id: primary.id, events, duplicates }
  } catch {
    return { id: null, events: [], duplicates: [] }
  }
}

async function migrateLegacyBlobToCollection(): Promise<void> {
  if (legacyMigrated) return
  legacyMigrated = true
  const { events } = await fetchLegacyBlob()
  if (events.length > 0) {
    // Migrate up to 400 most recent legacy events cleanly
    const slice = events.slice(0, 400)
    await pushDirectRecords(slice)
  }
}

async function pushDirectRecords(events: StoredAnalyticsEvent[]): Promise<StoredAnalyticsEvent[]> {
  const failed: StoredAnalyticsEvent[] = []
  const chunkSize = 10
  for (let i = 0; i < events.length; i += chunkSize) {
    const chunk = events.slice(i, i + chunkSize)
    const results = await Promise.all(
      chunk.map(async (ev) => {
        try {
          await $fetch(`${PB_SERVER_URL}/api/collections/${COLLECTION_NAME}/records`, {
            method: 'POST',
            headers: { Authorization: PB_SUPERUSER_TOKEN, 'Content-Type': 'application/json' },
            body: {
              event_id: ev.id,
              event_name: ev.event_name,
              session_id: ev.session_id || 'anonymous',
              visitor_id: ev.visitor_id || '',
              timestamp: ev.timestamp,
              url: ev.url || '/',
              referrer: ev.referrer || '',
              ip_hash: ev.ip_hash || '',
              ip: ev.ip || '',
              region: ev.region || '',
              user_agent: ev.user_agent || '',
              fingerprint: ev.fingerprint || '',
              is_admin: Boolean(ev.is_admin),
              is_excluded: Boolean(ev.is_excluded),
              properties: ev.properties || {}
            },
            timeout: 4500
          })
          return null
        } catch {
          return ev
        }
      })
    )
    for (const r of results) {
      if (r) failed.push(r)
    }
  }
  return failed
}

async function flushRetryQueue(): Promise<void> {
  if (pendingRetryQueue.length === 0) return
  const batch = pendingRetryQueue.splice(0, 100)
  const stillFailed = await pushDirectRecords(batch)
  if (stillFailed.length > 0) {
    pendingRetryQueue = stillFailed.concat(pendingRetryQueue).slice(0, MAX_RETRY_QUEUE)
  } else {
    lastSyncAt = Date.now()
  }
}

/**
 * Append new events atomically to PocketBase (zero read-modify-write collisions).
 * Retries transient failures via an in-memory retry queue so events are not lost.
 */
export async function syncEventsToPocketBase(newEvents: StoredAnalyticsEvent[]): Promise<void> {
  if ((!newEvents || newEvents.length === 0) && pendingRetryQueue.length === 0) return
  lastHydrateAt = 0 // Invalidate read cooldown immediately

  try {
    const mode = await ensureTelemetryCollection()
    if (mode === 'collection') {
      await flushRetryQueue()
      if (newEvents && newEvents.length > 0) {
        const failed = await pushDirectRecords(newEvents)
        if (failed.length > 0) {
          pendingRetryQueue = pendingRetryQueue.concat(failed).slice(0, MAX_RETRY_QUEUE)
        } else {
          lastSyncAt = Date.now()
        }
      }
      return
    }

    // Legacy fallback if collection creation is unavailable
    const { id, events: existing, duplicates } = await fetchLegacyBlob()
    const byId = new Map<string, StoredAnalyticsEvent>()
    for (const ev of existing) {
      if (ev?.id) byId.set(ev.id, ev)
    }
    for (const ev of newEvents) {
      if (ev?.id) byId.set(ev.id, ev)
    }

    const merged = Array.from(byId.values())
      .sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')))
      .slice(0, 2500)

    const payload = { events: merged, updatedAt: new Date().toISOString() }
    if (id) {
      await $fetch(`${PB_SERVER_URL}/api/collections/pages/records/${id}`, {
        method: 'PATCH',
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        body: { uiData: payload, title: 'Telemetry Events Store' },
        timeout: 4500
      })
    } else {
      await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
        method: 'POST',
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        body: { slug: LEGACY_SLUG, title: 'Telemetry Events Store', uiData: payload },
        timeout: 4500
      })
    }
    for (const dupId of duplicates) {
      await $fetch(`${PB_SERVER_URL}/api/collections/pages/records/${dupId}`, {
        method: 'DELETE',
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        timeout: 2500
      }).catch(() => {})
    }
  } catch (err) {
    console.warn('[TelemetryRemote] Failed to sync events to PocketBase:', err)
  }
}

/**
 * Hydrate local SQLite cache from PocketBase so every Vercel serverless lambda
 * sees the exact same complete dataset without fluctuating counts.
 */
export async function hydrateEventsFromPocketBase(force = false, maxPages = 6): Promise<number> {
  // Share a single in-flight promise so concurrent dashboard requests (traffic + sessions + live)
  // never skip hydration while another request is still fetching from PocketBase.
  if (inflightHydratePromise) {
    return inflightHydratePromise
  }

  const now = Date.now()
  if (!force && now - lastHydrateAt < 2500) {
    return 0
  }

  inflightHydratePromise = (async () => {
    try {
      if (pendingRetryQueue.length > 0) {
        void flushRetryQueue().catch(() => {})
      }

      // Fast-path: query telemetry_events collection directly without an extra schema pre-flight RTT
      const collected: StoredAnalyticsEvent[] = []
      let collectionReachable = collectionStatus === 'collection'

      if (collectionStatus !== 'legacy') {
        const firstRes: any = await $fetch(`${PB_SERVER_URL}/api/collections/${COLLECTION_NAME}/records`, {
          headers: { Authorization: PB_SUPERUSER_TOKEN },
          query: { page: 1, perPage: 500, sort: '-timestamp' },
          timeout: 3500
        }).catch(() => null)

        if (firstRes && Array.isArray(firstRes?.items)) {
          collectionReachable = true
          collectionStatus = 'collection'
          for (const r of firstRes.items) {
            const ev = recordToEvent(r)
            if (ev) collected.push(ev)
          }
          const totalPages = Math.min(maxPages, Math.max(1, Number(firstRes.totalPages || 1)))
          if (firstRes.items.length >= 500 && totalPages > 1) {
            const pagePromises: Promise<any>[] = []
            for (let page = 2; page <= totalPages; page++) {
              pagePromises.push(
                $fetch(`${PB_SERVER_URL}/api/collections/${COLLECTION_NAME}/records`, {
                  headers: { Authorization: PB_SUPERUSER_TOKEN },
                  query: { page, perPage: 500, sort: '-timestamp' },
                  timeout: 3500
                }).catch(() => null)
              )
            }
            const restPages = await Promise.all(pagePromises)
            for (const res of restPages) {
              if (!res || !Array.isArray(res?.items)) continue
              for (const r of res.items) {
                const ev = recordToEvent(r)
                if (ev) collected.push(ev)
              }
            }
          }
        }
      }

      if (collected.length > 0) {
        insertBatch(collected)
        lastHydrateAt = Date.now()
        return collected.length
      }

      if (!collectionReachable) {
        const mode = await ensureTelemetryCollection()
        if (mode === 'collection') {
          const retryRes: any = await $fetch(`${PB_SERVER_URL}/api/collections/${COLLECTION_NAME}/records`, {
            headers: { Authorization: PB_SUPERUSER_TOKEN },
            query: { page: 1, perPage: 500, sort: '-timestamp' },
            timeout: 3500
          }).catch(() => null)
          if (Array.isArray(retryRes?.items) && retryRes.items.length > 0) {
            const extra = retryRes.items.map(recordToEvent).filter(Boolean) as StoredAnalyticsEvent[]
            insertBatch(extra)
            lastHydrateAt = Date.now()
            return extra.length
          }
        }
      }

      const { events: legacy } = await fetchLegacyBlob()
      if (legacy.length > 0) {
        insertBatch(legacy)
        lastHydrateAt = Date.now()
        return legacy.length
      }

      return 0
    } catch {
      return 0
    } finally {
      inflightHydratePromise = null
    }
  })()

  return inflightHydratePromise
}
