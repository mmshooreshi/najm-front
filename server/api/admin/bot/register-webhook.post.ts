// server/api/admin/bot/register-webhook.post.ts
import { defineEventHandler, readBody, getCookie, getHeader, createError } from 'h3'
import { registerBotWebhook } from '~/server/utils/botGateway'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  const body = await readBody(event)
  const platform = body?.platform === 'telegram' ? 'telegram' : 'bale'
  const webhookUrl = String(body?.webhookUrl || '').trim()
  if (!webhookUrl.startsWith('https://')) {
    return { ok: false, error: 'آدرس وب‌هوک باید با https:// شروع شود.' }
  }

  return registerBotWebhook(platform, webhookUrl)
})
