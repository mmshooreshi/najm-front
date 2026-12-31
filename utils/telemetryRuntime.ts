// plugins/telemetry.client.ts
// utils/telemetryRuntime.ts
// Dynamically loaded after window.load + browser idle to keep initial visitor entry bundle lean
import { trackEvent, flushClientTelemetryQueue, getVisitorId, getClientFingerprint, isOwnerClient } from '~/composables/useTracker'
import { resolveElementIdentity, scanAndTagPage, scheduleIdleScanAndTag } from '~/utils/telemetrySemanticResolver'
import { createAttentionTracker } from '~/utils/telemetryAttention'

// Ad-platform click identifiers auto-appended to landing URLs
const CLICK_ID_KEYS = [
  'gclid', 'gbraid', 'wbraid', 'gad_source', 'gad_campaignid', 'dclid', 'srsltid',
  'fbclid', 'igshid', 'msclkid', 'ttclid', 'ysclid', 'twclid', 'li_fat_id', 'yclid', 'utm_id', 'ref'
] as const
const FIRST_TOUCH_KEY = 'najm_ft'
const VISITS_KEY = 'najm_visits'

export function bootTelemetryRuntime(nuxtApp: any) {
  if (typeof window === 'undefined') return
  // Skip headless browsers, stealth automation farms, and crawlers immediately
  if ((navigator as any).webdriver) return
  if (
    (window as any).__playwright ||
    (window as any).__pw_manual ||
    (window as any)._phantom ||
    (window as any).callPhantom ||
    (window as any).__nightmare
  ) {
    return
  }
  if (window.outerWidth === 0 && window.outerHeight === 0) return
  if (Array.isArray(navigator.languages) && navigator.languages.length === 0) return
  const ua = navigator.userAgent || ''
  if (/bot\b|lighthouse|pagespeed|chrome-lighthouse|headlesschrome/i.test(ua)) return

  // Ensure persistent visitor_id & fingerprint cookies are stamped early
  getVisitorId()
  getClientFingerprint()
  isOwnerClient()

  const initialPath = window.location.pathname || ''
  if (initialPath.startsWith('/dash') || initialPath.startsWith('/admin-login')) return

  const router = nuxtApp.$router
  let exoticEnabled = false
  let basicEnabled = true
  let exoticStarted = false
  let lastUserActivity = Date.now()
  function recordActivity() {
    lastUserActivity = Date.now()
  }

  // Extract UTM parameters and search engine queries from URL & Referrer
  function getTrafficSourceInfo() {
    if (typeof window === 'undefined') return {}
    try {
      const urlParams = new URLSearchParams(window.location.search)
      const utm_source = urlParams.get('utm_source') || null
      const utm_medium = urlParams.get('utm_medium') || null
      const utm_campaign = urlParams.get('utm_campaign') || null
      const utm_term = urlParams.get('utm_term') || null
      const utm_content = urlParams.get('utm_content') || null

      let search_query = urlParams.get('q') || urlParams.get('query') || null

      const ref = document.referrer || ''
      if (ref && !search_query) {
        try {
          const refUrl = new URL(ref)
          const refParams = refUrl.searchParams
          search_query = refParams.get('q') || refParams.get('query') || refParams.get('text') || null
        } catch {}
      }

      return {
        utm_source,
        utm_medium,
        utm_campaign,
        utm_term,
        utm_content,
        search_query,
        attribution: getFirstTouchAttribution()
      }
    } catch {
      return {}
    }
  }

  // First-touch attribution: captured once per session on the landing URL, so later pages and
  // CRM leads still know the campaign / click-id even after query params disappear from the URL.
  let cachedFirstTouch: Record<string, any> | null = null
  function getFirstTouchAttribution(): Record<string, any> | null {
    if (cachedFirstTouch) return cachedFirstTouch
    try {
      const stored = sessionStorage.getItem(FIRST_TOUCH_KEY)
      if (stored) {
        cachedFirstTouch = JSON.parse(stored)
        return cachedFirstTouch
      }
    } catch {}
    try {
      const params = new URLSearchParams(window.location.search)
      const ft: Record<string, any> = {
        landing_page: window.location.pathname + window.location.search,
        landing_referrer: document.referrer || null,
        landed_at: new Date().toISOString()
      }
      for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', ...CLICK_ID_KEYS]) {
        const v = params.get(k)
        if (v) ft[k] = v.slice(0, 160)
      }
      // How the page was opened: navigate / reload / back_forward / prerender (Google search prerender)
      try {
        const nav: any = performance.getEntriesByType?.('navigation')?.[0]
        if (nav?.type) ft.nav_type = String(nav.type)
        if (Number(nav?.activationStart) > 0) ft.prerendered = true
      } catch {}
      // Visit counter across sessions (returning visitor recency)
      try {
        const raw = localStorage.getItem(VISITS_KEY)
        const prev = raw ? JSON.parse(raw) : null
        const nowIso = ft.landed_at
        const count = (Number(prev?.count) || 0) + 1
        ft.visit_number = count
        if (prev?.last_at) {
          const days = (Date.now() - new Date(prev.last_at).getTime()) / 86400000
          if (Number.isFinite(days)) ft.days_since_last_visit = Math.round(days * 10) / 10
        }
        if (prev?.first_at) ft.first_visit_at = prev.first_at
        if (prev?.first_source) ft.first_ever_source = prev.first_source
        localStorage.setItem(
          VISITS_KEY,
          JSON.stringify({
            count,
            first_at: prev?.first_at || nowIso,
            last_at: nowIso,
            first_source: prev?.first_source || ft.utm_source || (ft.landing_referrer ? (() => { try { return new URL(ft.landing_referrer).hostname } catch { return null } })() : 'direct')
          })
        )
      } catch {}
      cachedFirstTouch = ft
      try { sessionStorage.setItem(FIRST_TOUCH_KEY, JSON.stringify(ft)) } catch {}
      return ft
    } catch {
      return null
    }
  }
  // Capture before any client-side navigation strips the landing query string
  getFirstTouchAttribution()

  let lastTrackedUrl = ''
  let lastTrackedAt = 0
  let pendingRouteTimer: any = null

  // Lightweight hardware & browser trait snapshot (collected once, non-blocking)
  let cachedDeviceMeta: Record<string, any> | null = null
  function collectBaseDeviceMeta(): Record<string, any> {
    if (cachedDeviceMeta) return cachedDeviceMeta
    const navAny = navigator as any
    const meta: Record<string, any> = {}
    try {
      const mem = Number(navAny.deviceMemory)
      if (Number.isFinite(mem) && mem > 0) meta.memory_gb = mem
      const cores = Number(navAny.hardwareConcurrency)
      if (Number.isFinite(cores) && cores > 0) meta.cpu_cores = cores
      if (window.screen?.width && window.screen?.height) {
        meta.screen = `${window.screen.width}x${window.screen.height}`
      }
      if (window.innerWidth && window.innerHeight) {
        meta.viewport = `${window.innerWidth}x${window.innerHeight}`
      }
      if (window.devicePixelRatio) {
        meta.dpr = Math.round(window.devicePixelRatio * 100) / 100
      }
      if (navAny.connection?.effectiveType) {
        meta.network = String(navAny.connection.effectiveType)
      }
      if (navigator.language) meta.language = navigator.language
      try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
        if (tz) meta.timezone = tz
      } catch {}
      try {
        if (Array.isArray(navigator.languages) && navigator.languages.length) {
          meta.languages = navigator.languages.slice(0, 4).join(',')
        }
        if (navAny.connection) {
          if (navAny.connection.rtt != null) meta.rtt_ms = Number(navAny.connection.rtt)
          if (navAny.connection.downlink != null) meta.downlink_mbps = Number(navAny.connection.downlink)
          if (navAny.connection.saveData) meta.save_data = true
        }
        if (typeof navigator.maxTouchPoints === 'number') meta.touch_points = navigator.maxTouchPoints
        if (typeof window.matchMedia === 'function') {
          meta.color_scheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) meta.reduced_motion = true
          if (window.matchMedia('(display-mode: standalone)').matches || navAny.standalone) meta.standalone = true
        }
        const orient = (window.screen as any)?.orientation?.type
        if (orient) meta.orientation = String(orient).split('-')[0]
      } catch {}
      // Android model fallback from UA string (e.g. "SM-S918B")
      const androidModelMatch = ua.match(/Android\s+[\d.]+;\s*([^;)]+?)\s*(?:Build\/|\))/i)
      if (androidModelMatch?.[1]) {
        const m = androidModelMatch[1].trim()
        if (m && m !== 'K' && m.length <= 40) meta.model = m
      }
      // Enhance asynchronously via Client Hints when available (Chromium)
      if (navAny.userAgentData?.getHighEntropyValues) {
        navAny.userAgentData
          .getHighEntropyValues(['model', 'platform', 'platformVersion', 'fullVersionList'])
          .then((vals: any) => {
            if (vals?.model && String(vals.model).trim()) meta.model = String(vals.model).trim()
            if (vals?.platform) meta.os = String(vals.platform)
            if (vals?.platformVersion) meta.os_version = String(vals.platformVersion)
            if (Array.isArray(vals?.fullVersionList)) {
              const primary = vals.fullVersionList.find((b: any) => b?.brand && !/not.?a.?brand|chromium/i.test(b.brand)) || vals.fullVersionList[0]
              if (primary?.brand) meta.browser = String(primary.brand)
              if (primary?.version) meta.browser_version = String(primary.version)
            }
          })
          .catch(() => {})
      }
    } catch {}
    cachedDeviceMeta = meta
    return meta
  }
  // Prime Client Hints early without blocking
  collectBaseDeviceMeta()

  function trackLightweightPageView(pathMeta?: any) {
    if (!basicEnabled && !exoticEnabled) return
    const currentRoute = pathMeta || router.currentRoute?.value
    const p = currentRoute?.path || window.location.pathname || ''
    if (p.startsWith('/dash') || p.startsWith('/admin-login')) return
    const fullUrl = currentRoute?.fullPath || (window.location.pathname + window.location.search)
    const now = Date.now()
    if (fullUrl === lastTrackedUrl && now - lastTrackedAt < 2000) return
    lastTrackedUrl = fullUrl
    lastTrackedAt = now

    const category = (currentRoute?.meta?.category as string) || p.split('/')[1] || 'home'
    const traffic = getTrafficSourceInfo()
    const device_meta = {
      ...collectBaseDeviceMeta(),
      viewport: `${window.innerWidth}x${window.innerHeight}`
    }
    trackEvent(
      'page_view',
      {
        title: document.title || 'Chap-e Najm',
        category,
        ...traffic,
        device_meta
      },
      true,
      fullUrl
    )
  }

  function scheduleRoutePageView(to: any, onSettled?: () => void) {
    if (pendingRouteTimer) {
      clearTimeout(pendingRouteTimer)
      pendingRouteTimer = null
    }
    const targetPath = to?.path || window.location.pathname
    // Wait briefly so Nuxt Suspense + useHead commit the new route's document.title
    pendingRouteTimer = setTimeout(() => {
      pendingRouteTimer = null
      if (window.location.pathname !== targetPath) return
      trackLightweightPageView(to)
      onSettled?.()
    }, 220)
  }

  const runIdle = (fn: () => void) => {
    if (typeof (window as any).requestIdleCallback === 'function') {
      ;(window as any).requestIdleCallback(fn, { timeout: 3500 })
    } else {
      setTimeout(fn, 600)
    }
  }

  const runAfterLoadIdle = (fn: () => void) => {
    const schedule = () => setTimeout(() => runIdle(fn), 1200)
    if (document.readyState === 'complete') {
      schedule()
    } else {
      window.addEventListener('load', schedule, { once: true, passive: true })
    }
  }

  // Execute post-load telemetry setup
  ;(async () => {
    try {
      const cfg = await $fetch<{ basicAnalytics?: boolean; exoticTelemetry?: boolean }>('/api/analytics/config').catch(() => null)
      if (cfg) {
        basicEnabled = cfg.basicAnalytics !== false
        exoticEnabled = Boolean(cfg.exoticTelemetry)
      }
    } catch {}

    if (!basicEnabled && !exoticEnabled) return

    // Attention tracker must register its visibility/pagehide listeners BEFORE the queue-flush
    // listeners below so its page_dwell lands in the same beacon batch.
    const attention = createAttentionTracker((p) => !p.startsWith('/dash') && !p.startsWith('/admin'))

    setupCoreVitalsAndErrors()
    setupCopyTracking()

    if (exoticEnabled && !exoticStarted) {
      exoticStarted = true
      startExoticTelemetry()
    } else {
      startBasicEngagementTracker()
    }

    router.afterEach((to) => {
      attention.startPage(to?.path || window.location.pathname)
      if (exoticEnabled && exoticStarted) {
        flushScrollDwell()
        scheduleRoutePageView(to, () => {
          scheduleIdleScanAndTag(document, () => {
            refreshDwellObservers()
            checkHorizontalOverflow()
          })
        })
      } else if (basicEnabled) {
        flushBasicEngagement(true)
        scheduleRoutePageView(to)
      }
    })

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        if (exoticStarted) flushScrollDwell()
        else flushBasicEngagement()
        flushClientTelemetryQueue()
      }
    })

    window.addEventListener('pagehide', () => {
      if (exoticStarted) flushScrollDwell()
      else flushBasicEngagement()
      flushClientTelemetryQueue()
    })

    // Lightweight 45s presence heartbeat only while tab is visible on public pages
    setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState !== 'visible') return
      const p = window.location.pathname || ''
      if (p.startsWith('/dash') || p.startsWith('/admin')) return
      if (Date.now() - lastUserActivity > 180_000) return
      const beat = attention.takeHeartbeat()
      trackEvent('heartbeat', { active_sec: beat.active_sec, idle: beat.idle } as any)
    }, 45_000)
  })()

  // Copy tracking: reveals "invisible leads" who copy the phone number / address instead of tapping.
  let copyStarted = false
  function setupCopyTracking() {
    if (copyStarted) return
    copyStarted = true
    document.addEventListener('copy', () => {
      try {
        const p = window.location.pathname || '/'
        if (p.startsWith('/dash') || p.startsWith('/admin')) return
        const text = String(window.getSelection?.()?.toString() || '').replace(/\s+/g, ' ').trim()
        if (!text) return
        const digits = text.replace(/[^\d۰-۹٠-٩]/g, '')
        const kind = /@[\w-]+\.[a-z]{2,}/i.test(text)
          ? 'email'
          : digits.length >= 7 && digits.length >= text.replace(/\s/g, '').length * 0.6
            ? 'phone'
            : /خیابان|کوچه|پلاک|بلوار|میدان|street|ave/i.test(text)
              ? 'address'
              : 'text'
        trackEvent('text_copy', { text: text.slice(0, 120), kind, length: text.length, path: p } as any, true)
      } catch {}
    }, { passive: true })
  }

  let basicStarted = false
  let basicMaxScroll = 0
  let basicLastScrollSent = 0
  let basicPageEnterAt = Date.now()
  let basicDocHeight = 2000
  let basicViewHeight = 800
  let basicLastDimAt = 0
  let basicPath = ''

  function refreshBasicDimensions() {
    if (typeof document === 'undefined') return
    basicDocHeight = Math.max(
      document.documentElement?.scrollHeight || 0,
      document.body?.scrollHeight || 0,
      1000
    )
    basicViewHeight = window.innerHeight || 800
    basicLastDimAt = Date.now()
  }

  function flushBasicEngagement(isRouteChange = false) {
    if (!basicStarted || typeof window === 'undefined') return
    // On route change location already points at the NEW page; report against the page we measured
    const p = basicPath || window.location.pathname || '/'
    if (!p.startsWith('/dash') && !p.startsWith('/admin')) {
      // page_dwell is now emitted by the attention tracker (visible/active/away aware)
      if (basicMaxScroll > basicLastScrollSent && basicMaxScroll >= 10) {
        basicLastScrollSent = basicMaxScroll
        trackEvent('scroll_depth', { scroll_pct: basicMaxScroll, path: p }, false, p)
      }
    }
    // Tab hide/show on the same page must NOT reset depth (previously produced bogus 10-12% rows)
    if (!isRouteChange) return
    basicPageEnterAt = Date.now()
    basicMaxScroll = 0
    basicLastScrollSent = 0
    basicPath = window.location.pathname || '/'
  }

  function startBasicEngagementTracker() {
    if (basicStarted || typeof window === 'undefined') return
    basicStarted = true
    basicPath = window.location.pathname || '/'
    basicPageEnterAt = Date.now()
    trackLightweightPageView()
    refreshBasicDimensions()

    window.addEventListener('resize', () => {
      refreshBasicDimensions()
    }, { passive: true })

    let scrollTick: any = null
    window.addEventListener('scroll', () => {
      recordActivity()
      if (scrollTick) return
      scrollTick = setTimeout(() => {
        scrollTick = null
        if (Date.now() - basicLastDimAt > 10_000) refreshBasicDimensions()
        const maxScroll = Math.max(1, basicDocHeight - basicViewHeight)
        const y = window.scrollY || window.pageYOffset || 0
        const pct = Math.max(0, Math.min(100, Math.round((y / maxScroll) * 100)))
        if (pct > basicMaxScroll) basicMaxScroll = pct
        const milestone = [25, 50, 75, 90].find((m) => basicMaxScroll >= m && basicLastScrollSent < m)
        if (milestone) {
          basicLastScrollSent = basicMaxScroll
          trackEvent('scroll_depth', {
            scroll_pct: basicMaxScroll,
            path: window.location.pathname || '/'
          })
        }
      }, 250)
    }, { passive: true })

    document.addEventListener('click', (e) => {
      recordActivity()
      const target = e.target as HTMLElement | null
      if (!target) return
      queueMicrotask(() => {
        try {
          const el = target.closest('[data-track], [data-cta-primary], button, a[href]') as HTMLElement | null
          if (!el) return
          const id = el.getAttribute('data-track') || el.id || el.tagName.toLowerCase()
          const label = (
            el.getAttribute('data-telemetry-label') ||
            el.getAttribute('aria-label') ||
            el.innerText ||
            id
          ).trim().slice(0, 60)
          const rect = el.getBoundingClientRect()
          const cx = (e as MouseEvent).clientX || 0
          const cy = (e as MouseEvent).clientY || 0
          const hasRect = rect.width > 0 && rect.height > 0 && (cx || cy)
          const rx = hasRect ? Math.max(0, Math.min(1, Math.round(((cx - rect.left) / rect.width) * 100) / 100)) : 0.5
          const ry = hasRect ? Math.max(0, Math.min(1, Math.round(((cy - rect.top) / rect.height) * 100) / 100)) : 0.5
          trackEvent('tap_heat', {
            target_id: id,
            target_label: label,
            rx,
            ry,
            page_x: Math.round(cx + (window.scrollX || 0)),
            page_y: Math.round(cy + (window.scrollY || 0))
          })
        } catch {}
      })
    }, { passive: true, capture: true })
  }

  let coreStarted = false
  function setupCoreVitalsAndErrors() {
    if (coreStarted) return
    coreStarted = true

    // 1. Lightweight Error Trap (deduplicated per message)
    const seenErrors = new Set<string>()
    window.addEventListener('error', (event) => {
      const msg = event.message || 'Window script error'
      if (seenErrors.has(msg) || seenErrors.size > 15) return
      seenErrors.add(msg)
      trackEvent('ui_error', {
        error_message: msg,
        stack: event.error?.stack?.slice(0, 500)
      })
    })

    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason
      const msg = String(reason?.message || reason || 'Unhandled promise rejection')
      if (seenErrors.has(msg) || seenErrors.size > 15) return
      seenErrors.add(msg)
      trackEvent('ui_error', {
        error_message: msg,
        stack: reason?.stack?.slice(0, 500)
      })
    })

    // 2. Conversion Handoff Auto-Tracking (tel:, WhatsApp, Bale) — flush immediately before app switch!
    document.addEventListener('click', (e) => {
      const anchor = (e.target as HTMLElement | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!anchor) return
      const href = (anchor.getAttribute('href') || '').toLowerCase()
      if (href.startsWith('tel:')) {
        trackEvent('sales_handoff', { channel: 'call', spec_summary: href.slice(4) }, true)
      } else if (href.includes('wa.me') || href.includes('whatsapp.com')) {
        trackEvent('sales_handoff', { channel: 'whatsapp' }, true)
      } else if (href.includes('ble.ir')) {
        trackEvent('sales_handoff', { channel: 'bale' }, true)
      }
    }, { passive: true, capture: true })

    // 2b. Custom App Conversion Events (e.g. consultation_submit)
    window.addEventListener('najm:telemetry-track', ((e: CustomEvent) => {
      const detail = e?.detail
      if (!detail?.name) return
      trackEvent(String(detail.name), detail.props || {}, true)
    }) as EventListener)

    // 3. Core Web Vitals (LCP, CLS, INP, TTFB) - flushed on pagehide/hidden
    let lcpValue = 0
    let clsValue = 0
    let inpValue = 0
    let ttfbValue = 0
    let vitalsReported = false

    if (typeof performance !== 'undefined' && performance.getEntriesByType) {
      try {
        const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
        if (nav && nav.responseStart > 0 && nav.responseStart < 60000) {
          ttfbValue = Math.round(nav.responseStart)
        }
      } catch {}
    }

    if (typeof PerformanceObserver !== 'undefined') {
      try {
        const lcpObserver = new PerformanceObserver((entryList) => {
          const entries = entryList.getEntries()
          const lastEntry = entries[entries.length - 1]
          if (lastEntry) lcpValue = Math.round(lastEntry.startTime)
        })
        lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true })
      } catch {}

      try {
        const clsObserver = new PerformanceObserver((entryList) => {
          for (const entry of entryList.getEntries() as any[]) {
            if (!entry.hadRecentInput) clsValue += entry.value || 0
          }
        })
        clsObserver.observe({ type: 'layout-shift', buffered: true })
      } catch {}

      try {
        const inpObserver = new PerformanceObserver((entryList) => {
          for (const entry of entryList.getEntries() as any[]) {
            if (entry.interactionId && entry.duration > inpValue) {
              inpValue = Math.round(entry.duration)
            }
          }
        })
        inpObserver.observe({ type: 'event', buffered: true, durationThreshold: 40 } as any)
      } catch {}
    }

    const reportVitals = () => {
      if (vitalsReported) return
      vitalsReported = true
      if (lcpValue > 0) trackEvent('field_perf', { metric: 'LCP', value: lcpValue })
      if (clsValue > 0) trackEvent('field_perf', { metric: 'CLS', value: Math.round(clsValue * 1000) / 1000 })
      if (inpValue > 0) trackEvent('field_perf', { metric: 'INP', value: inpValue })
      if (ttfbValue > 0) trackEvent('field_perf', { metric: 'TTFB', value: ttfbValue })
    }

    window.addEventListener('pagehide', reportVitals, { once: true })
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') reportVitals()
    })
  }

  function startExoticTelemetry() {
    window.addEventListener('touchstart', recordActivity, { passive: true })
    window.addEventListener('scroll', recordActivity, { passive: true })
    window.addEventListener('pointerdown', recordActivity, { passive: true })

    scheduleIdleScanAndTag(document, () => {
      trackLightweightPageView()
      refreshDwellObservers()
      checkHorizontalOverflow()
    })

    if (typeof MutationObserver !== 'undefined') {
      let scanTimeout: any = null
      const observer = new MutationObserver(() => {
        if (scanTimeout) return
        scanTimeout = setTimeout(() => {
          scanTimeout = null
          scheduleIdleScanAndTag(document.body, () => {
            refreshDwellObservers()
          })
        }, 350)
      })
      observer.observe(document.body, { childList: true, subtree: true })
    }

  /* -------------------------------------------------------------
   * 5. Target Tap Interceptor (Zero-INP, Scroll vs Tap Discrimination)
   * ------------------------------------------------------------- */
  // Mobile Rage Tap Tracker
  let recentTaps: Array<{ x: number; y: number; time: number }> = []
  function detectRageTap(clientX: number, clientY: number, targetEl: Element | null) {
    const now = Date.now()
    recentTaps = recentTaps.filter((t) => now - t.time < 750)
    recentTaps.push({ x: clientX, y: clientY, time: now })

    if (recentTaps.length >= 3) {
      const first = recentTaps[0]
      const dist = Math.hypot(clientX - first.x, clientY - first.y)
      if (dist < 35) {
        const el = (targetEl as HTMLElement)?.closest('button, a, input, [role="button"]') || targetEl
        const identity = el ? resolveElementIdentity(el as HTMLElement) : { id: 'rage_tap_zone' }
        trackEvent('hesitation_trigger', {
          component_id: identity.id,
          dwell_ms: 750,
          toggle_count: recentTaps.length
        })
        recentTaps = []
      }
    }
  }

  // Mobile Horizontal Layout Overflow Check (Detects page horizontal wobble)
  function checkHorizontalOverflow() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return
    const screenWidth = window.innerWidth || document.documentElement.clientWidth
    const docWidth = document.documentElement.scrollWidth
    if (docWidth > screenWidth + 2) {
      trackEvent('mobile_issue', {
        type: 'horizontal_overflow',
        details: {
          overflow_px: docWidth - screenWidth,
          screenWidth,
          docWidth,
          path: window.location.pathname
        }
      })
    }
  }

  let resizeOverflowTimer: any = null
  window.addEventListener('resize', () => {
    if (resizeOverflowTimer) clearTimeout(resizeOverflowTimer)
    resizeOverflowTimer = setTimeout(checkHorizontalOverflow, 500)
  }, { passive: true })

  // Non-blocking tap processor scheduled via microtask/RAF to ensure 0ms INP delay
  function handleTap(clientX: number, clientY: number, targetEl: Element | null) {
    if (!targetEl) return

    // Defer DOM measurements and tracking out of the critical interaction frame
    queueMicrotask(() => {
      try {
        const trackedEl = targetEl.closest(
          '[data-track], button, a, input, select, textarea, [role="button"], [data-cta-primary], [v-editable]'
        ) as HTMLElement | null
        if (!trackedEl) return

        let targetId = trackedEl.getAttribute('data-track')
        if (!targetId) {
          const identity = resolveElementIdentity(trackedEl)
          targetId = identity.id
          trackedEl.setAttribute('data-track', identity.id)
          trackedEl.setAttribute('data-telemetry-label', identity.label)
          trackedEl.setAttribute('data-telemetry-cat', identity.category)
        }

        const rect = trackedEl.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0) return

        const rawRx = (clientX - rect.left) / rect.width
        const rawRy = (clientY - rect.top) / rect.height

        const rx = Math.max(0, Math.min(1, Math.round(rawRx * 100) / 100))
        const ry = Math.max(0, Math.min(1, Math.round(rawRy * 100) / 100))

        const pageX = Math.round(clientX + (window.scrollX || window.pageXOffset || 0))
        const pageY = Math.round(clientY + (window.scrollY || window.pageYOffset || 0))

        const targetLabel =
          trackedEl.getAttribute('data-telemetry-label') ||
          (trackedEl as HTMLInputElement).value ||
          (trackedEl as HTMLElement).innerText?.trim().slice(0, 50) ||
          targetId

        trackEvent('tap_heat', {
          target_id: targetId,
          target_label: targetLabel,
          rx,
          ry,
          page_x: pageX,
          page_y: pageY
        })
      } catch {}
    })
  }

  // Touch discrimination: Distinguish mobile scroll swipes from deliberate taps
  let touchStartX = 0
  let touchStartY = 0
  let touchStartTime = 0

  window.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches && e.touches[0]) {
        touchStartX = e.touches[0].clientX
        touchStartY = e.touches[0].clientY
        touchStartTime = Date.now()
      }
    },
    { passive: true }
  )

  window.addEventListener(
    'touchend',
    (e) => {
      if (e.changedTouches && e.changedTouches[0]) {
        const touch = e.changedTouches[0]
        const dist = Math.hypot(touch.clientX - touchStartX, touch.clientY - touchStartY)
        const duration = Date.now() - touchStartTime

        // Strict scroll rejection: If the finger dragged > 12px or held > 800ms, it is a scroll gesture, NOT a tap
        if (dist <= 12 && duration < 800) {
          detectRageTap(touch.clientX, touch.clientY, e.target as Element)
          handleTap(touch.clientX, touch.clientY, e.target as Element)
        }
      }
    },
    { passive: true }
  )

  window.addEventListener(
    'click',
    (e) => {
      // Record desktop clicks on tracked targets
      if (e.isTrusted && (!e.pointerType || e.pointerType === 'mouse')) {
        detectRageTap(e.clientX, e.clientY, e.target as Element)
        handleTap(e.clientX, e.clientY, e.target as Element)
      }
    },
    { passive: true }
  )

  /* -------------------------------------------------------------
   * 6. Dwell Monitor & Hesitation Observer
   * ------------------------------------------------------------- */
  const enterTimes = new WeakMap<Element, number>()
  let dwellObserver: IntersectionObserver | null = null

  function initDwellObserver() {
    if (typeof IntersectionObserver === 'undefined') return

    dwellObserver = new IntersectionObserver(
      (entries) => {
        const now = Date.now()
        for (const entry of entries) {
          const el = entry.target as HTMLElement
          const componentId = el.getAttribute('data-track') || el.id || el.tagName.toLowerCase()

          if (entry.isIntersecting) {
            enterTimes.set(el, now)
          } else {
            const entered = enterTimes.get(el)
            if (entered) {
              const dwellMs = now - entered
              enterTimes.delete(el)

              // If visitor dwelled on an interactive packaging component for > 2.5s without converting
              if (dwellMs >= 2500) {
                trackEvent('hesitation_trigger', {
                  component_id: componentId,
                  dwell_ms: dwellMs,
                  toggle_count: 1
                })
              }
            }
          }
        }
      },
      { threshold: 0.5 }
    )
  }

  function refreshDwellObservers() {
    if (!dwellObserver) {
      initDwellObserver()
    }
    if (!dwellObserver) return

    document.querySelectorAll('[data-track]').forEach((el) => {
      dwellObserver?.observe(el)
    })
  }

  setTimeout(refreshDwellObservers, 500)

  /* -------------------------------------------------------------
   * 7. Virtual Keyboard Occlusion Observer
   * ------------------------------------------------------------- */
  if (typeof window !== 'undefined' && window.visualViewport) {
    const vv = window.visualViewport
    let prevHeight = vv.height

    vv.addEventListener('resize', () => {
      const activeEl = document.activeElement as HTMLElement | null
      const isInput =
        activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable)

      // Significant viewport height decrease indicating keyboard deployment
      if (isInput && prevHeight - vv.height > 120) {
        const primaryCta = document.querySelector('[data-cta-primary]') as HTMLElement | null
        if (primaryCta) {
          const ctaRect = primaryCta.getBoundingClientRect()
          // Check if CTA is occluded below current visualViewport
          if (ctaRect.bottom > vv.height || ctaRect.top > vv.height) {
            trackEvent('mobile_issue', {
              type: 'keyboard_occlusion',
              details: {
                viewportHeight: Math.round(vv.height),
                ctaBottom: Math.round(ctaRect.bottom),
                inputName: (activeEl as HTMLInputElement).name || activeEl.id || activeEl.tagName
              }
            })
          }
        }
      }
      prevHeight = vv.height
    })
  }

  /* -------------------------------------------------------------
   * 8. Readability Pinch-Zoom Detector
   * ------------------------------------------------------------- */
  let touchStartDist = 0
  let pinchLogged = false

  window.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 2) {
        touchStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        )
        pinchLogged = false
      }
    },
    { passive: true }
  )

  window.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length === 2 && touchStartDist > 0 && !pinchLogged) {
        const currentDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        )
        // Zooming in by 25%+ indicates text readability friction
        if (currentDist / touchStartDist > 1.25) {
          pinchLogged = true
          trackEvent('mobile_issue', {
            type: 'pinch_zoom',
            details: {
              ratio: Math.round((currentDist / touchStartDist) * 100) / 100,
              path: window.location.pathname
            }
          })
        }
      }
    },
    { passive: true }
  )

  /* -------------------------------------------------------------
   * 9. Vertical Scroll Attention & Real-Time Dwell Stop Tracker
   * ------------------------------------------------------------- */
  let scrollBins = new Array(20).fill(0)
  let lastBinIndex = 0
  let isScrolling = false
  let scrollEndTimeout: any = null
  let stoppedStartTime = Date.now()

  // Cached layout metrics to eliminate layout thrashing during scroll
  let cachedDocHeight = 2000
  let cachedViewHeight = 800
  let lastDimensionRefresh = 0

  function refreshLayoutMetrics() {
    if (typeof document === 'undefined') return
    cachedDocHeight = Math.max(
      document.body?.scrollHeight || 0,
      document.documentElement?.scrollHeight || 0,
      document.body?.offsetHeight || 0,
      document.documentElement?.offsetHeight || 0,
      1000
    )
    cachedViewHeight = window.innerHeight || 800
    lastDimensionRefresh = Date.now()
  }

  refreshLayoutMetrics()
  window.addEventListener('resize', refreshLayoutMetrics, { passive: true })

  function getScrollMetricsFast() {
    // Only recalculate dimensions on resize or every 10 seconds
    if (Date.now() - lastDimensionRefresh > 10000) {
      refreshLayoutMetrics()
    }
    const maxScroll = Math.max(1, cachedDocHeight - cachedViewHeight)
    const currentScroll = window.scrollY || window.pageYOffset || 0
    const scrollRatio = Math.max(0, Math.min(1, currentScroll / maxScroll))
    const currentBin = Math.min(19, Math.floor(scrollRatio * 20))
    const pct = Math.round(scrollRatio * 100)

    return { maxScroll, currentScroll, currentBin, pct }
  }

  // Active Reading/Dwell Heartbeat: Only runs when page is active, visible, and user is active within 30s
  setInterval(() => {
    if (typeof document === 'undefined' || document.visibilityState !== 'visible') return
    // Pause if user has been completely idle for > 30s to conserve mobile battery & CPU
    if (Date.now() - lastUserActivity > 30000) return
    const { currentBin } = getScrollMetricsFast()
    scrollBins[currentBin] += 1.0
    lastBinIndex = currentBin
  }, 1000)

  // Scroll Event Handler: Detects when user scrolls and when user STOPS scrolling (reading pause)
  window.addEventListener(
    'scroll',
    () => {
      isScrolling = true
      if (scrollEndTimeout) clearTimeout(scrollEndTimeout)

      scrollEndTimeout = setTimeout(() => {
        // User has STOPPED scrolling
        isScrolling = false
        stoppedStartTime = Date.now()
        const { currentBin, pct } = getScrollMetricsFast()

        // Detect section or heading in view cleanly
        let nearestHeading = ''
        try {
          const midEl = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)
          const sectionEl = midEl?.closest('section, article, [id], main > div')
          const headingEl = sectionEl?.querySelector('h1, h2, h3, [v-editable]')
          nearestHeading = headingEl?.textContent?.trim().slice(0, 40) || sectionEl?.id || ''
        } catch {}

        // Record a read stop if they stay paused for >= 1.5s
        setTimeout(() => {
          if (!isScrolling && document.visibilityState === 'visible') {
            const dwellSec = Math.round((Date.now() - stoppedStartTime) / 1000)
            if (dwellSec >= 1) {
              scrollBins[currentBin] += dwellSec
              trackEvent('scroll_dwell', {
                path: window.location.pathname,
                buckets: scrollBins.map((b) => Math.round(b * 10) / 10),
                stopped_at_pct: pct,
                dwell_sec: dwellSec,
                section: nearestHeading || `Depth ${pct}%`
              })
            }
          }
        }, 1500)
      }, 400)
    },
    { passive: true }
  )

  // Regular Real-Time Flush: Every 4 seconds, if there is accumulated dwell, stream it to HUD & API
  setInterval(() => {
    const totalDwell = scrollBins.reduce((a, b) => a + b, 0)
    if (totalDwell >= 3.0 && document.visibilityState === 'visible') {
      const { pct } = getScrollMetricsFast()
      trackEvent('scroll_dwell', {
        path: window.location.pathname,
        buckets: scrollBins.map((b) => Math.round(b * 10) / 10),
        stopped_at_pct: pct,
        dwell_sec: Math.round(totalDwell)
      })
      // Reset bins after flushing to prevent double-counting
      scrollBins = new Array(20).fill(0)
    }
  }, 4000)

  function flushScrollDwell() {
    const totalDwell = scrollBins.reduce((a, b) => a + b, 0)
    if (totalDwell >= 0.5) {
      const { pct } = getScrollMetricsFast()
      trackEvent('scroll_dwell', {
        path: window.location.pathname,
        buckets: scrollBins.map((b) => Math.round(b * 10) / 10),
        stopped_at_pct: pct,
        dwell_sec: Math.round(totalDwell)
      })
    }
    scrollBins = new Array(20).fill(0)
  }
  } // end startExoticTelemetry
}
