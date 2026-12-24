// server/api/admin/bot/discover.post.ts
import { defineEventHandler, readBody, getCookie, getHeader, createError } from 'h3'
import { discoverBotChats } from '~/server/utils/botGateway'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  const body = await readBody(event)
  const platform = body?.platform === 'telegram' ? 'telegram' : 'bale'
  const botToken = body?.botToken ? String(body.botToken).trim() : undefined
  return discoverBotChats(platform, botToken)
})
