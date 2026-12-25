// composables/useAdminEditable.ts
import { watch } from 'vue'
import { useLocale } from '@/composables/useLocale'
import { usePageUI } from '@/composables/ui/usePageUI'
import { adminEditState as state } from '@/store/adminEditState'

/**
 * Wire admin editing to a page slug.
 * Zero-bloat visitor path: full adminEditStore is dynamically imported only during admin sessions.
 */
export function useAdminEditable(slug: string, isPage = true) {
  const { language } = useLocale()
  const { allUi } = usePageUI(slug)

  const isLayoutComponent = slug === 'footer' || slug === 'menu'
  if (isPage && !isLayoutComponent) {
    state.slug = slug
  }

  const isAdminSession = () =>
    Boolean(state.canEdit) ||
    (typeof document !== 'undefined' && document.cookie.includes('pb_admin=')) ||
    (typeof window !== 'undefined' &&
      (window.location.search.includes('edit=true') || window.location.search.includes('edit=1')))

  watch(language, (lang) => {
    if (!lang) return
    state.language = lang.toLowerCase()
    if (import.meta.client && isAdminSession()) {
      import('@/store/adminEditStore').then((m) => m.syncLanguage(lang)).catch(() => {})
    }
  }, { immediate: true })

  watch([language, () => allUi.value, () => state.canEdit], ([lang, uiMap, canEdit]) => {
    if (!import.meta.client) return
    if (!canEdit && !isAdminSession()) return
    if (!lang || !uiMap) return
    const currentUI = uiMap[lang] || uiMap[lang.toLowerCase()] || uiMap[lang.toUpperCase()]
    if (!currentUI || Object.keys(currentUI).length === 0) {
      return
    }

    import('@/store/adminEditStore')
      .then((m) => {
        m.captureLanguageSnapshot(lang, currentUI, slug)
        if (canEdit) {
          m.applySnapshotToBaselines(lang, slug)
        }
      })
      .catch(() => {})
  }, { immediate: true })

  return { state }
}
