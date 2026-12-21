// server/api/admin/backups/restore.post.ts
import { defineEventHandler, readBody, createError } from 'h3'
import { requireBackupAuth, pbAdminFetch } from '~/server/utils/backupClient'

export default defineEventHandler(async (event) => {
  const ctx = requireBackupAuth(event)
  const body = await readBody(event).catch(() => ({}))
  const key = String(body?.key || '').trim()

  if (!key || key.includes('..') || key.includes('/')) {
    throw createError({ statusCode: 400, statusMessage: 'نام فایل بکاپ نامعتبر است.' })
  }

  await pbAdminFetch(ctx, `/api/backups/${encodeURIComponent(key)}/restore`, {
    method: 'POST'
  })

  return { ok: true, key }
})
