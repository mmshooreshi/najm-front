// composables/useLocale.ts
import { computed, nextTick } from 'vue'
import { useCookie, useRoute, navigateTo } from '#app'

export const useLocale = () => {
  const route = useRoute()
  // Read-only cookie lookup during SSR prevents unnecessary `Set-Cookie: language=FA` headers on public routes (preserving Vercel CDN edge HITs)
  const languageCookie = useCookie<string | undefined>('language', { sameSite: 'lax', path: '/' })
  const langs = ['FA', 'AR', 'EN']

  // Route-authoritative locale calculation (100% deterministic, zero hydration mismatch)
  const activeLocale = computed<'FA' | 'AR' | 'EN'>(() => {
    const p = route?.path || ''
    // If inside admin/dashboard, allow cookie override for content editing preview
    if (p.startsWith('/dash') || p.startsWith('/admin') || p.startsWith('/dashboard')) {
      const c = (languageCookie.value || 'FA').toUpperCase()
      return (c === 'EN' || c === 'AR') ? c : 'FA'
    }
    // For all public routes, URL prefix is the absolute authority
    if (p === '/en' || p.startsWith('/en/')) return 'EN'
    if (p === '/ar' || p.startsWith('/ar/')) return 'AR'
    return 'FA'
  })

  // Proxy ref-like behavior for backward compatibility while enforcing URL authority
  const language = computed({
    get(): string {
      return activeLocale.value
    },
    set(newVal: string) {
      if (!newVal) return
      const upper = newVal.toUpperCase()
      languageCookie.value = upper
    }
  })

  const currentLangCode = computed<'fa' | 'en' | 'ar'>(() => {
    const l = activeLocale.value.toLowerCase()
    return (l === 'en' || l === 'ar' ? l : 'fa') as 'fa' | 'en' | 'ar'
  })

  const isRTL = computed(() => {
    return activeLocale.value === 'FA' || activeLocale.value === 'AR'
  })

  /**
   * Deterministic locale-aware path generator.
   * Strips any existing /en or /ar prefix, then adds target prefix (or clean root for FA).
   * Strictly preserves external URLs and admin routes (/dash/*, /admin/*, /login, etc.).
   */
  function localePath(path: string, targetLang?: string): string {
    if (!path) {
      const t = (targetLang || activeLocale.value || 'FA').toUpperCase()
      return t === 'EN' ? '/en' : t === 'AR' ? '/ar' : '/'
    }

    // External and special URLs
    if (
      path.startsWith('http://') ||
      path.startsWith('https://') ||
      path.startsWith('mailto:') ||
      path.startsWith('tel:') ||
      path.startsWith('#')
    ) {
      return path
    }

    // Admin & system exclusions: never prefix
    if (
      path.startsWith('/dash') ||
      path.startsWith('/admin') ||
      path.startsWith('/dashboard') ||
      path.startsWith('/login') ||
      path.startsWith('/verify') ||
      path.startsWith('/api')
    ) {
      return path
    }

    // Separate query/hash before stripping leading /en or /ar
    const qIdx = path.search(/[?#]/)
    const rawPathname = qIdx >= 0 ? path.slice(0, qIdx) : path
    const suffix = qIdx >= 0 ? path.slice(qIdx) : ''

    let clean = rawPathname.replace(/^\/(?:en|ar)(?=\/|$)/, '') || '/'
    if (!clean.startsWith('/')) clean = `/${clean}`

    const t = (targetLang || activeLocale.value || 'FA').toUpperCase()
    if (t === 'EN') return `/en${clean === '/' ? '' : clean}${suffix}`
    if (t === 'AR') return `/ar${clean === '/' ? '' : clean}${suffix}`
    return `${clean}${suffix}`
  }

  /**
   * Set active locale.
   * On public pages: navigates to the equivalent localized path (/en/..., /ar/..., or /...).
   * On admin pages (/dash/*): updates state/cookie in-place without navigating away.
   */
  async function setLocale(newLang: string) {
    if (!newLang) return
    const upper = newLang.toUpperCase()
    languageCookie.value = upper

    if (typeof window !== 'undefined') {
      try {
        const currentPath = route?.path || '/'
        if (
          !currentPath.startsWith('/dash') &&
          !currentPath.startsWith('/admin') &&
          !currentPath.startsWith('/dashboard') &&
          !currentPath.startsWith('/login') &&
          !currentPath.startsWith('/verify') &&
          !currentPath.startsWith('/api')
        ) {
          const target = localePath(currentPath, upper)
          if (target !== currentPath) {
            const savedY = window.scrollY
            await navigateTo(target, { replace: true })
            await nextTick()
            requestAnimationFrame(() => {
              window.scrollTo({ top: savedY, behavior: 'instant' as ScrollBehavior })
            })
          }
        }
      } catch {}
    }
  }

  /**
   * Strict trilingual inline string selector: FA -> fa, EN -> en, AR -> ar (fallback en)
   */
  function tr<T = string>(fa: T, en: T, ar?: T): T {
    if (activeLocale.value === 'EN') return en
    if (activeLocale.value === 'AR') return ar !== undefined ? ar : en
    return fa
  }

  function nextLanguage() {
    const idx = langs.indexOf(activeLocale.value)
    const next = langs[(idx + 1) % langs.length]
    setLocale(next)
  }

  return {
    activeLocale,
    language,
    currentLangCode,
    isRTL,
    tr,
    setLocale,
    nextLanguage,
    localePath
  }
}
