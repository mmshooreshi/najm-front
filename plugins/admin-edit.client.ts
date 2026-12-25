// plugins/admin-edit.client.ts
import { defineNuxtPlugin, useCookie } from '#app'

function cleanVisitorEditableAttrs(el: HTMLElement) {
  if (el.hasAttribute('contenteditable')) el.removeAttribute('contenteditable')
  if (el.hasAttribute('data-edit-path')) el.removeAttribute('data-edit-path')
  if (el.hasAttribute('data-admin-slug')) el.removeAttribute('data-admin-slug')
  if (el.hasAttribute('data-admin-changed')) el.removeAttribute('data-admin-changed')
  if (el.classList.contains('v-editable')) {
    el.classList.remove('v-editable', 'v-editable--active', 'v-editable--changed')
  }
}

export default defineNuxtPlugin(async (nuxtApp) => {
  const adminCookie = useCookie('pb_admin')
  const hasSuperuser =
    Boolean(adminCookie.value) ||
    (typeof document !== 'undefined' && document.cookie.includes('pb_admin=')) ||
    (typeof window !== 'undefined' &&
      (window.location.search.includes('edit=true') || window.location.search.includes('edit=1')))

  if (hasSuperuser) {
    const { setupAdminEdit } = await import('~/utils/adminEditRuntime')
    setupAdminEdit(nuxtApp)
    return
  }

  // Zero-overhead visitor directive: never loads 900+ lines of editor runtime for regular visitors
  nuxtApp.vueApp.directive('editable', {
    mounted: cleanVisitorEditableAttrs,
    updated: cleanVisitorEditableAttrs
  })
})
