// composables/useDashboardCache.ts
import { ref } from 'vue'
import { useState } from '#app'

/**
 * Persistent SWR state backed by Nuxt useState so navigating across /dash/*
 * pages and sub-tabs never resets counters, lists, or filters back to 0.
 */
export function useDashboardState<T>(key: string, init: () => T) {
  return useState<T>(`admin-cache-${key}`, init)
}

export function useDashboardHydrated(key: string) {
  return useState<boolean>(`admin-cache-hydrated-${key}`, () => false)
}

export function useDashboardSWR<T>(
  key: string,
  init: () => T,
  fetcher: () => Promise<T>
) {
  const data = useDashboardState<T>(key, init)
  const hydrated = useDashboardHydrated(key)
  const loading = ref(!hydrated.value)
  const silentRefreshing = ref(false)
  const error = ref<string | null>(null)

  async function refresh(force = false) {
    if (!hydrated.value || force) {
      if (!hydrated.value) loading.value = true
      else silentRefreshing.value = true
    } else {
      silentRefreshing.value = true
    }
    error.value = null
    try {
      const fresh = await fetcher()
      data.value = fresh
      hydrated.value = true
    } catch (e: any) {
      error.value = e?.message || 'Fetch error'
    } finally {
      loading.value = false
      silentRefreshing.value = false
    }
  }

  return { data, hydrated, loading, silentRefreshing, error, refresh }
}
