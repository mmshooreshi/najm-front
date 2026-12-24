// composables/ui/menuUI.ts
import { computed } from 'vue'
import defaultMenuMap from '@/schemas/menu-ui.json'
import { useLocale } from '@/composables/useLocale'
import { usePageUI } from '@/composables/ui/usePageUI'
import { useAdminEditable } from '@/composables/useAdminEditable'

export function useMenuUIData() {
  const { language } = useLocale()
  const { ui, allUi, refresh } = usePageUI('menu')
  // Pass isPage = false so menu never overwrites the main active page slug
  useAdminEditable('menu', false)

  const localizedMenuData = computed(() => {
    const langLower = (language.value || 'FA').toLowerCase()
    const langUpper = langLower.toUpperCase()
    const map = defaultMenuMap as any
    const fallback = map[langLower] || map[langUpper] || map['fa'] || defaultMenuMap

    const live = ui.value && Object.keys(ui.value).length > 0 ? ui.value : null
    if (!live) return fallback

    const headerNav =
      Array.isArray(live.headerNav) && live.headerNav.length > 0
        ? live.headerNav
        : fallback.headerNav || []

    return {
      ...fallback,
      ...live,
      headerNav
    }
  })

  return {
    menuUIData: localizedMenuData,
    allUi,
    refresh
  }
}
