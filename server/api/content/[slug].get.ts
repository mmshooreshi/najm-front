import { defineEventHandler, getRouterParam, getCookie, setHeader } from 'h3'
import { readLocalContent, writeLocalContent, normalizeLanguageRoots } from '~/server/utils/contentStore'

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

  // Merge: Remote PocketBase is the authoritative live source of truth.
  // Fall back to local persistent store if remote is empty or unreachable.
  let combinedUi: Record<string, any> = {}
  if (localUi && typeof localUi === 'object') {
    combinedUi = { ...localUi }
  }
  if (remoteUi && typeof remoteUi === 'object' && Object.keys(remoteUi).length > 0) {
    // Remote data takes precedence
    for (const [k, v] of Object.entries(remoteUi)) {
      if (typeof v === 'object' && v !== null && !Array.isArray(v) && typeof combinedUi[k] === 'object') {
        combinedUi[k] = { ...combinedUi[k], ...v }
      } else {
        combinedUi[k] = v
      }
    }
    // Update local store with latest remote data
    writeLocalContent(slug, combinedUi)
  }

  // Normalize uppercase/lowercase keys (FA/fa, EN/en, AR/ar) and flat records
  const normalized = normalizeLanguageRoots(combinedUi, slug)

  const hasData = Object.keys(normalized).length > 0

  return {
    ok: hasData,
    id: itemId,
    slug,
    title: slug,
    uiData: normalized,
    updated
  }
})
