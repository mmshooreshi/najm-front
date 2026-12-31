// server/utils/contentStore.ts
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { recordVersion } from '~/server/utils/versionStore'

export function getLocalFallbackSchema(slug: string): Record<string, any> {
  try {
    const schemaFile = path.resolve(process.cwd(), 'schemas', `${slug}-ui.json`)
    if (fs.existsSync(schemaFile)) {
      return JSON.parse(fs.readFileSync(schemaFile, 'utf-8'))
    }
  } catch {}
  return {}
}

const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'
const PB_SUPERUSER_TOKEN =
  process.env.PB_SUPERUSER_TOKEN ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'

const IS_SERVERLESS_READONLY = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME)
const STORAGE_DIR = IS_SERVERLESS_READONLY
  ? path.join('/tmp', 'najm-content')
  : path.resolve(process.cwd(), '.data', 'content')

// ---------------------------------------------------------------------------
// Remote content micro-cache (per warm lambda instance)
// PocketBase lives in Iran and answers in ~1-2s, so every public page render was
// paying that round-trip. We keep a short fresh window and serve stale-while-
// revalidate (background refresh via event.waitUntil) so visitors never wait.
// ---------------------------------------------------------------------------
interface RemoteContentEntry {
  data: Record<string, any> | null
  id: string
  updated: string
  ts: number
}

const REMOTE_FRESH_MS = 30_000
const REMOTE_MAX_STALE_MS = 30 * 60_000
const PB_FETCH_TIMEOUT_MS = 2500
const PB_COOLDOWN_MS = 15_000
const remoteContentCache = new Map<string, RemoteContentEntry>()
const remoteContentInflight = new Map<string, Promise<RemoteContentEntry | null>>()
const lastWrittenUpdated = new Map<string, string>()
let pbCooldownUntil = 0

export function setRemoteContentCache(slug: string, data: Record<string, any> | null, id = '', updated = ''): void {
  const prev = remoteContentCache.get(slug)
  remoteContentCache.set(slug, {
    data,
    id: id || prev?.id || '',
    updated: updated || new Date().toISOString(),
    ts: Date.now()
  })
}

export function invalidateRemoteContentCache(slug?: string): void {
  if (slug) remoteContentCache.delete(slug)
  else remoteContentCache.clear()
}

async function fetchRemoteContentFromPb(slug: string, timeoutMs = PB_FETCH_TIMEOUT_MS): Promise<RemoteContentEntry | null> {
  const existing = remoteContentInflight.get(slug)
  if (existing) return existing
  const p = (async () => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const url = new URL(`${PB_SERVER_URL}/api/collections/pages/records`)
      url.searchParams.set('filter', `slug="${slug.replace(/"/g, '')}"`)
      url.searchParams.set('perPage', '1')
      // Use native fetch + AbortController so BOTH headers and slow body reads abort cleanly with zero hidden retries
      const response = await fetch(url.toString(), {
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        signal: controller.signal
      })
      if (!response.ok) {
        pbCooldownUntil = Date.now() + PB_COOLDOWN_MS
        return null
      }
      const res: any = await response.json()
      pbCooldownUntil = 0
      const item = res?.items?.[0]
      let data: any = item?.uiData ?? null
      if (typeof data === 'string') {
        try { data = JSON.parse(data) } catch { data = null }
      }
      const entry: RemoteContentEntry = {
        data: data && typeof data === 'object' ? data : null,
        id: item?.id || '',
        updated: item?.updated || '',
        ts: Date.now()
      }
      remoteContentCache.set(slug, entry)
      // Persist to writable disk only when the record actually changed (avoid sync fs churn per request)
      if (entry.data && Object.keys(entry.data).length > 0) {
        const sig = createHash('md5').update(JSON.stringify(entry.data)).digest('base64')
        if (lastWrittenUpdated.get(slug) !== sig) {
          lastWrittenUpdated.set(slug, sig)
          writeLocalContent(slug, entry.data)
        }
      }
      return entry
    } catch {
      pbCooldownUntil = Date.now() + PB_COOLDOWN_MS
      return null
    } finally {
      clearTimeout(timer)
      remoteContentInflight.delete(slug)
    }
  })()
  remoteContentInflight.set(slug, p)
  return p
}

