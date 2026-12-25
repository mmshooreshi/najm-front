// plugins/admin-media.client.ts
import { defineNuxtPlugin, useCookie } from '#app'

function cleanVisitorMediaAttrs(el: HTMLElement) {
  if (el.hasAttribute('data-media-path')) el.removeAttribute('data-media-path')
  if (el.classList.contains('v-media-editable')) el.classList.remove('v-media-editable')
}

export default defineNuxtPlugin(async (nuxtApp) => {
  const adminCookie = useCookie('pb_admin')
  const hasSuperuser =
    Boolean(adminCookie.value) ||
    (typeof document !== 'undefined' && document.cookie.includes('pb_admin=')) ||
    (typeof window !== 'undefined' &&
      (window.location.search.includes('edit=true') || window.location.search.includes('edit=1')))

  if (hasSuperuser) {
    const { setupAdminMedia } = await import('~/utils/adminMediaRuntime')
    setupAdminMedia(nuxtApp)
    return
  }

  nuxtApp.vueApp.directive('media-editable', {
    mounted: cleanVisitorMediaAttrs,
    updated: cleanVisitorMediaAttrs
  })
})
