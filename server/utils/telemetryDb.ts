// server/utils/telemetryDb.ts
import fs from 'node:fs'
import path from 'node:path'
import { randomUUID, createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import type {
  StoredAnalyticsEvent,
  ElementMetricSummary,
  SessionSummary,
  TrafficStatsOverview,
  UniqueVisitorSummary,
  UniqueVisitorDetail,
  UniqueVisitorPageSummary,
  UniqueVisitorClickTarget,
  UniqueVisitorTimelineItem,
  LiveRealTimeStats,
  TimeRangeQuickStat
} from '~/types/telemetry'
import { getOwnerRegistryCached, isBotUserAgent, isOwnerActor } from './telemetryOwner'

const req = typeof require === 'function' ? require : createRequire(import.meta.url)

const DATA_DIR = process.env.VERCEL
  ? path.resolve('/tmp', '.data')
  : path.resolve(process.cwd(), '.data')
const DB_PATH = path.join(DATA_DIR, 'analytics.db')
const JSON_FALLBACK_PATH = path.join(DATA_DIR, 'analytics_events.json')
const EXCLUDED_FP_PATH = path.join(DATA_DIR, 'excluded_fingerprints.json')

let sqliteDb: any = null
let useFallbackJson = false
let fallbackMemoryEvents: StoredAnalyticsEvent[] = []

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true })
    }
  } catch {}
}

export function getExcludedFingerprints(): string[] {
  try {
    ensureDataDir()
    if (fs.existsSync(EXCLUDED_FP_PATH)) {
      const data = JSON.parse(fs.readFileSync(EXCLUDED_FP_PATH, 'utf-8'))
      if (Array.isArray(data)) return data
    }
  } catch {}
  return []
}

export function addExcludedFingerprint(fp: string): void {
  if (!fp) return
  try {
    ensureDataDir()
    const list = getExcludedFingerprints()
    if (!list.includes(fp)) {
      list.push(fp)
      fs.writeFileSync(EXCLUDED_FP_PATH, JSON.stringify(list, null, 2), 'utf-8')
    }
  } catch {}
}

export function removeExcludedFingerprint(fp: string): void {
  if (!fp) return
  try {
    ensureDataDir()
    const list = getExcludedFingerprints().filter((f) => f !== fp)
    fs.writeFileSync(EXCLUDED_FP_PATH, JSON.stringify(list, null, 2), 'utf-8')
  } catch {}
}

function initDb() {
  if (sqliteDb || useFallbackJson) return

  ensureDataDir()

  try {
    // Attempt native node:sqlite (Node 22+)
    const { DatabaseSync } = req('node:sqlite')
    const db = new DatabaseSync(DB_PATH)

    // Performance optimizations: WAL mode for fast concurrent append-only writes
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;

      CREATE TABLE IF NOT EXISTS analytics_events (
        id TEXT PRIMARY KEY,
        event_name TEXT NOT NULL,
        session_id TEXT NOT NULL,
        visitor_id TEXT,
        timestamp TEXT NOT NULL,
        url TEXT NOT NULL,
        referrer TEXT,
        ip_hash TEXT NOT NULL,
        user_agent TEXT,
        fingerprint TEXT,
        is_admin INTEGER DEFAULT 0,
        is_excluded INTEGER DEFAULT 0,
        ip TEXT,
        region TEXT,
        properties TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_analytics_events_name ON analytics_events(event_name);
      CREATE INDEX IF NOT EXISTS idx_analytics_events_session ON analytics_events(session_id);
      CREATE INDEX IF NOT EXISTS idx_analytics_events_timestamp ON analytics_events(timestamp DESC);
      CREATE INDEX IF NOT EXISTS idx_analytics_events_url ON analytics_events(url);
    `)

    // Safe migrations: add columns if table already existed without them
    try { db.exec(`ALTER TABLE analytics_events ADD COLUMN fingerprint TEXT;`) } catch {}
    try { db.exec(`ALTER TABLE analytics_events ADD COLUMN is_excluded INTEGER DEFAULT 0;`) } catch {}
    try { db.exec(`ALTER TABLE analytics_events ADD COLUMN ip TEXT;`) } catch {}
    try { db.exec(`ALTER TABLE analytics_events ADD COLUMN region TEXT;`) } catch {}
    try { db.exec(`ALTER TABLE analytics_events ADD COLUMN visitor_id TEXT;`) } catch {}
    try { db.exec(`ALTER TABLE analytics_events ADD COLUMN is_admin INTEGER DEFAULT 0;`) } catch {}
    try { db.exec(`CREATE INDEX IF NOT EXISTS idx_analytics_events_visitor ON analytics_events(visitor_id);`) } catch {}

    sqliteDb = db
  } catch (err) {
    console.warn('[TelemetryDb] Native node:sqlite unavailable, falling back to local JSON append store:', err)
    useFallbackJson = true
    loadFallbackJson()
  }
}

function loadFallbackJson() {
  try {
    ensureDataDir()
    if (fs.existsSync(JSON_FALLBACK_PATH)) {
      const raw = fs.readFileSync(JSON_FALLBACK_PATH, 'utf-8')
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        fallbackMemoryEvents = parsed
      }
    }
  } catch {
    fallbackMemoryEvents = []
  }
}

function saveFallbackJson() {
  try {
    ensureDataDir()
    fs.writeFileSync(JSON_FALLBACK_PATH, JSON.stringify(fallbackMemoryEvents, null, 2), 'utf-8')
  } catch {}
}

function rowToEvent(r: any): StoredAnalyticsEvent {
  let props: Record<string, any> = {}
  if (typeof r.properties === 'string') {
    try { props = JSON.parse(r.properties || '{}') } catch { props = {} }
  } else if (r.properties && typeof r.properties === 'object') {
    props = r.properties
  }
  return {
    id: r.id,
    event_name: r.event_name,
    session_id: r.session_id,
    visitor_id: r.visitor_id || null,
    timestamp: r.timestamp,
    url: r.url,
    referrer: r.referrer,
    ip_hash: r.ip_hash,
    user_agent: r.user_agent,
    fingerprint: r.fingerprint || null,
    is_admin: Boolean(r.is_admin),
    is_excluded: Boolean(r.is_excluded),
    ip: r.ip || null,
    region: r.region || null,
    properties: props
  }
}

const DATACENTER_BOT_CITIES = /\b(centreville|ashburn|boardman|council bluffs|maidstone|hillsboro|boydton|north charleston|falkenstein|nuremberg|frankfurt|helsinki|dublin|singapore|jakarta|new york|amsterdam)\b/i

/**
 * Detect stealth rotating-proxy headless browser farms:
 * A single container fingerprint spawning >= 3 distinct visitor_ids across >= 3 distinct IPs
 * is a scraper/bot farm (a real human device never rotates 3+ IPs with 3+ fresh incognito visitor IDs).
 */
function detectBotFarmDetails(events: StoredAnalyticsEvent[]): Map<string, { distinctVids: number; distinctIps: number; regions: string[] }> {
  const fpStats = new Map<string, { vids: Set<string>; ips: Set<string>; regions: Set<string> }>()
  for (const ev of events) {
    const fp = ev.fingerprint
    if (!fp) continue
    let st = fpStats.get(fp)
    if (!st) {
      st = { vids: new Set(), ips: new Set(), regions: new Set() }
      fpStats.set(fp, st)
    }
    if (ev.visitor_id) st.vids.add(ev.visitor_id)
    if (ev.ip_hash) st.ips.add(ev.ip_hash)
    if (ev.region) st.regions.add(ev.region)
  }

  const botDetails = new Map<string, { distinctVids: number; distinctIps: number; regions: string[] }>()
  for (const [fp, st] of fpStats.entries()) {
    if (st.vids.size >= 3 && st.ips.size >= 3) {
      botDetails.set(fp, {
        distinctVids: st.vids.size,
        distinctIps: st.ips.size,
        regions: Array.from(st.regions).slice(0, 12)
      })
    }
  }
  return botDetails
}

function detectBotFarmFingerprints(events: StoredAnalyticsEvent[]): Set<string> {
  return new Set(detectBotFarmDetails(events).keys())
}

function isAutomatedDatacenterHit(ev: StoredAnalyticsEvent): boolean {
  const ua = (ev.user_agent || '').toLowerCase()
  const cleanUrl = (ev.url || '').split('?')[0].toLowerCase()
  if (cleanUrl === '/buffer-test' || /^\/(wp-login|wp-admin|xmlrpc\.php|\.env)/.test(cleanUrl)) {
    return true
  }
  if (ua.includes('x11; linux') && !ua.includes('android') && DATACENTER_BOT_CITIES.test(ev.region || '')) {
    return true
  }
  return false
}

function shouldKeepEvent(
  ev: StoredAnalyticsEvent,
  opts: {
    excludeAdmin?: boolean
    includeExcluded?: boolean
    includeBots?: boolean
    onlyAdmin?: boolean
    ownerReg?: ReturnType<typeof getOwnerRegistryCached>
    localExcludedFps?: Set<string>
    botFarmFps?: Set<string>
  }
): boolean {
  if (!opts.includeBots) {
    if (isBotUserAgent(ev.user_agent)) return false
    if (isAutomatedDatacenterHit(ev)) return false
    if (ev.fingerprint && opts.botFarmFps?.has(ev.fingerprint)) return false
  }
  const reg = opts.ownerReg || getOwnerRegistryCached()
  const isOwner =
    isOwnerActor(reg, {
      visitorId: ev.visitor_id,
      fingerprint: ev.fingerprint,
      ipHash: ev.ip_hash,
      isAdmin: ev.is_admin,
      isExcluded: ev.is_excluded
    }) || Boolean(ev.fingerprint && opts.localExcludedFps?.has(ev.fingerprint))

  if (opts.onlyAdmin) {
    return isOwner || Boolean(ev.is_admin) || Boolean(ev.is_excluded) || isAdminUrl(ev.url)
  }
  if (opts.excludeAdmin !== false) {
    if (isAdminUrl(ev.url)) return false
    if (ev.referrer && /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(ev.referrer.trim())) return false
  }
  if (!opts.includeExcluded && (isOwner || ev.is_admin || ev.is_excluded)) {
    return false
  }
  return true
}

export function getLatestEventTimestamp(): string | null {
  initDb()
  if (sqliteDb) {
    try {
      const row = sqliteDb.prepare('SELECT MAX(timestamp) as max_ts FROM analytics_events').get()
      return row?.max_ts ? String(row.max_ts) : null
    } catch {}
  }
  if (fallbackMemoryEvents.length === 0) return null
  let maxTs = ''
  for (const e of fallbackMemoryEvents) {
    if (e.timestamp && e.timestamp > maxTs) maxTs = e.timestamp
  }
  return maxTs || null
}

export function getStoredEventCount(): number {
  initDb()
  if (sqliteDb) {
    try {
      const row = sqliteDb.prepare('SELECT COUNT(*) as cnt FROM analytics_events').get()
      return Number(row?.cnt || 0)
    } catch {}
  }
  return fallbackMemoryEvents.length
}

function isRealConversionEvent(ev: StoredAnalyticsEvent): boolean {
  if (
    ev.event_name === 'sales_handoff' ||
    ev.event_name === 'volume_inquired' ||
    ev.event_name === 'consultation_submit' ||
    ev.event_name === 'lead_submitted' ||
    ev.event_name === 'dieline_download'
  ) {
    return true
  }
  if (ev.event_name === 'text_copy') {
    const kind = String(ev.properties?.kind || '')
    return kind === 'phone' || kind === 'email'
  }
  return false
}

/**
 * Bulk insert an array of events (idempotent via INSERT OR IGNORE so hydration never crashes SQLite)
 */
export function insertBatch(events: StoredAnalyticsEvent[]): void {
  if (!events || events.length === 0) return

  initDb()

  const excludedFps = new Set(getExcludedFingerprints())
  const ownerReg = getOwnerRegistryCached()

  if (sqliteDb) {
    try {
      sqliteDb.exec('BEGIN TRANSACTION;')
      const insertStmt = sqliteDb.prepare(`
        INSERT OR IGNORE INTO analytics_events (
          id, event_name, session_id, visitor_id, timestamp, url, referrer, ip_hash, user_agent, fingerprint, is_admin, is_excluded, ip, region, properties
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)

      for (const ev of events) {
        if (!ev || !ev.event_name) continue
        if (isBotUserAgent(ev.user_agent)) continue
        const fp = ev.fingerprint || null
        const isAdmin = Boolean(ev.is_admin)
        const isExcluded = Boolean(
          ev.is_excluded ||
          isAdmin ||
          (fp && excludedFps.has(fp)) ||
          isOwnerActor(ownerReg, { visitorId: ev.visitor_id, fingerprint: fp, ipHash: ev.ip_hash })
        )
        insertStmt.run(
          ev.id || randomUUID(),
          ev.event_name,
          ev.session_id || 'anonymous',
          ev.visitor_id || null,
          ev.timestamp,
          ev.url || '/',
          ev.referrer || null,
          ev.ip_hash || '',
          ev.user_agent || null,
          fp,
          isAdmin ? 1 : 0,
          isExcluded ? 1 : 0,
          ev.ip || null,
          ev.region || null,
          typeof ev.properties === 'string' ? ev.properties : JSON.stringify(ev.properties || {})
        )
      }

      sqliteDb.exec('COMMIT;')
      return
    } catch (err) {
      try {
        sqliteDb.exec('ROLLBACK;')
      } catch {}
      console.error('[TelemetryDb] SQLite batch insert error, falling back to JSON:', err)
      useFallbackJson = true
    }
  }

  // Fallback storage (deduplicated by id)
  const existingIds = new Set(fallbackMemoryEvents.map((e) => e.id))
  for (const ev of events) {
    if (!ev || !ev.event_name) continue
    if (isBotUserAgent(ev.user_agent)) continue
    const id = ev.id || randomUUID()
    if (existingIds.has(id)) continue
    existingIds.add(id)
    const fp = ev.fingerprint || null
    const isAdmin = Boolean(ev.is_admin)
    const isExcluded = Boolean(
      ev.is_excluded ||
      isAdmin ||
      (fp && excludedFps.has(fp)) ||
      isOwnerActor(ownerReg, { visitorId: ev.visitor_id, fingerprint: fp, ipHash: ev.ip_hash })
    )
    fallbackMemoryEvents.push({
      ...ev,
      id,
      visitor_id: ev.visitor_id || null,
      fingerprint: fp,
      is_admin: isAdmin,
      is_excluded: isExcluded,
      ip: ev.ip || null,
      region: ev.region || null,
      properties: typeof ev.properties === 'string' ? JSON.parse(ev.properties) : ev.properties
    })
  }

  // Keep last 10,000 events in fallback file
  if (fallbackMemoryEvents.length > 10000) {
    fallbackMemoryEvents = fallbackMemoryEvents.slice(fallbackMemoryEvents.length - 10000)
  }

  saveFallbackJson()
}

