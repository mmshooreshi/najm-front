// server/utils/telemetryRemote.ts
import type { StoredAnalyticsEvent } from '~/types/telemetry'
import { insertBatch } from './telemetryDb'

const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'
const PB_SUPERUSER_TOKEN =
  process.env.PB_SUPERUSER_TOKEN ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'
const TELEMETRY_SLUG = 'telemetry-events'
const MAX_REMOTE_EVENTS = 2500

let lastHydrateAt = 0

async function fetchRemoteRecord(): Promise<{ id: string | null; events: StoredAnalyticsEvent[]; duplicates: string[] }> {
  try {
    const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      query: { filter: `slug="${TELEMETRY_SLUG}"`, perPage: 10 },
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

export async function syncEventsToPocketBase(newEvents: StoredAnalyticsEvent[]): Promise<void> {
  if (!newEvents || newEvents.length === 0) return
  try {
    const { id, events: existing, duplicates } = await fetchRemoteRecord()
    const byId = new Map<string, StoredAnalyticsEvent>()
    for (const ev of existing) {
      if (ev?.id) byId.set(ev.id, ev)
    }
    for (const ev of newEvents) {
      if (ev?.id) byId.set(ev.id, ev)
    }

    const merged = Array.from(byId.values())
      .sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')))
      .slice(0, MAX_REMOTE_EVENTS)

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
        body: { slug: TELEMETRY_SLUG, title: 'Telemetry Events Store', uiData: payload },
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

export async function hydrateEventsFromPocketBase(force = false): Promise<number> {
  const now = Date.now()
  if (!force && now - lastHydrateAt < 3000) {
    return 0
  }
  lastHydrateAt = now
  try {
    const { events } = await fetchRemoteRecord()
    if (events.length > 0) {
      insertBatch(events)
      return events.length
    }
  } catch {}
  return 0
}
