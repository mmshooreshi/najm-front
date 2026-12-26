// utils/telemetryAttention.ts
// Zero-cost attention tracker: measures real visible / active / idle / away time per page view.
// Loaded only inside the lazily-imported telemetry runtime (after window.load + idle), so it never
// touches the critical path. All listeners are passive and only write a timestamp (no DOM reads).
import { trackEvent } from '~/composables/useTracker'

/** A gap between two user interactions longer than this is counted as idle (reading time is capped). */
const IDLE_CAP_MS = 30_000
/** Ignore micro tab-flips (e.g. notification shade) shorter than this when reporting returns. */
const MIN_AWAY_REPORT_MS = 3_000

export interface AttentionSnapshot {
  pv_id: string
  path: string
  /** Visible (foreground) seconds on this page view — hidden/background time excluded */
  dwell_sec: number
  /** Seconds with real interaction (scroll / touch / pointer / key), idle gaps capped at 30s */
  active_sec: number
  /** Visible but no interaction (reading without scrolling, or phone left on table) */
  idle_sec: number
  /** Seconds the tab was in background / screen locked / another app */
  away_sec: number
  /** Number of times the user left this tab and came back */
  tab_switches: number
  /** Desktop: page visible but window not focused (another window/app on top) */
  unfocused_sec: number
  /** Wall-clock seconds since the page view started */
  wall_sec: number
  reason: 'route' | 'hidden' | 'exit'
}

/** Navigation start (or prerender activation) so the first page's dwell includes pre-boot seconds. */
function initialPageStart(): number {
  try {
    const nav: any = performance.getEntriesByType?.('navigation')?.[0]
    const origin = Number(performance.timeOrigin)
    if (Number.isFinite(origin) && origin > 0) {
      const t = Math.round(origin + Number(nav?.activationStart || 0))
      if (t <= Date.now()) return t
    }
  } catch {}
  return Date.now()
}

