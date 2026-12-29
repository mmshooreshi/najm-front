// server/api/admin/bot/chats/[chatId].delete.ts
import { defineEventHandler, getRouterParam, getQuery, getCookie, getHeader, createError } from 'h3'
import { makeChatKey, readBotDirectoryAsync, saveBotDirectoryAsync } from '~/server/utils/botDirectory'
import { readBotConfigAsync, writeBotConfigAsync } from '~/server/utils/botGateway'
import { readAdminDirectory, saveAdminDirectory } from '~/server/utils/adminStore'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  const rawChatId = getRouterParam(event, 'chatId')
  if (!rawChatId) {
    throw createError({ statusCode: 400, statusMessage: 'شناسه چت نامعتبر است.' })
  }
  const chatId = decodeURIComponent(rawChatId).trim()
  const q = getQuery(event)
  const platform: 'telegram' | 'bale' = q.platform === 'bale' ? 'bale' : 'telegram'
  const key = makeChatKey(platform, chatId)

  const [doc, cfg, adminDir] = await Promise.all([
    readBotDirectoryAsync(true),
    readBotConfigAsync(),
    readAdminDirectory().catch(() => ({ updatedAt: '', admins: [] }))
  ])

  doc.chats = doc.chats.filter((c) => c.key !== key)
  await saveBotDirectoryAsync(doc)

  // Also remove from targets if present
  const nextTargets = (cfg.targets || []).filter(
    (t) => !(t.platform === platform && String(t.chatId).trim() === chatId)
  )
  if (nextTargets.length !== (cfg.targets || []).length) {
    await writeBotConfigAsync({ targets: nextTargets })
  }

  // Unlink from admin if linked
  let adminChanged = false
  for (const a of adminDir.admins || []) {
    if (String(a.telegramChatId || '').trim() === chatId) {
      a.telegramChatId = undefined
      a.updatedAt = new Date().toISOString()
      adminChanged = true
    }
  }
  if (adminChanged) {
    await saveAdminDirectory(adminDir)
  }

  return { ok: true }
})
