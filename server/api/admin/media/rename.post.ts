// server/api/admin/media/rename.post.ts
import fs from 'node:fs'
import path from 'node:path'
import { defineEventHandler, readBody } from 'h3'
import { readMediaMeta, writeMediaMeta, normalizeMediaKey } from '~/server/utils/mediaMetaStore'

const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'
const PB_SUPERUSER_TOKEN = process.env.PB_SUPERUSER_TOKEN || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'

export default defineEventHandler(async (event) => {
  const body = await readBody<{
    id?: string
    url?: string
    newName?: string
    displayName?: string
    alt?: string
    tags?: string[]
  }>(event)

  const url = normalizeMediaKey(body?.url || '')
  const newName = String(body?.newName || '').trim()
  if (!url || !newName) {
    return { ok: false, error: 'Missing url or newName' }
  }

  // Persist displayName, alt, tags in media-meta for 100% of assets (static, local, PB)
  const meta = await readMediaMeta()
  const cur = meta.items[url] || {}
  meta.items[url] = {
    ...cur,
    displayName: body?.displayName !== undefined ? body.displayName : newName,
    ...(body?.alt !== undefined ? { alt: body.alt } : {}),
    ...(Array.isArray(body?.tags) ? { tags: body.tags } : {}),
    lastUsedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }

  // Also rename local /uploads/... files on disk if applicable
  let updatedUrl = url
  if (url.startsWith('/uploads/')) {
    const safeNew = path.basename(newName).replace(/[^a-zA-Z0-9._\-\u0600-\u06FF]/g, '-')
    const relDir = path.dirname(url)
    const nextUrl = `${relDir === '/' ? '' : relDir}/${safeNew}`
    for (const base of [path.resolve(process.cwd(), 'public'), path.resolve(process.cwd(), '.data')]) {
      const oldDisk = path.join(base, url)
      const newDisk = path.join(base, nextUrl)
      if (fs.existsSync(oldDisk) && oldDisk !== newDisk) {
        try {
          fs.renameSync(oldDisk, newDisk)
          updatedUrl = nextUrl
        } catch {}
      }
    }
    if (updatedUrl !== url) {
      meta.items[updatedUrl] = meta.items[url]
      delete meta.items[url]
    }
  }

  // If PocketBase record, patch title/alt metadata if supported
  if (body?.id && !String(body.id).startsWith('local-') && !String(body.id).startsWith('up-') && !String(body.id).startsWith('static-')) {
    try {
      await fetch(`${PB_SERVER_URL}/api/collections/media_files/records/${body.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: PB_SUPERUSER_TOKEN
        },
        body: JSON.stringify({
          title: body?.displayName || newName,
          ...(body?.alt !== undefined ? { alt: body.alt } : {})
        }),
        signal: AbortSignal.timeout(4000)
      })
    } catch {}
  }

  await writeMediaMeta(meta)
  return { ok: true, url: updatedUrl, displayName: meta.items[updatedUrl]?.displayName || newName }
})
