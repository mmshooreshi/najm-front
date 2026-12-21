// server/api/admin/backups/schedule.patch.ts
import { defineEventHandler, readBody, createError } from 'h3'
import { requireBackupAuth, pbAdminFetch } from '~/server/utils/backupClient'

export default defineEventHandler(async (event) => {
  const ctx = requireBackupAuth(event)
  const body = await readBody(event).catch(() => ({}))

  const cron = typeof body?.cron === 'string' ? body.cron.trim() : ''
  const cronMaxKeep = Number(body?.cronMaxKeep ?? 7)

  if (!Number.isFinite(cronMaxKeep) || cronMaxKeep < 1 || cronMaxKeep > 100) {
    throw createError({ statusCode: 400, statusMessage: 'تعداد نگهداری بکاپ باید بین ۱ تا ۱۰۰ باشد.' })
  }

  if (cron && cron.split(/\s+/).length !== 5) {
    throw createError({ statusCode: 400, statusMessage: 'فرمت زمان‌بندی کرون (Cron) باید ۵ بخشی باشد (مثال: 0 3 * * *).' })
  }

  const current = await pbAdminFetch<any>(ctx, '/api/settings')
  const updatedBackups = {
    ...(current?.backups || {}),
    cron,
    cronMaxKeep
  }

  await pbAdminFetch(ctx, '/api/settings', {
    method: 'PATCH',
    body: JSON.stringify({ backups: updatedBackups })
  })

  return {
    ok: true,
    schedule: {
      cron,
      cronMaxKeep,
      enabled: Boolean(cron)
    }
  }
})