function newPvId(): string {
  return 'pv_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

export function createAttentionTracker(isTrackablePath: (p: string) => boolean) {
  const now = () => Date.now()

  let pvId = newPvId()
  let path = window.location.pathname || '/'
  let pageStart = document.visibilityState === 'visible' ? initialPageStart() : now()

  let visible = document.visibilityState === 'visible'
  let segStart = pageStart // start of current visible segment
  let visibleMs = 0 // committed visible ms of finished segments
  let activeMs = 0 // committed active ms
  let lastAct = pageStart
  let hiddenAt = visible ? 0 : pageStart
  let awayMs = 0
  let tabSwitches = 0
  let blurAt = 0
  let unfocusedMs = 0
  let lastEmittedVisibleMs = -1
  let lastEmittedAwayMs = -1

  // Heartbeat bookkeeping (active seconds since last heartbeat)
  let activeAtLastBeat = 0

  function pendingActive(t: number): number {
    return visible ? Math.min(Math.max(0, t - lastAct), IDLE_CAP_MS) : 0
  }

  function onActivity() {
    if (!visible) return
    const t = now()
    activeMs += Math.min(Math.max(0, t - lastAct), IDLE_CAP_MS)
    lastAct = t
  }

  function commitVisibleSegment(t: number) {
    if (!visible) return
    visibleMs += Math.max(0, t - segStart)
    activeMs += pendingActive(t)
    lastAct = t
    segStart = t
  }

  function snapshot(reason: AttentionSnapshot['reason']): AttentionSnapshot {
    const t = now()
    const vis = visibleMs + (visible ? Math.max(0, t - segStart) : 0)
    const act = Math.min(vis, activeMs + pendingActive(t))
    const unf = unfocusedMs + (blurAt && visible ? Math.max(0, t - blurAt) : 0)
    const away = awayMs + (!visible && hiddenAt ? Math.max(0, t - hiddenAt) : 0)
    return {
      pv_id: pvId,
      path,
      dwell_sec: Math.round(vis / 1000),
      active_sec: Math.round(act / 1000),
      idle_sec: Math.max(0, Math.round((vis - act) / 1000)),
      away_sec: Math.round(away / 1000),
      tab_switches: tabSwitches,
      unfocused_sec: Math.round(Math.min(unf, vis) / 1000),
      wall_sec: Math.round((t - pageStart) / 1000),
      reason
    }
  }

  /** Emit cumulative page_dwell for current page view (server keeps max per pv_id). */
  function flush(reason: AttentionSnapshot['reason']) {
    if (!isTrackablePath(path)) return
    const snap = snapshot(reason)
    const visMs = snap.dwell_sec
    // Skip duplicate emissions (e.g. pagehide right after visibilitychange:hidden)
    if (visMs === lastEmittedVisibleMs && snap.away_sec === lastEmittedAwayMs) return
    if (snap.dwell_sec < 2 && snap.away_sec < 2) return
    if (snap.dwell_sec >= 7200) return
    lastEmittedVisibleMs = visMs
    lastEmittedAwayMs = snap.away_sec
    trackEvent('page_dwell', snap as any, false, path)
  }

  /** Call after a route change committed: flush the old page and start measuring the new one. */
  function startPage(newPath: string) {
    flush('route')
    const t = now()
    pvId = newPvId()
    path = newPath || '/'
    pageStart = t
    segStart = t
    lastAct = t
    visibleMs = 0
    activeMs = 0
    awayMs = 0
    tabSwitches = 0
    unfocusedMs = 0
    blurAt = visible && typeof document.hasFocus === 'function' && !document.hasFocus() ? t : 0
    hiddenAt = visible ? 0 : t
    lastEmittedVisibleMs = -1
    lastEmittedAwayMs = -1
  }

  function onVisibilityChange() {
    const t = now()
    if (document.visibilityState === 'hidden') {
      if (!visible) return
      commitVisibleSegment(t)
      if (blurAt) {
        unfocusedMs += Math.max(0, t - blurAt)
        blurAt = 0
      }
      visible = false
      hiddenAt = t
      flush('hidden')
    } else {
      if (visible) return
      const awayFor = hiddenAt ? Math.max(0, t - hiddenAt) : 0
      awayMs += awayFor
      tabSwitches += 1
      visible = true
      hiddenAt = 0
      segStart = t
      lastAct = t
      if (awayFor >= MIN_AWAY_REPORT_MS && isTrackablePath(path)) {
        trackEvent('tab_return', { away_sec: Math.round(awayFor / 1000), path, returns: tabSwitches } as any, false, path)
      }
    }
  }

  function onBlur() {
    if (visible && !blurAt) blurAt = now()
  }
  function onFocus() {
    if (blurAt) {
      unfocusedMs += Math.max(0, now() - blurAt)
      blurAt = 0
    }
    onActivity()
  }

  /** Real active seconds since previous heartbeat (replaces the fixed 45s constant). */
  function takeHeartbeat(): { active_sec: number; visible: boolean; idle: boolean } {
    const t = now()
    const totalActive = activeMs + pendingActive(t)
    const delta = Math.max(0, Math.round((totalActive - activeAtLastBeat) / 1000))
    activeAtLastBeat = totalActive
    return { active_sec: delta, visible, idle: visible && t - lastAct > IDLE_CAP_MS }
  }

  const passive: AddEventListenerOptions = { passive: true }
  window.addEventListener('pointerdown', onActivity, passive)
  window.addEventListener('touchstart', onActivity, passive)
  window.addEventListener('scroll', onActivity, passive)
  window.addEventListener('wheel', onActivity, passive)
  window.addEventListener('keydown', onActivity, passive)
  // mousemove handler is a single timestamp write — negligible even at 120Hz
  window.addEventListener('mousemove', onActivity, passive)
  window.addEventListener('blur', onBlur, passive)
  window.addEventListener('focus', onFocus, passive)
  document.addEventListener('visibilitychange', onVisibilityChange, passive)
  window.addEventListener('pagehide', () => flush('exit'), passive)

  if (visible && typeof document.hasFocus === 'function' && !document.hasFocus()) blurAt = pageStart

  return { startPage, flush, takeHeartbeat, getPath: () => path, getPvId: () => pvId }
}
