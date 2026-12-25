// server/api/admin/media.get.ts
import { defineEventHandler, getQuery } from 'h3'
import fs from 'node:fs'
import path from 'node:path'
import { staticMediaCatalog } from '~/server/utils/staticMediaCatalog'
import { readMediaMeta, normalizeMediaKey } from '~/server/utils/mediaMetaStore'

const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'
const PB_SUPERUSER_TOKEN = process.env.PB_SUPERUSER_TOKEN || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'

const SUPPORTED_EXTENSIONS = new Set([
  'png', 'jpg', 'jpeg', 'webp', 'avif', 'gif', 'svg',
  'mp4', 'webm', 'ogg', 'mov', 'avi', 'mkv',
  'mp3', 'wav', 'm4a', 'aac', 'flac',
  'pdf', 'psd', 'ai', 'eps', 'cdr', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'zip'
])

function scanLocalDirectory(dir: string, baseDir: string, list: any[] = [], urlPrefix = '') {
  try {
    if (!fs.existsSync(dir)) return list
    const entries = fs.readdirSync(dir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        scanLocalDirectory(fullPath, baseDir, list, urlPrefix)
      } else if (entry.isFile()) {
        const ext = entry.name.split('.').pop()?.toLowerCase() || ''
        if (SUPPORTED_EXTENSIONS.has(ext)) {
          let relPath = '/' + path.relative(baseDir, fullPath).replace(/\\/g, '/')
          if (urlPrefix) {
            relPath = `${urlPrefix}${relPath}`.replace(/\/+/g, '/')
          }
          let size = 0
          try {
            const stat = fs.statSync(fullPath)
            size = stat.size
          } catch {}

          let category = 'image'
          if (['mp4', 'webm', 'ogg', 'mov', 'avi', 'mkv'].includes(ext)) category = 'video'
          else if (['mp3', 'wav', 'm4a', 'aac', 'flac'].includes(ext)) category = 'audio'
          else if (['pdf', 'psd', 'ai', 'eps', 'cdr', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'zip'].includes(ext)) category = 'document'
          else if (ext === 'svg') category = 'vector'

          list.push({
            id: `local-${Buffer.from(relPath).toString('base64url')}`,
            filename: entry.name,
            file: entry.name,
            format: ext.toUpperCase(),
            mime: `${category}/${ext}`,
            category,
            size,
            url: relPath,
            path: relPath,
            source: 'local'
          })
        }
      }
    }
  } catch (e) {}
  return list
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const search = query.search ? String(query.search).toLowerCase() : ''
  const categoryFilter = query.category ? String(query.category).toLowerCase() : ''
  const formatFilter = query.format ? String(query.format).toLowerCase() : ''

  const allItems: any[] = []
  const seenUrls = new Set<string>()

  // 1. Fetch uploaded assets from PocketBase
  try {
    const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/media_files/records`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      params: { perPage: 200, sort: '-created' },
      timeout: 3000
    }).catch(() => null)

    if (res?.items && Array.isArray(res.items)) {
      for (const m of res.items) {
        const ext = (m.format || m.file?.split('.').pop() || 'png').toLowerCase()
        const url = `${PB_SERVER_URL}/api/files/media_files/${m.id}/${m.file}`
        if (!seenUrls.has(url)) {
          seenUrls.add(url)
          let cat = 'image'
          if (['mp4', 'webm', 'ogg', 'mov'].includes(ext)) cat = 'video'
          else if (['mp3', 'wav', 'm4a'].includes(ext)) cat = 'audio'
          else if (['pdf', 'psd', 'ai'].includes(ext)) cat = 'document'
          else if (ext === 'svg') cat = 'vector'

          allItems.push({
            id: m.id,
            filename: m.filename || m.file || 'media-file',
            file: m.file,
            format: ext.toUpperCase(),
            mime: m.mime || `${cat}/${ext}`,
            category: cat,
            width: m.width || 0,
            height: m.height || 0,
            size: m.size || 0,
            url,
            path: m.path || '',
            created: m.created,
            source: 'pocketbase'
          })
        }
      }
    }
  } catch (err) {}

  // 2. Scan Local Static Directories in public/ (available in local dev)
  try {
    const publicDir = path.resolve(process.cwd(), 'public')
    const localFiles = scanLocalDirectory(publicDir, publicDir)
    for (const item of localFiles) {
      if (!seenUrls.has(item.url)) {
        seenUrls.add(item.url)
        allItems.push(item)
      }
    }
  } catch (err) {}

  // 2b. Scan .data/uploads directory if present
  try {
    const dataUploadsDir = path.resolve(process.cwd(), '.data', 'uploads')
    if (fs.existsSync(dataUploadsDir)) {
      const dataFiles = scanLocalDirectory(dataUploadsDir, dataUploadsDir, [], '/uploads')
      for (const item of dataFiles) {
        if (!seenUrls.has(item.url)) {
          seenUrls.add(item.url)
          allItems.push(item)
        }
      }
    }
  } catch (err) {}

  // 3. Fallback to Bundled Static Media Catalog (ensures 100% coverage on serverless Vercel)
  if (Array.isArray(staticMediaCatalog)) {
    for (const item of staticMediaCatalog) {
      if (!seenUrls.has(item.url)) {
        seenUrls.add(item.url)
        allItems.push(item)
      }
    }
  }

  // 4. Enrich with persisted DAM metadata (tags, starred, alt, displayName, folderOverride, lastUsedAt)
  const meta = await readMediaMeta().catch(() => ({ items: {}, folders: [], starredFolders: [] }))
  const tagSet = new Set<string>()
  const enriched = allItems.map((item) => {
    const key = normalizeMediaKey(item.url)
    const m = meta.items?.[key] || {}
    const tags = Array.isArray(m.tags) ? m.tags : []
    tags.forEach(t => tagSet.add(t))
    return {
      ...item,
      tags,
      starred: Boolean(m.starred),
      alt: m.alt || item.alt || '',
      displayName: m.displayName || item.filename,
      folderOverride: m.folderOverride || '',
      lastUsedAt: m.lastUsedAt || ''
    }
  })

  // 5. Filter
  let filtered = enriched
  if (search) {
    filtered = filtered.filter(i =>
      i.filename.toLowerCase().includes(search) ||
      String(i.displayName || '').toLowerCase().includes(search) ||
      String(i.alt || '').toLowerCase().includes(search) ||
      i.format.toLowerCase().includes(search) ||
      i.url.toLowerCase().includes(search) ||
      (Array.isArray(i.tags) && i.tags.some((t: string) => t.toLowerCase().includes(search)))
    )
  }

  if (categoryFilter && categoryFilter !== 'all') {
    filtered = filtered.filter(i => i.category === categoryFilter)
  }

  if (formatFilter && formatFilter !== 'all') {
    filtered = filtered.filter(i => i.format.toLowerCase() === formatFilter)
  }

  return {
    success: true,
    items: filtered,
    totalItems: filtered.length,
    folders: meta.folders || [],
    starredFolders: meta.starredFolders || [],
    allTags: Array.from(tagSet)
  }
})
