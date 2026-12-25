// server/api/admin/admins/activity.get.ts
import { defineEventHandler, getQuery } from 'h3'
import { requireRealSuperAdmin } from '~/server/utils/adminAuth'
import { buildWeeklyActivitySummary } from '~/server/utils/adminStore'

export default defineEventHandler(async (event) => {
  requireRealSuperAdmin(event)
  const query = getQuery(event)
  const days = Math.min(30, Math.max(1, Number(query.days) || 7))
  const summary = await buildWeeklyActivitySummary(days)
  return { ok: true, ...summary }
})
