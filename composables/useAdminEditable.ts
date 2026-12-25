// composables/useAdminEditable.ts
import { watch } from 'vue'
import { useLocale } from '@/composables/useLocale'
import { usePageUI } from '@/composables/ui/usePageUI'
import { logger } from '@/utils/logger'
import {
  adminEditState as state,
  setSlug,
  syncLanguage,
  captureLanguageSnapshot,
  applySnapshotToBaselines
} from '@/store/adminEditStore'

/**
 * Wire admin editing to a page slug.
 * - Sets slug
 * - Syncs language to store
 * - Hydrates baselines when data is loaded
 * - Keeps capturing snapshots on subsequent updates
 */
export function useAdminEditable(slug: string, isPage = true) {
  const { language } = useLocale()
  const { ui, allUi } = usePageUI(slug)

  // Only top-level page components set the primary active slug; layout components (footer, menu) must not overwrite it
  const isLayoutComponent = slug === 'footer' || slug === 'menu'
  if (isPage && !isLayoutComponent) {
    setSlug(slug)
  }
  if (process.dev) {
    logger.info('Admin:Edit', `Attached useAdminEditable to slug: "${slug}" (isPage: ${isPage && !isLayoutComponent})`)
  }

  // Keep language in sync
  watch(language, (lang) => {
    if (lang) {
      syncLanguage(lang)
      if (process.dev) {
        logger.info('Content:Locale', `Active editing locale switched to: [${lang.toUpperCase()}] for slug: "${slug}"`)
      }
    }
  }, { immediate: true })

  const isAdminSession = () =>
    Boolean(state.canEdit) ||
    (typeof document !== 'undefined' && document.cookie.includes('pb_admin=')) ||
    (typeof window !== 'undefined' &&
      (window.location.search.includes('edit=true') || window.location.search.includes('edit=1')))

  // Watch language, allUi and state.canEdit so snapshots are reliably captured for admins without structuredClone overhead for visitors
  watch([language, () => allUi.value, () => state.canEdit], ([lang, uiMap, canEdit]) => {
    if (!import.meta.client) return
    if (!canEdit && !isAdminSession()) return
    if (!lang || !uiMap) return
    const currentUI = uiMap[lang] || uiMap[lang.toLowerCase()] || uiMap[lang.toUpperCase()]
    if (!currentUI || Object.keys(currentUI).length === 0) {
      return
    }

    // Capture snapshot for live clientOverrides and saving
    captureLanguageSnapshot(lang, currentUI, slug)
    if (canEdit) {
      applySnapshotToBaselines(lang, slug)
    }
  }, { immediate: true })

  return { state }
}


