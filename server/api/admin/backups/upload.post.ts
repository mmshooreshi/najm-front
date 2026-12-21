// server/api/admin/backups/upload.post.ts
import { defineEventHandler, readMultipartFormData, createError } from 'h3'
import { requireBackupAuth } from '~/server/utils/backupClient'

export default defineEventHandler(async (event) => {
  const ctx = requireBackupAuth(event)
  const parts = await readMultipartFormData(event)
  const filePart = parts?.find((p) => p.name === 'file' && p.data && p.data.length > 0)

  if (!filePart) {
    throw createError({ statusCode: 400, statusMessage: 'فایل بکاپ (.zip) انتخاب نشده است.' })
  }

  const filename = (filePart.filename || `backup_${Date.now()}.zip`).replace(/[^a-zA-Z0-9._-]/g, '_')
  if (!filename.toLowerCase().endsWith('.zip')) {
    throw createError({ statusCode: 400, statusMessage: 'فقط فایل بکاپ با پسوند .zip مجاز است.' })
  }

  const form = new FormData()
  form.append('file', new Blob([filePart.data], { type: 'application/zip' }), filename)

  const res = await fetch(`${ctx.pbUrl}/api/backups/upload`, {
    method: 'POST',
    headers: { Authorization: ctx.token },
    body: form
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw createError({
      statusCode: res.status,
      statusMessage: errText || 'آپلود بکاپ ناموفق بود.'
    })
  }

  return { ok: true, filename }
})
