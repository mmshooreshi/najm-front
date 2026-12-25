// server/api/admin/login.post.ts
import PocketBase from 'pocketbase'
import { readBody, setCookie, createError, getRequestIP, getHeader } from 'h3'
import { getRoleProfile, type DashRoleId } from '~/utils/dashRoles'
import { registerOwnerSignal } from '~/server/utils/telemetryOwner'
import {
  setSuperOriginCookie,
  setDashProfileCookie,
  clearImpersonateCookie,
  verifyPasswordLocal
} from '~/server/utils/adminAuth'
import {
  readAdminDirectory,
  saveAdminDirectory,
  logAdminActivity
} from '~/server/utils/adminStore'
import {
  buildDefaultPermissionsForRole,
  getAllowedRoutesFromPermissions,
  getFirstAllowedRoute,
  normalizePermissions,
  type DashPermissionsMap
} from '~/utils/adminPermissions'

export default defineEventHandler(async (event) => {
  const { email, password, rememberMe } = await readBody(event)
  if (!email || !password) {
    throw createError({ statusCode: 400, statusMessage: 'ایمیل و گذرواژه را وارد کنید.' })
  }
  const sessionMaxAge = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 48

  const normalizedEmail = String(email).trim().toLowerCase()
  const pbUrl = useRuntimeConfig().public.pbUrl || process.env.PB_URL || 'http://188.212.98.234:8090'
  const pb = new PocketBase(pbUrl)

  let token = ''
  let role: DashRoleId = 'owner'
  let displayName = 'مدیر کل'
  let isSuperAdmin = false
  let adminId = ''
  let permissions: DashPermissionsMap | undefined

  const withTimeout = <T>(p: Promise<T>, ms: number, fallback: T): Promise<T> =>
    Promise.race([p, new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms))])

  // Check admin directory first (bounded timeout so login never hangs)
  const dir = await withTimeout(
    readAdminDirectory().catch(() => ({ updatedAt: '', admins: [] })),
    3000,
    { updatedAt: '', admins: [] }
  )
  const dirEntry = dir.admins.find((a) => a.email.trim().toLowerCase() === normalizedEmail)

  if (dirEntry && !dirEntry.active) {
    throw createError({
      statusCode: 403,
      statusMessage: 'حساب کاربری شما توسط سوپر ادمین غیرفعال شده است.'
    })
  }

  try {
    // 1) Try PocketBase v0.23+ _superusers collection
    const res = await pb.collection('_superusers').authWithPassword(email, password)
    token = res.token
    isSuperAdmin = true
    role = 'owner'
    displayName = dirEntry?.name || 'مدیر کل'
    adminId = dirEntry?.id || 'masoud'
    permissions = buildDefaultPermissionsForRole('owner')
  } catch (err1: any) {
    try {
      // 2) Fallback to legacy PocketBase admins API
      const res = await pb.admins.authWithPassword(email, password)
      token = res.token
      isSuperAdmin = true
      role = 'owner'
      displayName = dirEntry?.name || 'مدیر کل'
      adminId = dirEntry?.id || 'masoud'
      permissions = buildDefaultPermissionsForRole('owner')
    } catch (err2: any) {
      try {
        // 3) Staff account in PocketBase users collection (supports role/dashRole field)
        const res = await pb.collection('users').authWithPassword(email, password)
        const record: any = res.record || {}
        const candidateRole = dirEntry?.role || record.dashRole || record.role || ''
        if (!candidateRole && !record.isStaff && !dirEntry) {
          throw new Error('حساب کاربری مجوز دسترسی به داشبورد را ندارد.')
        }
        token = res.token
        role = (candidateRole as DashRoleId) || 'sales'
        displayName = dirEntry?.name || record.name || record.username || normalizedEmail.split('@')[0]
        adminId = dirEntry?.id || record.id
        isSuperAdmin = Boolean(dirEntry?.isSuperAdmin) || role === 'owner'
        permissions = dirEntry
          ? normalizePermissions(dirEntry.permissions, role)
          : buildDefaultPermissionsForRole(role)
      } catch (err3: any) {
        // 4) Fallback: verify password hash stored inside admin-directory (if created/changed in panel while PB user sync was unavailable)
        if (dirEntry && dirEntry.active && verifyPasswordLocal(String(password), dirEntry.passwordHash)) {
          token = `local_${Buffer.from(`${dirEntry.id}:${Date.now()}`).toString('base64url')}`
          role = dirEntry.role
          displayName = dirEntry.name
          adminId = dirEntry.id
          isSuperAdmin = Boolean(dirEntry.isSuperAdmin) || role === 'owner'
          permissions = normalizePermissions(dirEntry.permissions, role)
        } else {
          console.error('[Admin Login Failed]', {
            pbUrl,
            email: normalizedEmail,
            superusersError: err1?.message || err1,
            adminsError: err2?.message || err2,
            usersError: err3?.message || err3
          })

          const status = err1?.status || err2?.status || 401
          const msg =
            err1?.data?.message ||
            err2?.data?.message ||
            err1?.message ||
            err2?.message ||
            'ایمیل یا گذرواژه اشتباه است یا به دیتابیس متصل نشد.'

          throw createError({
            statusCode: status,
            statusMessage: msg,
            data: { message: msg }
          })
        }
      }
    }
  }

  const profile = getRoleProfile(role)
  const finalPermissions = permissions || buildDefaultPermissionsForRole(role)
  const allowedRoutes = getAllowedRoutesFromPermissions(finalPermissions)
  const defaultRoute = isSuperAdmin
    ? '/dash'
    : getFirstAllowedRoute(finalPermissions, profile.defaultRoute)

  // Clear any leftover impersonation state on fresh login
  clearImpersonateCookie(event)

  setCookie(event, 'pb_admin', token, {
    httpOnly: false,
    secure: false,
    sameSite: 'lax',
    path: '/',
    maxAge: sessionMaxAge
  })

  if (isSuperAdmin) {
    setSuperOriginCookie(event, {
      id: adminId || 'owner',
      email: normalizedEmail,
      name: displayName,
      role: 'owner'
    }, sessionMaxAge)
  }

  setDashProfileCookie(event, {
    id: adminId || normalizedEmail,
    name: displayName,
    role: profile.id,
    email: normalizedEmail,
    isSuperAdmin,
    isImpersonating: false,
    impersonatedBy: null,
    allowedRoutes,
    visualEdit: isSuperAdmin ? true : finalPermissions.visualEdit,
    permissions: finalPermissions
  }, sessionMaxAge)

  // Update lastLoginAt, loginCount, and write login activity event in parallel (bounded to 2.5s)
  const postLoginTasks: Promise<any>[] = []
  if (dirEntry) {
    dirEntry.lastLoginAt = new Date().toISOString()
    dirEntry.lastSeenAt = dirEntry.lastLoginAt
    dirEntry.lastSection = defaultRoute
    dirEntry.loginCount = (dirEntry.loginCount || 0) + 1
    postLoginTasks.push(saveAdminDirectory(dir).catch(() => {}))
  }

  postLoginTasks.push(
    logAdminActivity({
      type: 'login',
      adminId: adminId || normalizedEmail,
      adminName: displayName,
      adminEmail: normalizedEmail,
      role: profile.id,
      section: defaultRoute,
      detail: isSuperAdmin ? 'ورود سوپر ادمین' : 'ورود ادمین',
      ip: getRequestIP(event, { xForwardedFor: true }) || '',
      userAgent: getHeader(event, 'user-agent') || ''
    }).catch(() => {})
  )

  postLoginTasks.push(
    registerOwnerSignal(event, { label: `ادمین (${displayName})` }).catch(() => {})
  )

  await withTimeout(Promise.allSettled(postLoginTasks), 2500, [])

  return { ok: true, role: profile.id, isSuperAdmin, defaultRoute }
})
