// server/api/admin/requests/index.post.ts
import { defineEventHandler, readBody } from 'h3'
import { createLead, getStaffDisplayName } from '~/server/utils/leadsStore'
import { notifyNewLead } from '~/server/utils/botGateway'
import { readProfileCookie } from '~/server/utils/adminAuth'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const name = String(body?.name || '').trim()
  const phone = String(body?.phone || '').trim()

  if (!name || !phone) {
    return {
      success: false,
      error: 'نام مشتری و شماره تماس الزامی است.'
    }
  }

  const actor = readProfileCookie(event)
  const actorId = actor?.id || 'vojdani'
  const actorName = actor?.name || getStaffDisplayName(actorId) || 'سعید وجدانی'

  const assignedTo = String(body?.assignedTo || (actorId !== 'admin' ? actorId : 'vojdani')).trim()
  const assignedToName = getStaffDisplayName(assignedTo)

  const now = new Date()
  const timeLabel = new Intl.DateTimeFormat('fa-IR', {
    timeZone: 'Asia/Tehran',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(now)

  const notes = String(body?.notes || '').trim()
  const handoffNote = notes || (
    assignedTo !== actorId
      ? `تشکیل پروژه حضوری توسط ${actorName} و ارجاع به ${assignedToName}`
      : `تشکیل پروژه حضوری توسط ${actorName}`
  )

  const payload = {
    name,
    company: String(body?.company || '').trim(),
    phone,
    category: String(body?.category || 'luxury-hardbox').trim(),
    quantity: String(body?.quantity || 'نامشخص').trim(),
    dimensions: String(body?.dimensions || '').trim(),
    deadline: String(body?.deadline || '').trim(),
    mockupRequested: Boolean(body?.mockupRequested),
    description: String(body?.description || '').trim(),
    notes,
    status: String(body?.status || 'contacted').trim(),
    assignedTo,
    source: 'in_person',
    createdBy: actorId,
    createdByName: actorName,
    sourcePage: '/dash/requests',
    referer: 'مراجعه حضوری',
    device: 'ثبت حضوری در دفتر',
    timeOnSite: 'حضوری',
    timeSlot: 'مراجعه حضوری',
    journey: 'مراجعه حضوری',
    productContext: String(body?.category || 'بسته‌بندی اختصاصی').trim(),
    handoffHistory: [
      {
        id: `ho-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        fromId: actorId,
        fromName: actorName,
        toId: assignedTo,
        toName: assignedToName,
        note: handoffNote,
        ts: now.toISOString(),
        timeLabel
      }
    ],
    reviewedBy: [
      {
        id: actorId,
        name: actorName,
        ts: now.toISOString(),
        timeLabel,
        hasNote: Boolean(notes)
      }
    ]
  }

  const savedLead = await createLead(payload)
  await notifyNewLead(savedLead).catch(() => {})

  return {
    success: true,
    lead: savedLead,
    message: 'پروژه حضوری با موفقیت تشکیل شد.'
  }
})
