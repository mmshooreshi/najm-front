// plugins/admin-motion.client.ts
import { defineNuxtPlugin, useCookie } from '#app'

export default defineNuxtPlugin(async () => {
  if (typeof window === 'undefined') return
  const adminCookie = useCookie('pb_admin')
  const hasSuperuser =
    Boolean(adminCookie.value) ||
    (typeof document !== 'undefined' && document.cookie.includes('pb_admin=')) ||
    window.location.search.includes('edit=true') ||
    window.location.search.includes('edit=1')

  if (hasSuperuser) {
    const { setupAdminMotion } = await import('~/utils/adminMotionRuntime')
    setupAdminMotion()
  }
})
