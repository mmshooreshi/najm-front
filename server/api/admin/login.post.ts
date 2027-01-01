// server/api/admin/login.post.ts
import PocketBase from 'pocketbase'
import { readBody, setCookie, createError, getRequestIP, getHeader } from 'h3'
import { getRoleProfile, type DashRoleId } from '~/utils/dashRoles'
import { registerOwnerSignal } from '~/server/utils/telemetryOwner'
import {
  getSharedCookieDomain,
  setSuperOriginCookie,
  setDashProfileCookie,
  setAdminSessionCookie,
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

  const isNetworkOrTimeoutError = (err: any) => {
    const msg = String(err?.message || err?.originalError?.message || '')
    const name = String(err?.name || err?.originalError?.name || '')
    return (
      err?.status === 0 ||
      name === 'AbortError' ||
      name === 'TimeoutError' ||
      /timeout|aborted|fetch failed|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|network/i.test(msg)
    )
  }

  let token = ''
  let role: DashRoleId = 'owner'
  let displayName = 'مدیر کل'
  let isSuperAdmin = false
  let adminId = ''
  let permissions: DashPermissionsMap | undefined

  const withTimeout = <T>(p: Promise<T>, ms: number, fallback: T): Promise<T> =>
    Promise.race([p, new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms))])

  // Run admin directory lookup and PocketBase auth in parallel to eliminate sequential RTT waterfalls
  const pbSuper = new PocketBase(pbUrl)
  pbSuper.beforeSend = (_url, options) => ({
    ...options,
    signal: options.signal || AbortSignal.timeout(3000)
  })
  const pbUsers = new PocketBase(pbUrl)
  pbUsers.beforeSend = (_url, options) => ({
    ...options,
    signal: options.signal || AbortSignal.timeout(3000)
  })

  const [dir, superRes, usersRes] = await Promise.all([
    withTimeout(
      readAdminDirectory().catch(() => ({ updatedAt: '', admins: [] })),
      3000,
      { updatedAt: '', admins: [] }
    ),
    pbSuper.collection('_superusers').authWithPassword(email, password).then(
      (res) => ({ ok: true as const, res }),
      (err) => ({ ok: false as const, err })
    ),
    pbUsers.collection('users').authWithPassword(email, password).then(
      (res) => ({ ok: true as const, res }),
      (err) => ({ ok: false as const, err })
    )
  ])

  const dirEntry = dir.admins.find((a) => a.email.trim().toLowerCase() === normalizedEmail)

  if (dirEntry && !dirEntry.active) {
    throw createError({
      statusCode: 403,
      statusMessage: 'حساب کاربری شما توسط سوپر ادمین غیرفعال شده است.'
    })
  }

  if (superRes.ok) {
    token = superRes.res.token
    isSuperAdmin = true
    role = 'owner'
    displayName = dirEntry?.name || 'مدیر کل'
    adminId = dirEntry?.id || 'masoud'
    permissions = buildDefaultPermissionsForRole('owner')
  } else if (usersRes.ok) {
    const record: any = usersRes.res.record || {}
    const candidateRole = dirEntry?.role || record.dashRole || record.role || ''
    if (!candidateRole && !record.isStaff && !dirEntry) {
      throw createError({
        statusCode: 403,
        statusMessage: 'حساب کاربری مجوز دسترسی به داشبورد را ندارد.'
      })
    }
    token = usersRes.res.token
    role = (candidateRole as DashRoleId) || 'sales'
    displayName = dirEntry?.name || record.name || record.username || normalizedEmail.split('@')[0]
    adminId = dirEntry?.id || record.id
    isSuperAdmin = Boolean(dirEntry?.isSuperAdmin) || role === 'owner'
    permissions = dirEntry
      ? normalizePermissions(dirEntry.permissions, role)
      : buildDefaultPermissionsForRole(role)
  } else if (dirEntry && dirEntry.active && verifyPasswordLocal(String(password), dirEntry.passwordHash)) {
    // Fallback: verify password hash stored inside admin-directory (if PB is unreachable or user sync pending)
    token = `local_${Buffer.from(`${dirEntry.id}:${Date.now()}`).toString('base64url')}`
    role = dirEntry.role
    displayName = dirEntry.name
    adminId = dirEntry.id
    isSuperAdmin = Boolean(dirEntry.isSuperAdmin) || role === 'owner'
    permissions = normalizePermissions(dirEntry.permissions, role)
  } else {
    const err1 = !superRes.ok ? superRes.err : null
    const err2 = !usersRes.ok ? usersRes.err : null
    console.error('[Admin Login Failed]', {
      pbUrl,
      email: normalizedEmail,
      superusersError: err1?.message || err1,
      usersError: err2?.message || err2
    })

    const pbTimedOut = isNetworkOrTimeoutError(err1) && isNetworkOrTimeoutError(err2)
    const status = pbTimedOut ? 503 : (err1?.status || err2?.status || 401)
    const msg = pbTimedOut
      ? 'ارتباط با سرور احراز هویت برقرار نشد؛ لطفاً لحظاتی دیگر دوباره تلاش کنید.'
      : (err1?.data?.message || err2?.data?.message || err1?.message || 'ایمیل یا گذرواژه اشتباه است.')

    throw createError({
      statusCode: status,
      statusMessage: msg,
      data: { message: msg }
    })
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
    domain: getSharedCookieDomain(event),
    maxAge: sessionMaxAge
  })

  // Signed HttpOnly session bound to this token (validated by server/middleware/admin-guard.ts)
  setAdminSessionCookie(event, {
    id: adminId || normalizedEmail,
    email: normalizedEmail,
    role: profile.id,
    isSuperAdmin
  }, token, sessionMaxAge)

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

  await withTimeout(Promise.allSettled(postLoginTasks), 1500, [])

  return { ok: true, role: profile.id, isSuperAdmin, defaultRoute }
})
