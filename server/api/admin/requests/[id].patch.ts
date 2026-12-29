// server/api/admin/requests/[id].patch.ts
import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { getAllLeads, getStaffDisplayName, updateLeadStatus } from '~/server/utils/leadsStore'
import { dispatchBotMessage } from '~/server/utils/botGateway'
import { resolveVerifiedActor } from '~/server/utils/adminAuth'
import {
  MAIN_STAGE_LABELS,
  MAIN_STAGE_MAP,
  FINANCE_STAGE_LABELS,
  type LeadTrack,
  canConfirmOrder,
  canEditFinance,
  getStageAutoAssignees,
  shouldAutoArchiveLead,
  stripFinanceForActor,
  type MainWorkflowStage,
  type FinanceWorkflowStage
} from '~/utils/crmWorkflow'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) return { success: false, error: 'ID is required' }

  const actor = resolveVerifiedActor(event)
  const actorId = actor?.id || 'admin'
  const isSuper = Boolean(actor?.isSuperAdmin)
  const actorName = actor?.name || getStaffDisplayName(actorId) || 'مدیر پنل'

  const body = (await readBody(event)) || {}
  const leads = await getAllLeads()
  const current = leads.find((l) => l.id === id)
  if (!current) return { success: false, error: 'Lead not found' }

  const now = new Date()
  const timeLabel = new Intl.DateTimeFormat('fa-IR', {
    timeZone: 'Asia/Tehran',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(now)

  const patch: Record<string, any> = { ...body }
  const auditLog = Array.isArray(current.auditLog) ? [...current.auditLog] : []
  const pushAudit = (scope: 'main' | 'finance' | 'assign' | 'archive' | 'followup', field: string, from: any, to: any, note?: string) => {
    auditLog.unshift({
      id: `al-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ts: now.toISOString(),
      timeLabel,
      actorId,
      actorName,
      scope,
      field,
      from: from != null ? String(from) : '',
      to: to != null ? String(to) : '',
      note: note || ''
    })
  }

  // Guard: Order Confirmed restricted to Mr. Vojdani & Super Admin
  if (body.status === 'order_confirmed' && current.status !== 'order_confirmed') {
    if (!canConfirmOrder(actorId, isSuper)) {
      throw createError({ statusCode: 403, statusMessage: 'تغییر وضعیت به «سفارش تأیید شد» فقط برای آقای وجدانی و مدیر کل مجاز است.' })
    }
  }

  // Guard: Finance mutations restricted to Ms. Hasanpour & Super Admin
  if (body.finance !== undefined) {
    if (!canEditFinance(actorId, isSuper)) {
      throw createError({ statusCode: 403, statusMessage: 'تغییر منوی مالی فقط برای خانم حسن‌پور و مدیر کل مجاز است.' })
    }
    const prevFin = current.finance || { active: false, status: 'none', totalAmount: null, deposit: null, payments: [] }
    const nextFin = {
      active: Boolean(body.finance.active ?? prevFin.active),
      status: (body.finance.status || prevFin.status || 'none') as FinanceWorkflowStage,
      totalAmount: typeof body.finance.totalAmount === 'number' ? body.finance.totalAmount : prevFin.totalAmount,
      deposit: body.finance.deposit !== undefined ? body.finance.deposit : prevFin.deposit,
      payments: Array.isArray(body.finance.payments) ? body.finance.payments : prevFin.payments
    }
    patch.finance = nextFin
    if (nextFin.status !== prevFin.status) {
      pushAudit('finance', 'finance.status', FINANCE_STAGE_LABELS[prevFin.status] || prevFin.status, FINANCE_STAGE_LABELS[nextFin.status] || nextFin.status)
    }
  }

  // Order taker update
  if (body.orderTakerId !== undefined) {
    patch.orderTakerName = getStaffDisplayName(body.orderTakerId)
  }

  // Delivery assignee manual override
  if (body.deliveryAssigneeId !== undefined && body.deliveryAssigneeId !== current.deliveryAssigneeId) {
    patch.deliveryAssigneeName = getStaffDisplayName(body.deliveryAssigneeId)
    pushAudit('assign', 'deliveryAssignee', current.deliveryAssigneeName || '', patch.deliveryAssigneeName)
  }

  // Follow-up date audit
  if (body.followUpDate !== undefined && body.followUpDate !== current.followUpDate) {
    pushAudit('followup', 'followUpDate', current.followUpDate || '', body.followUpDate || '')
  }

  // Internal note history (manual notes only; handoff notes are logged with the handoff)
  if (typeof body.notes === 'string' && !body.forwardTo && body.notes.trim() && body.notes !== current.notes) {
    pushAudit('followup', 'notes', '', '', body.notes.trim())
  }

  // Missed-call attempts history
  if (typeof body.callAttempts === 'number' && body.callAttempts > (Number(current.callAttempts) || 0)) {
    pushAudit('followup', 'call', '', `تماس بی‌پاسخ (بار ${new Intl.NumberFormat('fa-IR').format(body.callAttempts)})`)
  }

  // Handle main workflow stage transition + automatic routing
  if (body.status && body.status !== current.status) {
    const nextStatus = body.status as MainWorkflowStage
    if (nextStatus === 'cancelled' && !String(body.cancelReason || current.cancelReason || '').trim()) {
      throw createError({ statusCode: 400, statusMessage: 'برای انصراف، ثبت دلیل الزامی است.' })
    }
    const jobType = body.jobType || current.jobType || null
    const orderTakerId = body.orderTakerId || current.orderTakerId || null
    const routing = getStageAutoAssignees(nextStatus, jobType, orderTakerId)

    if (routing.primary) {
      patch.assignedTo = routing.primary
      patch.assignedToName = getStaffDisplayName(routing.primary)
      patch.assignedToIds = routing.assignees
    }
    if (routing.routeDeliveryTo && !body.deliveryAssigneeId) {
      patch.deliveryAssigneeId = routing.routeDeliveryTo
      patch.deliveryAssigneeName = getStaffDisplayName(routing.routeDeliveryTo)
    }
    if (nextStatus === 'order_confirmed') {
      const prevFin = patch.finance || current.finance || { active: false, status: 'none', totalAmount: null, deposit: null, payments: [] }
      patch.finance = { ...prevFin, active: true }
    }
    pushAudit('main', 'status', MAIN_STAGE_LABELS[current.status] || current.status, MAIN_STAGE_LABELS[nextStatus] || nextStatus, body.cancelReason || body.notes)
  }

  // Multi-assignee (co-owners working simultaneously)
  if (Array.isArray(body.assignees)) {
    const ids = Array.from(new Set(body.assignees.map((x: any) => String(x || '').trim()).filter(Boolean))) as string[]
    if (ids.length) {
      patch.assignedTo = ids[0]
      patch.assignedToName = getStaffDisplayName(ids[0])
      patch.assignedToIds = ids
      const prevNames = (Array.isArray(current.assignedToIds) ? current.assignedToIds : [current.assignedTo]).filter(Boolean).map(getStaffDisplayName).join('، ')
      pushAudit('assign', 'assignees', prevNames, ids.map(getStaffDisplayName).join('، '))
    }
  }
  delete patch.assignees

  // Parallel tracks (stages running at the same time)
  let tracks: LeadTrack[] = Array.isArray(current.tracks) ? [...current.tracks] : []
  let tracksChanged = false
  const effJobType = body.jobType || current.jobType || null
  const effOrderTaker = body.orderTakerId || current.orderTakerId || null
  if (body.addTrack?.stage) {
    const stage = String(body.addTrack.stage) as MainWorkflowStage
    if (MAIN_STAGE_MAP[stage]?.restrictedToConfirm && !canConfirmOrder(actorId, isSuper)) {
      throw createError({ statusCode: 403, statusMessage: 'شروع «سفارش تأیید شد» فقط برای آقای وجدانی و مدیر کل مجاز است.' })
    }
    const mainNow = patch.status || current.status
    if (MAIN_STAGE_MAP[stage] && stage !== mainNow && stage !== 'cancelled' && !tracks.some((t) => t.stage === stage)) {
      const given = Array.isArray(body.addTrack.assigneeIds) ? body.addTrack.assigneeIds.map(String).filter(Boolean) : []
      const assigneeIds = given.length ? given : getStageAutoAssignees(stage, effJobType, effOrderTaker).assignees
      tracks.push({ id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, stage, assigneeIds, startedAt: now.toISOString(), startedByName: actorName, timeLabel })
      tracksChanged = true
      pushAudit('main', 'track', '', `${MAIN_STAGE_LABELS[stage]} (همزمان)`, assigneeIds.map(getStaffDisplayName).join('، '))
    }
  }
  if (body.completeTrack) {
    const t = tracks.find((x) => x.id === body.completeTrack)
    if (t) {
      tracks = tracks.filter((x) => x.id !== t.id)
      tracksChanged = true
      pushAudit('main', 'track', `${MAIN_STAGE_LABELS[t.stage] || t.stage} (همزمان)`, 'انجام شد')
    }
  }
  if (body.updateTrack?.id && Array.isArray(body.updateTrack.assigneeIds)) {
    tracks = tracks.map((x) => x.id === body.updateTrack.id ? { ...x, assigneeIds: body.updateTrack.assigneeIds.map(String).filter(Boolean) } : x)
    tracksChanged = true
  }
  if (patch.status && patch.status !== current.status) {
    const before = tracks.length
    tracks = patch.status === 'cancelled' || patch.status === 'delivered' ? [] : tracks.filter((t) => t.stage !== patch.status)
    if (tracks.length !== before) tracksChanged = true
  }
  delete patch.addTrack
  delete patch.completeTrack
  delete patch.updateTrack
  if (tracksChanged) patch.tracks = tracks

  // Handle manual forward/handoff (single id or array of ids)
  if (body.forwardTo && (!Array.isArray(body.forwardTo) || body.forwardTo.length)) {
    const toIds = (Array.isArray(body.forwardTo) ? body.forwardTo : [body.forwardTo]).map(String).filter(Boolean) as string[]
    const toId = toIds[0]
    const toName = toIds.map(getStaffDisplayName).join(' و ')
    const handoffNote = String(body.handoffNote || body.notes || '').trim()
    const history = Array.isArray(current.handoffHistory) ? [...current.handoffHistory] : []
    history.push({
      id: `ho-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      fromId: actorId,
      fromName: actorName,
      toId,
      toIds,
      toName,
      note: handoffNote,
      ts: now.toISOString(),
      timeLabel
    })
    patch.assignedTo = toId
    patch.assignedToName = getStaffDisplayName(toId)
    patch.assignedToIds = toIds
    patch.handoffHistory = history
    if (handoffNote) patch.notes = handoffNote
    pushAudit('assign', 'assignedTo', current.assignedToName || '', toName, handoffNote)
    delete patch.forwardTo
    delete patch.handoffNote
  }
  delete patch.forwardTo
  delete patch.handoffNote

  // Auto-archive rule: cancelled OR (delivered AND settled)
  const finalStatus = patch.status || current.status
  const finalFinanceStatus = (patch.finance?.status || current.finance?.status || 'none')
  if (shouldAutoArchiveLead(finalStatus, finalFinanceStatus)) {
    patch.archived = true
    if (!current.archived) {
      pushAudit('archive', 'archived', 'فعال', 'آرشیو خودکار')
    }
  } else if (body.archived === true && finalStatus !== 'cancelled' && !(finalStatus === 'delivered' && finalFinanceStatus === 'settled')) {
    delete patch.archived
  }

  patch.auditLog = auditLog.slice(0, 120)
  const ok = await updateLeadStatus(id, patch)

  if (ok && (body.forwardTo || body.addTrack?.stage || (body.status && body.status !== current.status))) {
    const fwd = Array.isArray(body.forwardTo) ? body.forwardTo : (body.forwardTo ? [body.forwardTo] : [])
    const label = fwd.length
      ? `ارجاع به ${fwd.map((x: any) => getStaffDisplayName(String(x))).join(' و ')}`
      : body.addTrack?.stage
        ? `شروع همزمان: ${MAIN_STAGE_LABELS[body.addTrack.stage] || body.addTrack.stage}`
        : (MAIN_STAGE_LABELS[body.status] || body.status)
    const customer = `${current.name || 'مشتری'}${current.company ? ` (${current.company})` : ''}`
    await dispatchBotMessage('status_change', `\u200F▪ <b>به‌روزرسانی پرونده</b>\n┌ مشتری: <b>${customer}</b>\n└ ${label} (توسط ${actorName})`).catch(() => {})
  }

  const updated = stripFinanceForActor({ ...current, ...patch, updatedAt: now.toISOString() }, actorId, isSuper)
  return {
    success: ok,
    lead: updated,
    message: body.forwardTo ? 'درخواست با موفقیت ارجاع داده شد.' : 'پرونده با موفقیت به‌روزرسانی شد.'
  }
})
