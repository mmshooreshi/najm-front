// server/utils/mediaMetaStore.ts
import fs from 'node:fs'
import path from 'node:path'

const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'
const PB_SUPERUSER_TOKEN = process.env.PB_SUPERUSER_TOKEN || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'
const META_SLUG = 'media-meta'

export interface MediaItemMeta {
  tags?: string[]
  starred?: boolean
  alt?: string
  displayName?: string
  folderOverride?: string
  lastUsedAt?: string
  updatedAt?: string
}

export interface MediaMetadataMap {
  items: Record<string, MediaItemMeta>
  folders: string[]
  starredFolders: string[]
}

const DEFAULT_META: MediaMetadataMap = {
  items: {},
  folders: [],
  starredFolders: []
}

function getLocalMetaPath() {
  const isVercel = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME)
  const dir = isVercel ? '/tmp/.data' : path.resolve(process.cwd(), '.data')
  return path.join(dir, 'media_meta.json')
}

export function normalizeMediaKey(urlOrPath: string): string {
  return String(urlOrPath || '').trim().split('?')[0]
}

export async function readMediaMeta(): Promise<MediaMetadataMap> {
  try {
    const filter = encodeURIComponent(`slug="${META_SLUG}"`)
    const res = await fetch(`${PB_SERVER_URL}/api/collections/pages/records?filter=${filter}&perPage=5`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      signal: AbortSignal.timeout(4000)
    })
    if (res.ok) {
      const data: any = await res.json()
      const items = data?.items || []
      if (items.length > 0 && items[0]?.uiData) {
        const ui = items[0].uiData
        return {
          items: ui.items && typeof ui.items === 'object' ? ui.items : {},
          folders: Array.isArray(ui.folders) ? ui.folders : [],
          starredFolders: Array.isArray(ui.starredFolders) ? ui.starredFolders : []
        }
      }
    }
  } catch {}

  try {
    const p = getLocalMetaPath()
    if (fs.existsSync(p)) {
      const parsed = JSON.parse(fs.readFileSync(p, 'utf-8'))
      return {
        items: parsed?.items && typeof parsed.items === 'object' ? parsed.items : {},
        folders: Array.isArray(parsed?.folders) ? parsed.folders : [],
        starredFolders: Array.isArray(parsed?.starredFolders) ? parsed.starredFolders : []
      }
    }
  } catch {}

  return { ...DEFAULT_META, items: {}, folders: [], starredFolders: [] }
}

export async function writeMediaMeta(meta: MediaMetadataMap): Promise<MediaMetadataMap> {
  const clean: MediaMetadataMap = {
    items: meta.items || {},
    folders: Array.from(new Set((meta.folders || []).map(f => String(f).trim()).filter(Boolean))),
    starredFolders: Array.from(new Set((meta.starredFolders || []).map(f => String(f).trim()).filter(Boolean)))
  }

  try {
    const p = getLocalMetaPath()
    fs.mkdirSync(path.dirname(p), { recursive: true })
    fs.writeFileSync(p, JSON.stringify(clean, null, 2), 'utf-8')
  } catch {}

  try {
    const filter = encodeURIComponent(`slug="${META_SLUG}"`)
    const listRes = await fetch(`${PB_SERVER_URL}/api/collections/pages/records?filter=${filter}&perPage=10`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      signal: AbortSignal.timeout(4000)
    })
    const listData: any = listRes.ok ? await listRes.json() : { items: [] }
    const existing = listData?.items || []

    if (existing.length > 0) {
      await fetch(`${PB_SERVER_URL}/api/collections/pages/records/${existing[0].id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: PB_SUPERUSER_TOKEN
        },
        body: JSON.stringify({ uiData: clean }),
        signal: AbortSignal.timeout(5000)
      })
      for (let i = 1; i < existing.length; i++) {
        await fetch(`${PB_SERVER_URL}/api/collections/pages/records/${existing[i].id}`, {
          method: 'DELETE',
          headers: { Authorization: PB_SUPERUSER_TOKEN },
          signal: AbortSignal.timeout(3000)
        }).catch(() => {})
      }
    } else {
      await fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: PB_SUPERUSER_TOKEN
        },
        body: JSON.stringify({
          slug: META_SLUG,
          title: 'Media DAM Metadata',
          uiData: clean
        }),
        signal: AbortSignal.timeout(5000)
      })
    }
  } catch {}

  return clean
}
