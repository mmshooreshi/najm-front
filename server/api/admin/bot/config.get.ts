// server/api/admin/bot/config.get.ts
import { defineEventHandler, getCookie, getHeader, createError } from 'h3'
import { readBotConfigAsync, readBotLogs } from '~/server/utils/botGateway'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }
  return { ok: true, config: await readBotConfigAsync(), logs: readBotLogs() }
})
