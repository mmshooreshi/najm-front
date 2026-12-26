// server/api/admin/admins/[id].delete.ts
import { defineEventHandler, getRouterParam, createError, getRequestIP, getHeader } from 'h3'
import { requireRealSuperAdmin } from '~/server/utils/adminAuth'
import {
  readAdminDirectory,
  saveAdminDirectory,
  deletePocketBaseUser,
  syncAdminsToContactPage,
  logAdminActivity
} from '~/server/utils/adminStore'

export default defineEventHandler(async (event) => {
  const actor = requireRealSuperAdmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'شناسه ادمین نامعتبر است.' })

  const dir = await readAdminDirectory()
  const target = dir.admins.find((a) => a.id === id)
  if (!target) {
    throw createError({ statusCode: 404, statusMessage: 'ادمین موردنظر یافت نشد.' })
  }

  if (target.isSuperAdmin) {
    const remainingSupers = dir.admins.filter((a) => a.id !== id && a.isSuperAdmin && a.active)
    if (remainingSupers.length === 0) {
      throw createError({
        statusCode: 400,
        statusMessage: 'حذف آخرین سوپر ادمین فعال مجاز نیست.'
      })
    }
  }

  if (actor.email && target.email.toLowerCase() === actor.email.toLowerCase()) {
    throw createError({
      statusCode: 400,
      statusMessage: 'نمی‌توانید حساب فعال خودتان را حذف کنید.'
    })
  }

  dir.admins = dir.admins.filter((a) => a.id !== id)
  await saveAdminDirectory(dir)
  await syncAdminsToContactPage(dir.admins).catch(() => {})
  await deletePocketBaseUser(target.email, target.pbUserId).catch(() => {})

  await logAdminActivity({
    type: 'admin_deleted',
    adminId: target.id,
    adminName: target.name,
    adminEmail: target.email,
    role: target.role,
    detail: 'حذف ادمین از پنل',
    actorName: actor.name,
    actorEmail: actor.email,
    ip: getRequestIP(event, { xForwardedFor: true }) || '',
    userAgent: getHeader(event, 'user-agent') || ''
  }).catch(() => {})

  return { ok: true }
})
