// server/api/admin/admins/[id].patch.ts
import { defineEventHandler, getRouterParam, readBody, createError, getRequestIP, getHeader } from 'h3'
import { requireRealSuperAdmin } from '~/server/utils/adminAuth'
import {
  readAdminDirectory,
  saveAdminDirectory,
  sanitizeAdmin,
  upsertPocketBaseUser,
  syncAdminsToContactPage,
  logAdminActivity
} from '~/server/utils/adminStore'
import { readMailConfigAsync, writeMailConfigAsync } from '~/server/utils/mailClient'
import { normalizePermissions } from '~/utils/adminPermissions'
import type { DashRoleId } from '~/utils/dashRoles'

export default defineEventHandler(async (event) => {
  const actor = requireRealSuperAdmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'شناسه ادمین نامعتبر است.' })

  const body = await readBody(event)
  const dir = await readAdminDirectory()
  const idx = dir.admins.findIndex((a) => a.id === id)
  if (idx === -1) {
    throw createError({ statusCode: 404, statusMessage: 'ادمین موردنظر یافت نشد.' })
  }

  const current = dir.admins[idx]
  const nextRole = (body?.role || current.role) as DashRoleId
  const nextActive = body?.active !== undefined ? Boolean(body.active) : current.active
  const nextSuper =
    body?.isSuperAdmin !== undefined ? Boolean(body.isSuperAdmin) : current.isSuperAdmin

  // Protect last active super admin from being deactivated or demoted
  const otherActiveSupers = dir.admins.filter(
    (a) => a.id !== current.id && a.isSuperAdmin && a.active
  )
  if (current.isSuperAdmin && (!nextActive || !nextSuper) && otherActiveSupers.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'نمی‌توان آخرین سوپر ادمین فعال را غیرفعال یا خلع دسترسی کرد.'
    })
  }

  const nextName = body?.name !== undefined ? String(body.name).trim() || current.name : current.name
  const nextTitle = body?.title !== undefined ? String(body.title).trim() : current.title
  const nextPhone = body?.phone !== undefined ? String(body.phone).trim() : current.phone
  const nextNotes = body?.notes !== undefined ? String(body.notes).trim() : current.notes
  const nextEmail =
    body?.email !== undefined && String(body.email).includes('@')
      ? String(body.email).trim().toLowerCase()
      : current.email

  if (
    nextEmail !== current.email &&
    dir.admins.some((a) => a.id !== current.id && a.email.trim().toLowerCase() === nextEmail)
  ) {
    throw createError({ statusCode: 409, statusMessage: 'این ایمیل برای ادمین دیگری ثبت شده است.' })
  }

  const nextMailbox =
    body?.mailboxAddress !== undefined
      ? String(body.mailboxAddress || '').trim().toLowerCase() || undefined
      : current.mailboxAddress

  const nextTelegramChatId =
    body?.telegramChatId !== undefined
      ? String(body.telegramChatId || '').trim().replace(/[^\d-]/g, '') || undefined
      : current.telegramChatId

  const nextSharedMailAccess =
    body?.sharedMailAccess !== undefined
      ? Boolean(body.sharedMailAccess)
      : current.sharedMailAccess

  const nextAllowedMailboxes =
    Array.isArray(body?.allowedMailboxes)
      ? Array.from(new Set(body.allowedMailboxes.map((m: any) => String(m || '').trim().toLowerCase()).filter(Boolean)))
      : current.allowedMailboxes

  const nextPermissions = body?.permissions
    ? normalizePermissions(body.permissions, nextRole)
    : current.permissions

  // Optionally add mailbox to mail-config
  if (body?.createMailbox && nextMailbox && nextMailbox.endsWith('@chapenajm.com')) {
    try {
      const mailCfg = await readMailConfigAsync()
      const nextMailboxes = Array.from(new Set([...(mailCfg.mailboxes || []), nextMailbox]))
      await writeMailConfigAsync({
        mailboxes: nextMailboxes,
        mailboxConfigs: {
          ...(mailCfg.mailboxConfigs || {}),
          [nextMailbox]: {
            ...(mailCfg.mailboxConfigs?.[nextMailbox] || {}),
            displayName: nextName
          }
        }
      })
    } catch {}
  }

  const updated = {
    ...current,
    name: nextName,
    title: nextTitle,
    email: nextEmail,
    phone: nextPhone,
    role: nextRole,
    roleLabel: body?.roleLabel !== undefined ? String(body.roleLabel || '').trim() || undefined : current.roleLabel,
    isSuperAdmin: nextSuper,
    active: nextActive,
    showOnContact: body?.showOnContact !== undefined ? Boolean(body.showOnContact) : current.showOnContact,
    mailboxAddress: nextMailbox,
    telegramChatId: nextTelegramChatId,
    sharedMailAccess: nextSharedMailAccess,
    allowedMailboxes: nextAllowedMailboxes,
    permissions: nextPermissions,
    notes: nextNotes,
    updatedAt: new Date().toISOString()
  }

  dir.admins[idx] = updated
  await saveAdminDirectory(dir)
  await syncAdminsToContactPage(dir.admins).catch(() => {})

  // Keep PocketBase user record in sync
  const pbSync = await upsertPocketBaseUser({
    email: updated.email,
    name: updated.name,
    role: updated.role,
    active: updated.active
  }).catch(() => ({ ok: false, error: undefined }))

  if (pbSync.ok && (pbSync as any).userId && !updated.pbUserId) {
    dir.admins[idx].pbUserId = (pbSync as any).userId
    await saveAdminDirectory(dir)
  }

  await logAdminActivity({
    type: 'admin_updated',
    adminId: updated.id,
    adminName: updated.name,
    adminEmail: updated.email,
    role: updated.role,
    detail: 'به‌روزرسانی مشخصات یا دسترسی‌های گرانولار',
    actorName: actor.name,
    actorEmail: actor.email,
    ip: getRequestIP(event, { xForwardedFor: true }) || '',
    userAgent: getHeader(event, 'user-agent') || ''
  }).catch(() => {})

  return {
    ok: true,
    admin: sanitizeAdmin(updated),
    pbSynced: pbSync.ok
  }
})