/**
 * Get recent raw events for a URL (or all URLs if none specified)
 */
export function getRecentLogs(targetUrl?: string, limit = 30): StoredAnalyticsEvent[] {
  initDb()

  const normalizedTarget = targetUrl ? targetUrl.split('?')[0] : null

  if (sqliteDb) {
    try {
      let rows: any[]
      if (normalizedTarget) {
        const stmt = sqliteDb.prepare(`
          SELECT * FROM analytics_events
          WHERE url = ? OR url LIKE ?
          ORDER BY timestamp DESC
          LIMIT ?
        `)
        rows = stmt.all(normalizedTarget, `${normalizedTarget}%`, limit)
      } else {
        const stmt = sqliteDb.prepare(`
          SELECT * FROM analytics_events
          ORDER BY timestamp DESC
          LIMIT ?
        `)
        rows = stmt.all(limit)
      }

      return rows.map(rowToEvent)
    } catch (err) {
      console.error('[TelemetryDb] Error querying recent logs:', err)
    }
  }

  // Fallback
  let filtered = fallbackMemoryEvents
  if (normalizedTarget) {
    filtered = filtered.filter(e => e.url === normalizedTarget || e.url.startsWith(normalizedTarget))
  }

  return filtered
    .slice()
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit)
}

/**
 * Aggregate interaction counts, dwell, and error indicators by target_id
 */
export function getElementMetrics(targetUrl?: string, options?: { includeExcluded?: boolean; onlyAdmin?: boolean; excludeAdmin?: boolean }): Record<string, ElementMetricSummary> {
  initDb()

  const normalizedTarget = targetUrl ? targetUrl.split('?')[0] : null
  const metrics: Record<string, { taps: number; totalDwell: number; dwellCount: number; hesitations: number; errors: number; lastTime: string }> = {}

  let events: StoredAnalyticsEvent[] = []

  if (sqliteDb) {
    try {
      let rows: any[]
      if (normalizedTarget) {
        const stmt = sqliteDb.prepare(`
          SELECT * FROM analytics_events
          WHERE (url = ? OR url LIKE ?)
            AND event_name IN ('tap_heat', 'hesitation_trigger', 'ui_error')
          ORDER BY timestamp DESC
          LIMIT 1500
        `)
        rows = stmt.all(normalizedTarget, `${normalizedTarget}%`)
      } else {
        const stmt = sqliteDb.prepare(`
          SELECT * FROM analytics_events
          WHERE event_name IN ('tap_heat', 'hesitation_trigger', 'ui_error')
          ORDER BY timestamp DESC
          LIMIT 1500
        `)
        rows = stmt.all()
      }

      events = rows.map(rowToEvent)
    } catch (err) {
      console.error('[TelemetryDb] Error querying element metrics:', err)
      events = fallbackMemoryEvents
    }
  } else {
    events = fallbackMemoryEvents
  }

  const ownerReg = getOwnerRegistryCached()
  const localExcludedFps = new Set(getExcludedFingerprints())
  const botFarmFps = detectBotFarmFingerprints(events)
  events = events.filter((ev) =>
    shouldKeepEvent(ev, {
      excludeAdmin: options?.excludeAdmin ?? true,
      includeExcluded: options?.includeExcluded ?? false,
      onlyAdmin: options?.onlyAdmin ?? false,
      ownerReg,
      localExcludedFps,
      botFarmFps
    })
  )

  for (const ev of events) {
    const props = ev.properties || {}
    const targetId = props.target_id || props.component_id || (props.type === 'ui_error' ? 'window' : null)
    if (!targetId) continue

    if (!metrics[targetId]) {
      metrics[targetId] = {
        taps: 0,
        totalDwell: 0,
        dwellCount: 0,
        hesitations: 0,
        errors: 0,
        lastTime: ev.timestamp
      }
    }

    const m = metrics[targetId]
    if (new Date(ev.timestamp).getTime() > new Date(m.lastTime).getTime()) {
      m.lastTime = ev.timestamp
    }

    if (ev.event_name === 'tap_heat') {
      m.taps++
    } else if (ev.event_name === 'hesitation_trigger') {
      m.hesitations++
      if (props.dwell_ms) {
        m.totalDwell += Number(props.dwell_ms)
        m.dwellCount++
      }
    } else if (ev.event_name === 'ui_error') {
      m.errors++
    }
  }

  const result: Record<string, ElementMetricSummary> = {}
  for (const [targetId, m] of Object.entries(metrics)) {
    result[targetId] = {
      target_id: targetId,
      tap_count: m.taps,
      avg_dwell_ms: m.dwellCount > 0 ? Math.round(m.totalDwell / m.dwellCount) : 0,
      hesitations: m.hesitations,
      errors: m.errors,
      last_interaction: m.lastTime
    }
  }

  return result
}

/**
 * Aggregate 20-bucket scroll density array
 */
export function getScrollDensity(targetUrl?: string): number[] {
  initDb()

  const normalizedTarget = targetUrl ? targetUrl.split('?')[0] : null
  const buckets = new Array(20).fill(0)
  let count = 0

  let events: StoredAnalyticsEvent[] = []

  if (sqliteDb) {
    try {
      let rows: any[]
      if (normalizedTarget) {
        const stmt = sqliteDb.prepare(`
          SELECT properties FROM analytics_events
          WHERE (url = ? OR url LIKE ?) AND event_name = 'scroll_dwell'
          ORDER BY timestamp DESC
          LIMIT 100
        `)
        rows = stmt.all(normalizedTarget, `${normalizedTarget}%`)
        if (rows.length === 0) {
          const fallbackStmt = sqliteDb.prepare(`
            SELECT properties FROM analytics_events
            WHERE event_name = 'scroll_dwell'
            ORDER BY timestamp DESC
            LIMIT 100
          `)
          rows = fallbackStmt.all()
        }
      } else {
        const stmt = sqliteDb.prepare(`
          SELECT properties FROM analytics_events
          WHERE event_name = 'scroll_dwell'
          ORDER BY timestamp DESC
          LIMIT 100
        `)
        rows = stmt.all()
      }

      events = rows.map((r: any) => ({
        properties: typeof r.properties === 'string' ? JSON.parse(r.properties || '{}') : (r.properties || {})
      })) as any
    } catch (err) {
      console.error('[TelemetryDb] Error querying scroll density:', err)
      events = fallbackMemoryEvents
    }
  } else {
    events = fallbackMemoryEvents
  }

  for (const ev of events) {
    const rawBuckets = ev.properties?.buckets
    if (Array.isArray(rawBuckets) && rawBuckets.length === 20) {
      for (let i = 0; i < 20; i++) {
        buckets[i] += Number(rawBuckets[i]) || 0
      }
      count++
    }
  }

  if (count === 0) {
    return new Array(20).fill(0)
  }

  return buckets.map(val => Math.round((val / count) * 10) / 10)
}

function parseDeviceType(ua?: string | null): 'mobile' | 'desktop' | 'tablet' | 'unknown' {
  if (!ua) return 'unknown'
  const lower = ua.toLowerCase()
  if (/ipad|tablet|(android(?!.*mobile))/i.test(lower)) return 'tablet'
  if (/mobile|iphone|ipod|android.*mobile|blackberry|iemobile|opera mini/i.test(lower)) return 'mobile'
  return 'desktop'
}

function classifyTrafficSource(
  referrer?: string | null,
  utmSource?: string | null,
  searchQuery?: string | null,
  attribution?: Record<string, any> | null
): 'chatgpt' | 'ai_assistant' | 'google_organic' | 'google_ads' | 'direct' | 'referral' | 'social' | 'utm' | 'other' {
  if (attribution) {
    if (attribution.gclid || attribution.gbraid || attribution.wbraid || attribution.gad_source || attribution.dclid) return 'google_ads'
    if (attribution.fbclid || attribution.igshid || attribution.ttclid || attribution.twclid || attribution.li_fat_id) return 'social'
    if (attribution.srsltid && !utmSource) return 'google_organic'
    if (!referrer && attribution.landing_referrer) referrer = attribution.landing_referrer
    if (!utmSource && attribution.utm_source) utmSource = attribution.utm_source
  }
  const combined = `${utmSource || ''} ${referrer || ''}`.toLowerCase()
  if (/chatgpt\.com|openai\.com/i.test(combined)) return 'chatgpt'
  if (/perplexity\.ai|claude\.ai|gemini\.google|copilot\.microsoft|you\.com|phind\.com/i.test(combined)) return 'ai_assistant'
  if (utmSource) {
    if (/gads|adwords|cpc|ppc/i.test(utmSource)) return 'google_ads'
    if (/google/i.test(utmSource)) return 'google_organic'
    if (/instagram|t\.me|telegram|bale|whatsapp|linkedin|twitter|x\.com|eitaa|rubika/i.test(utmSource)) return 'social'
    return 'utm'
  }
  if (!referrer || referrer === 'direct') return 'direct'
  const lower = referrer.toLowerCase()
  if (searchQuery || /google\.|bing\.|duckduckgo\.|yahoo\.|yandex\./i.test(lower)) return 'google_organic'
  if (/instagram|t\.co|t\.me|twitter|x\.com|bale|telegram|whatsapp|wa\.me|linkedin|facebook|eitaa|rubika/i.test(lower)) return 'social'
  if (/torob|emalls|divar|sheypoor/i.test(lower)) return 'referral'
  return 'referral'
}

/**
 * Attention accumulator for cumulative page_dwell events (client emits running totals per pv_id).
 * Returns the dwell delta (visible seconds) contributed by this event, so callers can sum safely.
 */
type AttentionAcc = {
  perPv: Map<string, { d: number; a: number; i: number; w: number; s: number; u: number }>
  totals: { visible_sec: number; active_sec: number; idle_sec: number; away_sec: number; tab_switches: number; unfocused_sec: number }
  hasData: boolean
}
function createAttentionAcc(): AttentionAcc {
  return {
    perPv: new Map(),
    totals: { visible_sec: 0, active_sec: 0, idle_sec: 0, away_sec: 0, tab_switches: 0, unfocused_sec: 0 },
    hasData: false
  }
}
function accumulateAttention(acc: AttentionAcc, ev: StoredAnalyticsEvent): number | null {
  const p = ev.properties || {}
  if (ev.event_name !== 'page_dwell' || !p.pv_id) return null
  const key = `${ev.session_id}:${p.pv_id}`
  const prev = acc.perPv.get(key) || { d: 0, a: 0, i: 0, w: 0, s: 0, u: 0 }
  const n = (v: any) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.min(7200, Number(v)) : 0)
  const cur = { d: n(p.dwell_sec), a: n(p.active_sec), i: n(p.idle_sec), w: n(p.away_sec), s: n(p.tab_switches), u: n(p.unfocused_sec) }
  const next = {
    d: Math.max(prev.d, cur.d), a: Math.max(prev.a, cur.a), i: Math.max(prev.i, cur.i),
    w: Math.max(prev.w, cur.w), s: Math.max(prev.s, cur.s), u: Math.max(prev.u, cur.u)
  }
  const t = acc.totals
  t.visible_sec += next.d - prev.d
  t.active_sec += next.a - prev.a
  t.idle_sec += next.i - prev.i
  t.away_sec += next.w - prev.w
  t.tab_switches += next.s - prev.s
  t.unfocused_sec += next.u - prev.u
  acc.perPv.set(key, next)
  acc.hasData = true
  return next.d - prev.d
}

export function isAdminUrl(url?: string | null): boolean {
  if (!url) return false
  const clean = url.split('?')[0].toLowerCase()
  return (
    clean.startsWith('/dash') ||
    clean.startsWith('/admin') ||
    clean.startsWith('/api') ||
    clean.startsWith('/__') ||
    clean === '/admin-login' ||
    clean === '/login'
  )
}

export interface TelemetryQueryOptions {
  limit?: number
  includeExcluded?: boolean
  includeBots?: boolean
  excludeAdmin?: boolean
  onlyAdmin?: boolean
  excludeFingerprints?: string[]
  excludePages?: string[]
  filterUtm?: string
  timeRange?: '1h' | '2h' | '3h' | '4h' | '5h' | '6h' | '12h' | '24h' | '48h' | '7d' | '30d' | '90d' | 'all' | (string & {})
  since?: string
  until?: string
  _preloadedEvents?: StoredAnalyticsEvent[]
}

function getTimeRangeCutoff(timeRange?: string, since?: string): string | null {
  if (since) {
    try {
      return new Date(since).toISOString()
    } catch {}
  }
  if (!timeRange || timeRange === 'all') return null
  const now = Date.now()
  const norm = String(timeRange).trim().toLowerCase()
  const mMatch = norm.match(/^(\d+(?:\.\d+)?)m$/)
  if (mMatch) {
    const mins = Math.max(1, Math.min(43200, Number(mMatch[1])))
    return new Date(now - mins * 60 * 1000).toISOString()
  }
  const hMatch = norm.match(/^(\d+(?:\.\d+)?)h$/)
  if (hMatch) {
    const hrs = Math.max(0.25, Math.min(8760, Number(hMatch[1])))
    return new Date(now - hrs * 3600 * 1000).toISOString()
  }
  const dMatch = norm.match(/^(\d+(?:\.\d+)?)d$/)
  if (dMatch) {
    const days = Math.max(1, Math.min(3650, Number(dMatch[1])))
    return new Date(now - days * 86400 * 1000).toISOString()
  }
  switch (norm) {
    case '1h':
      return new Date(now - 1 * 3600 * 1000).toISOString()
    case '2h':
      return new Date(now - 2 * 3600 * 1000).toISOString()
    case '4h':
      return new Date(now - 4 * 3600 * 1000).toISOString()
    case '24h':
      return new Date(now - 24 * 3600 * 1000).toISOString()
    case '7d':
      return new Date(now - 7 * 86400 * 1000).toISOString()
    case '30d':
      return new Date(now - 30 * 86400 * 1000).toISOString()
    case '90d':
      return new Date(now - 90 * 86400 * 1000).toISOString()
    default:
      return null
  }
}

