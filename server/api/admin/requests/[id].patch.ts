// server/api/admin/requests/[id].patch.ts
import { defineEventHandler, getRouterParam, readBody } from 'h3'
import { getAllLeads, getStaffDisplayName, updateLeadStatus } from '~/server/utils/leadsStore'
import { dispatchBotMessage } from '~/server/utils/botGateway'
import { readProfileCookie } from '~/server/utils/adminAuth'

const STATUS_PERSIAN: Record<string, string> = {
  new: 'جدید',
  called_no_answer: 'تماس بی‌پاسخ',
  contacted: 'تماس موفق',
  completed: 'تکمیل / پیش‌فاکتور',
  cancelled: 'انصراف'
}

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    return { success: false, error: 'ID is required' }
  }

  const body = await readBody(event)
  const actor = readProfileCookie(event)
  const actorId = actor?.id || 'admin'
  const actorName = actor?.name || getStaffDisplayName(actor?.id) || 'مدیر پنل'

  const leads = await getAllLeads()
  const current = leads.find((l) => l.id === id)
  if (!current) {
    return { success: false, error: 'Lead not found' }
  }

  const patch: Record<string, any> = { ...body }
  const now = new Date()
  const timeLabel = new Intl.DateTimeFormat('fa-IR', {
    timeZone: 'Asia/Tehran',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(now)

  // Handle workflow handoff / assignment with audit badge
  if (body?.forwardTo) {
    const toId = String(body.forwardTo)
    const toName = getStaffDisplayName(toId)
    const handoffNote = String(body.handoffNote || body.notes || '').trim()
    const history = Array.isArray(current.handoffHistory) ? [...current.handoffHistory] : []
    history.push({
      id: `ho-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      fromId: actorId,
      fromName: actorName,
      toId,
      toName,
      note: handoffNote,
      ts: now.toISOString(),
      timeLabel
    })

    const reviewedBy = Array.isArray(current.reviewedBy) ? [...current.reviewedBy] : []
    if (!reviewedBy.some((r: any) => r.id === actorId)) {
      reviewedBy.push({ id: actorId, name: actorName, ts: now.toISOString(), timeLabel })
    }

    patch.assignedTo = toId
    patch.assignedToName = toName
    patch.stage = toId === 'berahmandpour' ? 'mockup' : toId === 'keleidary' ? 'design' : toId === 'hasanpour' ? 'finance' : toId === 'saeed-dt' || toId === 'rahmani' ? 'production' : 'triage'
    patch.handoffHistory = history
    patch.reviewedBy = reviewedBy
    if (handoffNote) {
      patch.notes = handoffNote
    }
    delete patch.forwardTo
    delete patch.handoffNote
  } else if (body?.notes !== undefined && String(body.notes).trim()) {
    const reviewedBy = Array.isArray(current.reviewedBy) ? [...current.reviewedBy] : []
    const existingIdx = reviewedBy.findIndex((r: any) => r.id === actorId)
    const entry = { id: actorId, name: actorName, ts: now.toISOString(), timeLabel, hasNote: true }
    if (existingIdx >= 0) reviewedBy[existingIdx] = entry
    else reviewedBy.push(entry)
    patch.reviewedBy = reviewedBy
  }

  const ok = await updateLeadStatus(id, patch)

  if (ok && body?.forwardTo) {
    const toName = getStaffDisplayName(String(body.forwardTo))
    const noteText = patch.notes ? `\nیادداشت: ${patch.notes}` : ''
    await dispatchBotMessage(
      'status_change',
      `📤 ارجاع درخواست (${id}):\nاز: ${actorName}\nبه: ${toName}${noteText}`
    ).catch(() => {})
  } else if (ok && body?.status) {
    const label = STATUS_PERSIAN[body.status] || body.status
    await dispatchBotMessage(
      'status_change',
      `🔄 تغییر وضعیت درخواست (${id}):\nوضعیت جدید: ${label}${body.notes ? `\nیادداشت: ${body.notes}` : ''}`
    ).catch(() => {})
  }

  const updated = { ...current, ...patch, updatedAt: now.toISOString() }
  return {
    success: ok,
    lead: updated,
    message: body?.forwardTo ? 'درخواست با موفقیت ارجاع داده شد.' : 'وضعیت استعلام به‌روزرسانی شد'
  }
})
