// server/utils/telemetryOwner.ts
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { getCookie, getHeader, getRequestIP, setCookie, type H3Event } from 'h3'
import type { OwnerRegistryState } from '~/types/telemetry'

const PB_SERVER_URL = (process.env.PB_URL || 'http://188.212.98.234:8090').replace(/\/+$/, '')
const PB_SUPERUSER_TOKEN =
  process.env.PB_SUPERUSER_TOKEN ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'

const OWNERS_SLUG = 'telemetry-owners'
const DATA_DIR = process.env.VERCEL
  ? path.resolve('/tmp', '.data')
  : path.resolve(process.cwd(), '.data')
const LOCAL_OWNERS_PATH = path.join(DATA_DIR, 'telemetry_owners.json')

const CACHE_TTL_MS = 15_000

const DEFAULT_REGISTRY: OwnerRegistryState = {
  visitorIds: [],
  fingerprints: [],
  ipHashes: [],
  ipMeta: {},
  aliases: {},
  autoExcludeOwnerIp: false
}

let cachedRegistry: OwnerRegistryState | null = null
let cachedRecordId: string | null = null
let cacheLoadedAt = 0

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true })
    }
  } catch {}
}

function normalizeRegistry(raw: any): OwnerRegistryState {
  const src = raw && typeof raw === 'object' ? raw : {}
  const dedupe = (arr: any): string[] =>
    Array.from(new Set((Array.isArray(arr) ? arr : []).map((x) => String(x || '').trim()).filter(Boolean)))

  return {
    visitorIds: dedupe(src.visitorIds).slice(-100),
    fingerprints: dedupe(src.fingerprints).slice(-100),
    ipHashes: dedupe(src.ipHashes).slice(-50),
    ipMeta: src.ipMeta && typeof src.ipMeta === 'object' ? src.ipMeta : {},
    aliases: src.aliases && typeof src.aliases === 'object' ? src.aliases : {},
    autoExcludeOwnerIp: Boolean(src.autoExcludeOwnerIp),
    updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : undefined
  }
}

function readLocalRegistry(): OwnerRegistryState {
  try {
    if (fs.existsSync(LOCAL_OWNERS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(LOCAL_OWNERS_PATH, 'utf-8'))
      return normalizeRegistry(parsed)
    }
  } catch {}
  return { ...DEFAULT_REGISTRY }
}

function writeLocalRegistry(reg: OwnerRegistryState) {
  try {
    ensureDataDir()
    fs.writeFileSync(LOCAL_OWNERS_PATH, JSON.stringify(reg, null, 2), 'utf-8')
  } catch {}
}

export function extractClientIp(event: H3Event): string {
  const rawIp =
    getRequestIP(event, { xForwardedFor: true }) ||
    getHeader(event, 'x-forwarded-for') ||
    getHeader(event, 'x-real-ip') ||
    event.node?.req?.socket?.remoteAddress ||
    '127.0.0.1'
  return String(rawIp).split(',')[0].trim().replace(/^::ffff:/, '')
}

export function hashIp(ip: string): string {
  return createHash('sha256').update(ip || '127.0.0.1').digest('hex').slice(0, 16)
}

export function isBotUserAgent(ua?: string | null): boolean {
  if (!ua) return false
  const lower = ua.toLowerCase()
  return (
    /bot\b|crawler|spider|slurp|mediapartners|adsbot|google-inspectiontool|lighthouse|pagespeed|chrome-lighthouse|headlesschrome|headless|puppeteer|playwright|selenium|scrapy|ptst\/|gtmetrix|pingdom|uptimerobot|statuscake|datadog|curl\/|wget\/|python-requests|python-urllib|httpx|aiohttp|axios\/|node-fetch|undici|go-http-client|java\/|okhttp|facebookexternalhit|facebot|whatsapp|telegrambot|discordbot|twitterbot|linkedinbot|slackbot|applebot|yandex|bingpreview|bingbot|duckduckbot|baiduspider|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|anthropic|chatgpt-user|perplexitybot|oai-searchbot/i.test(
      lower
    )
  )
}

