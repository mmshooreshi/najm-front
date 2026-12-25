import { defineEventHandler, getRouterParam, getCookie, setHeader } from 'h3'
import {
  readLocalContent,
  writeLocalContent,
  normalizeLanguageRoots,
  getLocalFallbackSchema,
  hasNonEmptyUiData
} from '~/server/utils/contentStore'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    return { ok: false, error: 'Slug is required', uiData: {} }
  }

  // 1. Check local persistent storage first
  const localUi = readLocalContent(slug)

  const runtimeConfig = useRuntimeConfig()
  const pbUrl = runtimeConfig.public?.pbUrl || process.env.PB_URL || 'http://188.212.98.234:8090'
  const PB_SUPERUSER_TOKEN =
    process.env.PB_SUPERUSER_TOKEN ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'

  let remoteUi: Record<string, any> | null = null
  let itemId = ''
  let updated = ''

  try {
    const res: any = await $fetch(`${pbUrl}/api/collections/pages/records`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      query: { filter: `slug="${slug}"` },
      timeout: 3000
    }).catch(() => null)

    const item = res?.items?.[0]
    if (item) {
      itemId = item.id
      updated = item.updated
      let data = item.uiData
      if (typeof data === 'string') {
        try { data = JSON.parse(data) } catch {}
      }
      remoteUi = data
    }
  } catch {}

  // Dynamic content must never be trapped in 1-hour proxy or browser disk cache
  setHeader(event, 'Cache-Control', 'no-cache, no-store, must-revalidate')
  setHeader(event, 'Pragma', 'no-cache')
  setHeader(event, 'Expires', '0')

  // Authoritative source of truth: Remote PocketBase overrides stale local lambda files cleanly.
  let combinedUi: Record<string, any> = {}
  if (remoteUi && typeof remoteUi === 'object' && Object.keys(remoteUi).length > 0) {
    combinedUi = remoteUi
    writeLocalContent(slug, combinedUi)
  } else if (localUi && typeof localUi === 'object' && Object.keys(localUi).length > 0) {
    combinedUi = { ...localUi }
  } else {
    combinedUi = getLocalFallbackSchema(slug)
  }

  // Normalize uppercase/lowercase keys (FA/fa, EN/en, AR/ar) and heal any corrupted stringified arrays
  const normalized = normalizeLanguageRoots(combinedUi, slug)

  const hasData = hasNonEmptyUiData(normalized)

  return {
    ok: hasData,
    id: itemId,
    slug,
    title: slug,
    uiData: hasData ? normalized : {},
    updated
  }
})