/**
 * Stale-while-revalidate read of a page record from PocketBase.
 * - fresh (< 30s): served from memory
 * - stale (< 30min): served from memory instantly, refreshed in background
 * - circuit-breaker open (PB recently timed out): skip blocking visitor SSR, fallback to bundled schema
 * - missing/expired or force: awaited (deduplicated across concurrent requests)
 */
export async function getRemoteContent(
  slug: string,
  opts: { force?: boolean; waitUntil?: (p: Promise<any>) => void } = {}
): Promise<RemoteContentEntry | null> {
  const cached = remoteContentCache.get(slug)
  const age = cached ? Date.now() - cached.ts : Infinity
  if (!opts.force && cached) {
    if (age < REMOTE_FRESH_MS) return cached
    if (age < REMOTE_MAX_STALE_MS) {
      const refresh = fetchRemoteContentFromPb(slug)
      if (opts.waitUntil) {
        try { opts.waitUntil(refresh) } catch {}
      }
      return cached
    }
  }
  if (!opts.force && Date.now() < pbCooldownUntil) {
    return cached || null
  }
  const fresh = await fetchRemoteContentFromPb(slug, opts.force ? 6000 : PB_FETCH_TIMEOUT_MS)
  return fresh || cached || null
}

function ensureDir() {
  try {
    if (!fs.existsSync(STORAGE_DIR)) {
      fs.mkdirSync(STORAGE_DIR, { recursive: true })
    }
  } catch {}
}

function getFilePath(slug: string): string {
  const safeSlug = slug.replace(/[^a-zA-Z0-9_-]/g, '_')
  return path.join(STORAGE_DIR, `${safeSlug}.json`)
}

export function readLocalContent(slug: string): Record<string, any> | null {
  try {
    ensureDir()
    const filePath = getFilePath(slug)
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8')
      return JSON.parse(raw)
    }
  } catch (err) {
    console.warn(`[ContentStore] Error reading local file for slug "${slug}":`, err)
  }
  return null
}

export function writeLocalContent(slug: string, uiData: Record<string, any>): void {
  try {
    ensureDir()
    const filePath = getFilePath(slug)
    fs.writeFileSync(filePath, JSON.stringify(uiData, null, 2), 'utf-8')
  } catch (err) {
    console.error(`[ContentStore] Error writing local file for slug "${slug}":`, err)
  }
}

/**
 * Tokenize path into segments supporting both dot indices and ID selectors:
 * e.g. "sceneProjects.cards[id=7].text" or "cards.0.text"
 */
