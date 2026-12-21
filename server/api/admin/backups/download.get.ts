// server/api/admin/backups/download.get.ts
import { defineEventHandler, getQuery, setHeader, createError } from 'h3'
import { requireBackupAuth, pbAdminFetch } from '~/server/utils/backupClient'

export default defineEventHandler(async (event) => {
  const ctx = requireBackupAuth(event)
  const key = String(getQuery(event).key || '').trim()

  if (!key || key.includes('..') || key.includes('/')) {
    throw createError({ statusCode: 400, statusMessage: 'نام فایل بکاپ نامعتبر است.' })
  }

  // PocketBase requires a short-lived file token for direct backup file download
  const tokenRes = await pbAdminFetch<{ token: string }>(ctx, '/api/files/token', {
    method: 'POST'
  })

  const fileRes = await fetch(
    `${ctx.pbUrl}/api/backups/${encodeURIComponent(key)}?token=${encodeURIComponent(tokenRes.token)}`
  )

  if (!fileRes.ok) {
    throw createError({ statusCode: fileRes.status, statusMessage: 'دریافت فایل بکاپ از دیتابیس ناموفق بود.' })
  }

  const arrayBuffer = await fileRes.arrayBuffer()
  setHeader(event, 'Content-Type', 'application/zip')
  setHeader(event, 'Content-Disposition', `attachment; filename="${key.replace(/"/g, '')}"`)
  setHeader(event, 'Cache-Control', 'no-store')

  return Buffer.from(arrayBuffer)
})
