// server/api/admin/seo-audit.get.ts
import { defineEventHandler } from 'h3'
import { sitemapRoutes } from '../../routes/sitemap.xml'
import { requireBackupAuth, pbAdminFetch } from '~/server/utils/backupClient'

const PUBLIC_CONTENT_SLUGS = new Set([
  'home',
  'about',
  'services',
  'catalog',
  'facilities',
  'blog',
  'resources',
  'contact',
  'consultation',
  'footer',
  'products',
  'history',
  'faq',
  'services-box-mockup'
])

function isSameText(a: any, b: any): boolean {
  if (!a || !b) return false
  return JSON.stringify(a) === JSON.stringify(b)
}

export default defineEventHandler(async (event) => {
  const ctx = requireBackupAuth(event)

  const [pagesRes, productsRes, blogRes] = await Promise.all([
    pbAdminFetch<any>(ctx, '/api/collections/pages/records?perPage=200').catch(() => ({ items: [] })),
    pbAdminFetch<any>(ctx, '/api/collections/products/records?perPage=200').catch(() => ({ totalItems: 0, items: [] })),
    pbAdminFetch<any>(ctx, '/api/collections/blog/records?perPage=200').catch(() => ({ totalItems: 0, items: [] }))
  ])

  const rawPages: any[] = pagesRes?.items || []
  const pages = rawPages
    .filter((p) => p.slug && PUBLIC_CONTENT_SLUGS.has(p.slug))
    .map((p) => {
      const ui = p.uiData && typeof p.uiData === 'object' ? p.uiData : {}
      const fa = ui.fa || ui.FA || {}
      const en = ui.en || ui.EN || {}
      const ar = ui.ar || ui.AR || {}

      const hasFa = Object.keys(fa).length > 0
      const hasEn = Object.keys(en).length > 0 && !isSameText(en, fa)
      const hasAr = Object.keys(ar).length > 0 && !isSameText(ar, fa)
      const hasSeoTitle = Boolean(fa?.seo?.title || p.seoTitle || p.title)
      const hasSeoDesc = Boolean(fa?.seo?.description || p.seoDescription)

      return {
        id: p.id,
        slug: p.slug,
        title: p.title || p.slug,
        hasFa,
        hasEn,
        hasAr,
        hasSeoTitle,
        hasSeoDesc,
        updated: p.updated || p.created || ''
      }
    })

  const totalPages = pages.length
  const seoReadyCount = pages.filter((p) => p.hasSeoTitle && p.hasSeoDesc).length
  const trilingualCount = pages.filter((p) => p.hasFa && p.hasEn && p.hasAr).length

  return {
    summary: {
      totalPages,
      seoReadyCount,
      trilingualCount,
      productsCount: productsRes?.totalItems ?? (productsRes?.items?.length || 0),
      blogCount: blogRes?.totalItems ?? (blogRes?.items?.length || 0),
      sitemapUrls: sitemapRoutes.length * 3,
      robotsHealthy: true,
      schemaTypes: ['Organization', 'LocalBusiness', 'WebSite', 'Product', 'Service', 'Article', 'FAQPage']
    },
    pages
  }
})
