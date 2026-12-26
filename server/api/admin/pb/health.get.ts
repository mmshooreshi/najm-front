// server/api/admin/pb/health.get.ts
import PocketBase from 'pocketbase'

let lastHealthCheck = { ok: false, time: 0, latency: 0 }

export default defineEventHandler(async (event) => {
  const now = Date.now()
  // Cache health check for 5 seconds to avoid spamming
  if (now - lastHealthCheck.time < 5000) {
    return { ok: lastHealthCheck.ok, latency: lastHealthCheck.latency, cached: true }
  }

  const pbUrl = (useRuntimeConfig().public.pbUrl || process.env.PB_URL || 'http://188.212.98.234:8090').replace(/\/+$/, '')

  const start = Date.now()
  try {
    const res = await fetch(`${pbUrl}/api/health`, {
      signal: AbortSignal.timeout(3000)
    })
    const duration = Date.now() - start
    lastHealthCheck = { ok: res.ok, time: now, latency: duration }
    return { ok: res.ok, latency: duration, cached: false }
  } catch {
    const duration = Date.now() - start
    lastHealthCheck = { ok: false, time: now, latency: duration }
    return { ok: false, latency: duration, cached: false }
  }
})
