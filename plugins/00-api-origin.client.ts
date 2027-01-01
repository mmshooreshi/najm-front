// plugins/00-api-origin.client.ts
// Routes client-side /api/* calls on chapenajm.com directly to https://ir.chapenajm.com/api/*
// so Iranian visitors & admins bypass the degraded Vercel (fra1) <-> Iran network hop.
import { defineNuxtPlugin } from '#app'

const IR_API_ORIGIN = 'https://ir.chapenajm.com'

function shouldRouteDirectToIran(): boolean {
  if (typeof window === 'undefined') return false
  const host = window.location.hostname.toLowerCase()
  return host === 'chapenajm.com' || host === 'www.chapenajm.com'
}

function toDirectIranUrl(url: string): string | null {
  if (!url) return null
  if (url.startsWith('/api/')) {
    return `${IR_API_ORIGIN}${url}`
  }
  const sameOriginPrefix = `${window.location.origin}/api/`
  if (url.startsWith(sameOriginPrefix)) {
    return `${IR_API_ORIGIN}/api/${url.slice(sameOriginPrefix.length)}`
  }
  return null
}

export default defineNuxtPlugin(() => {
  if (!shouldRouteDirectToIran()) return
  if ((window as any).__najmDirectApiPatched) return
  ;(window as any).__najmDirectApiPatched = true

  // 1. Route globalThis.$fetch (used by useFetch + all dashboard/CRM/form $fetch calls)
  const orig$Fetch = (globalThis as any).$fetch
  if (orig$Fetch && typeof orig$Fetch.create === 'function') {
    ;(globalThis as any).$fetch = orig$Fetch.create({
      onRequest({ request, options }: { request: any; options: any }) {
        if (typeof request === 'string') {
          const direct = toDirectIranUrl(request)
          if (direct) {
            options.baseURL = IR_API_ORIGIN
            options.credentials = 'include'
          }
        }
      }
    })
  }

  // 2. Route window.fetch (used by PocketBase SDK /api/pb, telemetry, uploads)
  const origFetch = window.fetch.bind(window)
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : ''
    const direct = rawUrl ? toDirectIranUrl(rawUrl) : null
    if (direct) {
      return origFetch(direct, {
        ...init,
        credentials: init?.credentials || 'include'
      })
    }
    return origFetch(input, init)
  }) as typeof window.fetch

  // 3. Route navigator.sendBeacon (used by /api/t telemetry on page unload)
  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    const origBeacon = navigator.sendBeacon.bind(navigator)
    navigator.sendBeacon = (url: string | URL, data?: BodyInit | null) => {
      const rawUrl = typeof url === 'string' ? url : url.toString()
      const direct = toDirectIranUrl(rawUrl)
      return origBeacon(direct || url, data)
    }
  }
})
