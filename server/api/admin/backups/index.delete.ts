// server/api/admin/backups/index.delete.ts
import { defineEventHandler, getQuery, createError } from 'h3'
import { requireBackupAuth, pbAdminFetch } from '~/server/utils/backupClient'

export default defineEventHandler(async (event) => {
  const ctx = requireBackupAuth(event)
  const key = String(getQuery(event).key || '').trim()
  if (!key || key.includes('..') || key.includes('/')) {
    throw createError({ statusCode: 400, statusMessage: 'نام فایل بکاپ نامعتبر است.' })
  }

  await pbAdminFetch(ctx, `/api/backups/${encodeURIComponent(key)}`, {
    method: 'DELETE'
  })

  return { ok: true }
})
