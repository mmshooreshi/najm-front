// composables/ui/usePageUI.ts
import { useFetch } from '#app'
import { computed, type ComputedRef, watch, onMounted, onServerPrefetch } from 'vue'
import { useLocale } from '@/composables/useLocale'
import { logger } from '@/utils/logger'
import { adminEditState } from '@/store/adminEditState'
import { getLocalSchema, loadLocalSchema } from '@/composables/ui/schemaRegistry'

type UiForLang = Record<string, any>
type AllUi = Record<string, UiForLang>

/**
 * Returns CURRENT language UI plus ALL languages for the slug.
 * Remote-first with local JSON fallback and live admin clientOverrides per-language.
 */
function deepMerge(target: any, source: any): any {
  if (!target || typeof target !== 'object') return source ?? target
  if (!source || typeof source !== 'object') return target ?? source
  if (Array.isArray(source)) {
    return [...source]
  }
  const result = { ...target }
  for (const key of Object.keys(source)) {
    if (source[key] !== undefined && source[key] !== null) {
      if (typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = deepMerge(target[key] || {}, source[key])
      } else if (Array.isArray(source[key])) {
        result[key] = [...source[key]]
      } else {
        result[key] = source[key]
      }
    }
  }
  return result
}

function pickNonEmptyBucket(map: AllUi | undefined, lang: string): UiForLang {
  if (!map || typeof map !== 'object') return {}
  const lower = lang.toLowerCase()
  const upper = lang.toUpperCase()
  const candidates = [map[lower], map[upper], map[lang]]
  for (const c of candidates) {
    if (c && typeof c === 'object' && Object.keys(c).length > 0) return c
  }
  return {}
}

function hasUsableRemoteContent(payload: { ok?: boolean; uiData?: AllUi } | null | undefined, lang: string): boolean {
  if (!payload?.ok || !payload.uiData || typeof payload.uiData !== 'object') return false
  const bucket = pickNonEmptyBucket(payload.uiData, lang)
  return Object.keys(bucket).length > 0
}

export function usePageUI(
  slug: string
): {
  ui: ComputedRef<UiForLang>
  allUi: ComputedRef<AllUi>
  pending: ComputedRef<boolean>
  refresh: () => Promise<void>
} {
  const { language } = useLocale()

  // Only restore unsaved localStorage drafts when actively in Visual Edit Mode (never pollute normal browsing for admins or visitors)
  const isActivelyEditing = () =>
    typeof window !== 'undefined' &&
    (Boolean(adminEditState.editMode) ||
      window.location.search.includes('edit=true') ||
      window.location.search.includes('edit=1'))

  if (typeof window !== 'undefined' && slug) {
    if (isActivelyEditing()) {
      import('@/store/adminEditStore').then((m) => m.loadDraftFromLocalStorage(slug, data.value?.updated)).catch(() => {})
      void loadLocalSchema(slug)
    }
    watch(() => adminEditState.editMode, (editing) => {
      if (editing) {
        import('@/store/adminEditStore').then((m) => m.loadDraftFromLocalStorage(slug, data.value?.updated)).catch(() => {})
        void loadLocalSchema(slug)
      }
    })
  }

  // Fetch from unified Nuxt server endpoint connecting to live PocketBase.
  // Transform trims SSR __NUXT_DATA__ payload by keeping only the active route locale (eliminating ~66% trilingual + uppercase duplicate bloat),
  // while client-side fetches or admin edits transparently load all locales when needed.
  const activeLangKey = computed(() => (language.value || 'FA').toLowerCase())
  const { data, pending, refresh } = useFetch<{ ok: boolean, uiData: AllUi, title?: string, updated?: string }>(
    () => `/api/content/${slug}`,
    {
      key: `page-ui-content:${slug}`,
      headers: {
        'Cache-Control': 'no-cache, no-store'
      },
      transform: (res) => {
        if (!res?.ok || !res.uiData || typeof res.uiData !== 'object') return res
        // On SSR, ship only the active route locale bucket so __NUXT_DATA__ doesn't carry 6x duplicate language trees
        if (import.meta.server) {
          const langKey = activeLangKey.value
          const bucket = pickNonEmptyBucket(res.uiData, langKey)
          if (Object.keys(bucket).length > 0) {
            return {
              ...res,
              uiData: {
                [langKey]: bucket
              }
            }
          }
        }
        return res
      },
      default: () => ({ ok: false, uiData: {} })
    }
  )

  if (import.meta.server) {
    onServerPrefetch(async () => {
      // Always preload this single page's local schema on SSR when remote data is missing or empty for active locale
      if (!hasUsableRemoteContent(data.value, language.value || 'FA')) {
        await loadLocalSchema(slug)
      }
    })
  } else {
    if (!hasUsableRemoteContent(data.value, language.value || 'FA')) {
      void loadLocalSchema(slug)
    }
    watch(
      () => language.value,
      (newLang) => {
        if (!hasUsableRemoteContent(data.value, newLang || 'FA')) {
          void loadLocalSchema(slug)
          void refresh()
        }
      }
    )
  }

  // Revalidate on client mount if in admin edit mode or edit query is active
  if (typeof window !== 'undefined') {
    onMounted(async () => {
      if (!hasUsableRemoteContent(data.value, language.value || 'FA')) {
        void loadLocalSchema(slug)
      }
      if (isActivelyEditing()) {
        try {
          const fresh = await $fetch<{ ok: boolean, uiData: AllUi, title?: string, updated?: string }>(`/api/content/${slug}?_t=${Date.now()}`, {
            cache: 'no-store'
          })
          if (fresh?.ok && fresh.uiData) {
            data.value = fresh
            import('@/store/adminEditStore').then((m) => m.loadDraftFromLocalStorage(slug, fresh.updated)).catch(() => {})
          }
        } catch {
          refresh().catch(() => {})
        }
      }
    })
  }

  // Build a complete language->UI map with remote-first, local-fallback, and live admin overrides
  const allUi = computed<AllUi>(() => {
    const remoteAll: AllUi = data.value?.uiData ?? {}
    const needsLocalFallback = !hasUsableRemoteContent(data.value, language.value || 'FA')
    const local: AllUi = needsLocalFallback ? getLocalSchema(slug) : {}
    // Apply unpublished clientOverrides ONLY while Visual Edit Mode is active
    const clientOverride = adminEditState.editMode ? (adminEditState.clientOverrides?.[slug] ?? {}) : {}

    // Union of languages present in remote, local, and live clientOverrides
    const langs = new Set<string>([
      'fa', 'en', 'ar', 'FA', 'EN', 'AR',
      ...Object.keys(remoteAll || {}),
      ...Object.keys(local || {}),
      ...Object.keys(clientOverride || {})
    ])

    const out: AllUi = {}
    for (const lang of langs) {
      const lower = lang.toLowerCase()
      const upper = lang.toUpperCase()
      const remoteUI = pickNonEmptyBucket(remoteAll, lang)
      const localUI = pickNonEmptyBucket(local, lang)
      const overrideUI = pickNonEmptyBucket(clientOverride, lang)

      let chosen = deepMerge(localUI, remoteUI)
      if (overrideUI && Object.keys(overrideUI).length > 0) {
        chosen = deepMerge(chosen, overrideUI)
      }

      out[lower] = chosen
      out[upper] = chosen
    }

    return out
  })

  // Current language view (for regular page rendering)
  const ui = computed<UiForLang>(() => {
    const lang = (language.value || 'FA').toLowerCase()
    const chosen = pickNonEmptyBucket(allUi.value, lang)
    return chosen
  })

  return { ui, allUi, pending, refresh }
}
