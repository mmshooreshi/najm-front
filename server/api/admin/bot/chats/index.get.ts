// server/api/admin/bot/chats/index.get.ts
import { defineEventHandler, getCookie, getHeader, createError } from 'h3'
import {
  getTehranDateKey,
  makeChatKey,
  readBotDirectoryAsync
} from '~/server/utils/botDirectory'
import { getBotWebhookInfo, readBotConfigAsync } from '~/server/utils/botGateway'
import { readAdminDirectory } from '~/server/utils/adminStore'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  const [dir, cfg, adminDir, tgWebhook, baleWebhook] = await Promise.all([
    readBotDirectoryAsync(true),
    readBotConfigAsync(),
    readAdminDirectory().catch(() => ({ updatedAt: '', admins: [] })),
    getBotWebhookInfo('telegram').catch(() => null),
    getBotWebhookInfo('bale').catch(() => null)
  ])

  const todayKey = getTehranDateKey()
  const adminByChatId = new Map<string, any>()
  for (const a of adminDir.admins || []) {
    if (a.telegramChatId) {
      adminByChatId.set(String(a.telegramChatId).trim(), a)
    }
  }

  const targetKeys = new Set<string>(
    (cfg.targets || []).filter((t) => t.enabled && t.chatId).map((t) => makeChatKey(t.platform === 'bale' ? 'bale' : 'telegram', t.chatId))
  )

  // Enrich each chat with live admin link, notify target status, and today's message count
  const chats = (dir.chats || []).map((c) => {
    const linkedAdmin = adminByChatId.get(c.chatId) || (c.linkedAdminId ? (adminDir.admins || []).find((a) => a.id === c.linkedAdminId) : null)
    const isPrimary =
      (c.platform === 'telegram' && String(cfg.telegram?.chatId || '').trim() === c.chatId) ||
      (c.platform === 'bale' && String(cfg.bale?.chatId || '').trim() === c.chatId)
    const isNotifyTarget = targetKeys.has(c.key) || isPrimary
    return {
      ...c,
      todayCount: Number(c.dailyStats?.[todayKey] || 0),
      isPrimary,
      isNotifyTarget,
      linkedAdminId: linkedAdmin?.id || c.linkedAdminId || undefined,
      linkedAdminEmail: linkedAdmin?.email || c.linkedAdminEmail || undefined,
      linkedAdminName: linkedAdmin?.name || c.linkedAdminName || undefined,
      linkedMailbox: linkedAdmin?.mailboxAddress || undefined,
      permissions: {
        ...c.permissions,
        notify: isNotifyTarget
      }
    }
  })

  // Ensure any already-configured target or linked admin shows up even before next message
  const seenKeys = new Set(chats.map((c) => c.key))
  for (const t of cfg.targets || []) {
    const pf = t.platform === 'bale' ? 'bale' : 'telegram'
    if (t.platform === 'whatsapp' || !t.chatId) continue
    const k = makeChatKey(pf, t.chatId)
    if (!seenKeys.has(k)) {
      seenKeys.add(k)
      const linkedAdmin = adminByChatId.get(String(t.chatId).trim())
      chats.push({
        key: k,
        platform: pf,
        chatId: String(t.chatId).trim(),
        type: String(t.chatId).startsWith('-') ? 'group' : 'private',
        title: t.label || String(t.chatId),
        access: 'approved',
        permissions: { stats: true, leads: true, leadActions: true, users: true, mail: true, notify: Boolean(t.enabled) },
        linkedAdminId: linkedAdmin?.id,
        linkedAdminEmail: linkedAdmin?.email,
        linkedAdminName: linkedAdmin?.name,
        linkedMailbox: linkedAdmin?.mailboxAddress,
        messageCount: 0,
        commandCount: 0,
        callbackCount: 0,
        todayCount: 0,
        dailyStats: {},
        firstSeenAt: '',
        lastSeenAt: '',
        isPrimary: false,
        isNotifyTarget: Boolean(t.enabled)
      })
    }
  }

  // Sort: pending first, then approved, then blocked; within each group by lastSeenAt desc
  const rank: Record<string, number> = { pending: 0, approved: 1, blocked: 2 }
  chats.sort((a, b) => {
    const ra = rank[a.access] ?? 1
    const rb = rank[b.access] ?? 1
    if (ra !== rb) return ra - rb
    return (b.lastSeenAt || '').localeCompare(a.lastSeenAt || '')
  })

  const stats = {
    totalChats: chats.length,
    pendingCount: chats.filter((c) => c.access === 'pending').length,
    approvedCount: chats.filter((c) => c.access === 'approved').length,
    blockedCount: chats.filter((c) => c.access === 'blocked').length,
    totalMessages: chats.reduce((acc, c) => acc + (c.messageCount || 0), 0),
    todayMessages: chats.reduce((acc, c) => acc + (c.todayCount || 0), 0),
    linkedAdminsCount: chats.filter((c) => Boolean(c.linkedAdminId)).length
  }

  const admins = (adminDir.admins || []).map((a) => ({
    id: a.id,
    name: a.name,
    email: a.email,
    role: a.role,
    roleLabel: a.roleLabel,
    mailboxAddress: a.mailboxAddress,
    telegramChatId: a.telegramChatId,
    active: a.active,
    isSuperAdmin: a.isSuperAdmin
  }))

  return {
    ok: true,
    chats,
    stats,
    events: (dir.events || []).slice(0, 60),
    admins,
    webhooks: {
      telegram: tgWebhook,
      bale: baleWebhook
    }
  }
})
