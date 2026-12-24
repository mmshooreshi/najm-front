// server/api/admin/bot/send.post.ts
import { defineEventHandler, readBody, getCookie, getHeader, createError } from 'h3'
import { sendDirectBotMessage, readBotLogs } from '~/server/utils/botGateway'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  const body = await readBody(event)
  const platform = body?.platform === 'bale' ? 'bale' : 'telegram'
  const chatId = String(body?.chatId || '').trim()
  const text = String(body?.text || '').trim()

  if (!chatId || !text) {
    return { ok: false, error: 'گیرنده (Chat ID) و متن پیام الزامی است.' }
  }

  const res = await sendDirectBotMessage(platform, chatId, text)
  return { ...res, logs: readBotLogs() }
})