function parseBrowserInfo(ua?: string | null): { name: string; icon: string; version?: string } {
  if (!ua) return { name: 'مرورگر وب', icon: 'globe' }
  const lower = ua.toLowerCase()
  const extractVer = (re: RegExp) => {
    const m = ua.match(re)
    return m?.[1] ? m[1].split('.').slice(0, 2).join('.') : undefined
  }
  if (lower.includes('bale')) return { name: 'پیام‌رسان بله', icon: 'globe', version: extractVer(/bale\/([\d.]+)/i) }
  if (lower.includes('telegram')) return { name: 'تلگرام', icon: 'globe', version: extractVer(/telegram\/([\d.]+)/i) }
  if (lower.includes('instagram')) return { name: 'اینستاگرام', icon: 'globe', version: extractVer(/instagram\s+([\d.]+)/i) }
  if (lower.includes('edg/') || lower.includes('edge/')) return { name: 'Microsoft Edge', icon: 'edge', version: extractVer(/edg(?:e)?\/([\d.]+)/i) }
  if (lower.includes('samsungbrowser')) return { name: 'سامسونگ اینترنت', icon: 'globe', version: extractVer(/samsungbrowser\/([\d.]+)/i) }
  if (lower.includes('opr/') || lower.includes('opera/')) return { name: 'اپرا (Opera)', icon: 'globe', version: extractVer(/(?:opr|opera)\/([\d.]+)/i) }
  if (lower.includes('firefox/') || lower.includes('fxios/')) return { name: 'فایرفاکس (Firefox)', icon: 'firefox', version: extractVer(/(?:firefox|fxios)\/([\d.]+)/i) }
  if (lower.includes('chrome/') || lower.includes('crios/')) return { name: 'گوگل کروم (Chrome)', icon: 'chrome', version: extractVer(/(?:chrome|crios)\/([\d.]+)/i) }
  if (lower.includes('safari/')) return { name: 'سافاری (Safari)', icon: 'safari', version: extractVer(/version\/([\d.]+)/i) }
  return { name: 'مرورگر دسکتاپ', icon: 'globe' }
}

function parseDeviceDetails(ua?: string | null): { name: string; icon: string; os: string; os_version?: string; model?: string; type: string } {
  if (!ua) return { name: 'دستگاه نامشخص', icon: 'desktop', os: 'نامشخص', type: 'desktop' }
  const lower = ua.toLowerCase()
  if (/ipad/i.test(lower)) {
    const v = ua.match(/OS\s+([\d_]+)/i)?.[1]?.replace(/_/g, '.')
    return { name: 'آیپد (iPadOS)', icon: 'apple', os: 'iPadOS', os_version: v, model: 'iPad', type: 'tablet' }
  }
  if (/iphone|ipod/i.test(lower)) {
    const v = ua.match(/OS\s+([\d_]+)/i)?.[1]?.replace(/_/g, '.')
    const isPod = /ipod/i.test(lower)
    return { name: isPod ? 'آیپاد (iOS)' : 'آیفون (iOS)', icon: 'apple', os: 'iOS', os_version: v, model: isPod ? 'iPod' : 'iPhone', type: 'mobile' }
  }
  if (/android/i.test(lower)) {
    const isTab = !/mobile/i.test(lower)
    const v = ua.match(/Android\s+([\d.]+)/i)?.[1]
    const rawModel = ua.match(/Android\s+[\d.]+;\s*([^;)]+?)\s*(?:Build\/|\))/i)?.[1]?.trim()
    const model = rawModel && rawModel !== 'K' && rawModel.length <= 40 ? rawModel : undefined
    return { name: isTab ? 'تبلت اندروید' : 'گوشی اندروید', icon: 'android', os: 'Android', os_version: v, model, type: isTab ? 'tablet' : 'mobile' }
  }
  if (/macintosh|mac os x/i.test(lower)) {
    const v = ua.match(/Mac OS X\s+([\d_]+)/i)?.[1]?.replace(/_/g, '.')
    return { name: 'مک (macOS)', icon: 'apple', os: 'macOS', os_version: v, model: 'Mac', type: 'desktop' }
  }
  if (/windows/i.test(lower)) {
    const nt = ua.match(/Windows NT\s+([\d.]+)/i)?.[1]
    const winMap: Record<string, string> = { '10.0': '10/11', '6.3': '8.1', '6.2': '8', '6.1': '7' }
    return { name: 'ویندوز (Windows)', icon: 'windows', os: 'Windows', os_version: nt ? (winMap[nt] || nt) : undefined, type: 'desktop' }
  }
  if (/linux/i.test(lower)) return { name: 'لینوکس (Linux)', icon: 'desktop', os: 'Linux', type: 'desktop' }
  return { name: 'رایانه رومیزی', icon: 'desktop', os: 'دسکتاپ', type: 'desktop' }
}

function toFaDigits(val: string | number): string {
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function formatSecFa(sec: number): string {
  if (sec < 60) return `${sec} ثانیه`
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return s > 0 ? `${m} دقیقه و ${s} ثانیه` : `${m} دقیقه`
}

function buildJourneySteps(events: StoredAnalyticsEvent[], sourceType: string, durationSec: number): any[] {
  if (!events || events.length === 0) return []

  const steps: any[] = []
  let stepIdx = 1

  // 1. Landing step (skip heartbeat-only first event if possible)
  const firstEv = events.find((e) => e.event_name !== 'heartbeat') || events[0]
  const firstUrl = firstEv.url?.split('?')[0] || '/'
  steps.push({
    step: stepIdx++,
    type: 'landing',
    title: 'ورود به سایت',
    subtitle: firstUrl,
    url: firstUrl,
    badge: sourceType,
    timestamp: firstEv.timestamp
  })

  // 2. Process chronological interactions
  let lastUrl = firstUrl
  const journeyAtt = createAttentionAcc()
  for (let i = 0; i < events.length; i++) {
    const ev = events[i]
    if (ev === firstEv && ev.event_name === 'page_view') continue
    if (ev.event_name === 'heartbeat' || ev.event_name === 'field_perf') continue

    const cleanUrl = ev.url?.split('?')[0] || '/'
    const props = ev.properties || {}

    if (ev.event_name === 'tab_return') {
      const away = Math.round(Number(props.away_sec || 0))
      if (away >= 10) {
        steps.push({
          step: stepIdx++,
          type: 'dwell',
          title: `خروج از تب و بازگشت بعد از ${toFaDigits(formatSecFa(away))}`,
          subtitle: cleanUrl,
          url: cleanUrl,
          timestamp: ev.timestamp
        })
      }
      continue
    }
    if (ev.event_name === 'text_copy') {
      steps.push({
        step: stepIdx++,
        type: 'tap',
        title: `کپی ${props.kind === 'phone' ? 'شماره تلفن' : props.kind === 'email' ? 'ایمیل' : props.kind === 'address' ? 'آدرس' : 'متن'}: ${String(props.text || '').slice(0, 40)}`,
        subtitle: cleanUrl,
        url: cleanUrl,
        icon: 'cursor-click',
        timestamp: ev.timestamp
      })
      continue
    }

    if (ev.event_name === 'page_view') {
      if (cleanUrl !== lastUrl) {
        steps.push({
          step: stepIdx++,
          type: 'page',
          title: 'مشاهده صفحه',
          subtitle: cleanUrl,
          url: cleanUrl,
          timestamp: ev.timestamp
        })
        lastUrl = cleanUrl
      }
    } else if (ev.event_name === 'tap_heat') {
      const label = props.target_label || props.target_id || 'کلیک روی دکمه'
      steps.push({
        step: stepIdx++,
        type: 'tap',
        title: label,
        subtitle: cleanUrl,
        url: cleanUrl,
        icon: 'cursor-click',
        target_id: props.target_id,
        target_label: props.target_label,
        timestamp: ev.timestamp
      })
    } else if (ev.event_name === 'scroll_dwell' || ev.event_name === 'page_dwell') {
      // New cumulative page_dwell events: only the delta since the previous emission counts
      const pvDelta = accumulateAttention(journeyAtt, ev)
      const dwell = Math.round(pvDelta !== null ? pvDelta : Number(props.dwell_sec || 0))
      if (dwell >= 3) {
        const lastStep = steps[steps.length - 1]
        if (lastStep && lastStep.type === 'dwell' && lastStep.url === cleanUrl) {
          lastStep.dwell_sec = (lastStep.dwell_sec || 0) + dwell
          lastStep.title = `مطالعه و مکث (${lastStep.dwell_sec} ثانیه)`
          lastStep.timestamp = ev.timestamp
          if (props.section) lastStep.subtitle = `بخش: ${props.section}`
        } else {
          steps.push({
            step: stepIdx++,
            type: 'dwell',
            title: `مطالعه و مکث (${dwell} ثانیه)`,
            subtitle: props.section ? `بخش: ${props.section}` : cleanUrl,
            url: cleanUrl,
            dwell_sec: dwell,
            timestamp: ev.timestamp
          })
        }
      }
    } else if (['sales_handoff', 'dieline_download', 'spec_configured', 'volume_inquired'].includes(ev.event_name)) {
      let title = 'تبدیل هدف'
      let subtitle = cleanUrl
      if (ev.event_name === 'sales_handoff') {
        title = `ارتباط فروش (${props.channel || 'واتساپ'})`
        subtitle = props.spec_summary || cleanUrl
      } else if (ev.event_name === 'dieline_download') {
        title = `دانلود قالب (${props.box_type || 'جعبه'})`
        subtitle = props.dimensions || cleanUrl
      } else if (ev.event_name === 'spec_configured') {
        title = `محاسبه ابعاد (${props.packaging_type || 'جعبه'})`
      } else if (ev.event_name === 'volume_inquired') {
        title = `استعلام تیراژ (${props.quantity ? props.quantity + ' عدد' : ''})`
      }

      steps.push({
        step: stepIdx++,
        type: 'conversion',
        title,
        subtitle,
        url: cleanUrl,
        badge: 'هدف',
        timestamp: ev.timestamp
      })
    }

    if (steps.length >= 25) break
  }

  return steps
}

/**
 * Get aggregated summary of recent sessions
 */
export function getSessionList(
  limitOrOptions: number | TelemetryQueryOptions = 50,
  legacyIncludeExcluded = true
): SessionSummary[] {
  initDb()

  const opts: TelemetryQueryOptions = typeof limitOrOptions === 'object'
    ? limitOrOptions
    : { limit: limitOrOptions, includeExcluded: legacyIncludeExcluded }

  const limit = opts.limit ?? 50
  const includeExcluded = opts.includeExcluded ?? false
  const excludeAdmin = opts.excludeAdmin !== false
  const excludeFps = new Set(opts.excludeFingerprints || [])
  const excludePages = opts.excludePages || []
  const filterUtm = opts.filterUtm ? opts.filterUtm.toLowerCase().trim() : undefined
  const cutoff = getTimeRangeCutoff(opts.timeRange, opts.since)
  const until = opts.until ? new Date(opts.until).toISOString() : null

  let events: StoredAnalyticsEvent[] = []

  if (opts._preloadedEvents) {
    events = opts._preloadedEvents
  } else if (sqliteDb) {
    try {
      let query = `SELECT * FROM analytics_events WHERE 1=1`
      const params: any[] = []

      if (cutoff) {
        query += ` AND timestamp >= ?`
        params.push(cutoff)
      }
      if (until) {
        query += ` AND timestamp <= ?`
        params.push(until)
      }

      query += ` ORDER BY timestamp DESC LIMIT 25000`

      const stmt = sqliteDb.prepare(query)
      const rows = stmt.all(...params)
      events = rows.map(rowToEvent)
    } catch (err) {
      console.error('[TelemetryDb] Error querying events for session list:', err)
      events = fallbackMemoryEvents
    }
  } else {
    events = fallbackMemoryEvents
    if (cutoff) {
      events = events.filter(e => e.timestamp >= cutoff)
    }
    if (until) {
      events = events.filter(e => e.timestamp <= until)
    }
  }

  const excludedFps = new Set(getExcludedFingerprints())
  const ownerReg = getOwnerRegistryCached()
  const botFarmFps = detectBotFarmFingerprints(events)

  const sessionMap = new Map<string, {
    events: StoredAnalyticsEvent[]
    hasPrimaryEvent: boolean
    urls: Set<string>
    tapCount: number
    referrer: string | null
    userAgent: string | null
    fingerprint: string | null
    visitorId: string | null
    ip: string | null
    ipHash: string | null
    region: string | null
    isAdmin: boolean
    isExcluded: boolean
    utmSource: string | null
    utmMedium: string | null
    utmCampaign: string | null
    searchQuery: string | null
    attribution: Record<string, any> | null
    deviceMeta: Record<string, any> | null
    locale: string | null
    maxScrollPct: number
  }>()

  for (const ev of events) {
    if (!shouldKeepEvent(ev, { excludeAdmin, includeExcluded, includeBots: opts.includeBots, onlyAdmin: opts.onlyAdmin, ownerReg, localExcludedFps: excludedFps, botFarmFps })) {
      continue
    }

    // Exclude custom fingerprints
    if (ev.fingerprint && excludeFps.has(ev.fingerprint)) continue

    // Exclude custom pages
    if (excludePages.some(p => ev.url && ev.url.startsWith(p))) continue

    const isOwner =
      isOwnerActor(ownerReg, {
        visitorId: ev.visitor_id,
        fingerprint: ev.fingerprint,
        ipHash: ev.ip_hash,
        isAdmin: ev.is_admin,
        isExcluded: ev.is_excluded
      }) || Boolean(ev.fingerprint && excludedFps.has(ev.fingerprint))

    const sid = ev.session_id || 'anonymous'
    if (!sessionMap.has(sid)) {
      sessionMap.set(sid, {
        events: [],
        hasPrimaryEvent: false,
        urls: new Set(),
        tapCount: 0,
        referrer: ev.referrer || null,
        userAgent: ev.user_agent || null,
        fingerprint: ev.fingerprint || null,
        visitorId: ev.visitor_id || null,
        ip: ev.ip || null,
        ipHash: ev.ip_hash || null,
        region: ev.region || null,
        isAdmin: Boolean(ev.is_admin),
        isExcluded: isOwner,
        utmSource: null,
        utmMedium: null,
        utmCampaign: null,
        searchQuery: null,
        attribution: null,
        deviceMeta: null,
        locale: ev.locale || null,
        maxScrollPct: 0
      })
    }
    const item = sessionMap.get(sid)!
    item.events.push(ev)
    if (ev.event_name !== 'heartbeat') {
      item.hasPrimaryEvent = true
      if (ev.url) item.urls.add(ev.url.split('?')[0])
    }
    if (ev.event_name === 'tap_heat') item.tapCount++
    if (!item.referrer && ev.referrer) item.referrer = ev.referrer
    if (!item.userAgent && ev.user_agent) item.userAgent = ev.user_agent
    if (!item.fingerprint && ev.fingerprint) item.fingerprint = ev.fingerprint
    if (!item.visitorId && ev.visitor_id) item.visitorId = ev.visitor_id
    if (!item.ip && ev.ip) item.ip = ev.ip
    if (!item.ipHash && ev.ip_hash) item.ipHash = ev.ip_hash
    if (!item.region && ev.region) item.region = ev.region
    if (ev.is_admin) item.isAdmin = true
    if (isOwner) {
      item.isExcluded = true
    }

    // Extract UTM or search query from event properties or url
    const props = ev.properties || {}
    if (!item.locale && ev.locale) item.locale = String(ev.locale)
    if (!item.deviceMeta && props.device_meta && typeof props.device_meta === 'object') {
      item.deviceMeta = props.device_meta
    }
    const rawScroll = Number(props.scroll_pct ?? props.stopped_at_pct ?? 0)
    if (Number.isFinite(rawScroll) && rawScroll > item.maxScrollPct) {
      item.maxScrollPct = Math.min(100, Math.round(rawScroll))
    }
    if (Array.isArray(props.buckets) && props.buckets.length > 0) {
      for (let bi = props.buckets.length - 1; bi >= 0; bi--) {
        if (Number(props.buckets[bi]) > 0) {
          const bucketPct = Math.min(100, Math.round(((bi + 1) / props.buckets.length) * 100))
          if (bucketPct > item.maxScrollPct) item.maxScrollPct = bucketPct
          break
        }
      }
    }
    if (props.utm_source && !item.utmSource) item.utmSource = String(props.utm_source)
    if (props.utm_medium && !item.utmMedium) item.utmMedium = String(props.utm_medium)
    if (props.utm_campaign && !item.utmCampaign) item.utmCampaign = String(props.utm_campaign)
    if (props.search_query && !item.searchQuery) item.searchQuery = String(props.search_query)
    if (props.utm_term && !item.searchQuery) item.searchQuery = String(props.utm_term)
    if (props.attribution && typeof props.attribution === 'object' && !item.attribution) {
      item.attribution = props.attribution
      const a = props.attribution
      if (a.utm_source && !item.utmSource) item.utmSource = String(a.utm_source)
      if (a.utm_medium && !item.utmMedium) item.utmMedium = String(a.utm_medium)
      if (a.utm_campaign && !item.utmCampaign) item.utmCampaign = String(a.utm_campaign)
      if (a.utm_term && !item.searchQuery) item.searchQuery = String(a.utm_term)
      if (a.landing_referrer && !item.referrer) item.referrer = String(a.landing_referrer)
    }

    if (ev.url && ev.url.includes('?')) {
      try {
        const queryStr = ev.url.split('?')[1]
        const params = new URLSearchParams(queryStr)
        if (!item.utmSource && params.get('utm_source')) item.utmSource = params.get('utm_source')
        if (!item.utmMedium && params.get('utm_medium')) item.utmMedium = params.get('utm_medium')
        if (!item.utmCampaign && params.get('utm_campaign')) item.utmCampaign = params.get('utm_campaign')
        if (!item.searchQuery && (params.get('q') || params.get('query') || params.get('utm_term'))) {
          item.searchQuery = params.get('q') || params.get('query') || params.get('utm_term')
        }
      } catch {}
    }
  }

  const summaries: SessionSummary[] = []

  for (const [sid, data] of sessionMap.entries()) {
    if (!includeExcluded && data.isExcluded) {
      continue
    }

    // Sort chronological (oldest -> newest) BEFORE building page order and current page
    data.events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())

    const orderedUniquePages: string[] = []
    const seenPages = new Set<string>()
    const pageTrail: string[] = []
    let currentPage = '/'

    for (const ev of data.events) {
      if (ev.event_name === 'heartbeat') continue
      const cleanUrl = (ev.url || '/').split('?')[0] || '/'
      currentPage = cleanUrl
      if (!seenPages.has(cleanUrl)) {
        seenPages.add(cleanUrl)
        orderedUniquePages.push(cleanUrl)
      }
      if (pageTrail[pageTrail.length - 1] !== cleanUrl) {
        pageTrail.push(cleanUrl)
      }
    }

    // Omit heartbeat-only or admin-only phantom sessions with zero real views/interactions
    if (!data.hasPrimaryEvent || orderedUniquePages.length === 0) {
      continue
    }

    // Filter by UTM if specified
    if (filterUtm) {
      const uSrc = (data.utmSource || '').toLowerCase()
      const uCamp = (data.utmCampaign || '').toLowerCase()
      if (uSrc !== filterUtm && uCamp !== filterUtm) {
        continue
      }
    }

    const firstSeen = data.events[0]?.timestamp || new Date().toISOString()
    const lastSeen = data.events[data.events.length - 1]?.timestamp || firstSeen

    // Calculate realistic active duration by summing gaps capped at 300s (prevents idle runaway duration)
    let activeDurationSec = 0
    if (data.events.length > 1) {
      for (let i = 0; i < data.events.length - 1; i++) {
        const t1 = new Date(data.events[i].timestamp).getTime()
        const t2 = new Date(data.events[i + 1].timestamp).getTime()
        const deltaSec = Math.max(0, Math.round((t2 - t1) / 1000))
        if (deltaSec > 300) {
          activeDurationSec += 30 // Idle/away: count max 30s
        } else {
          activeDurationSec += deltaSec
        }
      }
    } else {
      activeDurationSec = Math.max(1, Number(data.events[0]?.properties?.dwell_sec || 0))
    }
    const durationSecGap = Math.min(7200, activeDurationSec)

    // Real attention (new clients): visible/active/away from cumulative page_dwell per page view
    const attAcc = createAttentionAcc()
    for (const ev of data.events) accumulateAttention(attAcc, ev)
    const attention = attAcc.hasData ? { ...attAcc.totals } : null
    // Background-tab time must not inflate session duration
    const durationSec = attention
      ? Math.min(7200, Math.max(attention.visible_sec, durationSecGap - attention.away_sec, 1))
      : durationSecGap

    const sourceType = classifyTrafficSource(data.referrer, data.utmSource, data.searchQuery, data.attribution)
    const browser = parseBrowserInfo(data.userAgent)
    const device = parseDeviceDetails(data.userAgent)
    const journeySteps = buildJourneySteps(data.events, sourceType, durationSec)

    summaries.push({
      session_id: sid,
      visitor_id: data.visitorId,
      first_seen: firstSeen,
      last_seen: lastSeen,
      duration_sec: durationSec,
      page_count: orderedUniquePages.length,
      event_count: data.events.filter(e => e.event_name !== 'heartbeat').length || data.events.length,
      tap_count: data.tapCount,
      referrer: data.referrer,
      device_type: parseDeviceType(data.userAgent),
      user_agent: data.userAgent,
      fingerprint: data.fingerprint,
      is_admin: data.isAdmin,
      is_excluded: data.isExcluded,
      ip: data.ip,
      ip_hash: data.ipHash,
      region: data.region,
      browser,
      device,
      utm_source: data.utmSource,
      utm_medium: data.utmMedium,
      utm_campaign: data.utmCampaign,
      search_query: data.searchQuery,
      source_type: sourceType,
      pages: orderedUniquePages,
      entry_page: pageTrail[0] || orderedUniquePages[0] || (typeof data.attribution?.landing_page === 'string' ? data.attribution.landing_page.split('?')[0] : undefined) || '/',
      exit_page: pageTrail[pageTrail.length - 1] || currentPage,
      current_page: currentPage,
      page_trail: pageTrail.slice(-50),
      max_scroll_pct: data.maxScrollPct,
      locale: (data.locale || (() => {
        const p = (orderedUniquePages[0] || '/').toLowerCase()
        return p === '/en' || p.startsWith('/en/') ? 'EN' : (p === '/ar' || p.startsWith('/ar/') ? 'AR' : 'FA')
      })()),
      device_meta: data.deviceMeta as any,
      journey_steps: journeySteps,
      attention,
      attribution: data.attribution
    })
  }

  // Sort sessions by last_seen descending
  summaries.sort((a, b) => new Date(b.last_seen).getTime() - new Date(a.last_seen).getTime())
  return summaries.slice(0, limit)
}

