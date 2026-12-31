// server/routes/sitemap.xml.ts
import { defineEventHandler, setResponseHeader } from 'h3'

interface SitemapRoute {
  path: string
  priority: string
  changefreq: 'daily' | 'weekly' | 'monthly'
  lastmod?: string
}

export const sitemapRoutes: SitemapRoute[] = [
  {
    "path": "",
    "priority": "1.0",
    "changefreq": "daily"
  },
  {
    "path": "/services/box-mockup",
    "priority": "0.95",
    "changefreq": "weekly",
    "lastmod": "2026-12-26"
  },
  {
    "path": "/services/auto-parts-packaging",
    "priority": "0.9",
    "changefreq": "weekly",
    "lastmod": "2026-12-31"
  },
  {
    "path": "/services/cafe-coffee-packaging",
    "priority": "0.9",
    "changefreq": "weekly",
    "lastmod": "2026-12-31"
  },
  {
    "path": "/catalog",
    "priority": "0.95",
    "changefreq": "weekly"
  },
  {
    "path": "/facilities",
    "priority": "0.9",
    "changefreq": "weekly"
  },
  {
    "path": "/consultation",
    "priority": "0.9",
    "changefreq": "weekly"
  },
  {
    "path": "/about",
    "priority": "0.85",
    "changefreq": "monthly"
  },
  {
    "path": "/contact",
    "priority": "0.85",
    "changefreq": "monthly"
  },
  {
    "path": "/history",
    "priority": "0.75",
    "changefreq": "monthly"
  },
  {
    "path": "/faq",
    "priority": "0.8",
    "changefreq": "weekly"
  },
  {
    "path": "/products",
    "priority": "0.95",
    "changefreq": "weekly"
  },
  {
    "path": "/products/packaging",
    "priority": "0.9",
    "changefreq": "weekly"
  },
  {
    "path": "/products/packaging/boxes",
    "priority": "0.9",
    "changefreq": "weekly"
  },
  {
    "path": "/products/packaging/labels",
    "priority": "0.85",
    "changefreq": "weekly"
  },
  {
    "path": "/products/packaging/hard-box",
    "priority": "0.85",
    "changefreq": "weekly"
  },
  {
    "path": "/products/packaging/shopping-bags",
    "priority": "0.85",
    "changefreq": "weekly"
  },
  {
    "path": "/products/printing",
    "priority": "0.9",
    "changefreq": "weekly"
  },
  {
    "path": "/products/printing/brochures-catalogs",
    "priority": "0.85",
    "changefreq": "weekly"
  },
  {
    "path": "/products/printing/folders",
    "priority": "0.8",
    "changefreq": "weekly"
  },
  {
    "path": "/products/printing/letterhead",
    "priority": "0.8",
    "changefreq": "weekly"
  },
  {
    "path": "/products/industries",
    "priority": "0.9",
    "changefreq": "weekly"
  },
  {
    "path": "/products/industries/food-beverage",
    "priority": "0.85",
    "changefreq": "weekly"
  },
  {
    "path": "/products/industries/cosmetics",
    "priority": "0.85",
    "changefreq": "weekly"
  },
  {
    "path": "/products/industries/pharmaceutical",
    "priority": "0.85",
    "changefreq": "weekly"
  },
  {
    "path": "/products/applications",
    "priority": "0.9",
    "changefreq": "weekly"
  },
  {
    "path": "/products/applications/luxury-packaging",
    "priority": "0.85",
    "changefreq": "weekly"
  },
  {
    "path": "/products/applications/shipping-cartons",
    "priority": "0.8",
    "changefreq": "weekly"
  },
  {
    "path": "/services",
    "priority": "0.9",
    "changefreq": "monthly"
  },
  {
    "path": "/services/pre-press",
    "priority": "0.85",
    "changefreq": "monthly"
  },
  {
    "path": "/services/design-and-layout",
    "priority": "0.85",
    "changefreq": "monthly"
  },
  {
    "path": "/services/lithography-and-plates",
    "priority": "0.8",
    "changefreq": "monthly"
  },
  {
    "path": "/services/printing-and-packaging",
    "priority": "0.85",
    "changefreq": "monthly"
  },
  {
    "path": "/services/finishing-services",
    "priority": "0.85",
    "changefreq": "monthly"
  },
  {
    "path": "/services/storage-and-warehousing",
    "priority": "0.75",
    "changefreq": "monthly"
  },
  {
    "path": "/resources",
    "priority": "0.85",
    "changefreq": "weekly"
  },
  {
    "path": "/resources/guides",
    "priority": "0.85",
    "changefreq": "weekly"
  },
  {
    "path": "/resources/dielines",
    "priority": "0.85",
    "changefreq": "weekly"
  },
  {
    "path": "/resources/catalog-general-2026",
    "priority": "0.8",
    "changefreq": "monthly"
  },
  {
    "path": "/resources/catalog-luxury-packaging",
    "priority": "0.8",
    "changefreq": "monthly"
  },
  {
    "path": "/resources/guide-cmyk-color-profile",
    "priority": "0.8",
    "changefreq": "monthly"
  },
  {
    "path": "/resources/guide-bleed-and-margins",
    "priority": "0.8",
    "changefreq": "monthly"
  },
  {
    "path": "/resources/template-tuck-end-box",
    "priority": "0.8",
    "changefreq": "monthly"
  },
  {
    "path": "/resources/template-auto-bottom-box",
    "priority": "0.8",
    "changefreq": "monthly"
  },
  {
    "path": "/resources/template-magnetic-rigid-box",
    "priority": "0.8",
    "changefreq": "monthly"
  },
  {
    "path": "/blog",
    "priority": "0.85",
    "changefreq": "weekly"
  },
  {
    "path": "/blog/inboard-vs-greyboard-packaging",
    "priority": "0.8",
    "changefreq": "monthly"
  },
  {
    "path": "/blog/cardboard-box-production-price",
    "priority": "0.8",
    "changefreq": "monthly",
    "faOnly": true
  },
  {
    "path": "/blog/why-build-box-mockup-before-printing",
    "priority": "0.8",
    "changefreq": "monthly",
    "faOnly": true
  },
  {
    "path": "/news",
    "priority": "0.8",
    "changefreq": "weekly"
  }
]

