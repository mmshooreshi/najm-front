// plugins/telemetry.client.ts
import { defineNuxtPlugin } from 'nuxt/app'

export default defineNuxtPlugin((nuxtApp) => {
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

  const initialPath = window.location.pathname || ''
  if (initialPath.startsWith('/dash') || initialPath.startsWith('/admin-login')) return

  const runIdle = (fn: () => void) => {
    if (typeof (window as any).requestIdleCallback === 'function') {
      ;(window as any).requestIdleCallback(fn, { timeout: 3500 })
    } else {
      setTimeout(fn, 600)
    }
  }

  const schedule = () =>
    setTimeout(() => {
      runIdle(() => {
        import('~/utils/telemetryRuntime')
          .then((m) => m.bootTelemetryRuntime(nuxtApp))
          .catch(() => {})
      })
    }, 1200)

  if (document.readyState === 'complete') {
    schedule()
  } else {
    window.addEventListener('load', schedule, { once: true, passive: true })
  }
})
