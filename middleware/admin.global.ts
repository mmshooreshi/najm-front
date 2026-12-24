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
  if (profileCookie.value) {
    try {
      const parsed = typeof profileCookie.value === 'string' ? JSON.parse(profileCookie.value) : profileCookie.value
      if (parsed?.role) role = parsed.role
    } catch {}
  }

  const redirectUrl = encodeURIComponent(to.fullPath)

  // If accessing /admin-login but already logged in, redirect to target or role default
  if (isLoginPage) {
    if (adminCookie.value) {
      const profile = getRoleProfile(role)
      const redirect = (to.query.redirect as string) || profile.defaultRoute || '/dash'
      return navigateTo(redirect)
    }
    return
  }

  // If accessing protected admin/dash/dashboard route and NOT logged in, redirect to login page
  if (!adminCookie.value) {
    return navigateTo(`/admin-login?redirect=${redirectUrl}`)
  }

  // Enforce role-based route scope inside /dash
  if (to.path.startsWith('/dash') && !isRouteAllowedForRole(to.path, role)) {
    const profile = getRoleProfile(role)
    if (to.path !== profile.defaultRoute) {
      return navigateTo(profile.defaultRoute)
    }
  }
})