export async function getOwnerRegistry(force = false): Promise<OwnerRegistryState> {
  const now = Date.now()
  if (!force && cachedRegistry && now - cacheLoadedAt < CACHE_TTL_MS) {
    return cachedRegistry
  }

  try {
    const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      query: { filter: `slug="${OWNERS_SLUG}"`, perPage: 5 },
      timeout: 3500
    }).catch(() => null)

    const items = Array.isArray(res?.items) ? res.items : []
    if (items.length > 0) {
      cachedRecordId = items[0].id
      let uiData = items[0].uiData
      if (typeof uiData === 'string') {
        try { uiData = JSON.parse(uiData) } catch {}
      }
      const norm = normalizeRegistry(uiData)
      cachedRegistry = norm
      cacheLoadedAt = now
      writeLocalRegistry(norm)
      return norm
    }
  } catch {}

  const local = readLocalRegistry()
  cachedRegistry = local
  cacheLoadedAt = now
  return local
}

export function getOwnerRegistryCached(): OwnerRegistryState {
  return cachedRegistry || readLocalRegistry()
}

export async function saveOwnerRegistry(next: OwnerRegistryState): Promise<OwnerRegistryState> {
  const normalized = normalizeRegistry({ ...next, updatedAt: new Date().toISOString() })
  cachedRegistry = normalized
  cacheLoadedAt = Date.now()
  writeLocalRegistry(normalized)

  try {
    if (!cachedRecordId) {
      const listRes: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        query: { filter: `slug="${OWNERS_SLUG}"`, perPage: 5 },
        timeout: 3500
      }).catch(() => null)
      cachedRecordId = listRes?.items?.[0]?.id || null
    }

    if (cachedRecordId) {
      await $fetch(`${PB_SERVER_URL}/api/collections/pages/records/${cachedRecordId}`, {
        method: 'PATCH',
        headers: { Authorization: PB_SUPERUSER_TOKEN, 'Content-Type': 'application/json' },
        body: { uiData: normalized, title: 'Telemetry Owners Registry' },
        timeout: 3500
      })
    } else {
      const created: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
        method: 'POST',
        headers: { Authorization: PB_SUPERUSER_TOKEN, 'Content-Type': 'application/json' },
        body: { slug: OWNERS_SLUG, title: 'Telemetry Owners Registry', layoutType: 'custom', uiData: normalized },
        timeout: 3500
      })
      if (created?.id) cachedRecordId = created.id
    }
  } catch (err) {
    console.warn('[TelemetryOwner] Failed to persist owner registry to PocketBase:', err)
  }

  return normalized
}

export function isOwnerActor(
  reg: OwnerRegistryState,
  actor: { visitorId?: string | null; fingerprint?: string | null; ipHash?: string | null; isAdmin?: boolean; isExcluded?: boolean }
): boolean {
  if (actor.isAdmin || actor.isExcluded) return true
  if (actor.visitorId && reg.visitorIds.includes(actor.visitorId)) return true
  if (actor.fingerprint && reg.fingerprints.includes(actor.fingerprint)) return true
  if (reg.autoExcludeOwnerIp && actor.ipHash && reg.ipHashes.includes(actor.ipHash)) return true
  return false
}

/**
 * Inspect an incoming request to determine if it belongs to an authenticated admin/owner
 * or a previously registered owner device/network.
 */
