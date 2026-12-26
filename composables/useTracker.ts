// composables/useTracker.ts
import type { TelemetryEventMap, TelemetryEventName, ClientTelemetryPayload } from '~/types/telemetry'

const FLUSH_INTERVAL_MS = 1500 // 1.5 seconds for snappy updates
const QUEUE_BATCH_LIMIT = 5 // Auto-flush at 5 items
const SESSION_STORAGE_KEY = 'najm_telemetry_sid'
const LAST_ACTIVITY_KEY = 'najm_telemetry_last_act'
const FINGERPRINT_STORAGE_KEY = 'najm_telemetry_fp'
const VISITOR_STORAGE_KEY = 'najm_telemetry_vid'
const EXCLUDED_STORAGE_KEY = 'najm_telemetry_excluded'
const SESSION_TIMEOUT_MS = 30 * 60 * 1000 // 30 minutes inactivity expiry

let memSessionId = ''
let memVisitorId = ''
let memFingerprint = ''
let clientQueue: ClientTelemetryPayload[] = []
let flushTimer: any = null
let isDispatching = false

function readCookieValue(name: string): string {
  if (typeof document === 'undefined') return ''
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`))
  return match ? decodeURIComponent(match[1]) : ''
}

function writeFirstPartyCookie(name: string, val: string, maxAgeSec = 60 * 60 * 24 * 365) {
  if (typeof document === 'undefined') return
  try {
    document.cookie = `${name}=${encodeURIComponent(val)}; path=/; max-age=${maxAgeSec}; SameSite=Lax`
  } catch {}
}

export function getVisitorId(): string {
  if (typeof window === 'undefined') return 'ssr_vid'
  if (memVisitorId) return memVisitorId

  try {
    const fromCookie = readCookieValue('najm_vid')
    const fromLs = localStorage.getItem(VISITOR_STORAGE_KEY) || ''
    const existing = fromCookie || fromLs
    if (existing) {
      memVisitorId = existing
      if (!fromCookie) writeFirstPartyCookie('najm_vid', existing)
      if (!fromLs) localStorage.setItem(VISITOR_STORAGE_KEY, existing)
      return memVisitorId
    }

    const vid =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `vid_${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`
        : `vid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`

    memVisitorId = vid
    localStorage.setItem(VISITOR_STORAGE_KEY, vid)
    writeFirstPartyCookie('najm_vid', vid)
    return memVisitorId
  } catch {
    if (!memVisitorId) {
      memVisitorId = `vid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
    }
    return memVisitorId
  }
}

