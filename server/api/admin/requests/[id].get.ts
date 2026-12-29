// server/api/admin/requests/[id].get.ts
import { defineEventHandler, getRouterParam, createError } from 'h3'
import { getAllLeads } from '~/server/utils/leadsStore'
import { resolveVerifiedActor } from '~/server/utils/adminAuth'
import { canSeeAllLeads, canViewFinance, getLeadAllAssigneeIds, stripFinanceForActor } from '~/utils/crmWorkflow'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID is required' })

  const actor = resolveVerifiedActor(event)
  const actorId = actor?.id || 'admin'
  const isSuper = Boolean(actor?.isSuperAdmin)

  const lead = (await getAllLeads()).find((l) => l.id === id)
  if (!lead) throw createError({ statusCode: 404, statusMessage: 'پرونده پیدا نشد.' })

  const allowed =
    canSeeAllLeads(actorId, isSuper) ||
    getLeadAllAssigneeIds(lead).includes(actorId) ||
    lead.orderTakerId === actorId ||
    lead.deliveryAssigneeId === actorId ||
    canViewFinance(actorId, isSuper, lead?.finance?.status)
  if (!allowed) throw createError({ statusCode: 403, statusMessage: 'دسترسی به این پرونده مجاز نیست.' })

  return { success: true, lead: stripFinanceForActor(lead, actorId, isSuper) }
})