/**
 * Get all events for a specific session
 */
export function getSessionEvents(sessionId: string): StoredAnalyticsEvent[] {
  initDb()

  if (sqliteDb) {
    try {
      const stmt = sqliteDb.prepare(`
        SELECT * FROM analytics_events
        WHERE session_id = ?
        ORDER BY timestamp ASC
      `)
      const rows = stmt.all(sessionId)
      return rows.map(rowToEvent)
    } catch (err) {
      console.error('[TelemetryDb] Error querying session events:', err)
    }
  }

  return fallbackMemoryEvents
    .filter(e => e.session_id === sessionId)
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
}

/**
 * Query tap events and scroll logs with optional session/actor filtering and timeframe filtering
 */
export function getFilteredTelemetryData(options: {
  targetUrl?: string
  sessionId?: string
  visitorId?: string
  timeframeMinutes?: number
  since?: string
  until?: string
  limit?: number
  excludeAdmin?: boolean
  includeExcluded?: boolean
  onlyAdmin?: boolean
}) {
  initDb()
  const {
    targetUrl,
    sessionId,
    visitorId,
    timeframeMinutes,
    since,
    until,
    limit = 200,
    excludeAdmin = true,
    includeExcluded = false,
    onlyAdmin = false
  } = options
  const normalizedTarget = targetUrl ? targetUrl.split('?')[0] : null
  const sinceIso = since ? new Date(since).toISOString() : null
  const untilIso = until ? new Date(until).toISOString() : null

  let events: StoredAnalyticsEvent[] = []

  if (sqliteDb) {
    try {
      const conditions: string[] = ["event_name != 'heartbeat'"]
      const params: any[] = []

      if (normalizedTarget) {
        conditions.push('(url = ? OR url LIKE ?)')
        params.push(normalizedTarget, `${normalizedTarget}%`)
      }

      if (sessionId && sessionId !== 'all') {
        conditions.push('session_id = ?')
        params.push(sessionId)
      }

      if (visitorId) {
        conditions.push('visitor_id = ?')
        params.push(visitorId)
      }

      if (sinceIso) {
        conditions.push('timestamp >= ?')
        params.push(sinceIso)
      } else if (timeframeMinutes && timeframeMinutes > 0) {
        const cutoff = new Date(Date.now() - timeframeMinutes * 60 * 1000).toISOString()
        conditions.push('timestamp >= ?')
        params.push(cutoff)
      }

      if (untilIso) {
        conditions.push('timestamp <= ?')
        params.push(untilIso)
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
      const query = `
        SELECT * FROM analytics_events
        ${whereClause}
        ORDER BY timestamp DESC
        LIMIT ?
      `
      params.push(Math.min(50000, Math.max(1000, limit * 2)))

      const stmt = sqliteDb.prepare(query)
      const rows = stmt.all(...params)
      events = rows.map(rowToEvent)
    } catch (err) {
      console.error('[TelemetryDb] Error querying filtered telemetry data:', err)
      events = fallbackMemoryEvents
    }
  } else {
    events = fallbackMemoryEvents
  }

  let filtered = events.filter((e) => e.event_name !== 'heartbeat')
  if (normalizedTarget) {
    filtered = filtered.filter(e => e.url === normalizedTarget || e.url.startsWith(normalizedTarget))
  }
  if (sessionId && sessionId !== 'all') {
    filtered = filtered.filter(e => e.session_id === sessionId)
  }
  if (visitorId) {
    filtered = filtered.filter(e => e.visitor_id === visitorId)
  }
  if (sinceIso) {
    filtered = filtered.filter(e => e.timestamp >= sinceIso)
  } else if (timeframeMinutes && timeframeMinutes > 0) {
    const cutoffTime = Date.now() - timeframeMinutes * 60 * 1000
    filtered = filtered.filter(e => new Date(e.timestamp).getTime() >= cutoffTime)
  }
  if (untilIso) {
    filtered = filtered.filter(e => e.timestamp <= untilIso)
  }

  const ownerReg = getOwnerRegistryCached()
  const localExcludedFps = new Set(getExcludedFingerprints())
  const botFarmFps = detectBotFarmFingerprints(filtered)
  filtered = filtered.filter((ev) =>
    shouldKeepEvent(ev, {
      excludeAdmin,
      includeExcluded,
      onlyAdmin,
      ownerReg,
      localExcludedFps,
      botFarmFps
    })
  )

  return filtered
    .slice()
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit)
}

/**
 * Get comprehensive traffic, UTM, search query, page flow, and debounce statistics
 */
