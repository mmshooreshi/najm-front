// server/api/admin/admins/index.get.ts
import { defineEventHandler } from 'h3'
import { requireRealSuperAdmin } from '~/server/utils/adminAuth'
import {
  readAdminDirectory,
  sanitizeAdmin,
  buildWeeklyActivitySummary
} from '~/server/utils/adminStore'
import { readMailConfigAsync } from '~/server/utils/mailClient'

export default defineEventHandler(async (event) => {
  requireRealSuperAdmin(event)

  const [dir, activity, mailCfg] = await Promise.all([
    readAdminDirectory(),
    buildWeeklyActivitySummary(7),
    readMailConfigAsync().catch(() => ({ mailboxes: [] as string[] }))
  ])

  const activityByAdmin = new Map(activity.perAdmin.map((p) => [p.adminId, p]))

  const admins = dir.admins.map((a) => {
    const clean = sanitizeAdmin(a)
    const stat = activityByAdmin.get(a.id)
    return {
      ...clean,
      weeklyLogins: stat?.logins || 0,
      weeklyVisits: stat?.sectionVisits || 0,
      topSections: stat?.topSections || [],
      weekdays: stat?.weekdays || {}
    }
  })

  return {
    ok: true,
    admins,
    availableMailboxes: mailCfg?.mailboxes || [],
    summary: {
      totalAdmins: admins.length,
      activeAdmins: admins.filter((a) => a.active).length,
      superAdmins: admins.filter((a) => a.isSuperAdmin).length,
      weeklyLogins: activity.totalLogins,
      weeklyVisits: activity.totalVisits,
      activeThisWeek: activity.activeAdminsCount
    }
  }
})
