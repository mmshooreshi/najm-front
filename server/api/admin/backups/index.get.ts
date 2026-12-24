// server/api/admin/backups/index.get.ts
import { defineEventHandler } from 'h3'
import { requireBackupAuth, pbAdminFetch } from '~/server/utils/backupClient'

const TRACKED_COLLECTIONS = ['pages', 'products', 'blog', 'media_files', 'settings', 'telemetry_events'] as const

export default defineEventHandler(async (event) => {
  const ctx = requireBackupAuth(event)
  const start = Date.now()

  const [healthRes, backupsRes, settingsRes, ...colResults] = await Promise.all([
    pbAdminFetch(ctx, '/api/health').catch(() => null),
    pbAdminFetch<Array<{ key: string; size: number; modified: string }>>(ctx, '/api/backups').catch(() => []),
    pbAdminFetch<any>(ctx, '/api/settings').catch(() => null),
    ...TRACKED_COLLECTIONS.map((col) =>
      pbAdminFetch<any>(ctx, `/api/collections/${col}/records?perPage=200`).catch(() => ({ totalItems: 0, items: [] }))
    )
  ])

  const latency = Date.now() - start
  const backups = Array.isArray(backupsRes)
    ? [...backupsRes].sort((a, b) => new Date(b.modified).getTime() - new Date(a.modified).getTime())
    : []

  const collections = TRACKED_COLLECTIONS.map((name, idx) => {
    const res = colResults[idx] || { totalItems: 0, items: [] }
    return {
      name,
      count: typeof res.totalItems === 'number' ? res.totalItems : (res.items?.length || 0)
    }
  })

  // Extract leads count inside pages.slug="leads"
  const pagesItems = colResults[0]?.items || []
  const leadsPage = pagesItems.find((p: any) => p.slug === 'leads')
  let leadsCount = 0
  if (leadsPage?.uiData) {
    const ui = leadsPage.uiData
    if (Array.isArray(ui)) leadsCount = ui.length
    else if (Array.isArray(ui.items)) leadsCount = ui.items.length
    else if (Array.isArray(ui.leads)) leadsCount = ui.leads.length
  }

  const totalBackupSize = backups.reduce((sum, b) => sum + (Number(b.size) || 0), 0)
  const schedule = settingsRes?.backups || { cron: '', cronMaxKeep: 3 }

  return {
    health: {
      ok: Boolean(healthRes?.code === 200 || healthRes?.message),
      latency,
      pbUrl: ctx.pbUrl
    },
    schedule: {
      cron: schedule.cron || '',
      cronMaxKeep: typeof schedule.cronMaxKeep === 'number' ? schedule.cronMaxKeep : 3,
      enabled: Boolean(schedule.cron && schedule.cron.trim().length > 0)
    },
    backups,
    totalBackupSize,
    collections,
    leadsCount
  }
})