function parsePathSegments(pathStr: string): { type: 'prop' | 'id' | 'index'; val: any }[] {
  const parts: { type: 'prop' | 'id' | 'index'; val: any }[] = []
  const regex = /([^.\[\]]+)|\[id=([^\]]+)\]|\[(\d+)\]/g
  let match: RegExpExecArray | null
  while ((match = regex.exec(pathStr)) !== null) {
    if (match[1] !== undefined) {
      parts.push({ type: 'prop', val: match[1] })
    } else if (match[2] !== undefined) {
      parts.push({ type: 'id', val: match[2].replace(/^["']|["']$/g, '') })
    } else if (match[3] !== undefined) {
      parts.push({ type: 'index', val: Number(match[3]) })
    }
  }
  return parts
}

/**
 * ID-aware and index-aware path getter
 */
export function getByPath(root: any, pathStr: string): any {
  if (!root || !pathStr) return undefined
  const segs = parsePathSegments(pathStr)
  let curr = root
  for (const seg of segs) {
    if (curr == null) return undefined
    if (seg.type === 'id') {
      if (!Array.isArray(curr)) return undefined
      curr = curr.find((x: any) => x && (String(x.id) === seg.val || String(x.key) === seg.val || String(x.slug) === seg.val || Number(x.id) === Number(seg.val)))
    } else if (seg.type === 'index' || /^\d+$/.test(String(seg.val))) {
      const idx = seg.type === 'index' ? seg.val : Number(seg.val)
      curr = Array.isArray(curr) ? curr[idx] : undefined
    } else {
      curr = curr[seg.val]
    }
  }
  return curr
}

/**
 * ID-aware and index-aware dot-path setter
 */
export function setByPath(root: any, pathStr: string, value: any): void {
  if (!root || !pathStr) return
  const segs = parsePathSegments(pathStr)
  let curr = root

  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i]
    const last = i === segs.length - 1

    if (seg.type === 'id') {
      if (!Array.isArray(curr)) return
      let foundIdx = curr.findIndex(
        (x: any) => x && (String(x.id) === seg.val || String(x.key) === seg.val || String(x.slug) === seg.val)
      )
      if (foundIdx === -1) {
        foundIdx = curr.findIndex((x: any) => x && Number(x.id) === Number(seg.val))
      }
      if (foundIdx === -1) {
        // If not found, push new item with this ID
        const nextSeg = segs[i + 1]
        const newItem: any = { id: isNaN(Number(seg.val)) ? seg.val : Number(seg.val) }
        curr.push(newItem)
        foundIdx = curr.length - 1
      }

      if (last) {
        curr[foundIdx] = value
      } else {
        curr = curr[foundIdx]
      }
    } else if (seg.type === 'index' || /^\d+$/.test(String(seg.val))) {
      const idx = seg.type === 'index' ? seg.val : Number(seg.val)
      if (!Array.isArray(curr)) curr = []
      if (last) {
        curr[idx] = value
      } else {
        if (curr[idx] == null) {
          const nextSeg = segs[i + 1]
          const isNextArray = nextSeg && (nextSeg.type === 'index' || nextSeg.type === 'id' || /^\d+$/.test(String(nextSeg.val)))
          curr[idx] = isNextArray ? [] : {}
        }
        curr = curr[idx]
      }
    } else {
      const prop = seg.val
      if (last) {
        curr[prop] = value
      } else {
        if (curr[prop] == null) {
          const nextSeg = segs[i + 1]
          const isNextArray = nextSeg && (nextSeg.type === 'index' || nextSeg.type === 'id' || /^\d+$/.test(String(nextSeg.val)))
          curr[prop] = isNextArray ? [] : {}
        }
        curr = curr[prop]
      }
    }
  }
}

/**
 * Recursively heals any stringified JSON arrays (e.g. corrupted PocketBase menu `children: "[{...}]"`)
 * without touching regular prose strings.
 */
export function sanitizeNestedJsonArrays<T = any>(value: T): T {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed.startsWith('[{') && trimmed.endsWith('}]')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (Array.isArray(parsed)) {
          return sanitizeNestedJsonArrays(parsed) as T
        }
      } catch {}
    }
    return value
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeNestedJsonArrays(item)) as T
  }
  if (value && typeof value === 'object') {
    const out: Record<string, any> = {}
    for (const [k, v] of Object.entries(value as Record<string, any>)) {
      out[k] = sanitizeNestedJsonArrays(v)
    }
    return out as T
  }
  return value
}

/**
 * Checks whether a normalized uiData map actually contains non-empty content in at least one locale.
 */
export function hasNonEmptyUiData(uiData: Record<string, any> | null | undefined): boolean {
  if (!uiData || typeof uiData !== 'object') return false
  const keys = Object.keys(uiData)
  if (keys.length === 0) return false
  const langKeys = ['fa', 'FA', 'en', 'EN', 'ar', 'AR']
  const hasAnyLangKey = keys.some((k) => langKeys.includes(k))
  if (hasAnyLangKey) {
    return langKeys.some((k) => {
      const bucket = uiData[k]
      return bucket && typeof bucket === 'object' && Object.keys(bucket).length > 0
    })
  }
  return true
}

/**
 * Normalizes an arbitrary UI data structure so it is guaranteed to have
 * trilingual root language keys ('fa', 'en', 'ar' / 'FA', 'EN', 'AR').
 */
