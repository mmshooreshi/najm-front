// middleware/admin.global.ts
import { getRoleProfile, isRouteAllowedForRole } from '~/utils/dashRoles'

export default defineNuxtRouteMiddleware((to) => {
  const isAdminRoute =
    to.path === '/dash' ||
    to.path.startsWith('/dash/') ||
    to.path.startsWith('/admin') ||
    to.path.startsWith('/dashboard')
  const isLoginPage = to.path.startsWith('/admin-login')

  // Early exit immediately for all public routes with zero overhead
  if (!isAdminRoute && !isLoginPage) return

  const adminCookie = useCookie('pb_admin')
  const profileCookie = useCookie<any>('pb_dash_profile')

  let role = 'owner'
  let isSuperAdmin = false
  let allowedRoutes: string[] | null = null
  let isImpersonating = false

  if (profileCookie.value) {
    try {
      const parsed =
        typeof profileCookie.value === 'string'
          ? JSON.parse(profileCookie.value)
          : profileCookie.value
      if (parsed?.role) role = parsed.role
      isImpersonating = Boolean(parsed?.isImpersonating)
      isSuperAdmin = isImpersonating
        ? false
        : parsed?.isSuperAdmin !== undefined
          ? Boolean(parsed.isSuperAdmin)
          : role === 'owner'
      if (Array.isArray(parsed?.allowedRoutes) && parsed.allowedRoutes.length > 0) {
        allowedRoutes = parsed.allowedRoutes
      }
    } catch {}
  } else {
    isSuperAdmin = true
  }

  const redirectUrl = encodeURIComponent(to.fullPath)

  // If accessing /admin-login but already logged in, redirect to target or role default
  if (isLoginPage) {
    if (adminCookie.value) {
      const profile = getRoleProfile(role)
      const fallback = allowedRoutes?.[0] || profile.defaultRoute || '/dash'
      const redirect = (to.query.redirect as string) || fallback
      return navigateTo(redirect)
    }
    return
  }

  // If accessing protected admin/dash/dashboard route and NOT logged in, redirect to login page
  if (!adminCookie.value) {
    return navigateTo(`/admin-login?redirect=${redirectUrl}`)
  }

  // Strictly protect /dash/admins for real super admins only
  if (to.path.startsWith('/dash/admins') && !isSuperAdmin) {
    const profile = getRoleProfile(role)
    const target = allowedRoutes?.[0] || profile.defaultRoute || '/dash'
    return navigateTo(target === '/dash/admins' ? '/dash' : target)
  }

  // Enforce granular route permissions inside /dash
  if (to.path.startsWith('/dash') && !isSuperAdmin) {
    const allowed = allowedRoutes
      ? allowedRoutes.some((r) => to.path === r || (r !== '/dash' && to.path.startsWith(r)))
      : isRouteAllowedForRole(to.path, role)

    if (!allowed) {
      const profile = getRoleProfile(role)
      const fallback = allowedRoutes?.[0] || profile.defaultRoute || '/dash'
      if (to.path !== fallback) {
        return navigateTo(fallback)
      }
    }
  }
})
