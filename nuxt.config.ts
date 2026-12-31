// nuxt.config.ts
// https://nuxt.com/docs/api/configuration/nuxt-config
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineNuxtConfig } from 'nuxt/config'
import { fontPreloadLinks } from './utils/font-preload'
// import ViteComponents from 'unplugin-vue-components/vite'
// import IconsResolver from 'unplugin-icons/resolver'

export default defineNuxtConfig({
  devtools: {
    enabled: process.env.NODE_ENV !== 'production'
  },
  app: {
    pageTransition: { name: 'page', mode: 'out-in' },
    layoutTransition: { name: 'layout', mode: 'out-in' },
    head: {
      title: 'مجتمع چاپ و بسته‌بندی نجم | چاپ افست ۵ رنگ هایدلبرگ و جعبه‌سازی صنعتی',
      htmlAttrs: {
        lang: 'fa-IR',
        dir: 'rtl'
      },
      meta: [
        {
          name: 'description',
          content:
            'مجتمع چاپ و بسته‌بندی نجم؛ طراحی و تولید انواع جعبه‌های مقوایی، هاردباکس و بسته‌بندی‌های لوکس با بالاترین کیفیت چاپ در تهران.'
        },
        { name: 'robots', content: 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1' },
        {
          name: 'viewport',
          content: 'width=device-width, initial-scale=1, viewport-fit=cover'
        },
        { name: 'theme-color', content: '#115247' },
        { name: 'author', content: 'مجتمع چاپ و بسته‌بندی نجم' },
        { name: 'enamad', content: '9605208' },

        // Open Graph (for social media)
        { property: 'og:site_name', content: 'مجتمع چاپ و بسته‌بندی نجم' },
        {
          property: 'og:title',
          content: 'مجتمع چاپ و بسته‌بندی نجم | چاپ افست و جعبه‌سازی'
        },
        {
          property: 'og:description',
          content:
            'مجتمع چاپ و بسته‌بندی نجم؛ طراحی و تولید انواع جعبه‌های مقوایی، هاردباکس و بسته‌بندی‌های لوکس با بالاترین استانداردهای چاپ.'
        },
        { property: 'og:type', content: 'website' },
        { property: 'og:url', content: 'https://chapenajm.com' },
        {
          property: 'og:image',
          content: 'https://chapenajm.com/social-image.png'
        },

        // Twitter Card
        { name: 'twitter:card', content: 'summary_large_image' },
        {
          name: 'twitter:title',
          content: 'مجتمع چاپ و بسته‌بندی نجم | چاپ افست و جعبه‌سازی'
        },
        {
          name: 'twitter:description',
          content:
            'مجتمع چاپ و بسته‌بندی نجم؛ طراحی و ساخت انواع جعبه مقوایی، هاردباکس و بسته‌بندی لوکس با کیفیت ممتاز در تهران.'
        },
        {
          name: 'twitter:image',
          content: 'https://chapenajm.com/social-image.png'
        }
      ],
      link: [
        { rel: 'alternate', type: 'text/plain', href: '/llms.txt', title: 'LLM Knowledge File' },
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg?v=2' },
        { rel: 'icon', type: 'image/png', sizes: '48x48', href: '/favicon-48x48.png?v=2' },
        { rel: 'icon', type: 'image/png', sizes: '96x96', href: '/favicon-96x96.png?v=2' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png?v=2' },
        { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png?v=2' },
        { rel: 'shortcut icon', href: '/favicon.ico?v=2' },
        {
          rel: 'apple-touch-icon',
          sizes: '180x180',
          href: '/apple-touch-icon.png?v=2'
        },
        {
          rel: 'icon',
          type: 'image/png',
          sizes: '192x192',
          href: '/android-chrome-192x192.png?v=2'
        },
        {
          rel: 'icon',
          type: 'image/png',
          sizes: '512x512',
          href: '/android-chrome-512x512.png?v=2'
        },
        { rel: 'manifest', href: '/site.webmanifest?v=2' },


        // Font Preload Links (optimized utility)
        ...fontPreloadLinks
      ]
    }
  },
  sourcemap: {
    server: false,
    client: false
  },

  nitro: {
    // preset: process.env.VERCEL ? 'vercel' : undefined,
    // Run serverless functions in Frankfurt (closest Vercel region to both the Iranian
    // PocketBase VPS and most visitors) instead of the default iad1 (US East), and give
    // slow PocketBase/JMAP round-trips headroom before Vercel returns 504.
    vercel: {
      functions: {
        regions: ['fra1'],
        maxDuration: 30
      }
    },
    compressPublicAssets: true,
    virtual: {
      '#internal/inline-client-css': () => {
        if (process.env.NODE_ENV !== 'production') {
          return 'export default {}'
        }
        const candidates = [
          join(process.cwd(), '.nuxt/dist/client/_nuxt'),
          join(process.cwd(), '.output/public/_nuxt')
        ]
        const clientAssetsDir = candidates.find((dir) => existsSync(dir))
        const cssMap: Record<string, string> = {}
        if (clientAssetsDir) {
          for (const file of readdirSync(clientAssetsDir)) {
            if (!file.endsWith('.css')) continue
            const raw = readFileSync(join(clientAssetsDir, file), 'utf8')
            if (!raw) continue
            cssMap[file] = raw
              .replace(/url\(\s*(['"]?)\.\.\//g, 'url($1/')
              .replace(/<\/style/gi, '<\\/style')
          }
        }
        return `export default ${JSON.stringify(cssMap)}`
      }
    }
    // prerender: {
    //   crawlLinks: false,
    //   routes: ['/'],
    //   failOnError: false
    // }
  },

  experimental: {
    inlineSSRStyles: true
  },

  routeRules: {
    // Use Edge CDN Cache-Control (s-maxage + stale-while-revalidate) instead of Vercel ISR
    // to get identical edge-cached TTFB with ZERO Vercel ISR Write Units.
    '/': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/en': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/ar': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/services': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/services/**': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/en/services': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/en/services/**': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/ar/services': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/ar/services/**': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/products': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/products/**': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/en/products': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/en/products/**': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/ar/products': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/ar/products/**': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/facilities': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/en/facilities': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/ar/facilities': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/history': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/en/history': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/ar/history': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/news': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/news/**': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/en/news': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/en/news/**': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/ar/news': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/ar/news/**': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/blog': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/blog/**': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/en/blog': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/en/blog/**': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/ar/blog': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/ar/blog/**': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/consultation': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/en/consultation': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/ar/consultation': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/catalog': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/about': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/en/about': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/ar/about': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/contact': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/en/contact': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/ar/contact': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/faq': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/en/faq': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/ar/faq': { headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } },
    '/admin': { redirect: { to: '/dash', statusCode: 301 } },
    '/admin/**': { redirect: { to: '/dash', statusCode: 301 } },
    '/dashboard': { redirect: { to: '/dash', statusCode: 301 } },
    '/dashboard/**': { redirect: { to: '/dash', statusCode: 301 } },
    '/api/content/**': { headers: { 'cache-control': 'no-cache, no-store, must-revalidate' } },
    '/api/analytics/**': { headers: { 'cache-control': 'no-cache, no-store, must-revalidate' } },
    '/_nuxt/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
    '/fonts/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
    '/images/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
    '/videos/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
    '/favicon*': { headers: { 'cache-control': 'public, max-age=86400, must-revalidate' } },
    '/apple-touch-icon.png': { headers: { 'cache-control': 'public, max-age=86400, must-revalidate' } },
    '/android-chrome-*.png': { headers: { 'cache-control': 'public, max-age=86400, must-revalidate' } },
    '/site.webmanifest': { headers: { 'cache-control': 'public, max-age=86400, must-revalidate' } }
  },

  hooks: {
    'pages:extend'(pages) {
      const prefixes = ['en', 'ar'] as const
      const newPages: typeof pages = []

      const shouldSkip = (path: string) => {
        return (
          path.startsWith('/dash') ||
          path.startsWith('/admin') ||
          path.startsWith('/dashboard') ||
          path.startsWith('/login') ||
          path.startsWith('/verify') ||
          path.startsWith('/api') ||
          path.startsWith('/en') ||
          path.startsWith('/ar') ||
          path === '/NotFound' ||
          path === '/:catchAll(.*)*'
        )
      }

      for (const page of pages) {
        if (shouldSkip(page.path)) continue

        for (const prefix of prefixes) {
          const clonedPath = page.path === '/' ? `/${prefix}` : `/${prefix}${page.path.startsWith('/') ? page.path : '/' + page.path}`
          const clonedName = page.name ? `${prefix}-${String(page.name)}` : `${prefix}-${page.path.replace(/[^a-zA-Z0-9_-]/g, '_')}`

          const cloned: any = {
            ...page,
            name: clonedName,
            path: clonedPath,
            meta: {
              ...(page.meta || {}),
              locale: prefix.toUpperCase(),
              isLocalePrefixed: true
            }
          }

          if (page.children && page.children.length > 0) {
            cloned.children = page.children.map((child: any) => ({
              ...child,
              name: child.name ? `${prefix}-${String(child.name)}` : undefined,
              meta: {
                ...(child.meta || {}),
                locale: prefix.toUpperCase(),
                isLocalePrefixed: true
              }
            }))
          }

          newPages.push(cloned)
        }
      }

      pages.push(...newPages)
    },
    'build:manifest'(manifest) {
      // Collect transitive static imports of the app entry so core runtime chunks stay modulepreloaded,
      // while lazy-hydrated below-the-fold scenes and their sub-chunks (Swiper, Embla, Mapbox, PocketBase) never block initial hydration.
      const criticalStaticKeys = new Set<string>()
      const queue: string[] = []
      for (const [key, entry] of Object.entries(manifest)) {
        if (entry.isEntry || key.startsWith('layouts/') || key === 'pages/index.vue') {
          criticalStaticKeys.add(key)
          queue.push(key)
        }
      }
      while (queue.length > 0) {
        const curr = queue.pop()!
        const imports = manifest[curr]?.imports || []
        for (const imp of imports) {
          if (!criticalStaticKeys.has(imp) && manifest[imp]) {
            criticalStaticKeys.add(imp)
            queue.push(imp)
          }
        }
      }

      for (const key of Object.keys(manifest)) {
        const entry = manifest[key]
        // Prevent 50+ automatic <link rel="prefetch"> tags (Admin UI, modals, dash layouts) from competing with initial load
        entry.prefetch = false

        if (
          entry.resourceType === 'script' &&
          !criticalStaticKeys.has(key) &&
          !key.startsWith('pages/')
        ) {
          entry.preload = false
        }
      }
    }
  },

  build: {
    transpile: ['gsap']
  },

  modules: [
    'nuxt-headlessui',
    '@pinia/nuxt',
    '@unocss/nuxt',
    '@vueuse/nuxt',
    '@vueuse/motion/nuxt',
    '@nuxt/icon',
    'v-gsap-nuxt',
    '@nuxt/image',
    '@nuxtjs/fontaine',
    // '@vercel/analytics',
    // '@vercel/speed-insights'

  ],
  fontMetrics: {
    fonts: ['IRANSansX', 'IRANSansX-d4', 'IRANSansX-D4'] // matches fallback font metrics to prevent font-swap CLS
  },


  proxy: {
    '/najm/': {
      target: 'http://188.212.98.234:8090'
    }
  },

  features: {
    inlineStyles: true
  },
  router: {
    options: {
      scrollBehaviorType: 'auto'
    }
  },

  css: [
    '~/assets/css/fontiran.css',
    '~/assets/css/main.css'
  ],
  runtimeConfig: {
    public: {
      pbUrl: process.env.PB_URL,
      mapbox: {
        accessToken: process.env.MAPBOX_ACCESS_TOKEN || 'pk.eyJ1IjoibW1zaG9vcmVzaGkiLCJhIjoiY205eGJla2tyMTB3ejJrc2Vma2VwY2VlaiJ9.PGekyHty46Af6FxyKY3HIw',
        style: process.env.MAPBOX_STYLE || 'mapbox://styles/mmshooreshi/cm9xbga9n009p01sictvq5wgu'
      },
      motion: {
        directives: {
          'pop-bottom': {
            initial: {
              scale: 0,
              opacity: 0,
              y: 100
            },
            visible: {
              scale: 1,
              opacity: 1,
              y: 0
            }
          }
        }
      }
    }
  },
  icon: {
    serverBundle: {
      collections: ['mdi', 'carbon', 'tabler']
    },
    clientBundle: {
      scan: true,
      sizeLimitKb: 256
    }
  },
  vite: {
    build: {
      chunkSizeWarningLimit: 2000,
      cssMinify: 'esbuild'
    },

    plugins: [
      require('vite-svg-loader')()
      // ViteComponents({
      //   dts: true
      // })
    ]
  },
  image: {
    format: ['webp', 'avif'],
    quality: 80,
    screens: {
      xs: 240,
      sm: 320,
      md: 480,
      lg: 640,
      xl: 768,
      '2xl': 1024
    }
  },
  headlessui: {
    prefix: 'Headless'
  },

  compatibilityDate: '2025-02-18'
})
