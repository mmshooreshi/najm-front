// server/api/admin/admins/[id]/password.post.ts
import { defineEventHandler, getRouterParam, readBody, createError, getRequestIP, getHeader } from 'h3'
import { requireRealSuperAdmin } from '~/server/utils/adminAuth'
import {
  readAdminDirectory,
  saveAdminDirectory,
  updatePocketBaseUserPassword,
  createPasswordHash,
  logAdminActivity
} from '~/server/utils/adminStore'

export default defineEventHandler(async (event) => {
  const actor = requireRealSuperAdmin(event)
  const id = getRouterParam(event, 'id')
  const body = await readBody(event)
  const newPassword = String(body?.password || '')

  if (!id) throw createError({ statusCode: 400, statusMessage: 'شناسه ادمین نامعتبر است.' })
  if (newPassword.length < 8) {
    throw createError({ statusCode: 400, statusMessage: 'گذرواژه جدید باید حداقل ۸ کاراکتر باشد.' })
  }

  const dir = await readAdminDirectory()
  const idx = dir.admins.findIndex((a) => a.id === id)
  if (idx === -1) {
    throw createError({ statusCode: 404, statusMessage: 'ادمین موردنظر یافت نشد.' })
  }

  const target = dir.admins[idx]
  dir.admins[idx].passwordHash = createPasswordHash(newPassword)
  dir.admins[idx].updatedAt = new Date().toISOString()
  await saveAdminDirectory(dir)

  const pbRes = await updatePocketBaseUserPassword(target.email, newPassword, target.pbUserId)

  await logAdminActivity({
    type: 'password_changed',
    adminId: target.id,
    adminName: target.name,
    adminEmail: target.email,
    role: target.role,
    detail: pbRes.ok
      ? 'تغییر رمز عبور و همگام‌سازی با پاکت‌بیس'
      : 'تغییر رمز عبور در دایرکتوری داخلی',
    actorName: actor.name,
    actorEmail: actor.email,
    ip: getRequestIP(event, { xForwardedFor: true }) || '',
    userAgent: getHeader(event, 'user-agent') || ''
  }).catch(() => {})

  return {
    ok: true,
    pbSynced: pbRes.ok,
    message: pbRes.ok
      ? 'گذرواژه با موفقیت تغییر کرد و در دیتابیس اعمال شد.'
      : 'گذرواژه ذخیره شد (همگام‌سازی مستقیم با پاکت‌بیس: ' + (pbRes.error || 'ناموفق') + ').'
  }
})
