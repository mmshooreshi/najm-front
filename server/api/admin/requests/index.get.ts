// server/api/admin/requests/index.get.ts
import { defineEventHandler } from 'h3'
import { getAllLeads } from '~/server/utils/leadsStore'
import { resolveVerifiedActor } from '~/server/utils/adminAuth'
import { canSeeAllLeads, canViewFinance, stripFinanceForActor } from '~/utils/crmWorkflow'

export default defineEventHandler(async (event) => {
  const actor = resolveVerifiedActor(event)
  const actorId = actor?.id || 'admin'
  const isSuper = Boolean(actor?.isSuperAdmin)
  const all = await getAllLeads()

  const visible = canSeeAllLeads(actorId, isSuper)
    ? all
    : all.filter((lead) => {
        if (lead.assignedTo === actorId) return true
        if (Array.isArray(lead.assignedToIds) && lead.assignedToIds.includes(actorId)) return true
        if (lead.orderTakerId === actorId || lead.deliveryAssigneeId === actorId) return true
        if (canViewFinance(actorId, isSuper, lead?.finance?.status)) return true
        return false
      })

  const items = visible.map((lead) => stripFinanceForActor(lead, actorId, isSuper))

  return {
    success: true,
    items,
    total: items.length
  }
})