export function normalizeLanguageRoots(rawUi: Record<string, any>, fallbackSlug?: string): Record<string, any> {
  if (!rawUi || typeof rawUi !== 'object' || Object.keys(rawUi).length === 0) return {}

  const cleanUi = sanitizeNestedJsonArrays(rawUi)
  const pickNonEmpty = (a: any, b: any) => {
    if (a && typeof a === 'object' && Object.keys(a).length > 0) return a
    if (b && typeof b === 'object' && Object.keys(b).length > 0) return b
    return undefined
  }

  const hasLangRoots = !!(cleanUi.fa || cleanUi.FA || cleanUi.en || cleanUi.EN || cleanUi.ar || cleanUi.AR)
  if (hasLangRoots) {
    const norm: Record<string, any> = { ...cleanUi }
    const faVal = pickNonEmpty(norm.fa, norm.FA)
    const enVal = pickNonEmpty(norm.en, norm.EN)
    const arVal = pickNonEmpty(norm.ar, norm.AR)
    if (faVal) { norm.fa = faVal; norm.FA = faVal }
    if (enVal) { norm.en = enVal; norm.EN = enVal }
    if (arVal) { norm.ar = arVal; norm.AR = arVal }
    return hasNonEmptyUiData(norm) ? norm : {}
  }

  // Flat structure encountered (e.g. legacy menu record with products/services at root)
  const fallback = fallbackSlug ? sanitizeNestedJsonArrays(getLocalFallbackSchema(fallbackSlug)) : {}
  const wrapped: Record<string, any> = {
    fa: { ...cleanUi },
    FA: { ...cleanUi },
    en: pickNonEmpty(fallback?.en, fallback?.EN) || { ...cleanUi },
    EN: pickNonEmpty(fallback?.EN, fallback?.en) || { ...cleanUi },
    ar: pickNonEmpty(fallback?.ar, fallback?.AR) || { ...cleanUi },
    AR: pickNonEmpty(fallback?.AR, fallback?.ar) || { ...cleanUi }
  }
  return wrapped
}

export async function applyAndSaveContent(
  slug: string,
  language: string,
  changes: { path: string; value: any }[],
  note?: string,
  options?: { draft?: boolean }
): Promise<Record<string, any>> {
  const langLower = language.toLowerCase()
  const langUpper = language.toUpperCase()
  const isDraft = Boolean(options?.draft)
  const storageSlug = isDraft ? `__draft__${slug}` : slug

  let currentUi: Record<string, any> | null = null

  // Always read authoritative latest uiData from PocketBase first (avoid stale serverless /tmp files)
  for (const lookupSlug of isDraft ? [storageSlug, slug] : [slug]) {
    try {
      const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        query: { filter: `slug="${lookupSlug}"` },
        timeout: 5000
      }).catch(() => null)

      if (res?.items?.[0]?.uiData) {
        let pbUi = res.items[0].uiData
        if (typeof pbUi === 'string') {
          try { pbUi = JSON.parse(pbUi) } catch {}
        }
        if (pbUi && typeof pbUi === 'object' && Object.keys(pbUi).length > 0) {
          currentUi = pbUi
          break
        }
      }
    } catch {}
  }

  if (!currentUi) {
    currentUi = readLocalContent(storageSlug) || readLocalContent(slug)
  }

  if (!currentUi || Object.keys(currentUi).length === 0) {
    currentUi = getLocalFallbackSchema(slug) || {}
  }

  // Ensure clean trilingual normalization
  currentUi = normalizeLanguageRoots(JSON.parse(JSON.stringify(currentUi)), slug)

  if (!currentUi[langLower] && !currentUi[langUpper]) {
    currentUi[langLower] = {}
    currentUi[langUpper] = {}
  }

  const targetLangBlock = currentUi[langLower] || currentUi[langUpper] || {}

  // Compute changes diff and update target language block
  const changeEntries: { path: string; before?: any; after?: any }[] = []
  for (const { path: p, value } of changes) {
    if (!p) continue
    const beforeVal = getByPath(targetLangBlock, p)
    changeEntries.push({ path: p, before: beforeVal, after: value })
    setByPath(targetLangBlock, p, value)
  }

  currentUi[langLower] = targetLangBlock
  currentUi[langUpper] = targetLangBlock

  // 1. Persistent audit snapshot before writing
  try {
    recordVersion(
      slug,
      langLower,
      note || `ذخیره ${changes.length} تغییر روی /${slug}`,
      changeEntries,
      currentUi
    )
  } catch (err) {
    console.warn(`[ContentStore] Version snapshot warning for "${slug}":`, err)
  }

  // 2. Write to local file
  writeLocalContent(storageSlug, currentUi)

  // 3. CRITICAL: Await PocketBase sync and verify persistence so false saves never occur
  const pbSuccess = await syncContentToPocketBase(storageSlug, currentUi)
  if (!pbSuccess) {
    throw new Error(`Failed to persist changes for "${storageSlug}" to PocketBase database. Please verify connection.`)
  }

  // 4. On-demand cache invalidation and instant pre-warming (only for published live pages)
  if (!isDraft) {
    await purgeServerPageCache(slug)
    warmupServerPageCache(slug)
  }

  return currentUi
}

