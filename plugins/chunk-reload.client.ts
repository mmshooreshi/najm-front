// plugins/chunk-reload.client.ts
// Automatically reload once when a stale dynamic JS chunk 404s after a new deployment.
const RELOAD_KEY = 'najm_chunk_reload_ts'
const RELOAD_COOLDOWN_MS = 15_000

function tryReloadOnce() {
  if (typeof window === 'undefined') return
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY) || 0)
    const now = Date.now()
    if (now - last < RELOAD_COOLDOWN_MS) return
    window.sessionStorage.setItem(RELOAD_KEY, String(now))
  } catch {
    // sessionStorage unavailable; skip auto-reload to avoid loops
    return
  }
  window.location.reload()
}

export default defineNuxtPlugin((nuxtApp) => {
  if (!import.meta.client) return

  nuxtApp.hook('app:chunkError', () => {
    tryReloadOnce()
  })

  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    tryReloadOnce()
  })
})
