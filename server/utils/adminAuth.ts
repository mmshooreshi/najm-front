// server/utils/adminAuth.ts
import crypto from 'node:crypto'
import { getCookie, setCookie, deleteCookie, createError, type H3Event } from 'h3'
import type { DashRoleId } from '~/utils/dashRoles'
import type { DashPermissionsMap } from '~/utils/adminPermissions'

export interface SuperOriginPayload {
  id: string
  email: string
  name: string
  role: DashRoleId
  isSuperAdmin: true
  issuedAt: number
  exp: number
}

export interface AdminSessionContext {
  token: string
  adminId: string
  email: string
  name: string
  role: DashRoleId
  isSuperAdmin: boolean
  isImpersonating: boolean
  impersonatedBy?: {
    id: string
    email: string
    name: string
  } | null
  permissions?: DashPermissionsMap
}

const SUPER_ORIGIN_COOKIE = 'pb_super_origin'
const IMPERSONATE_COOKIE = 'pb_dash_impersonate'
const PROFILE_COOKIE = 'pb_dash_profile'
const TOKEN_COOKIE = 'pb_admin'

function getSigningSecret(): string {
  return (
    process.env.DASH_SESSION_SECRET ||
    process.env.PB_SUPERUSER_TOKEN ||
    'najm-chap-super-admin-session-fallback-secret-2026'
  )
}

function signPayload(data: string): string {
  return crypto.createHmac('sha256', getSigningSecret()).update(data).digest('base64url')
}

function encodeSignedToken<T extends object>(payload: T): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url')
  const sig = signPayload(body)
  return `${body}.${sig}`
}

function decodeSignedToken<T extends { exp?: number }>(token?: string | null): T | null {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null
  const [body, sig] = token.split('.')
  if (!body || !sig) return null
  const expected = signPayload(body)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8')) as T
    if (parsed.exp && Date.now() > parsed.exp) return null
    return parsed
  } catch {
    return null
  }
}

export function setSuperOriginCookie(
  event: H3Event,
  input: { id: string; email: string; name: string; role?: DashRoleId },
  maxAgeSeconds = 60 * 60 * 48
) {
  const now = Date.now()
  const payload: SuperOriginPayload = {
    id: input.id,
    email: input.email,
    name: input.name,
    role: input.role || 'owner',
    isSuperAdmin: true,
    issuedAt: now,
    exp: now + 1000 * maxAgeSeconds
  }
  const signed = encodeSignedToken(payload)
  setCookie(event, SUPER_ORIGIN_COOKIE, signed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeSeconds
  })
}

export function getSuperOrigin(event: H3Event): SuperOriginPayload | null {
  const raw = getCookie(event, SUPER_ORIGIN_COOKIE)
  return decodeSignedToken<SuperOriginPayload>(raw)
}

export function clearSuperOriginCookie(event: H3Event) {
  deleteCookie(event, SUPER_ORIGIN_COOKIE, { path: '/' })
}

export function setDashProfileCookie(
  event: H3Event,
  profile: {
    id?: string
    name: string
    role: DashRoleId
    email?: string
    isSuperAdmin?: boolean
    isImpersonating?: boolean
    impersonatedBy?: { id: string; name: string; email: string } | null
    allowedRoutes?: string[]
    visualEdit?: boolean
    permissions?: DashPermissionsMap
  },
  maxAgeSeconds = 60 * 60 * 48
) {
  // Keep cookie compact to stay well under 4KB browser limit:
  // Store allowedRoutes + visualEdit + compact module view/action flags
  const compactModules: Record<string, string[]> = {}
  if (profile.permissions?.modules) {
    for (const [modId, perm] of Object.entries(profile.permissions.modules)) {
      const enabled: string[] = []
      for (const [k, v] of Object.entries(perm || {})) {
        if (v) enabled.push(k)
      }
      if (enabled.length > 0) compactModules[modId] = enabled
    }
  }

  const value = {
    id: profile.id || '',
    name: profile.name,
    role: profile.role,
    email: profile.email || '',
    isSuperAdmin: Boolean(profile.isSuperAdmin),
    isImpersonating: Boolean(profile.isImpersonating),
    impersonatedBy: profile.impersonatedBy || null,
    allowedRoutes: profile.allowedRoutes || undefined,
    visualEdit: profile.visualEdit,
    m: Object.keys(compactModules).length ? compactModules : undefined
  }

  setCookie(event, PROFILE_COOKIE, JSON.stringify(value), {
    httpOnly: false,
    secure: false,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeSeconds
  })
}

