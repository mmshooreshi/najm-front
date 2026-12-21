// server/api/admin/backups/import-json.post.ts
import { defineEventHandler, readBody, createError } from 'h3'
import { requireBackupAuth, pbAdminFetch } from '~/server/utils/backupClient'

const RESTORABLE_COLLECTIONS = ['pages', 'products', 'blog', 'settings'] as const

export default defineEventHandler(async (event) => {
  const ctx = requireBackupAuth(event)
  const body = await readBody(event).catch(() => null)

  if (!body || typeof body !== 'object' || !body.collections || typeof body.collections !== 'object') {
    throw createError({ statusCode: 400, statusMessage: 'ساختار فایل JSON بکاپ نامعتبر است.' })
  }

  const selectedCols: string[] = Array.isArray(body.onlyCollections) && body.onlyCollections.length > 0
    ? body.onlyCollections.filter((c: string) => RESTORABLE_COLLECTIONS.includes(c as any))
    : [...RESTORABLE_COLLECTIONS]

  const summary: Record<string, { updated: number; created: number; skipped: number }> = {}

  for (const col of selectedCols) {
    const incoming = body.collections[col]
    if (!Array.isArray(incoming)) continue

    summary[col] = { updated: 0, created: 0, skipped: 0 }
    const existingRes = await pbAdminFetch<any>(ctx, `/api/collections/${col}/records?perPage=200`).catch(() => ({ items: [] }))
    const existingById = new Map<string, any>((existingRes.items || []).map((r: any) => [r.id, r]))
    const existingBySlug = new Map<string, any>(
      (existingRes.items || []).filter((r: any) => r.slug).map((r: any) => [r.slug, r])
    )

    for (const item of incoming) {
      if (!item || typeof item !== 'object') {
        summary[col].skipped++
        continue
      }

      const payload: Record<string, any> = {}
      for (const [k, v] of Object.entries(item)) {
        // Skip system fields and file fields (file binaries cannot be restored from plain JSON)
        if (['collectionId', 'collectionName', 'created', 'updated', 'cover_image', 'favicon', 'logo'].includes(k)) {
          continue
        }
        payload[k] = v
      }

      const match = (item.id && existingById.get(item.id)) || (item.slug && existingBySlug.get(item.slug))
      if (match) {
        await pbAdminFetch(ctx, `/api/collections/${col}/records/${encodeURIComponent(match.id)}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        })
        summary[col].updated++
      } else {
        await pbAdminFetch(ctx, `/api/collections/${col}/records`, {
          method: 'POST',
          body: JSON.stringify(payload)
        })
        summary[col].created++
      }
    }
  }

  return { ok: true, summary }
})
