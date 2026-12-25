// server/plugins/inline-critical-css.ts
import { defineNitroPlugin } from 'nitropack/runtime'
// @ts-expect-error virtual module generated during production build
import clientCssMap from '#internal/inline-client-css'

const STYLESHEET_LINK_RE = /<link\b[^>]*?\brel=["']stylesheet["'][^>]*?>/gi
const NUXT_CSS_HREF_RE = /\bhref=["'][^"']*\/_nuxt\/([^"'?#]+\.css)(?:\?[^"']*)?["']/i
const STYLE_TAG_RE = /<style\b[^>]*>([\s\S]*?)<\/style>/gi

export default defineNitroPlugin((nitroApp) => {
  if (import.meta.dev) return

  const cssLookup = (clientCssMap || {}) as Record<string, string>
  if (!Object.keys(cssLookup).length) return

  nitroApp.hooks.hook('render:html', (html, { event }) => {
    const path = event?.path || ''
    // Keep internal admin dashboard portal untouched
    if (path.startsWith('/dash')) return

    // 1. Record all CSS blocks already inlined by Nuxt SSR and strip dead UnoCSS placeholder
    const seenStyles = new Set<string>()
    for (let i = 0; i < html.head.length; i++) {
      const chunk = html.head[i]
      if (!chunk || !chunk.includes('<style')) continue

      html.head[i] = chunk.replace(STYLE_TAG_RE, (fullTag, inner: string) => {
        const trimmed = inner.trim()
        if (!trimmed || trimmed === '#--unocss--{layer:__ALL__}') {
          return ''
        }
        seenStyles.add(trimmed)
        return fullTag
      })
    }

    // 2. Replace render-blocking /_nuxt/*.css links:
    //    - Drop completely if byte-for-byte already inlined by Nuxt SSR
    //    - Inline in-place if not yet inlined (e.g. compiled UnoCSS entry.css & async chunk CSS)
    for (let i = 0; i < html.head.length; i++) {
      const chunk = html.head[i]
      if (!chunk || !chunk.includes('stylesheet')) continue

      html.head[i] = chunk.replace(STYLESHEET_LINK_RE, (linkTag) => {
        const match = linkTag.match(NUXT_CSS_HREF_RE)
        if (!match || !match[1]) return linkTag

        const fileName = match[1]
        const cssContent = cssLookup[fileName]
        if (!cssContent) return linkTag

        const trimmed = cssContent.trim()
        if (!trimmed || seenStyles.has(trimmed)) {
          return ''
        }

        seenStyles.add(trimmed)
        return `<style data-nuxt-css="${fileName}">${cssContent}</style>`
      })
    }
  })
})