export default defineEventHandler((event) => {
  setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  setResponseHeader(event, 'Cache-Control', 'public, max-age=3600, s-maxage=86400')

  const baseUrl = 'https://chapenajm.com'
  const defaultLastMod = '2026-12-26'

  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
  // ⚠️ DO NOT REMOVE. Without this XSL, Chrome shows the sitemap as a wall of raw text:
  // its built-in XML tree viewer is disabled whenever the document contains elements in the
  // XHTML namespace (our <xhtml:link hreflang> alternates). Googlebot ignores the PI entirely.
  // Single source of truth: there must be NO public/sitemap.xml (a static file shadows this route).
  xml += '<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>\n'
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n'
  xml += '        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'

  for (const r of sitemapRoutes as Array<{ path: string; priority: string; changefreq: string; lastmod?: string; faOnly?: boolean }>) {
    const cleanPath = r.path
    const faUrl = `${baseUrl}${cleanPath}`
    const enUrl = `${baseUrl}/en${cleanPath}`
    const arUrl = `${baseUrl}/ar${cleanPath}`
    const lastmod = r.lastmod || defaultLastMod

    if (r.faOnly) {
      xml += '  <url>\n'
      xml += `    <loc>${faUrl}</loc>\n`
      xml += `    <xhtml:link rel="alternate" hreflang="fa" href="${faUrl}" />\n`
      xml += `    <xhtml:link rel="alternate" hreflang="x-default" href="${faUrl}" />\n`
      xml += `    <lastmod>${lastmod}</lastmod>\n`
      xml += `    <changefreq>${r.changefreq}</changefreq>\n`
      xml += `    <priority>${r.priority}</priority>\n`
      xml += '  </url>\n'
      continue
    }

    const alternates = `    <xhtml:link rel="alternate" hreflang="fa" href="${faUrl}" />\n` +
      `    <xhtml:link rel="alternate" hreflang="en" href="${enUrl}" />\n` +
      `    <xhtml:link rel="alternate" hreflang="ar" href="${arUrl}" />\n` +
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${faUrl}" />\n`

    // 1. Primary Persian URL (x-default)
    xml += '  <url>\n'
    xml += `    <loc>${faUrl}</loc>\n`
    xml += alternates
    xml += `    <lastmod>${lastmod}</lastmod>\n`
    xml += `    <changefreq>${r.changefreq}</changefreq>\n`
    xml += `    <priority>${r.priority}</priority>\n`
    xml += '  </url>\n'

    // 2. Dedicated English URL
    xml += '  <url>\n'
    xml += `    <loc>${enUrl}</loc>\n`
    xml += alternates
    xml += `    <lastmod>${lastmod}</lastmod>\n`
    xml += `    <changefreq>${r.changefreq}</changefreq>\n`
    xml += `    <priority>${r.priority}</priority>\n`
    xml += '  </url>\n'

    // 3. Dedicated Arabic URL
    xml += '  <url>\n'
    xml += `    <loc>${arUrl}</loc>\n`
    xml += alternates
    xml += `    <lastmod>${lastmod}</lastmod>\n`
    xml += `    <changefreq>${r.changefreq}</changefreq>\n`
    xml += `    <priority>${r.priority}</priority>\n`
    xml += '  </url>\n'
  }

  xml += '</urlset>\n'
  return xml
})
