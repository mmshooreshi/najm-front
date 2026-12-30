// server/utils/offlineConversions.ts
// PII-free store for manually logged offline conversions (phone calls, WhatsApp, walk-ins)
import { getRemoteContent, syncContentToPocketBase } from './contentStore'

export interface OfflineConversionEntry {
  id: string
  channel: 'phone_call' | 'whatsapp' | 'in_person' | 'other'
  source: 'google' | 'chatgpt' | 'social' | 'direct' | 'referral' | 'unknown'
  count: number
  timestamp: string
  note?: string
}

const SLUG = '__offline_conversions__'
let memoryCache: { items: OfflineConversionEntry[]; expiresAt: number } | null = null

export async function getOfflineConversions(force = false): Promise<OfflineConversionEntry[]> {
  if (!force && memoryCache && Date.now() < memoryCache.expiresAt) {
    return memoryCache.items
  }
  try {
    const remote = await getRemoteContent(SLUG, { force })
    const raw = (remote?.data as any)?.items
    const items = Array.isArray(raw) ? raw : []
    memoryCache = { items, expiresAt: Date.now() + 30_000 }
    return items
  } catch {
    return memoryCache?.items || []
  }
}

export async function addOfflineConversion(entry: Omit<OfflineConversionEntry, 'id'>): Promise<OfflineConversionEntry> {
  const existing = await getOfflineConversions(true)
  const record: OfflineConversionEntry = {
    id: `oc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    channel: entry.channel || 'phone_call',
    source: entry.source || 'unknown',
    count: Math.max(1, Math.min(50, Math.round(Number(entry.count) || 1))),
    timestamp: entry.timestamp || new Date().toISOString(),
    note: String(entry.note || '').trim().slice(0, 120)
  }
  const updated = [record, ...existing].slice(0, 1000)
  await syncContentToPocketBase(SLUG, { items: updated })
  memoryCache = { items: updated, expiresAt: Date.now() + 30_000 }
  return record
}
