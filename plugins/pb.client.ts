// plugins/pb.client.ts
import type PocketBase from 'pocketbase'
import { defineNuxtPlugin, useCookie, useRuntimeConfig } from '#app'

export default defineNuxtPlugin(async (nuxtApp) => {
  if (typeof window === 'undefined') return

  const token = useCookie<string>('pb_admin')
  const path = window.location.pathname || ''
  const needsPbClient =
    Boolean(token.value) ||
    document.cookie.includes('pb_admin=') ||
    path.startsWith('/dash') ||
    path.startsWith('/admin') ||
    path.startsWith('/login') ||
    path.startsWith('/register') ||
    path.startsWith('/verify') ||
    path.startsWith('/user') ||
    window.location.search.includes('edit=true')

  if (!needsPbClient) {
    return
  }

  const { default: PocketBaseCtor } = await import('pocketbase')
  const config = useRuntimeConfig()
  let pbUrl = (config.public?.pbUrl as string) || 'http://188.212.98.234:8090'

  if (window.location.protocol === 'https:' && pbUrl.startsWith('http://')) {
    pbUrl = `${window.location.origin}/api/pb`
  }

  const pb = new PocketBaseCtor(pbUrl)
  if (token.value) {
    pb.authStore.save(token.value, null)
  }

  nuxtApp.provide('pb', pb)
})

export const usePocketBase = () =>
  useNuxtApp().$pb as PocketBase