export function setImpersonateCookie(
  event: H3Event,
  data: {
    targetId: string
    targetEmail: string
    targetName: string
    originId: string
    originEmail: string
    originName: string
  }
) {
  const signed = encodeSignedToken({
    ...data,
    exp: Date.now() + 1000 * 60 * 60 * 12
  })
  setCookie(event, IMPERSONATE_COOKIE, signed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 12
  })
}

export function getImpersonateState(event: H3Event) {
  const raw = getCookie(event, IMPERSONATE_COOKIE)
  return decodeSignedToken<{
    targetId: string
    targetEmail: string
    targetName: string
    originId: string
    originEmail: string
    originName: string
    exp?: number
  }>(raw)
}

export function clearImpersonateCookie(event: H3Event) {
  deleteCookie(event, IMPERSONATE_COOKIE, { path: '/' })
}

export function clearAllAdminCookies(event: H3Event) {
  deleteCookie(event, TOKEN_COOKIE, { path: '/' })
  deleteCookie(event, PROFILE_COOKIE, { path: '/' })
  deleteCookie(event, SUPER_ORIGIN_COOKIE, { path: '/' })
  deleteCookie(event, IMPERSONATE_COOKIE, { path: '/' })
}

export function readProfileCookie(event: H3Event): any | null {
  const raw = getCookie(event, PROFILE_COOKIE)
  if (!raw) return null
  if (typeof raw === 'object') return raw
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function requireAdminToken(event: H3Event): string {
  const token = getCookie(event, TOKEN_COOKIE)
  if (!token) {
    throw createError({
      statusCode: 401,
      statusMessage: 'نشست شما منقضی شده است. لطفاً دوباره وارد شوید.'
    })
  }
  return token
}

/**
 * Strictly requires the real logged-in Super Admin (via signed HttpOnly cookie),
 * preventing any regular admin from tampering with client cookies.
 */
export function requireRealSuperAdmin(event: H3Event): SuperOriginPayload {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const origin = getSuperOrigin(event)
  if (origin?.isSuperAdmin) return origin

  // Backwards compatibility for an existing owner session issued before pb_super_origin existed:
  // Only allow in dev or if pb_admin exists AND profile cookie indicates owner (and not impersonating).
  const token = getCookie(event, TOKEN_COOKIE)
  if (!token && !isDev) {
    throw createError({
      statusCode: 401,
      statusMessage: 'برای انجام این عملیات باید با حساب سوپر ادمین وارد شوید.'
    })
  }

  const profile = readProfileCookie(event)
  if (isDev && !origin && (!profile || profile.role === 'owner' || profile.isSuperAdmin)) {
    return {
      id: profile?.id || 'dev-super-admin',
      email: profile?.email || 'admin@chapenajm.com',
      name: profile?.name || 'مدیر کل',
      role: 'owner',
      isSuperAdmin: true,
      issuedAt: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 48
    }
  }

  throw createError({
    statusCode: 403,
    statusMessage: 'این بخش فقط برای سوپر ادمین مجاز است.'
  })
}

export function hashPasswordLocal(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPasswordLocal(password: string, stored?: string | null): boolean {
  if (!stored || !stored.includes(':')) return false
  const [salt, key] = stored.split(':')
  if (!salt || !key) return false
  try {
    const derived = crypto.scryptSync(password, salt, 64)
    const expected = Buffer.from(key, 'hex')
    if (derived.length !== expected.length) return false
    return crypto.timingSafeEqual(derived, expected)
  } catch {
    return false
  }
}
