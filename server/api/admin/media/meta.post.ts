// server/api/admin/media/meta.post.ts
import { defineEventHandler, readBody } from 'h3'
import { readMediaMeta, writeMediaMeta, normalizeMediaKey } from '~/server/utils/mediaMetaStore'

export default defineEventHandler(async (event) => {
  const body = await readBody<any>(event)
  const meta = await readMediaMeta()
  const now = new Date().toISOString()

  // Folder operations
  if (body?.action === 'createFolder' && body.folder) {
    const folder = String(body.folder).trim().replace(/^\/+|\/+$/g, '')
    if (folder && !meta.folders.includes(folder)) {
      meta.folders.push(folder)
    }
    const saved = await writeMediaMeta(meta)
    return { ok: true, meta: saved }
  }

  if (body?.action === 'renameFolder' && body.oldFolder && body.newFolder) {
    const oldF = String(body.oldFolder).trim().replace(/^\/+|\/+$/g, '')
    const newF = String(body.newFolder).trim().replace(/^\/+|\/+$/g, '')
    if (oldF && newF) {
      meta.folders = meta.folders.map(f => (f === oldF ? newF : f.startsWith(oldF + '/') ? newF + f.slice(oldF.length) : f))
      if (!meta.folders.includes(newF)) meta.folders.push(newF)
      meta.starredFolders = meta.starredFolders.map(f => (f === oldF ? newF : f))
      for (const key of Object.keys(meta.items)) {
        const cur = meta.items[key]?.folderOverride
        if (cur === oldF) meta.items[key].folderOverride = newF
        else if (cur && cur.startsWith(oldF + '/')) meta.items[key].folderOverride = newF + cur.slice(oldF.length)
      }
    }
    const saved = await writeMediaMeta(meta)
    return { ok: true, meta: saved }
  }

  if (body?.action === 'toggleStarFolder' && body.folder) {
    const folder = String(body.folder).trim()
    if (meta.starredFolders.includes(folder)) {
      meta.starredFolders = meta.starredFolders.filter(f => f !== folder)
    } else {
      meta.starredFolders.push(folder)
    }
    const saved = await writeMediaMeta(meta)
    return { ok: true, meta: saved }
  }

  // Single or batch item metadata update
  const targets: string[] = Array.isArray(body?.urls)
    ? body.urls.map(normalizeMediaKey).filter(Boolean)
    : body?.url
      ? [normalizeMediaKey(body.url)]
      : []

  if (targets.length === 0) {
    return { ok: false, error: 'Missing url or urls' }
  }

  for (const key of targets) {
    const cur = meta.items[key] || {}
    const next = { ...cur, updatedAt: now }

    if (typeof body.starred === 'boolean') next.starred = body.starred
    if (typeof body.alt === 'string') next.alt = body.alt
    if (typeof body.displayName === 'string') next.displayName = body.displayName
    if (typeof body.folderOverride === 'string') {
      next.folderOverride = body.folderOverride.trim().replace(/^\/+|\/+$/g, '')
    }
    if (body.touchRecent) next.lastUsedAt = now

    if (Array.isArray(body.tags)) {
      next.tags = Array.from(new Set(body.tags.map((t: any) => String(t).trim()).filter(Boolean)))
    } else if (Array.isArray(body.addTags)) {
      const existingTags = Array.isArray(cur.tags) ? cur.tags : []
      next.tags = Array.from(new Set([...existingTags, ...body.addTags.map((t: any) => String(t).trim()).filter(Boolean)]))
    }

    meta.items[key] = next
  }

  const saved = await writeMediaMeta(meta)
  return { ok: true, meta: saved }
})
