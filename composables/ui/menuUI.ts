// composables/ui/menuUI.ts
import { computed } from 'vue'
import { useLocale } from '@/composables/useLocale'
import { usePageUI } from '@/composables/ui/usePageUI'
import { getBaseSchemaForSlugAndLang } from '@/composables/ui/schemaRegistry'
import { useAdminEditable } from '@/composables/useAdminEditable'

function healMenuNode(node: any): any {
  if (typeof node === 'string') {
    const trimmed = node.trim()
    if (trimmed.startsWith('[{') && trimmed.endsWith('}]')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (Array.isArray(parsed)) return parsed.map(healMenuNode)
      } catch {}
    }
    return node
  }
  if (Array.isArray(node)) return node.map(healMenuNode)
  if (node && typeof node === 'object') {
    const out: Record<string, any> = {}
    for (const [k, v] of Object.entries(node)) {
      out[k] = healMenuNode(v)
    }
    return out
  }
  return node
}

export function useMenuUIData() {
  const { language } = useLocale()
  const { ui, allUi, refresh } = usePageUI('menu')
  // Pass isPage = false so menu never overwrites the main active page slug
  useAdminEditable('menu', false)

  const localizedMenuData = computed(() => {
    const langLower = (language.value || 'FA').toLowerCase()
    const rawLive = ui.value && Object.keys(ui.value).length > 0 ? ui.value : null
    const needsFallback = !rawLive || !Array.isArray(rawLive.headerNav) || rawLive.headerNav.length === 0
    const fallback = needsFallback ? (getBaseSchemaForSlugAndLang('menu', langLower) || {}) : {}
    if (!rawLive) return fallback

    const live = healMenuNode(rawLive)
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