export async function detectOwnerRequest(
  event: H3Event,
  extra?: { visitorId?: string | null; fingerprint?: string | null }
): Promise<{
  hasAdminCookie: boolean
  isOwner: boolean
  visitorId: string | null
  fingerprint: string | null
  ip: string
  ipHash: string
}> {
  const ip = extractClientIp(event)
  const ipHash = hashIp(ip)
  const visitorId = extra?.visitorId || getCookie(event, 'najm_vid') || null
  const fingerprint = extra?.fingerprint || getCookie(event, 'najm_fp') || null

  const pbAdmin = getCookie(event, 'pb_admin')
  const pbDash = getCookie(event, 'pb_dash_profile')
  const ownerCookie = getCookie(event, 'najm_owner')
  const authHeader = getHeader(event, 'authorization')?.replace(/^Bearer\s+/i, '')

  const hasAdminCookie = Boolean(pbAdmin || pbDash || ownerCookie === '1' || authHeader)
  const reg = await getOwnerRegistry()

  const isOwner =
    hasAdminCookie ||
    isOwnerActor(reg, {
      visitorId,
      fingerprint,
      ipHash
    })

  return { hasAdminCookie, isOwner, visitorId, fingerprint, ip, ipHash }
}

function extractAdminLabelFromCookie(event: H3Event): string | null {
  try {
    const raw = getCookie(event, 'pb_dash_profile')
    if (!raw) return null
    const parsed = JSON.parse(decodeURIComponent(raw))
    const name = String(parsed?.name || parsed?.fullName || parsed?.username || parsed?.email || '').trim()
    return name ? `ادمین (${name})` : null
  } catch {
    return null
  }
}

/**
 * Stamp the owner cookie and persistently register this admin's visitorId, fingerprint, and ipHash
 * in PocketBase so they are automatically recognized across all tabs, incognito, and devices.
 */
export async function registerOwnerSignal(
  event: H3Event,
  opts?: { visitorId?: string | null; fingerprint?: string | null; label?: string; skipIp?: boolean }
): Promise<OwnerRegistryState> {
  const ip = extractClientIp(event)
  const ipHash = hashIp(ip)
  const visitorId = opts?.visitorId || getCookie(event, 'najm_vid') || null
  const fingerprint = opts?.fingerprint || getCookie(event, 'najm_fp') || null
  const resolvedLabel = (opts?.label || extractAdminLabelFromCookie(event) || '').trim() || null

  // Stamp long-lived owner recognition cookie on browser
  try {
    setCookie(event, 'najm_owner', '1', {
      httpOnly: false,
      secure: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 365
    })
  } catch {}

  const reg = await getOwnerRegistry()
  let dirty = false

  if (visitorId && !reg.visitorIds.includes(visitorId)) {
    reg.visitorIds.push(visitorId)
    dirty = true
  }
  if (fingerprint && !reg.fingerprints.includes(fingerprint)) {
    reg.fingerprints.push(fingerprint)
    dirty = true
  }
  // Auto-label unlabeled admin fingerprint with logged-in admin name (never overwrite custom labels)
  if (fingerprint && resolvedLabel && !reg.aliases[fingerprint]) {
    reg.aliases[fingerprint] = resolvedLabel
    dirty = true
  }
  const isLoopback = ip === '127.0.0.1' || ip === '::1'
  if (!opts?.skipIp && !isLoopback && ipHash) {
    if (!reg.ipHashes.includes(ipHash)) {
      reg.ipHashes.push(ipHash)
      reg.ipMeta[ipHash] = {
        label: resolvedLabel || 'شبکه ادمین (خودکار)',
        updatedAt: new Date().toISOString(),
        auto: true
      }
      dirty = true
    } else if (
      resolvedLabel &&
      reg.ipMeta[ipHash]?.auto &&
      (!reg.ipMeta[ipHash]?.label || reg.ipMeta[ipHash]?.label === 'شبکه ادمین (خودکار)')
    ) {
      reg.ipMeta[ipHash] = {
        ...reg.ipMeta[ipHash],
        label: resolvedLabel,
        updatedAt: new Date().toISOString()
      }
      dirty = true
    }
  }

  if (dirty) {
    return await saveOwnerRegistry(reg)
  }
  return reg
}
