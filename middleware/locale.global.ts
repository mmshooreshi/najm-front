// middleware/locale.global.ts
import { defineNuxtRouteMiddleware, navigateTo, useCookie } from '#app'
import { useLocale } from '~/composables/useLocale'

export default defineNuxtRouteMiddleware((to, from) => {
  // Exclude all admin, auth, and API routes with zero overhead
  if (
    to.path.startsWith('/dash') ||
    to.path.startsWith('/admin') ||
    to.path.startsWith('/dashboard') ||
    to.path.startsWith('/login') ||
    to.path.startsWith('/verify') ||
    to.path.startsWith('/api') ||
    to.path.startsWith('/_nuxt')
  ) {
    return
  }

  // Graceful 301 redirection for legacy or mistyped /fa and /fa/* URLs to root
  if (to.path === '/fa') {
    return navigateTo('/', { redirectCode: 301 })
  }
  if (to.path.startsWith('/fa/')) {
    const cleanPath = to.fullPath.replace(/^\/fa/, '') || '/'
    return navigateTo(cleanPath, { redirectCode: 301 })
  }

  // On SSR, URL prefix is already 100% authoritative in useLocale(); never emit Set-Cookie on public pages
  // so Vercel Edge CDN / ISR can cache and serve pure stateless HTML with zero BYPASS.
  if (import.meta.server) {
    return
  }

  // Client-side URL Authority: synchronize language cookie with the current URL prefix
  const { localePath } = useLocale()
  const languageCookie = useCookie<string | undefined>('language', { sameSite: 'lax', path: '/' })
  const cookieLang = (languageCookie.value || 'FA').toUpperCase()

  if (to.path === '/en' || to.path.startsWith('/en/')) {
    if (cookieLang !== 'EN') {
      languageCookie.value = 'EN'
    }
  } else if (to.path === '/ar' || to.path.startsWith('/ar/')) {
    if (cookieLang !== 'AR') {
      languageCookie.value = 'AR'
    }
  } else {
    // Only preserve AR/EN for internal un-prefixed links when the cookie wasn't explicitly switched to FA
    if (
      (cookieLang === 'AR' || cookieLang === 'EN') &&
      from?.path &&
      (from.path === '/ar' || from.path.startsWith('/ar/') || from.path === '/en' || from.path.startsWith('/en/'))
    ) {
      const target = localePath(to.fullPath, cookieLang)
      if (target !== to.fullPath) {
        return navigateTo(target)
      }
    }

    // Un-prefixed root route is Persian default
    if (cookieLang !== 'FA') {
      languageCookie.value = 'FA'
    }
  }
})
