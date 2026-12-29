// server/api/admin/admins/index.post.ts
import crypto from 'node:crypto'
import { defineEventHandler, readBody, createError, getRequestIP, getHeader } from 'h3'
import { requireRealSuperAdmin } from '~/server/utils/adminAuth'
import {
  readAdminDirectory,
  saveAdminDirectory,
  sanitizeAdmin,
  upsertPocketBaseUser,
  syncAdminsToContactPage,
  createPasswordHash,
  logAdminActivity,
  type AdminAccount
} from '~/server/utils/adminStore'
import {
  readMailConfigAsync,
  writeMailConfigAsync,
  createStalwartMailbox
} from '~/server/utils/mailClient'
import {
  buildDefaultPermissionsForRole,
  normalizePermissions
} from '~/utils/adminPermissions'
import type { DashRoleId } from '~/utils/dashRoles'

export default defineEventHandler(async (event) => {
  const actor = requireRealSuperAdmin(event)
  const body = await readBody(event)

  const name = String(body?.name || '').trim()
  const email = String(body?.email || '').trim().toLowerCase()
  const password = String(body?.password || '')
  const role = (body?.role || 'sales') as DashRoleId
  const title = String(body?.title || '').trim() || 'کارشناس پنل'
  const phone = String(body?.phone || '').trim()
  const notes = String(body?.notes || '').trim()
  const isSuperAdmin = Boolean(body?.isSuperAdmin) || role === 'owner'
  const active = body?.active !== false

  if (!name) {
    throw createError({ statusCode: 400, statusMessage: 'نام ادمین الزامی است.' })
  }
  if (!email || !email.includes('@')) {
    throw createError({ statusCode: 400, statusMessage: 'ایمیل معتبر وارد کنید.' })
  }
  if (!password || password.length < 8) {
    throw createError({ statusCode: 400, statusMessage: 'گذرواژه باید حداقل ۸ کاراکتر باشد.' })
  }

  const dir = await readAdminDirectory()
  if (dir.admins.some((a) => a.email.trim().toLowerCase() === email)) {
    throw createError({ statusCode: 409, statusMessage: 'این ایمیل قبلاً ثبت شده است.' })
  }

  // Optional: create/register corporate mailbox (@chapenajm.com)
  let mailboxAddress = String(body?.mailboxAddress || '').trim().toLowerCase()
  let mailboxCreated = false
  let mailboxWarning: string | undefined
  if (body?.createMailbox) {
    const rawUser = String(body?.mailboxLocalPart || email.split('@')[0] || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '')
    if (rawUser) {
      mailboxAddress = `${rawUser}@chapenajm.com`
      const mbPass = String(body?.mailboxPassword || password)
      const stalwartRes = await createStalwartMailbox(mailboxAddress, mbPass, name)
      if (!stalwartRes.ok) {
        mailboxWarning = stalwartRes.error
      }
      try {
        const mailCfg = await readMailConfigAsync()
        const nextMailboxes = Array.from(new Set([...(mailCfg.mailboxes || []), mailboxAddress]))
        const nextOverrides = { ...(mailCfg.mailboxConfigs || {}) }
        nextOverrides[mailboxAddress] = {
          ...(nextOverrides[mailboxAddress] || {}),
          displayName: name,
          signature: String(body?.mailboxSignature || `${name} — ${title}\nچاپ و بسته‌بندی نجم`).trim(),
          password: mbPass
        }
        await writeMailConfigAsync({
          mailboxes: nextMailboxes,
          mailboxConfigs: nextOverrides
        })
        mailboxCreated = stalwartRes.ok
      } catch {}
    }
  }

  const permissions = body?.permissions
    ? normalizePermissions(body.permissions, role)
    : buildDefaultPermissionsForRole(role)

  // Sync with PocketBase users collection
  const pbSync = await upsertPocketBaseUser({
    email,
    name,
    role,
    password,
    active
  })

  const idSlug = email
    .split('@')[0]
    .replace(/[^a-z0-9_-]/g, '-')
    .slice(0, 24)
  const id = dir.admins.some((a) => a.id === idSlug)
    ? `${idSlug}-${crypto.randomBytes(2).toString('hex')}`
    : idSlug || crypto.randomUUID().slice(0, 8)

  const nextTelegramChatId = body?.telegramChatId
    ? String(body.telegramChatId).trim().replace(/[^\d-]/g, '') || undefined
    : undefined
  const nextSharedMailAccess =
    body?.sharedMailAccess !== undefined ? Boolean(body.sharedMailAccess) : false
  const nextAllowedMailboxes = Array.isArray(body?.allowedMailboxes)
    ? Array.from(new Set(body.allowedMailboxes.map((m: any) => String(m || '').trim().toLowerCase()).filter(Boolean)))
    : []

  const now = new Date().toISOString()
  const newAdmin: AdminAccount = {
    id,
    pbUserId: pbSync.userId,
    name,
    title,
    email,
    phone,
    role,
    roleLabel: body?.roleLabel ? String(body.roleLabel).trim() : undefined,
    telegramChatId: nextTelegramChatId,
    sharedMailAccess: nextSharedMailAccess,
    allowedMailboxes: nextAllowedMailboxes,
    isSuperAdmin,
    active,
    showOnContact: body?.showOnContact !== undefined ? Boolean(body.showOnContact) : true,
    mailboxAddress: mailboxAddress || undefined,
    permissions,
    passwordHash: createPasswordHash(password),
    createdAt: now,
    updatedAt: now,
    lastLoginAt: null,
    lastSeenAt: null,
    lastSection: null,
    loginCount: 0,
    notes
  }

  dir.admins.push(newAdmin)
  await saveAdminDirectory(dir)
  await syncAdminsToContactPage(dir.admins).catch(() => {})

  await logAdminActivity({
    type: 'admin_created',
    adminId: newAdmin.id,
    adminName: newAdmin.name,
    adminEmail: newAdmin.email,
    role: newAdmin.role,
    detail: mailboxCreated
      ? `ایجاد کاربر جدید + ساخت صندوق ایمیل ${mailboxAddress}`
      : 'ایجاد کاربر جدید',
    actorName: actor.name,
    actorEmail: actor.email,
    ip: getRequestIP(event, { xForwardedFor: true }) || '',
    userAgent: getHeader(event, 'user-agent') || ''
  }).catch(() => {})

  return {
    ok: true,
    admin: sanitizeAdmin(newAdmin),
    pbSynced: pbSync.ok,
    pbWarning: pbSync.ok ? undefined : pbSync.error,
    mailboxCreated,
    mailboxWarning,
    mailboxAddress: mailboxAddress || undefined
  }
})
