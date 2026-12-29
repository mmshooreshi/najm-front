import { defineEventHandler, getRouterParam, getCookie, getQuery, setHeader } from 'h3'
import {
  readLocalContent,
  normalizeLanguageRoots,
  getLocalFallbackSchema,
  hasNonEmptyUiData,
  getRemoteContent
} from '~/server/utils/contentStore'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    return { ok: false, error: 'Slug is required', uiData: {} }
  }

  // Admins (visual editor / dash) always read straight from PocketBase so edits are never masked.
  // Visitors get stale-while-revalidate from the warm-instance cache (refreshed in background).
  const query = getQuery(event)
  const isAdmin = Boolean(getCookie(event, 'pb_admin'))
  const force = isAdmin || query.fresh === '1'
  const wantDraft = isAdmin && query.draft === '1'

  let remote = wantDraft
    ? await getRemoteContent(`__draft__${slug}`, { force: true })
    : null

  if (!remote?.data || Object.keys(remote.data).length === 0) {
    remote = await getRemoteContent(slug, {
      force,
      waitUntil: (p) => (event as any).waitUntil?.(p)
    })
  }

  // Dynamic content must never be trapped in 1-hour proxy or browser disk cache
  setHeader(event, 'Cache-Control', 'no-cache, no-store, must-revalidate')
  setHeader(event, 'Pragma', 'no-cache')
  setHeader(event, 'Expires', '0')

  // Authoritative source of truth: Remote PocketBase overrides stale local lambda files cleanly.
  let combinedUi: Record<string, any> = {}
  const remoteUi = remote?.data
  if (remoteUi && typeof remoteUi === 'object' && Object.keys(remoteUi).length > 0) {
    combinedUi = remoteUi
  } else {
    const localUi = readLocalContent(slug)
    if (localUi && typeof localUi === 'object' && Object.keys(localUi).length > 0) {
      combinedUi = { ...localUi }
    } else {
      combinedUi = getLocalFallbackSchema(slug)
    }
  }

  // Normalize uppercase/lowercase keys (FA/fa, EN/en, AR/ar) and heal any corrupted stringified arrays
  const normalized = normalizeLanguageRoots(combinedUi, slug)
  const hasData = hasNonEmptyUiData(normalized)

  return {
    ok: hasData,
    id: remote?.id || '',
    slug,
    title: slug,
    uiData: hasData ? normalized : {},
    updated: remote?.updated || ''
  }
})