export async function purgeServerPageCache(slug: string): Promise<void> {
  try {
    const target = slug === 'home' || slug === '/' ? '' : slug.toLowerCase()

    // 1. Purge root storage keys
    const rootStorage = useStorage()
    const allKeys = await rootStorage.getKeys().catch(() => [])
    for (const key of allKeys) {
      const lower = key.toLowerCase()
      if (lower.includes('routes') || lower.includes('handlers') || lower.includes('content') || lower.includes('nitro')) {
        if (!target) {
          if (lower.includes('index') || lower.includes('_en') || lower.includes('_ar') || lower.includes(':_') || lower.includes('/_') || lower.includes('home')) {
            await rootStorage.removeItem(key).catch(() => {})
          }
        } else if (lower.includes(target)) {
          await rootStorage.removeItem(key).catch(() => {})
        }
      }
    }

    // 2. Purge dedicated 'cache' storage mount
    try {
      const cacheStorage = useStorage('cache')
      const cacheKeys = await cacheStorage.getKeys().catch(() => [])
      for (const k of cacheKeys) {
        const lower = k.toLowerCase()
        if (!target) {
          if (lower.includes('index') || lower.includes('_en') || lower.includes('_ar') || lower.includes(':_') || lower.includes('/_') || lower.includes('home')) {
            await cacheStorage.removeItem(k).catch(() => {})
          }
        } else if (lower.includes(target)) {
          await cacheStorage.removeItem(k).catch(() => {})
        }
      }
    } catch {}
  } catch (err) {
    console.warn(`[ContentStore] Cache purge warning for "${slug}":`, err)
  }
}

export function warmupServerPageCache(slug: string): void {
  try {
    const baseUrl = process.env.SITE_URL || 'http://localhost:3000'
    const paths = slug === 'home' || slug === '/' ? ['/', '/en', '/ar'] : [`/${slug}`, `/en/${slug}`, `/ar/${slug}`]
    for (const p of paths) {
      $fetch(`${baseUrl}${p}`, { timeout: 4000 }).catch(() => {})
    }
  } catch {}
}

export async function syncContentToPocketBase(slug: string, uiData: Record<string, any>): Promise<boolean> {
  try {
    const listRes: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      query: { filter: `slug="${slug}"` },
      timeout: 6000
    })

    const items = listRes?.items || []
    let saved: any = null
    if (items.length > 0) {
      saved = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records/${items[0].id}`, {
        method: 'PATCH',
        headers: {
          Authorization: PB_SUPERUSER_TOKEN,
          'Content-Type': 'application/json'
        },
        body: { uiData },
        timeout: 8000
      })
      // Clean up any stray duplicate records (in parallel, bounded)
      if (items.length > 1) {
        await Promise.allSettled(
          items.slice(1).map((it: any) =>
            $fetch(`${PB_SERVER_URL}/api/collections/pages/records/${it.id}`, {
              method: 'DELETE',
              headers: { Authorization: PB_SUPERUSER_TOKEN },
              timeout: 4000
            })
          )
        )
      }
    } else {
      saved = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
        method: 'POST',
        headers: {
          Authorization: PB_SUPERUSER_TOKEN,
          'Content-Type': 'application/json'
        },
        body: {
          slug,
          title: slug,
          layoutType: 'custom',
          uiData
        },
        timeout: 8000
      })
    }
    // Make the published content instantly visible on this warm instance
    setRemoteContentCache(slug, uiData, saved?.id || items[0]?.id || '', saved?.updated || '')
    lastWrittenUpdated.delete(slug)
    return true
  } catch (err: any) {
    console.error(`[ContentStore] PocketBase sync failed for "${slug}":`, err?.message || err)
    return false
  }
}