export function getTrafficStatsOverview(
  includeExcludedOrOptions: boolean | TelemetryQueryOptions = false
): TrafficStatsOverview {
  initDb()

  const opts: TelemetryQueryOptions = typeof includeExcludedOrOptions === 'object'
    ? includeExcludedOrOptions
    : { includeExcluded: includeExcludedOrOptions }

  const includeExcluded = opts.includeExcluded ?? false
  const excludeAdmin = opts.excludeAdmin !== false
  const excludeFps = new Set(opts.excludeFingerprints || [])
  const excludePages = opts.excludePages || []
  const filterUtm = opts.filterUtm ? opts.filterUtm.toLowerCase().trim() : undefined

  const cutoff = getTimeRangeCutoff(opts.timeRange, opts.since)
  const until = opts.until ? new Date(opts.until).toISOString() : null
  const excludedFps = getExcludedFingerprints()

  // Single SQLite/memory scan shared between session aggregation and stats overview
  let rawEvents: StoredAnalyticsEvent[] = []
  if (sqliteDb) {
    try {
      let query = `SELECT * FROM analytics_events WHERE 1=1`
      const params: any[] = []

      if (cutoff) {
        query += ` AND timestamp >= ?`
        params.push(cutoff)
      }
      if (until) {
        query += ` AND timestamp <= ?`
        params.push(until)
      }

      query += ` ORDER BY timestamp DESC LIMIT 50000`

      const stmt = sqliteDb.prepare(query)
      const rows = stmt.all(...params)
      rawEvents = rows.map(rowToEvent)
    } catch (err) {
      rawEvents = fallbackMemoryEvents
    }
  } else {
    rawEvents = fallbackMemoryEvents
    if (cutoff) {
      rawEvents = rawEvents.filter(e => e.timestamp >= cutoff)
    }
    if (until) {
      rawEvents = rawEvents.filter(e => e.timestamp <= until)
    }
  }

  const allSessions = getSessionList({
    limit: 5000,
    includeExcluded,
    excludeAdmin,
    excludeFingerprints: opts.excludeFingerprints,
    excludePages: opts.excludePages,
    filterUtm: opts.filterUtm,
    timeRange: opts.timeRange,
    since: opts.since,
    until: opts.until,
    _preloadedEvents: rawEvents
  })

  const allowedSessionIds = new Set(allSessions.map((s) => s.session_id))

  // Filter out excluded events, owner actors, bots, bot farms, admin URLs, and custom exclusions
  const excludedFpSet = new Set(excludedFps)
  const ownerReg = getOwnerRegistryCached()
  const botFarmFps = detectBotFarmFingerprints(rawEvents)
  const events = rawEvents.filter((e) => {
    if (e.event_name === 'heartbeat') return false
    if (!shouldKeepEvent(e, { excludeAdmin, includeExcluded, onlyAdmin: opts.onlyAdmin, ownerReg, localExcludedFps: excludedFpSet, botFarmFps })) return false
    if (e.fingerprint && excludeFps.has(e.fingerprint)) return false
    if (excludePages.some(p => e.url && e.url.startsWith(p))) return false
    if (filterUtm && !allowedSessionIds.has(e.session_id)) return false
    return true
  })

  // 1. Overview Totals
  const totalSessions = allSessions.length
  let totalPageviews = 0
  let totalDurationSec = 0
  let bouncedSessions = 0

  for (const s of allSessions) {
    totalDurationSec += s.duration_sec
    if (s.page_count <= 1 && s.duration_sec < 10) {
      bouncedSessions++
    }
  }

  const avgDurationSec = totalSessions > 0 ? Math.round(totalDurationSec / totalSessions) : 0
  const bounceRatePct = totalSessions > 0 ? Math.round((bouncedSessions / totalSessions) * 100) : 0

  // 2. UTM Sources, Campaigns & Mediums breakdown with conversions
  const utmMap = new Map<string, { count: number; conversions: number }>()
  const campaignMap = new Map<string, { count: number; conversions: number }>()
  const mediumMap = new Map<string, number>()

  // 3. Google Queries
  const queryMap = new Map<string, { count: number; landingPage: string }>()
  // 4. Source Types
  const sourceBreakdownMap = new Map<string, number>()
  // 5. Landing Pages
  const landingPageMap = new Map<string, number>()

  for (const s of allSessions) {
    const isConverted = (s.tap_count > 0 && s.duration_sec >= 15) ||
      (s.journey_steps && s.journey_steps.some(st => st.type === 'conversion'))

    // UTM Source
    if (s.utm_source) {
      const src = s.utm_source.toLowerCase().trim()
      const existing = utmMap.get(src) || { count: 0, conversions: 0 }
      existing.count++
      if (isConverted) existing.conversions++
      utmMap.set(src, existing)
    }
    // UTM Campaign
    if (s.utm_campaign) {
      const c = s.utm_campaign.toLowerCase().trim()
      const existing = campaignMap.get(c) || { count: 0, conversions: 0 }
      existing.count++
      if (isConverted) existing.conversions++
      campaignMap.set(c, existing)
    }
    // UTM Medium
    if (s.utm_medium) {
      const m = s.utm_medium.toLowerCase().trim()
      mediumMap.set(m, (mediumMap.get(m) || 0) + 1)
    }

    // Google query
    if (s.search_query) {
      const q = s.search_query.trim()
      const existing = queryMap.get(q) || { count: 0, landingPage: s.pages[0] || '/' }
      existing.count++
      queryMap.set(q, existing)
    }

    // Source breakdown
    const st = s.source_type || 'direct'
    sourceBreakdownMap.set(st, (sourceBreakdownMap.get(st) || 0) + 1)

    // Landing page (skip admin pages)
    if (s.pages && s.pages.length > 0) {
      const landing = s.pages[0]
      if (!excludeAdmin || !isAdminUrl(landing)) {
        landingPageMap.set(landing, (landingPageMap.get(landing) || 0) + 1)
      }
    }
  }

  const utmSources = Array.from(utmMap.entries())
    .map(([name, data]) => ({
      name,
      count: data.count,
      conversions: data.conversions,
      percentage: totalSessions > 0 ? Math.round((data.count / totalSessions) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count)

  const utmCampaigns = Array.from(campaignMap.entries())
    .map(([name, data]) => ({
      name,
      count: data.count,
      conversions: data.conversions,
      percentage: totalSessions > 0 ? Math.round((data.count / totalSessions) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count)

  const utmMediums = Array.from(mediumMap.entries())
    .map(([name, count]) => ({
      name,
      count,
      percentage: totalSessions > 0 ? Math.round((count / totalSessions) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count)

  const googleQueries = Array.from(queryMap.entries())
    .map(([query, val]) => ({
      query,
      count: val.count,
      landing_page: val.landingPage
    }))
    .sort((a, b) => b.count - a.count)

  const sourceLabels: Record<string, string> = {
    chatgpt: '🤖 چت‌جی‌پی‌تی (ChatGPT)',
    ai_assistant: '✨ هوش مصنوعی (Perplexity / Gemini / Claude)',
    google_organic: '🔍 سرچ گوگل (Google Organic)',
    google_ads: '📣 تبلیغات گوگل (Google Ads)',
    direct: '🔗 ورود مستقیم (Direct / Bookmark)',
    referral: '🌐 سایت‌های معرف (Referral)',
    social: '💬 شبکه‌های اجتماعی و پیام‌رسان‌ها',
    utm: '🏷️ کمپین‌های نشانه‌دار (UTM)',
    other: 'سایر منابع (Other)'
  }

  const sourceBreakdown = Array.from(sourceBreakdownMap.entries())
    .map(([type, count]) => ({
      type,
      label: sourceLabels[type] || type,
      count,
      percentage: totalSessions > 0 ? Math.round((count / totalSessions) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count)

  const topLandingPages = Array.from(landingPageMap.entries())
    .map(([path, count]) => ({ path, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15)

  // 6. Page Flows, Top Click Targets & Page Interactions (Lens Integration)
  const flowMap = new Map<string, number>()
  const sessionPageSequence = new Map<string, Array<{ url: string; time: number }>>()
  const targetClickMap = new Map<string, { label: string; count: number }>()
  const pageStatsMap = new Map<string, { views: number; taps: number; dwellSec: number; rageTaps: number }>()

  let debouncedScrollsCount = 0
  let totalDwellSecBeforeStop = 0
  let dwellEventsCount = 0
  let hesitationsCount = 0

  for (const ev of events) {
    const rawUrl = ev.url?.split('?')[0] || '/'
    if (!excludeAdmin || !isAdminUrl(rawUrl)) {
      const cur = pageStatsMap.get(rawUrl) || { views: 0, taps: 0, dwellSec: 0, rageTaps: 0 }
      if (ev.event_name === 'page_view') cur.views++
      else if (ev.event_name === 'tap_heat') cur.taps++
      else if (ev.event_name === 'scroll_dwell') cur.dwellSec += Number(ev.properties?.dwell_sec || 0)
      else if (ev.event_name === 'hesitation_trigger') cur.rageTaps++
      pageStatsMap.set(rawUrl, cur)
    }

    if (ev.event_name === 'page_view') {
      totalPageviews++
      const cleanUrl = ev.url.split('?')[0]
      if (!sessionPageSequence.has(ev.session_id)) {
        sessionPageSequence.set(ev.session_id, [])
      }
      sessionPageSequence.get(ev.session_id)!.push({
        url: cleanUrl,
        time: new Date(ev.timestamp).getTime()
      })
    } else if (ev.event_name === 'tap_heat') {
      const tid = ev.properties?.target_id || 'عنصر نامشخص'
      const label = ev.properties?.target_label || tid
      const existing = targetClickMap.get(tid) || { label, count: 0 }
      existing.count++
      targetClickMap.set(tid, existing)
    } else if (ev.event_name === 'scroll_dwell') {
      debouncedScrollsCount++
      const d = Number(ev.properties?.dwell_sec || 0)
      if (d > 0) {
        totalDwellSecBeforeStop += d
        dwellEventsCount++
      }
    } else if (ev.event_name === 'hesitation_trigger') {
      hesitationsCount++
    }
  }

  const pageInteractions = Array.from(pageStatsMap.entries())
    .map(([url, d]) => ({
      url,
      views: d.views,
      taps: d.taps,
      dwell_sec: Math.round(d.dwellSec),
      rage_taps: d.rageTaps
    }))
    .sort((a, b) => (b.views + b.taps) - (a.views + a.taps))
    .slice(0, 25)

  const topClickedTargets = Array.from(targetClickMap.entries())
    .map(([target_id, data]) => ({
      target_id,
      label: data.label,
      count: data.count
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15)

  // Calculate transitions
  for (const [_, seq] of sessionPageSequence.entries()) {
    seq.sort((a, b) => a.time - b.time)
    for (let i = 0; i < seq.length - 1; i++) {
      const from = seq[i].url
      const to = seq[i + 1].url
      if (from !== to) {
        if (excludeAdmin && (isAdminUrl(from) || isAdminUrl(to))) continue
        if (excludePages.some(p => from.startsWith(p) || to.startsWith(p))) continue

        const key = `${from} ===> ${to}`
        flowMap.set(key, (flowMap.get(key) || 0) + 1)
      }
    }
  }

  const pageFlows = Array.from(flowMap.entries())
    .map(([key, count]) => {
      const [from, to] = key.split(' ===> ')
      return { from, to, count }
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 20)

  // 7. Dynamic Timeline Data for charts
  const range = opts.timeRange || '24h'
  let hourlyTimeline: Array<{ hour: string; timestamp: string; pageviews: number; sessions: number }> = []

  const customMinMatch = String(range || '').match(/^(\d+)m$/i)
  const customHrMatch = String(range || '').match(/^(\d+)h$/i)
  if (customMinMatch || (customHrMatch && Number(customHrMatch[1]) <= 72 && Number(customHrMatch[1]) !== 24)) {
    const totalMins = customMinMatch ? Math.max(5, Number(customMinMatch[1])) : Number(customHrMatch![1]) * 60
    const bucketCount = totalMins <= 90 ? 12 : totalMins <= 240 ? Math.min(12, Math.max(6, Math.round(totalMins / 20))) : totalMins <= 720 ? Math.min(12, Math.max(6, Math.round(totalMins / 60))) : 12
    const bucketMin = Math.max(1, Math.round(totalMins / bucketCount))
    const stepMs = bucketMin * 60 * 1000
    const timelineMap = new Map<string, { pageviews: number; sessionIds: Set<string>; hourStr: string }>()
    const now = Date.now()
    for (let m = bucketCount - 1; m >= 0; m--) {
      const bucketMs = Math.floor((now - m * stepMs) / stepMs) * stepMs
      const d = new Date(bucketMs)
      const label = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Tehran',
        ...(totalMins > 24 * 60 ? { day: '2-digit', month: '2-digit', hour: '2-digit' } : { hour: '2-digit', minute: '2-digit' }),
        hour12: false
      }).format(d)
      const key = String(bucketMs)
      timelineMap.set(key, { pageviews: 0, sessionIds: new Set(), hourStr: label })
    }
    for (const ev of events) {
      const tsMs = new Date(ev.timestamp).getTime()
      if (Number.isNaN(tsMs)) continue
      const k = String(Math.floor(tsMs / stepMs) * stepMs)
      if (timelineMap.has(k)) {
        const bucket = timelineMap.get(k)!
        if (ev.event_name === 'page_view') bucket.pageviews++
        bucket.sessionIds.add(ev.session_id)
      }
    }
    hourlyTimeline = Array.from(timelineMap.values()).map(v => ({
      hour: v.hourStr,
      timestamp: v.hourStr,
      pageviews: v.pageviews,
      sessions: v.sessionIds.size
    }))
  } else if (range === '7d') {
    const timelineMap = new Map<string, { pageviews: number; sessionIds: Set<string>; hourStr: string }>()
    const now = Date.now()
    for (let dIdx = 6; dIdx >= 0; dIdx--) {
      const d = new Date(now - dIdx * 86400 * 1000)
      const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' }).format(d)
      const weekdayFa = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', weekday: 'short' }).format(d)
      timelineMap.set(dayKey, { pageviews: 0, sessionIds: new Set(), hourStr: weekdayFa })
    }
    for (const ev of events) {
      const d = new Date(ev.timestamp)
      if (Number.isNaN(d.getTime())) continue
      const k = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' }).format(d)
      if (timelineMap.has(k)) {
        const bucket = timelineMap.get(k)!
        if (ev.event_name === 'page_view') bucket.pageviews++
        bucket.sessionIds.add(ev.session_id)
      }
    }
    hourlyTimeline = Array.from(timelineMap.values()).map(v => ({
      hour: v.hourStr,
      timestamp: v.hourStr,
      pageviews: v.pageviews,
      sessions: v.sessionIds.size
    }))
  } else if (range === '30d' || range === '90d' || range === 'all') {
    const timelineMap = new Map<string, { pageviews: number; sessionIds: Set<string>; hourStr: string }>()
    let daysCount = range === '30d' ? 30 : range === '90d' ? 90 : 14

    if (range === 'all' && events.length > 0) {
      const timestamps = events.map(e => new Date(e.timestamp).getTime()).filter(t => !isNaN(t))
      if (timestamps.length > 0) {
        const minT = Math.min(...timestamps)
        const maxT = Math.max(...timestamps, Date.now())
        daysCount = Math.min(60, Math.max(7, Math.ceil((maxT - minT) / (86400 * 1000)) + 1))
      }
    }

    const now = Date.now()
    for (let dIdx = daysCount - 1; dIdx >= 0; dIdx--) {
      const d = new Date(now - dIdx * 86400 * 1000)
      const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' }).format(d)
      const dayLabel = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', month: 'numeric', day: 'numeric' }).format(d)
      timelineMap.set(dayKey, { pageviews: 0, sessionIds: new Set(), hourStr: dayLabel })
    }
    for (const ev of events) {
      const d = new Date(ev.timestamp)
      if (Number.isNaN(d.getTime())) continue
      const k = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' }).format(d)
      if (timelineMap.has(k)) {
        const bucket = timelineMap.get(k)!
        if (ev.event_name === 'page_view') bucket.pageviews++
        bucket.sessionIds.add(ev.session_id)
      }
    }
    hourlyTimeline = Array.from(timelineMap.values()).map(v => ({
      hour: v.hourStr,
      timestamp: v.hourStr,
      pageviews: v.pageviews,
      sessions: v.sessionIds.size
    }))
  } else {
    // 24 hours (Tehran time)
    const timelineMap = new Map<string, { pageviews: number; sessionIds: Set<string>; hourStr: string }>()
    const now = Date.now()
    const fmtKey = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hour12: false
    })
    for (let h = 23; h >= 0; h--) {
      const d = new Date(now - h * 3600 * 1000)
      const key = fmtKey.format(d)
      const hourLabel = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tehran', hour: '2-digit', hour12: false }).format(d) + ':00'
      timelineMap.set(key, { pageviews: 0, sessionIds: new Set(), hourStr: hourLabel })
    }
    for (const ev of events) {
      const d = new Date(ev.timestamp)
      if (Number.isNaN(d.getTime())) continue
      const k = fmtKey.format(d)
      if (timelineMap.has(k)) {
        const bucket = timelineMap.get(k)!
        if (ev.event_name === 'page_view') bucket.pageviews++
        bucket.sessionIds.add(ev.session_id)
      }
    }
    hourlyTimeline = Array.from(timelineMap.values()).map(v => ({
      hour: v.hourStr,
      timestamp: v.hourStr,
      pageviews: v.pageviews,
      sessions: v.sessionIds.size
    }))
  }

  // Device, Browser, Region breakdowns from sessions
  const deviceCounts = new Map<string, { count: number; icon: string }>()
  const browserCounts = new Map<string, { count: number; icon: string }>()
  const regionCounts = new Map<string, number>()

  for (const s of allSessions) {
    const devName = s.device?.name || (s.device_type === 'mobile' ? 'گوشی هوشمند' : 'رایانه رومیزی')
    const devIcon = s.device?.icon || (s.device_type === 'mobile' ? 'android' : 'desktop')
    const dObj = deviceCounts.get(devName) || { count: 0, icon: devIcon }
    dObj.count++
    deviceCounts.set(devName, dObj)

    const brName = s.browser?.name || 'مرورگر وب'
    const brIcon = s.browser?.icon || 'chrome'
    const bObj = browserCounts.get(brName) || { count: 0, icon: brIcon }
    bObj.count++
    browserCounts.set(brName, bObj)

    const regName = s.region || 'ایران'
    regionCounts.set(regName, (regionCounts.get(regName) || 0) + 1)
  }

  const deviceBreakdown = Array.from(deviceCounts.entries())
    .map(([device, data]) => ({
      device,
      count: data.count,
      icon: data.icon,
      percentage: totalSessions > 0 ? Math.round((data.count / totalSessions) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count)

  const browserBreakdown = Array.from(browserCounts.entries())
    .map(([browser, data]) => ({
      browser,
      count: data.count,
      icon: data.icon,
      percentage: totalSessions > 0 ? Math.round((data.count / totalSessions) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count)

  const regionBreakdown = Array.from(regionCounts.entries())
    .map(([region, count]) => ({
      region,
      count,
      percentage: totalSessions > 0 ? Math.round((count / totalSessions) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count)

  let earliestDate: string | undefined
  let latestDate: string | undefined
  let totalHistoricalSessions = totalSessions

  if (sqliteDb) {
    try {
      const minMax = sqliteDb.prepare('SELECT MIN(timestamp) as min_ts, MAX(timestamp) as max_ts, COUNT(DISTINCT session_id) as total_s FROM analytics_events WHERE is_excluded = 0 AND is_admin = 0').get()
      if (minMax) {
        earliestDate = minMax.min_ts || undefined
        latestDate = minMax.max_ts || undefined
        if (minMax.total_s) totalHistoricalSessions = minMax.total_s
      }
    } catch {}
  }

  // PostHog-parity metrics: Retention (Unique vs Returning), Conversion Funnel, Web Vitals, Locale Breakdown
  const fpSessions = new Map<string, Set<string>>()
  const sessionPages = new Map<string, Set<string>>()
  const productSessions = new Set<string>()
  const intentSessions = new Set<string>()
  const convertedSessions = new Set<string>()
  const localeSessions = new Map<string, Set<string>>()
  let lcpSum = 0
  let lcpCount = 0
  let clsSum = 0
  let clsCount = 0
  let inpSum = 0
  let inpCount = 0
  let ttfbSum = 0
  let ttfbCount = 0
  const errorMap = new Map<string, { type: 'ui_error' | 'mobile_issue'; message: string; url: string; count: number; last_seen: string }>()

  for (const ev of events) {
    const sid = ev.session_id
    const fp = ev.fingerprint || ev.visitor_id || ev.ip_hash || sid
    if (!fpSessions.has(fp)) fpSessions.set(fp, new Set())
    fpSessions.get(fp)!.add(sid)

    const url = String(ev.url || '')
    const cleanPath = url.split('?')[0] || '/'
    if (!sessionPages.has(sid)) sessionPages.set(sid, new Set())
    if (ev.event_name !== 'heartbeat') sessionPages.get(sid)!.add(cleanPath)

    if (/^\/(en|ar)(\/|$)/.test(url)) {
      const loc = url.startsWith('/en') ? 'EN' : 'AR'
      if (!localeSessions.has(loc)) localeSessions.set(loc, new Set())
      localeSessions.get(loc)!.add(sid)
    } else {
      if (!localeSessions.has('FA')) localeSessions.set('FA', new Set())
      localeSessions.get('FA')!.add(sid)
    }

    if (
      url.includes('/products') ||
      url.includes('/services') ||
      url.includes('/facilities') ||
      url.includes('/catalog') ||
      url.includes('/resources') ||
      url.includes('/about') ||
      url.includes('/consultation') ||
      url.includes('/contact')
    ) {
      productSessions.add(sid)
    }
    const scrollVal = Number(ev.properties?.scroll_pct ?? ev.properties?.stopped_at_pct ?? ev.properties?.percent ?? ev.properties?.depth ?? 0)
    const dwellVal = Number(ev.properties?.dwell_sec ?? ev.properties?.duration_sec ?? 0)
    if (
      ev.event_name === 'tap_heat' ||
      ev.event_name === 'tap' ||
      ev.event_name === 'click' ||
      ev.event_name === 'spec_configured' ||
      ev.event_name === 'dieline_download' ||
      url.includes('/consultation') ||
      url.includes('/contact') ||
      ((ev.event_name === 'scroll_depth' || ev.event_name === 'scroll_dwell') && scrollVal >= 25) ||
      ((ev.event_name === 'page_dwell' || ev.event_name === 'scroll_dwell') && dwellVal >= 15)
    ) {
      intentSessions.add(sid)
    }
    if (isRealConversionEvent(ev)) {
      convertedSessions.add(sid)
    }
    if (ev.event_name === 'field_perf') {
      const metric = ev.properties?.metric
      const val = Number(ev.properties?.value)
      if (!Number.isNaN(val)) {
        if (metric === 'LCP') { lcpSum += val; lcpCount++ }
        if (metric === 'CLS') { clsSum += val; clsCount++ }
        if (metric === 'INP') { inpSum += val; inpCount++ }
        if (metric === 'TTFB') { ttfbSum += val; ttfbCount++ }
      }
    }
    if (ev.event_name === 'ui_error' || ev.event_name === 'mobile_issue') {
      const msg = ev.event_name === 'ui_error'
        ? String(ev.properties?.error_message || 'خطای جاوااسکریپت')
        : String(ev.properties?.type || 'مشکل نمایش موبایل')
      const cleanUrl = normalizeUrlPath(url)
      const key = `${ev.event_name}::${msg}::${cleanUrl}`
      const cur = errorMap.get(key)
      if (cur) {
        cur.count++
        if (ev.timestamp > cur.last_seen) cur.last_seen = ev.timestamp
      } else {
        errorMap.set(key, {
          type: ev.event_name,
          message: msg.slice(0, 140),
          url: cleanUrl,
          count: 1,
          last_seen: ev.timestamp
        })
      }
    }
  }

  for (const [sid, pagesSet] of sessionPages.entries()) {
    if (pagesSet.size >= 2) productSessions.add(sid)
  }

  const uniqueVisitors = fpSessions.size
  let returningVisitors = 0
  for (const sids of fpSessions.values()) {
    if (sids.size > 1) returningVisitors++
  }
  const returningRatePct = uniqueVisitors > 0 ? Math.round((returningVisitors / uniqueVisitors) * 100) : 0

  const conversionFunnel = [
    { step: 'landing', label: 'کل نشست‌های ورودی', count: totalSessions, percentage: totalSessions > 0 ? 100 : 0 },
    { step: 'browse', label: 'بازدید محصولات / خدمات', count: productSessions.size, percentage: totalSessions > 0 ? Math.round((productSessions.size / totalSessions) * 100) : 0 },
    { step: 'engage', label: 'تعامل (کلیک / ابزار محاسبه)', count: intentSessions.size, percentage: totalSessions > 0 ? Math.round((intentSessions.size / totalSessions) * 100) : 0 },
    { step: 'convert', label: 'تبدیل (استعلام / تماس / واتساپ)', count: convertedSessions.size, percentage: totalSessions > 0 ? Math.round((convertedSessions.size / totalSessions) * 100) : 0 }
  ]

  const localeBreakdown = Array.from(localeSessions.entries())
    .map(([locale, sids]) => ({
      locale,
      count: sids.size,
      percentage: totalSessions > 0 ? Math.round((sids.size / totalSessions) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count)

  return {
    total_sessions: totalSessions,
    total_pageviews: totalPageviews,
    total_events: events.length,
    avg_duration_sec: avgDurationSec,
    bounce_rate_pct: bounceRatePct,
    unique_visitors: uniqueVisitors,
    returning_visitors: returningVisitors,
    returning_rate_pct: returningRatePct,
    conversion_funnel: conversionFunnel,
    web_vitals: {
      avg_lcp_ms: lcpCount > 0 ? Math.round(lcpSum / lcpCount) : null,
      avg_cls: clsCount > 0 ? Math.round((clsSum / clsCount) * 1000) / 1000 : null,
      avg_inp_ms: inpCount > 0 ? Math.round(inpSum / inpCount) : null,
      avg_ttfb_ms: ttfbCount > 0 ? Math.round(ttfbSum / ttfbCount) : null,
      samples: lcpCount + clsCount + inpCount + ttfbCount
    },
    error_diagnostics: Array.from(errorMap.values())
      .sort((a, b) => b.count - a.count || b.last_seen.localeCompare(a.last_seen))
      .slice(0, 20),
    locale_breakdown: localeBreakdown,
    time_range: range,
    since: cutoff || undefined,
    until: until || undefined,
    total_historical_sessions: totalHistoricalSessions,
    earliest_event_date: earliestDate,
    latest_event_date: latestDate,
    utm_sources: utmSources,
    utm_campaigns: utmCampaigns,
    utm_mediums: utmMediums,
    google_queries: googleQueries,
    source_breakdown: sourceBreakdown,
    device_breakdown: deviceBreakdown,
    browser_breakdown: browserBreakdown,
    region_breakdown: regionBreakdown,
    page_flows: pageFlows,
    top_landing_pages: topLandingPages,
    hourly_timeline: hourlyTimeline,
    top_clicked_targets: topClickedTargets,
    page_interactions: pageInteractions,
    debounce_stats: {
      total_debounced_scrolls: debouncedScrollsCount,
      avg_dwell_before_stop: dwellEventsCount > 0 ? Math.round((totalDwellSecBeforeStop / dwellEventsCount) * 10) / 10 : 0,
      hesitations: hesitationsCount
    },
    excluded_fingerprints: excludedFps
  }
}

/**
 * Get real-time stats of active visitors within the last N minutes (deduplicated by visitor_id/fingerprint/ip_hash)
 */
export function getLiveRealTimeStats(
  minutes = 5,
  excludeAdmin = true,
  includeExcluded = false,
  onlyAdmin = false
): LiveRealTimeStats {
  initDb()
  const cutoff = new Date(Date.now() - minutes * 60 * 1000).toISOString()
  const excludedFps = new Set(getExcludedFingerprints())
  const ownerReg = getOwnerRegistryCached()

  let recentEvents: StoredAnalyticsEvent[] = []
  if (sqliteDb) {
    try {
      const query = `
        SELECT * FROM analytics_events
        WHERE timestamp >= ?
        ORDER BY timestamp DESC
        LIMIT 800
      `
      const rows = sqliteDb.prepare(query).all(cutoff)
      recentEvents = rows.map(rowToEvent)
    } catch (err) {
      recentEvents = fallbackMemoryEvents.filter(e => e.timestamp >= cutoff)
    }
  } else {
    recentEvents = fallbackMemoryEvents.filter(e => e.timestamp >= cutoff)
  }

  // Filter exclusions, bots, bot farms, and admin
  const liveBotFps = detectBotFarmFingerprints(recentEvents)
  recentEvents = recentEvents.filter((e) =>
    shouldKeepEvent(e, { excludeAdmin, includeExcluded, onlyAdmin, ownerReg, localExcludedFps: excludedFps, botFarmFps: liveBotFps })
  )

  // Get active sessions (deduplicated into unique visitors)
  const activeSessions = getSessionList({
    limit: 80,
    includeExcluded,
    excludeAdmin,
    onlyAdmin,
    since: cutoff
  })

  const uniqueVisitorKeys = new Set<string>()
  const pageVisitorsMap = new Map<string, Set<string>>()
  for (const s of activeSessions) {
    const actorKey = s.fingerprint || s.visitor_id || s.ip_hash || s.session_id
    uniqueVisitorKeys.add(actorKey)
    const current = s.current_page || (s.pages && s.pages[s.pages.length - 1])
    if (current) {
      if (!pageVisitorsMap.has(current)) pageVisitorsMap.set(current, new Set())
      pageVisitorsMap.get(current)!.add(actorKey)
    }
  }

  const activePages = Array.from(pageVisitorsMap.entries())
    .map(([url, actors]) => ({ url, count: actors.size, active_users: actors.size }))
    .sort((a, b) => b.count - a.count)

  const liveEvents = recentEvents
    .filter(e => e.event_name !== 'heartbeat')
    .slice(0, 40)
    .map(e => ({
      id: e.id,
      event_name: e.event_name,
      session_id: e.session_id,
      visitor_id: e.visitor_id || null,
      timestamp: e.timestamp,
      url: e.url,
      label: e.properties?.target_label || e.properties?.title || undefined,
      fingerprint: e.fingerprint || undefined,
      is_admin: Boolean(e.is_admin),
      ip: e.ip || undefined,
      region: e.region || undefined,
      user_agent: e.user_agent || undefined
    }))

  return {
    active_visitors: uniqueVisitorKeys.size,
    active_sessions: activeSessions,
    live_events: liveEvents,
    active_pages: activePages,
    timestamp: new Date().toISOString()
  }
}

export function resolveSessionActorKey(s: Pick<SessionSummary, 'visitor_id' | 'fingerprint' | 'ip_hash' | 'session_id'>): string {
  return s.fingerprint || s.visitor_id || s.ip_hash || s.session_id
}

export function computeShortActorId(actorKey: string): string {
  return createHash('sha1').update(actorKey).digest('hex').slice(0, 10)
}

function queryEventsInRange(cutoff: string | null, until: string | null): StoredAnalyticsEvent[] {
  if (sqliteDb) {
    try {
      let query = 'SELECT * FROM analytics_events WHERE 1=1'
      const params: any[] = []
      if (cutoff) {
        query += ' AND timestamp >= ?'
        params.push(cutoff)
      }
      if (until) {
        query += ' AND timestamp <= ?'
        params.push(until)
      }
      query += ' ORDER BY timestamp DESC LIMIT 25000'
      const rows = sqliteDb.prepare(query).all(...params)
      return rows.map(rowToEvent).reverse()
    } catch {}
  }
  return fallbackMemoryEvents
    .filter((e) => (!cutoff || e.timestamp >= cutoff) && (!until || e.timestamp <= until))
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
}

function extractVisitorAggregates(
  sessions: SessionSummary[],
  events: StoredAnalyticsEvent[],
  ownerReg: ReturnType<typeof getOwnerRegistryCached>
) {
  const sessionToActor = new Map<string, string>()
  const onlineCutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString()

  interface ActorBucket {
    actor_key: string
    sessions: SessionSummary[]
    visitor_id: string | null
    fingerprint: string | null
    ip: string | null
    ip_hash: string | null
    region: string | null
    user_agent: string | null
    alias: string | null
    is_excluded: boolean
    is_admin: boolean
    is_online: boolean
    first_seen: string
    last_seen: string
    total_duration_sec: number
    total_events: number
    total_taps: number
    max_scroll_pct: number
    total_dwell_sec: number
    device: { name: string; icon: string; os?: string; os_version?: string; model?: string; type: string }
    browser: { name: string; icon: string; version?: string }
    device_meta: Record<string, any> | null
    current_page: string
    page_trail: Array<{ url: string; timestamp: string }>
    source_type: SessionSummary['source_type']
    referrer: string | null
    utm_source: string | null
    utm_medium: string | null
    utm_campaign: string | null
    search_query: string | null
    pagesMap: Map<string, UniqueVisitorPageSummary>
    clicksMap: Map<string, UniqueVisitorClickTarget>
    conversions: Set<string>
    timeline: UniqueVisitorTimelineItem[]
    att: AttentionAcc
    attribution: Record<string, any> | null
    copies: Array<{ text: string; kind: string; url: string; timestamp: string }>
  }

  const buckets = new Map<string, ActorBucket>()

  // Sessions arrive sorted newest-first from getSessionList
  for (const s of sessions) {
    const actorKey = resolveSessionActorKey(s)
    sessionToActor.set(s.session_id, actorKey)

    let b = buckets.get(actorKey)
    if (!b) {
      const alias =
        (s.fingerprint && ownerReg.aliases?.[s.fingerprint]) ||
        (s.visitor_id && ownerReg.aliases?.[s.visitor_id]) ||
        ownerReg.aliases?.[actorKey] ||
        null

      b = {
        actor_key: actorKey,
        sessions: [],
        visitor_id: s.visitor_id || null,
        fingerprint: s.fingerprint || null,
        ip: s.ip || null,
        ip_hash: s.ip_hash || null,
        region: s.region || null,
        user_agent: s.user_agent || null,
        alias,
        is_excluded: Boolean(s.is_excluded),
        is_admin: Boolean(s.is_admin),
        is_online: s.last_seen >= onlineCutoff,
        first_seen: s.first_seen,
        last_seen: s.last_seen,
        total_duration_sec: 0,
        total_events: 0,
        total_taps: 0,
        max_scroll_pct: 0,
        total_dwell_sec: 0,
        device: s.device || { name: 'نامشخص', icon: 'desktop', os: 'Unknown', type: 'desktop' },
        browser: s.browser || { name: 'نامشخص', icon: 'globe' },
        device_meta: null,
        current_page: s.current_page || (s.pages?.[s.pages.length - 1] || '/'),
        page_trail: [],
        source_type: s.source_type || 'direct',
        referrer: s.referrer || null,
        utm_source: s.utm_source || null,
        utm_medium: s.utm_medium || null,
        utm_campaign: s.utm_campaign || null,
        search_query: s.search_query || null,
        pagesMap: new Map(),
        clicksMap: new Map(),
        conversions: new Set(),
        timeline: [],
        att: createAttentionAcc(),
        attribution: null,
        copies: []
      }
      buckets.set(actorKey, b)
    }

    b.sessions.push(s)
    if (!b.visitor_id && s.visitor_id) b.visitor_id = s.visitor_id
    if (!b.fingerprint && s.fingerprint) b.fingerprint = s.fingerprint
    if (!b.ip && s.ip) b.ip = s.ip
    if (!b.ip_hash && s.ip_hash) b.ip_hash = s.ip_hash
    if (!b.region && s.region) b.region = s.region
    if (!b.user_agent && s.user_agent) b.user_agent = s.user_agent
    if (!b.referrer && s.referrer) b.referrer = s.referrer
    if (!b.utm_source && s.utm_source) b.utm_source = s.utm_source
    if (!b.utm_medium && s.utm_medium) b.utm_medium = s.utm_medium
    if (!b.utm_campaign && s.utm_campaign) b.utm_campaign = s.utm_campaign
    if (!b.search_query && s.search_query) b.search_query = s.search_query
    // Sessions arrive newest-first; keep overwriting so the OLDEST (true first touch) wins
    if (s.attribution) b.attribution = s.attribution
    if (s.source_type && b.source_type === 'direct' && s.source_type !== 'direct') b.source_type = s.source_type
    if (!b.alias) {
      b.alias =
        (s.fingerprint && ownerReg.aliases?.[s.fingerprint]) ||
        (s.visitor_id && ownerReg.aliases?.[s.visitor_id]) ||
        null
    }
    if (s.is_excluded) b.is_excluded = true
    if (s.is_admin) b.is_admin = true
    if (s.last_seen >= onlineCutoff) b.is_online = true
    if (s.first_seen < b.first_seen) b.first_seen = s.first_seen
    if (s.last_seen > b.last_seen) b.last_seen = s.last_seen

    b.total_duration_sec += Math.max(0, Number(s.duration_sec || 0))
    b.total_events += Math.max(0, Number(s.event_count || 0))
    b.total_taps += Math.max(0, Number(s.tap_count || 0))

    for (const pUrl of s.pages || []) {
      const cleanUrl = pUrl || '/'
      if (!b.pagesMap.has(cleanUrl)) {
        b.pagesMap.set(cleanUrl, { url: cleanUrl, views: 0, dwell_sec: 0, max_scroll_pct: 0 })
      }
      if (cleanUrl.includes('/consultation')) {
        b.conversions.add('ورود به صفحه مشاوره/استعلام')
      }
    }
  }

  for (const ev of events) {
    const actorKey = sessionToActor.get(ev.session_id)
    if (!actorKey) continue
    const b = buckets.get(actorKey)
    if (!b) continue

    const pageUrl = normalizeUrlPath(ev.url || '/')
    if (!b.pagesMap.has(pageUrl)) {
      b.pagesMap.set(pageUrl, { url: pageUrl, views: 0, dwell_sec: 0, max_scroll_pct: 0 })
    }
    const pAgg = b.pagesMap.get(pageUrl)!

    const props = ev.properties || {}
    const scrollPct = Number(props.scroll_pct ?? props.stopped_at_pct ?? props.percent ?? props.depth ?? 0)
    if (Number.isFinite(scrollPct) && scrollPct > 0 && scrollPct <= 100) {
      if (scrollPct > pAgg.max_scroll_pct) pAgg.max_scroll_pct = Math.round(scrollPct)
      if (scrollPct > b.max_scroll_pct) b.max_scroll_pct = Math.round(scrollPct)
    }

    const dwellSec = Number(props.dwell_sec ?? props.duration_sec ?? 0)
    const pvDelta = accumulateAttention(b.att, ev)
    if (pvDelta !== null) {
      // New cumulative per-page-view dwell: sum visible-time deltas (background time excluded)
      if (pvDelta > 0) {
        pAgg.dwell_sec += Math.round(pvDelta)
        b.total_dwell_sec += Math.round(pvDelta)
      }
    } else if (Number.isFinite(dwellSec) && dwellSec > 0 && dwellSec < 7200) {
      if (ev.event_name === 'page_dwell' || ev.event_name === 'scroll_dwell' || ev.event_name === 'page_exit' || ev.event_name === 'heartbeat') {
        const rounded = Math.round(dwellSec)
        if (rounded > pAgg.dwell_sec) {
          b.total_dwell_sec += Math.max(0, rounded - pAgg.dwell_sec)
          pAgg.dwell_sec = rounded
        }
      }
    }

    if (ev.event_name === 'page_view') {
      pAgg.views += 1
      if (props.device_meta && typeof props.device_meta === 'object') {
        b.device_meta = { ...(b.device_meta || {}), ...props.device_meta }
      }
      b.current_page = pageUrl
      const lastTrail = b.page_trail[b.page_trail.length - 1]
      if (!lastTrail || lastTrail.url !== pageUrl) {
        b.page_trail.push({ url: pageUrl, timestamp: ev.timestamp })
      }
      b.timeline.push({
        timestamp: ev.timestamp,
        event_name: 'page_view',
        url: pageUrl,
        label: props.title ? String(props.title).slice(0, 60) : undefined
      })
    } else if (ev.event_name === 'tap' || ev.event_name === 'click' || ev.event_name === 'rage_tap' || ev.event_name === 'tap_heat') {
      const targetId = String(props.target_id || props.element_id || props.tag || 'element')
      const label = String(props.target_label || props.text || props.aria_label || targetId).trim().slice(0, 80)
      const cKey = `${targetId}::${label}`
      const existing = b.clicksMap.get(cKey)
      if (existing) {
        existing.count += 1
      } else {
        b.clicksMap.set(cKey, { target_id: targetId, label, count: 1 })
      }
      b.timeline.push({
        timestamp: ev.timestamp,
        event_name: ev.event_name,
        url: pageUrl,
        label
      })
    } else if (
      ev.event_name === 'dieline_download' ||
      ev.event_name === 'spec_configured' ||
      ev.event_name === 'sales_handoff' ||
      ev.event_name === 'volume_inquired' ||
      ev.event_name === 'consultation_submit' ||
      ev.event_name === 'lead_submitted'
    ) {
      const convMap: Record<string, string> = {
        dieline_download: 'دانلود قالب برش',
        spec_configured: 'تنظیم مشخصات بسته‌بندی',
        sales_handoff: 'ارتباط با فروش / واتساپ',
        volume_inquired: 'استعلام تیراژ',
        consultation_submit: 'ثبت فرم مشاوره',
        lead_submitted: 'ثبت درخواست استعلام'
      }
      b.conversions.add(convMap[ev.event_name] || ev.event_name)
      b.timeline.push({
        timestamp: ev.timestamp,
        event_name: ev.event_name,
        url: pageUrl,
        label: convMap[ev.event_name] || String(props.target_label || ev.event_name)
      })
    } else if (ev.event_name === 'tab_return') {
      const away = Math.round(Number(props.away_sec || 0))
      if (away >= 3) {
        b.timeline.push({ timestamp: ev.timestamp, event_name: 'tab_return', url: pageUrl, dwell_sec: away })
      }
    } else if (ev.event_name === 'text_copy') {
      const text = String(props.text || '').slice(0, 120)
      const kind = String(props.kind || 'text')
      b.copies.push({ text, kind, url: pageUrl, timestamp: ev.timestamp })
      if (kind === 'phone' || kind === 'email' || kind === 'address') {
        b.conversions.add(kind === 'phone' ? 'کپی شماره تماس' : kind === 'email' ? 'کپی ایمیل' : 'کپی آدرس')
      }
      b.timeline.push({ timestamp: ev.timestamp, event_name: 'text_copy', url: pageUrl, label: text.slice(0, 60) })
    } else if ((ev.event_name === 'scroll_depth' || ev.event_name === 'scroll_dwell') && scrollPct >= 25) {
      b.timeline.push({
        timestamp: ev.timestamp,
        event_name: ev.event_name,
        url: pageUrl,
        scroll_pct: Math.round(scrollPct)
      })
    }
  }

  return buckets
}

function normalizeUrlPath(rawUrl: string): string {
  try {
    if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
      const u = new URL(rawUrl)
      return u.pathname || '/'
    }
  } catch {}
  return rawUrl.split('?')[0] || '/'
}

function parseDims(raw?: string | null): [number, number] {
  if (!raw || typeof raw !== 'string') return [0, 0]
  const m = raw.match(/(\d+)\s*[x×]\s*(\d+)/i)
  if (!m) return [0, 0]
  return [Number(m[1]) || 0, Number(m[2]) || 0]
}

function hasIranianUserSignal(deviceMeta?: import('../../types/telemetry').DeviceMeta | null): boolean {
  if (!deviceMeta) return false
  const tz = String(deviceMeta.timezone || '').toLowerCase()
  const lang = `${deviceMeta.language || ''} ${deviceMeta.languages || ''}`.toLowerCase()
  return tz.includes('tehran') || tz.includes('iran') || /\bfa\b|fa-ir/.test(lang)
}

function resolveBotMetadata(
  input: {
    fingerprint: string | null
    userAgent: string | null
    region?: string | null
    deviceMeta?: import('../../types/telemetry').DeviceMeta | null
    maxScrollPct?: number
    totalTaps?: number
    conversionsCount?: number
  },
  botFarmDetails: Map<string, { distinctVids: number; distinctIps: number; regions: string[] }>
): {
  is_bot: boolean
  bot_reason: string | null
  bot_signals: import('../../types/telemetry').BotDetectionSignals | null
} {
  const { fingerprint, userAgent, region, deviceMeta } = input
  const farm = fingerprint ? botFarmDetails.get(fingerprint) : undefined
  if (farm) {
    return {
      is_bot: true,
      bot_reason: 'بات‌فارم / اسکرپر با پروکسی چرخشی',
      bot_signals: {
        kind: 'bot_farm',
        distinct_visitor_ids: farm.distinctVids,
        distinct_ips: farm.distinctIps,
        regions: farm.regions,
        threshold_vids: 3,
        threshold_ips: 3
      }
    }
  }
  if (isBotUserAgent(userAgent)) {
    return {
      is_bot: true,
      bot_reason: 'ربات یا خزنده خودکار (User-Agent ربات)',
      bot_signals: {
        kind: 'bot_ua',
        distinct_visitor_ids: 1,
        distinct_ips: 1,
        regions: region ? [region] : [],
        threshold_vids: 3,
        threshold_ips: 3
      }
    }
  }

  // Headless / automated browser hardware-physics checks.
  // Iranian users on VPNs (Asia/Tehran timezone or Persian language) are NEVER flagged for foreign IP or quick bounces.
  const isIranian = hasIranianUserSignal(deviceMeta)
  const zeroEngagement =
    (input.maxScrollPct || 0) === 0 &&
    (input.totalTaps || 0) === 0 &&
    (input.conversionsCount || 0) === 0

  const indicators: string[] = []
  if (deviceMeta) {
    const [sw, sh] = parseDims(deviceMeta.screen)
    const [vw, vh] = parseDims(deviceMeta.viewport)
    const cores = typeof deviceMeta.cpu_cores === 'number' ? deviceMeta.cpu_cores : 0
    const rtt = typeof deviceMeta.rtt_ms === 'number' ? deviceMeta.rtt_ms : null
    const tz = String(deviceMeta.timezone || '').trim().toUpperCase()

    if (vw > 5000 || vh > 5000) {
      indicators.push(`ارتفاع/عرض غیرواقعی پنجره (${deviceMeta.viewport})`)
    } else if (sw > 0 && sh > 0 && vw > 0 && vh > 0 && (vw > sw + 50 || vh > sh + 50)) {
      indicators.push(`پنجره بزرگ‌تر از نمایشگر (${deviceMeta.viewport} > ${deviceMeta.screen})`)
    }

    if (cores >= 32 && zeroEngagement) {
      indicators.push(`پردازنده سروری (${cores} هسته) بدون تعامل انسانی`)
    }

    if (!isIranian && zeroEngagement && rtt === 0 && tz === 'UTC') {
      indicators.push('تأخیر شبکه ۰ms در منطقه زمانی UTC بدون اسکرول/کلیک')
    }

    const ua = String(userAgent || '')
    const chromeMatch = ua.match(/Chrome\/(\d+)\./)
    const chromeMajor = chromeMatch ? Number(chromeMatch[1]) : 0
    if (
      !isIranian &&
      zeroEngagement &&
      chromeMajor > 0 &&
      chromeMajor < 115 &&
      rtt === 0 &&
      deviceMeta.screen &&
      deviceMeta.viewport &&
      deviceMeta.screen === deviceMeta.viewport
    ) {
      indicators.push(`مرورگر قدیمی Chrome ${chromeMajor} با تأخیر ۰ms و تطابق کامل پنجره با نمایشگر`)
    }
  }

  const uaLower = String(userAgent || '').toLowerCase()
  if (
    !isIranian &&
    uaLower.includes('x11; linux') &&
    !uaLower.includes('android') &&
    DATACENTER_BOT_CITIES.test(region || '')
  ) {
    indicators.push(`لینوکس دسکتاپ از دیتاسنتر (${region})`)
  }

  if (indicators.length > 0) {
    return {
      is_bot: true,
      bot_reason: 'مرورگر خودکار / هدلس (ناهنجاری سخت‌افزاری یا دیتاسنتر)',
      bot_signals: {
        kind: 'headless_hardware',
        distinct_visitor_ids: 1,
        distinct_ips: 1,
        regions: region ? [region] : [],
        threshold_vids: 3,
        threshold_ips: 3,
        indicators
      }
    }
  }

  return { is_bot: false, bot_reason: null, bot_signals: null }
}

export function getUniqueUsersList(options: TelemetryQueryOptions = {}): UniqueVisitorSummary[] {
  initDb()
  const excludeAdmin = options.excludeAdmin !== false
  const includeExcluded = options.includeExcluded ?? false
  const includeBots = options.includeBots ?? includeExcluded
  const cutoff = getTimeRangeCutoff(options.timeRange, options.since)
  const until = options.until ? new Date(options.until).toISOString() : null
  const limit = options.limit ?? 200

  const sessions = getSessionList({
    ...options,
    limit: 500,
    excludeAdmin,
    includeExcluded,
    includeBots,
    onlyAdmin: options.onlyAdmin
  })

  if (sessions.length === 0) return []

  const events = queryEventsInRange(cutoff, until)
  const ownerReg = getOwnerRegistryCached()
  const botFarmDetails = detectBotFarmDetails(events)
  const buckets = extractVisitorAggregates(sessions, events, ownerReg)

  const list: UniqueVisitorSummary[] = []
  for (const b of buckets.values()) {
    const pages = Array.from(b.pagesMap.values()).map((p) => ({
      ...p,
      views: Math.max(1, p.views)
    }))
    const totalPageviews = pages.reduce((acc, p) => acc + p.views, 0)
    const clickedTargets = Array.from(b.clicksMap.values())
      .sort((a, c) => c.count - a.count)
      .slice(0, 15)

    const sortedTrail = b.page_trail
      .slice()
      .sort((a, c) => a.timestamp.localeCompare(c.timestamp))
      .filter((pt, idx, arr) => idx === 0 || arr[idx - 1].url !== pt.url)
      .slice(-40)

    const botMeta = resolveBotMetadata(
      {
        fingerprint: b.fingerprint,
        userAgent: b.user_agent,
        region: b.region,
        deviceMeta: b.device_meta,
        maxScrollPct: b.max_scroll_pct,
        totalTaps: b.total_taps,
        conversionsCount: b.conversions.size
      },
      botFarmDetails
    )
    list.push({
      actor_key: b.actor_key,
      short_id: computeShortActorId(b.actor_key),
      visitor_id: b.visitor_id,
      fingerprint: b.fingerprint,
      ip: b.ip,
      ip_hash: b.ip_hash,
      region: b.region,
      user_agent: b.user_agent,
      alias: b.alias,
      is_excluded: b.is_excluded,
      is_admin: b.is_admin,
      is_online: b.is_online,
      is_bot: botMeta.is_bot,
      bot_reason: botMeta.bot_reason,
      bot_signals: botMeta.bot_signals,
      first_seen: b.first_seen,
      last_seen: b.last_seen,
      total_duration_sec: b.total_duration_sec,
      session_count: b.sessions.length,
      total_pageviews: totalPageviews,
      total_events: b.total_events,
      total_taps: b.total_taps,
      max_scroll_pct: b.max_scroll_pct,
      total_dwell_sec: Math.max(b.total_dwell_sec, b.total_duration_sec),
      device: b.device,
      browser: b.browser,
      device_meta: b.device_meta,
      current_page: sortedTrail[sortedTrail.length - 1]?.url || b.current_page || pages[0]?.url || '/',
      page_trail: sortedTrail,
      source_type: b.source_type,
      referrer: b.referrer,
      utm_source: b.utm_source,
      utm_medium: b.utm_medium,
      utm_campaign: b.utm_campaign,
      search_query: b.search_query,
      pages,
      clicked_targets: clickedTargets,
      conversions: Array.from(b.conversions),
      session_ids: b.sessions.map((s) => s.session_id),
      attention: b.att.hasData ? { ...b.att.totals } : null,
      attribution: b.attribution,
      copies: b.copies.slice(-20)
    })
  }

  return list
    .sort((a, b) => b.last_seen.localeCompare(a.last_seen))
    .slice(0, limit)
}

export function getUniqueUserDetail(
  actorKeyOrShortId: string,
  options: TelemetryQueryOptions = {}
): UniqueVisitorDetail | null {
  if (!actorKeyOrShortId) return null
  initDb()
  const excludeAdmin = options.excludeAdmin !== false
  const includeExcluded = options.includeExcluded ?? true
  const cutoff = getTimeRangeCutoff(options.timeRange, options.since)
  const until = options.until ? new Date(options.until).toISOString() : null

  const sessions = getSessionList({
    ...options,
    limit: 500,
    excludeAdmin,
    includeExcluded,
    includeBots: true,
    onlyAdmin: options.onlyAdmin
  })
  if (sessions.length === 0) return null

  const events = queryEventsInRange(cutoff, until)
  const ownerReg = getOwnerRegistryCached()
  const botFarmDetails = detectBotFarmDetails(events)
  const buckets = extractVisitorAggregates(sessions, events, ownerReg)

  let matchedBucket: ReturnType<typeof extractVisitorAggregates> extends Map<string, infer V> ? V | undefined : never
  for (const b of buckets.values()) {
    if (b.actor_key === actorKeyOrShortId || computeShortActorId(b.actor_key) === actorKeyOrShortId) {
      matchedBucket = b
      break
    }
  }
  if (!matchedBucket) return null

  const pages = Array.from(matchedBucket.pagesMap.values()).map((p) => ({
    ...p,
    views: Math.max(1, p.views)
  }))
  const totalPageviews = pages.reduce((acc, p) => acc + p.views, 0)
  const clickedTargets = Array.from(matchedBucket.clicksMap.values()).sort((a, c) => c.count - a.count)

  // Deduplicate adjacent identical timeline items within 2s
  const cleanTimeline: UniqueVisitorTimelineItem[] = []
  for (const item of matchedBucket.timeline) {
    const prev = cleanTimeline[cleanTimeline.length - 1]
    if (prev && prev.event_name === item.event_name && prev.url === item.url && prev.label === item.label) {
      const dt = Math.abs(new Date(item.timestamp).getTime() - new Date(prev.timestamp).getTime())
      if (dt < 2000) continue
    }
    cleanTimeline.push(item)
  }

  const sortedTrail = matchedBucket.page_trail
    .slice()
    .sort((a, c) => a.timestamp.localeCompare(c.timestamp))
    .filter((pt, idx, arr) => idx === 0 || arr[idx - 1].url !== pt.url)
    .slice(-60)

  const botMeta = resolveBotMetadata(
    {
      fingerprint: matchedBucket.fingerprint,
      userAgent: matchedBucket.user_agent,
      region: matchedBucket.region,
      deviceMeta: matchedBucket.device_meta,
      maxScrollPct: matchedBucket.max_scroll_pct,
      totalTaps: matchedBucket.total_taps,
      conversionsCount: matchedBucket.conversions.size
    },
    botFarmDetails
  )
  return {
    actor_key: matchedBucket.actor_key,
    short_id: computeShortActorId(matchedBucket.actor_key),
    visitor_id: matchedBucket.visitor_id,
    fingerprint: matchedBucket.fingerprint,
    ip: matchedBucket.ip,
    ip_hash: matchedBucket.ip_hash,
    region: matchedBucket.region,
    user_agent: matchedBucket.user_agent,
    alias: matchedBucket.alias,
    is_excluded: matchedBucket.is_excluded,
    is_admin: matchedBucket.is_admin,
    is_online: matchedBucket.is_online,
    is_bot: botMeta.is_bot,
    bot_reason: botMeta.bot_reason,
    bot_signals: botMeta.bot_signals,
    first_seen: matchedBucket.first_seen,
    last_seen: matchedBucket.last_seen,
    total_duration_sec: matchedBucket.total_duration_sec,
    session_count: matchedBucket.sessions.length,
    total_pageviews: totalPageviews,
    total_events: matchedBucket.total_events,
    total_taps: matchedBucket.total_taps,
    max_scroll_pct: matchedBucket.max_scroll_pct,
    total_dwell_sec: Math.max(matchedBucket.total_dwell_sec, matchedBucket.total_duration_sec),
    device: matchedBucket.device,
    browser: matchedBucket.browser,
    device_meta: matchedBucket.device_meta,
    current_page: sortedTrail[sortedTrail.length - 1]?.url || matchedBucket.current_page || pages[0]?.url || '/',
    page_trail: sortedTrail,
    source_type: matchedBucket.source_type,
    referrer: matchedBucket.referrer,
    utm_source: matchedBucket.utm_source,
    utm_medium: matchedBucket.utm_medium,
    utm_campaign: matchedBucket.utm_campaign,
    search_query: matchedBucket.search_query,
    pages,
    clicked_targets: clickedTargets,
    conversions: Array.from(matchedBucket.conversions),
    session_ids: matchedBucket.sessions.map((s) => s.session_id),
    attention: matchedBucket.att.hasData ? { ...matchedBucket.att.totals } : null,
    attribution: matchedBucket.attribution,
    copies: matchedBucket.copies.slice(-20),
    sessions: matchedBucket.sessions,
    timeline: cleanTimeline.slice(-40)
  }
}
