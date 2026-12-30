// plugins/chunk-reload.client.ts
// Bulletproof auto-recovery when a dynamic JS chunk or route component fails to load
// (e.g. stale iOS Safari cache after deployment, Vercel skew, or flaky mobile network packet drop).
const RELOAD_KEY = 'najm_chunk_reload_ts'
const RELOAD_COOLDOWN_MS = 12_000

const CHUNK_ERROR_RE =
  /couldn'?t resolve component|failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|loading chunk|chunkloaderror|unable to preload css/i

function isRecoverableChunkError(err: unknown): boolean {
  if (!err) return false
  const msg = typeof err === 'string' ? err : String((err as any)?.message || (err as any)?.statusMessage || err)
  return CHUNK_ERROR_RE.test(msg)
}

function tryCacheBustedReload() {
  if (typeof window === 'undefined') return
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY) || 0)
    const now = Date.now()
    if (now - last < RELOAD_COOLDOWN_MS) return
    window.sessionStorage.setItem(RELOAD_KEY, String(now))
  } catch {
    return
  }

  try {
    const url = new URL(window.location.href)
    url.searchParams.set('_v', String(Date.now()).slice(-6))
    window.location.replace(url.toString())
  } catch {
    window.location.reload()
  }
}

export default defineNuxtPlugin((nuxtApp) => {
  if (!import.meta.client) return

  // Strip temporary cache-buster param cleanly after successful recovery
  try {
    const url = new URL(window.location.href)
    if (url.searchParams.has('_v')) {
      url.searchParams.delete('_v')
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
    }
  } catch {}

  nuxtApp.hook('app:chunkError', () => {
    tryCacheBustedReload()
  })

  nuxtApp.hook('app:error', (err) => {
    if (isRecoverableChunkError(err)) tryCacheBustedReload()
  })

  nuxtApp.hook('vue:error', (err) => {
    if (isRecoverableChunkError(err)) tryCacheBustedReload()
  })

  try {
    const router = useRouter()
    router.onError((err) => {
      if (isRecoverableChunkError(err)) tryCacheBustedReload()
    })
  } catch {}

  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    tryCacheBustedReload()
  })

  window.addEventListener('unhandledrejection', (event) => {
    if (isRecoverableChunkError(event.reason)) {
      event.preventDefault()
      tryCacheBustedReload()
    }
  })
})
