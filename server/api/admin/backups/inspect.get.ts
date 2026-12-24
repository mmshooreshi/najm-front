// server/api/admin/backups/inspect.get.ts
import { defineEventHandler, getQuery, setHeader, createError } from 'h3'
import { requireBackupAuth, pbAdminFetch } from '~/server/utils/backupClient'

const INSPECTABLE_COLLECTIONS = ['pages', 'products', 'blog', 'media_files', 'settings', 'telemetry_events'] as const

function extractLeads(pagesItems: any[]): any[] {
  const leadsPage = pagesItems.find((p: any) => p.slug === 'leads')
  const ui = leadsPage?.uiData
  if (Array.isArray(ui)) return ui
  if (ui && Array.isArray(ui.items)) return ui.items
  if (ui && Array.isArray(ui.leads)) return ui.leads
  return []
}

function escapeCsvCell(val: any): string {
  const str = val === null || val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val)
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export default defineEventHandler(async (event) => {
  const ctx = requireBackupAuth(event)
  const query = getQuery(event)
  const mode = String(query.mode || 'summary')

  // Single record inspection mode
  if (mode === 'record') {
    const col = String(query.collection || 'pages')
    const id = String(query.id || '')
    if (!INSPECTABLE_COLLECTIONS.includes(col as any) || !id) {
      throw createError({ statusCode: 400, statusMessage: 'پارامتر کالکشن یا شناسه نامعتبر است.' })
    }
    const record = await pbAdminFetch<any>(ctx, `/api/collections/${col}/records/${encodeURIComponent(id)}`)
    return { collection: col, record }
  }

  // Fetch all collections in parallel
  const results = await Promise.all(
    INSPECTABLE_COLLECTIONS.map((col) =>
      pbAdminFetch<any>(ctx, `/api/collections/${col}/records?perPage=${col === 'telemetry_events' ? 500 : 200}&sort=-created`).catch(() => ({ items: [] }))
    )
  )

  const byCollection: Record<string, any[]> = {}
  INSPECTABLE_COLLECTIONS.forEach((col, i) => {
    byCollection[col] = results[i]?.items || []
  })
  const leads = extractLeads(byCollection.pages)

  // Export mode: full readable JSON or Excel-ready CSV for leads
  if (mode === 'export') {
    const format = String(query.format || 'json')
    const dateTag = new Date().toISOString().slice(0, 10)

    if (format === 'leads-csv') {
      const preferredOrder = ['id', 'createdAt', 'createdAtTehran', 'name', 'company', 'phone', 'email', 'category', 'quantity', 'status', 'notes']
      const allKeys = Array.from(new Set(leads.flatMap((l) => (l && typeof l === 'object' ? Object.keys(l) : []))))
      const headers = [
        ...preferredOrder.filter((k) => allKeys.includes(k)),
        ...allKeys.filter((k) => !preferredOrder.includes(k))
      ]
      const csvRows = [
        headers.join(','),
        ...leads.map((row) => headers.map((h) => escapeCsvCell(row?.[h])).join(','))
      ]
      setHeader(event, 'Content-Type', 'text/csv; charset=utf-8')
      setHeader(event, 'Content-Disposition', `attachment; filename="najm-leads-${dateTag}.csv"`)
      setHeader(event, 'Cache-Control', 'no-store')
      // UTF-8 BOM for clean Persian rendering in Microsoft Excel
      return '\uFEFF' + csvRows.join('\n')
    }

    const bundle = {
      exportedAt: new Date().toISOString(),
      source: ctx.pbUrl,
      counts: {
        pages: byCollection.pages.length,
        leads: leads.length,
        products: byCollection.products.length,
        blog: byCollection.blog.length,
        media_files: byCollection.media_files.length,
        settings: byCollection.settings.length,
        telemetry_events: byCollection.telemetry_events.length
      },
      collections: byCollection,
      leads
    }
    setHeader(event, 'Content-Type', 'application/json; charset=utf-8')
    setHeader(event, 'Content-Disposition', `attachment; filename="najm-readable-backup-${dateTag}.json"`)
    setHeader(event, 'Cache-Control', 'no-store')
    return JSON.stringify(bundle, null, 2)
  }

  // Summary inspection mode (compact metadata + full leads for quick browsing)
  return {
    pages: byCollection.pages
      .filter((p) => p.slug !== 'leads')
      .map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title || p.slug,
        description: p.description || '',
        updated: p.updated || p.created || '',
        sizeBytes: Buffer.byteLength(JSON.stringify(p.uiData || {}), 'utf-8'),
        locales: p.uiData && typeof p.uiData === 'object' ? Object.keys(p.uiData) : []
      })),
    leads,
    products: byCollection.products.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name || p.slug,
      sku: p.sku || '',
      updated: p.updated || p.created || ''
    })),
    blog: byCollection.blog.map((b) => ({
      id: b.id,
      slug: b.slug,
      title: b.title || b.slug,
      updated: b.updated || b.created || ''
    })),
    settings: byCollection.settings,
    media_files: byCollection.media_files.map((m) => ({
      id: m.id,
      filename: m.filename || m.file,
      category: m.category || '',
      size: m.size || 0,
      updated: m.updated || m.created || ''
    }))
  }
})
