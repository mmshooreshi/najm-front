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
    const esc = (s: any) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const shortToken = id.replace(/^req[-_]?/i, '').replace(/[^a-zA-Z0-9]/g, '_')
    const customer = `${current.name || 'مشتری'}${current.company ? ` (${current.company})` : ''}`
    const isMockupReturn = String(body.forwardTo) === 'vojdani' && current.assignedTo === 'berahmandpour'
    const headerTitle = isMockupReturn
      ? '✅ <b>تکمیل ماکت و بازگشت به آقای وجدانی</b>'
      : '▸ <b>ارجاع پرونده در CRM</b>'
    const msgLines = [
      `\u200F${headerTitle}`,
      `\u200F──────────────────────`,
      `\u200F┌ مشتری: <b>${esc(customer)}</b>`,
      current.phone ? `\u200F│ تماس: \u2066<code>${esc(current.phone)}</code>\u2069` : '',
      `\u200F│ از: ${esc(actorName)}  ←  به: <b>${esc(toName)}</b>`,
      patch.notes ? `\u200F│ یادداشت: ${esc(patch.notes)}` : '',
      `\u200F└ پرونده: \u2066/l_${shortToken}\u2069`
    ].filter(Boolean)
    await dispatchBotMessage('status_change', msgLines.join('\n')).catch(() => {})
  } else if (ok && body?.status) {
    const label = STATUS_PERSIAN[body.status] || body.status
    const esc = (s: any) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const shortToken = id.replace(/^req[-_]?/i, '').replace(/[^a-zA-Z0-9]/g, '_')
    const customer = `${current.name || 'مشتری'}${current.company ? ` (${current.company})` : ''}`
    const msgLines = [
      `\u200F▪ <b>تغییر وضعیت استعلام</b>`,
      `\u200F──────────────────────`,
      `\u200F┌ مشتری: <b>${esc(customer)}</b>`,
      current.phone ? `\u200F│ تماس: \u2066<code>${esc(current.phone)}</code>\u2069` : '',
      `\u200F│ وضعیت جدید: <b>${esc(label)}</b>  (توسط ${esc(actorName)})`,
      body.notes ? `\u200F│ یادداشت: ${esc(body.notes)}` : '',
      `\u200F└ پرونده: \u2066/l_${shortToken}\u2069`
    ].filter(Boolean)
    await dispatchBotMessage('status_change', msgLines.join('\n')).catch(() => {})
  }

  const updated = { ...current, ...patch, updatedAt: now.toISOString() }
  return {
    success: ok,
    lead: updated,
    message: body?.forwardTo ? 'درخواست با موفقیت ارجاع داده شد.' : 'وضعیت استعلام به‌روزرسانی شد'
  }
})
