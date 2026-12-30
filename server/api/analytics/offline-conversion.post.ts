// server/api/analytics/offline-conversion.post.ts
import { defineEventHandler, readBody, getCookie, createError } from 'h3'
import { addOfflineConversion } from '../../utils/offlineConversions'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const adminCookie = getCookie(event, 'pb_admin') || getCookie(event, 'pb_auth')
  if (!adminCookie && !isDev) {
    throw createError({ statusCode: 401, statusMessage: 'Admin session required' })
  }

  const body = await readBody(event)
  const validChannels = new Set(['phone_call', 'whatsapp', 'in_person', 'other'])
  const validSources = new Set(['google', 'chatgpt', 'social', 'direct', 'referral', 'unknown'])

  const channel = validChannels.has(body?.channel) ? body.channel : 'phone_call'
  const source = validSources.has(body?.source) ? body.source : 'unknown'
  const count = Math.max(1, Math.min(50, Number(body?.count) || 1))
  const timestamp = body?.date && /^\d{4}-\d{2}-\d{2}$/.test(String(body.date))
    ? new Date(`${body.date}T10:00:00+03:30`).toISOString()
    : new Date().toISOString()

  const item = await addOfflineConversion({
    channel,
    source,
    count,
    timestamp,
    note: body?.note || ''
  })

  return { ok: true, item }
})