function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `sid_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`
  }
  return `sid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

/**
 * Generate lightweight, deterministic client fingerprint based on browser traits
 */
export function getClientFingerprint(): string {
  if (typeof window === 'undefined') return 'ssr_fp'
  if (memFingerprint) return memFingerprint

  try {
    const fromCookie = readCookieValue('najm_fp')
    const existing = localStorage.getItem(FINGERPRINT_STORAGE_KEY) || fromCookie
    if (existing) {
      memFingerprint = existing
      if (!fromCookie) writeFirstPartyCookie('najm_fp', existing)
      return memFingerprint
    }

    const nav = window.navigator
    const screen = window.screen
    const components = [
      nav.userAgent || '',
      nav.language || '',
      (nav.languages || []).join(','),
      screen.width + 'x' + screen.height,
      screen.colorDepth || '',
      new Date().getTimezoneOffset(),
      nav.hardwareConcurrency || '',
      nav.platform || ''
    ].join('###')

    // Simple fast 32-bit FNV-1a hash
    let hash = 2166136261
    for (let i = 0; i < components.length; i++) {
      hash ^= components.charCodeAt(i)
      hash = Math.imul(hash, 16777619)
    }
    const fp = 'fp_' + (hash >>> 0).toString(16).padStart(8, '0')
    localStorage.setItem(FINGERPRINT_STORAGE_KEY, fp)
    writeFirstPartyCookie('najm_fp', fp)
    memFingerprint = fp
    return memFingerprint
  } catch {
    if (!memFingerprint) {
      memFingerprint = 'fp_' + Math.random().toString(36).slice(2, 10)
    }
    return memFingerprint
  }
}

/**
 * Multi-signal client owner/admin detection across all tabs & sessions
 */
export function isOwnerClient(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const hasAdminSession =
      Boolean(readCookieValue('pb_admin')) ||
      Boolean(readCookieValue('pb_dash_profile')) ||
      readCookieValue('najm_owner') === '1'
    const p = window.location.pathname || ''
    const isAdminContext = p.startsWith('/dash') || p.startsWith('/admin') || window.location.search.includes('edit=true')
    const lsExcluded = localStorage.getItem(EXCLUDED_STORAGE_KEY) === 'true'

    if (hasAdminSession || isAdminContext) {
      if (readCookieValue('najm_owner') !== '1') {
        writeFirstPartyCookie('najm_owner', '1')
      }
      if (!lsExcluded) {
        localStorage.setItem(EXCLUDED_STORAGE_KEY, 'true')
      }
      return true
    }
    return lsExcluded
  } catch {
    return false
  }
}

/**
 * Check if the current device/admin has marked themselves as excluded
 */
export function isDeviceExcluded(): boolean {
  return isOwnerClient()
}

/**
 * Toggle excluding this browser/device from analytics
 */
export function setDeviceExcluded(excluded: boolean): void {
  if (typeof window === 'undefined') return
  try {
    if (excluded) {
      localStorage.setItem(EXCLUDED_STORAGE_KEY, 'true')
      writeFirstPartyCookie('najm_owner', '1')
    } else {
      localStorage.removeItem(EXCLUDED_STORAGE_KEY)
      writeFirstPartyCookie('najm_owner', '0', 0)
    }
  } catch {}
}

export function getTelemetrySessionId(): string {
  if (typeof window === 'undefined') return 'ssr_session'

  try {
    const now = Date.now()
    const lastAct = Number(sessionStorage.getItem(LAST_ACTIVITY_KEY) || 0)
    const isExpired = lastAct > 0 && now - lastAct > SESSION_TIMEOUT_MS

    if (memSessionId && !isExpired) {
      sessionStorage.setItem(LAST_ACTIVITY_KEY, String(now))
      return memSessionId
    }

    const existing = sessionStorage.getItem(SESSION_STORAGE_KEY)
    if (existing && !isExpired) {
      sessionStorage.setItem(LAST_ACTIVITY_KEY, String(now))
      memSessionId = existing
      return memSessionId
    }

    // Inactivity timeout reached or initial session -> generate fresh session
    const newId = generateSessionId()
    sessionStorage.setItem(SESSION_STORAGE_KEY, newId)
    sessionStorage.setItem(LAST_ACTIVITY_KEY, String(now))
    memSessionId = newId
    return memSessionId
  } catch {
    // Private mode fallback
    if (!memSessionId) {
      memSessionId = generateSessionId()
    }
    return memSessionId
  }
}

/**
 * Dispatch events payload to ingestion endpoint via sendBeacon or fetch keepalive
 */
function sendPayload(batch: ClientTelemetryPayload[]) {
  if (!batch || batch.length === 0) return

  const jsonStr = JSON.stringify(batch)
  const endpoint = '/api/t'

  // Attempt sendBeacon with text/plain (CORS safelisted, 0 preflight, 100% reliable)
  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    try {
      const blob = new Blob([jsonStr], { type: 'text/plain' })
      const queued = navigator.sendBeacon(endpoint, blob)
      if (queued) return
    } catch {}
  }

  // Fallback to fetch with keepalive: true
  if (typeof fetch === 'function') {
    try {
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: jsonStr,
        keepalive: true,
        priority: 'low'
      }).catch(() => {})
    } catch {}
  }
}

/**
 * Flush all currently queued client events immediately
 */
export function flushClientTelemetryQueue(): void {
  if (flushTimer) {
    clearTimeout(flushTimer)
    flushTimer = null
  }

  if (clientQueue.length === 0) return

  const batch = clientQueue
  clientQueue = []
  sendPayload(batch)
}

function scheduleQueueFlush() {
  if (flushTimer) return

  // Adaptive interval: if mobile user is on metered/slow data, batch less aggressively to conserve battery & bandwidth
  const navAny = typeof navigator !== 'undefined' ? (navigator as any) : null
  const isDataSaver = navAny?.connection?.saveData || ['slow-2g', '2g'].includes(navAny?.connection?.effectiveType)
  const interval = isDataSaver ? 3500 : FLUSH_INTERVAL_MS

  flushTimer = setTimeout(() => {
    flushTimer = null
    flushClientTelemetryQueue()
  }, interval)
}

/**
 * Ultra-fast O(1) referrer and search/AI channel classifier
 */
export function classifyReferrer(ref?: string | null): {
  source: string
  category: 'search' | 'ai' | 'social' | 'direct' | 'referral'
} {
  if (!ref) return { source: 'Direct / None', category: 'direct' }
  const lower = ref.toLowerCase()

  if (lower.includes('google.')) {
    if (lower.includes('imgres') || lower.includes('images.')) {
      return { source: 'Google Images', category: 'search' }
    }
    return { source: 'Google Organic', category: 'search' }
  }
  if (lower.includes('perplexity.ai')) return { source: 'Perplexity AI', category: 'ai' }
  if (lower.includes('chatgpt.com') || lower.includes('chat.openai.com')) return { source: 'ChatGPT', category: 'ai' }
  if (lower.includes('claude.ai')) return { source: 'Claude AI', category: 'ai' }
  if (lower.includes('copilot.microsoft.com') || lower.includes('bing.com/chat')) return { source: 'Microsoft Copilot', category: 'ai' }
  if (lower.includes('bing.com')) return { source: 'Bing Search', category: 'search' }
  if (lower.includes('torob.com')) return { source: 'Torob', category: 'search' }
  if (lower.includes('instagram.com') || lower.includes('t.me') || lower.includes('linkedin.com') || lower.includes('bale.ai')) {
    return { source: 'Social Media', category: 'social' }
  }

  try {
    const host = new URL(ref).hostname
    return { source: host, category: 'referral' }
  } catch {
    return { source: ref, category: 'referral' }
  }
}

/**
 * Track a typed packaging domain event
 */
export function trackEvent<K extends TelemetryEventName>(
  eventName: K,
  properties: TelemetryEventMap[K],
  immediate = false,
  overrideUrl?: string
): void {
  if (typeof window === 'undefined') return

  const ref = typeof document !== 'undefined' ? (document.referrer || null) : null
  const { source: refSource, category: refCat } = classifyReferrer(ref)

  // Fast route locale check
  const effectiveUrl = overrideUrl || (window.location.pathname + window.location.search)
  const path = effectiveUrl.split('?')[0]
  const locale: 'FA' | 'EN' | 'AR' = path === '/en' || path.startsWith('/en/') ? 'EN' : (path === '/ar' || path.startsWith('/ar/') ? 'AR' : 'FA')

  const ownerFlag = isOwnerClient()
  const payload: ClientTelemetryPayload<K> = {
    event_name: eventName,
    session_id: getTelemetrySessionId(),
    visitor_id: getVisitorId(),
    timestamp: new Date().toISOString(),
    url: effectiveUrl,
    referrer: ref,
    referrer_source: refSource,
    referrer_category: refCat,
    locale,
    fingerprint: getClientFingerprint(),
    is_admin: ownerFlag,
    is_excluded: ownerFlag,
    properties
  }

  try {
    sessionStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()))
  } catch {}

  // 1. Dispatch custom event for 0ms in-memory UI updates in Telemetry Lens
  try {
    window.dispatchEvent(
      new CustomEvent('najm:telemetry-event', {
        detail: { ...payload, id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` }
      })
    )
  } catch {}

  // 2. Queue for server ingestion
  clientQueue.push(payload)

  const isHighPriority =
    immediate ||
    eventName === 'tap_heat' ||
    eventName === 'page_view' ||
    eventName === 'ui_error' ||
    eventName === 'sales_handoff'

  if (isHighPriority || clientQueue.length >= QUEUE_BATCH_LIMIT) {
    flushClientTelemetryQueue()
  } else {
    scheduleQueueFlush()
  }
}

export function useTracker() {
  return {
    track: trackEvent,
    flush: flushClientTelemetryQueue,
    getSessionId: getTelemetrySessionId,
    getVisitorId,
    getFingerprint: getClientFingerprint,
    isExcluded: isDeviceExcluded,
    isOwner: isOwnerClient,
    setExcluded: setDeviceExcluded,
    getQueueLength: () => clientQueue.length
  }
}
