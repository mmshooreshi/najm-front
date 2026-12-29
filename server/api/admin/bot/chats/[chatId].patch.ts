// server/api/admin/bot/chats/[chatId].patch.ts
import { defineEventHandler, getRouterParam, readBody, getCookie, getHeader, createError } from 'h3'
import {
  DEFAULT_CHAT_PERMISSIONS,
  FULL_CHAT_PERMISSIONS,
  makeChatKey,
  readBotDirectoryAsync,
  saveBotDirectoryAsync,
  type BotAccessStatus,
  type BotChatRecord
} from '~/server/utils/botDirectory'
import {
  readBotConfigAsync,
  sendDirectBotMessage,
  writeBotConfigAsync
} from '~/server/utils/botGateway'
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
  const body = await readBody(event)
  const platform: 'telegram' | 'bale' = body?.platform === 'bale' ? 'bale' : 'telegram'
  const key = makeChatKey(platform, chatId)

  const [doc, cfg, adminDir] = await Promise.all([
    readBotDirectoryAsync(true),
    readBotConfigAsync(),
    readAdminDirectory().catch(() => ({ updatedAt: '', admins: [] }))
  ])

  let record = doc.chats.find((c) => c.key === key)
  const prevAccess = record?.access || 'pending'

  if (!record) {
    record = {
      key,
      platform,
      chatId,
      type: chatId.startsWith('-') ? 'group' : 'private',
      title: String(body?.title || chatId),
      access: 'pending',
      permissions: { ...DEFAULT_CHAT_PERMISSIONS },
      messageCount: 0,
      commandCount: 0,
      callbackCount: 0,
      dailyStats: {},
      firstSeenAt: new Date().toISOString(),
      lastSeenAt: new Date().toISOString()
    }
    doc.chats.unshift(record)
  }

  if (body?.title !== undefined) {
    record.title = String(body.title).trim() || record.title
  }
  if (body?.note !== undefined) {
    record.note = String(body.note).trim() || undefined
  }

  if (body?.access && ['pending', 'approved', 'blocked'].includes(body.access)) {
    record.access = body.access as BotAccessStatus
    if (record.access === 'approved' && prevAccess === 'pending' && !body?.permissions) {
      record.permissions = {
        ...DEFAULT_CHAT_PERMISSIONS,
        stats: true,
        leads: true,
        leadActions: true,
        users: false,
        mail: Boolean(record.linkedAdminId),
        notify: record.permissions?.notify ?? true
      }
    }
  }

  if (body?.permissions && typeof body.permissions === 'object') {
    record.permissions = {
      stats: Boolean(body.permissions.stats),
      leads: Boolean(body.permissions.leads),
      leadActions: Boolean(body.permissions.leadActions),
      users: Boolean(body.permissions.users),
      mail: Boolean(body.permissions.mail),
      notify: Boolean(body.permissions.notify)
    }
  }

  if (body?.grantAll === true) {
    record.access = 'approved'
    record.permissions = { ...FULL_CHAT_PERMISSIONS }
  }

  // Link or unlink an Admin account (email + mailbox sync!)
  let linkedAdmin: any = null
  if (body?.linkedAdminId !== undefined) {
    const nextAdminId = String(body.linkedAdminId || '').trim()
    let adminChanged = false

    // Remove this chatId from any previously linked admin
    for (const a of adminDir.admins || []) {
      if (String(a.telegramChatId || '').trim() === chatId && a.id !== nextAdminId) {
        a.telegramChatId = undefined
        a.updatedAt = new Date().toISOString()
        adminChanged = true
      }
    }

    if (nextAdminId) {
      const targetAdmin = (adminDir.admins || []).find((a) => a.id === nextAdminId)
      if (!targetAdmin) {
        throw createError({ statusCode: 404, statusMessage: 'ادمین انتخاب‌شده یافت نشد.' })
      }
      targetAdmin.telegramChatId = chatId
      targetAdmin.updatedAt = new Date().toISOString()
      adminChanged = true
      linkedAdmin = targetAdmin

      record.linkedAdminId = targetAdmin.id
      record.linkedAdminEmail = targetAdmin.email
      record.linkedAdminName = targetAdmin.name
      // Linking an admin automatically enables mail access & approval unless explicitly blocked
      if (record.access === 'pending') record.access = 'approved'
      record.permissions.mail = true
    } else {
      record.linkedAdminId = undefined
      record.linkedAdminEmail = undefined
      record.linkedAdminName = undefined
      record.permissions.mail = false
    }

    if (adminChanged) {
      await saveAdminDirectory(adminDir)
    }
  }

  // Sync notify permission with botConfig.targets so lead notifications match dashboard toggles
  if (body?.permissions?.notify !== undefined || body?.grantAll === true) {
    const wantNotify = Boolean(record.permissions.notify)
    const nextTargets = [...(cfg.targets || [])]
    const existingIdx = nextTargets.findIndex(
      (t) => t.platform === platform && String(t.chatId).trim() === chatId
    )
    if (wantNotify) {
      if (existingIdx >= 0) {
        nextTargets[existingIdx] = {
          ...nextTargets[existingIdx],
          enabled: true,
          label: nextTargets[existingIdx].label || record.title
        }
      } else {
        nextTargets.push({
          id: `${platform}-${chatId}-${Date.now()}`,
          platform,
          label: record.linkedAdminName || record.title || chatId,
          chatId,
          enabled: true
        })
      }
    } else if (existingIdx >= 0) {
      nextTargets[existingIdx] = { ...nextTargets[existingIdx], enabled: false }
    }
    await writeBotConfigAsync({ targets: nextTargets })
  }

  await saveBotDirectoryAsync(doc)

  // Optionally notify the user on Telegram/Bale when newly approved or linked
  if (body?.notifyUser && record.access === 'approved') {
    const lines = [
      `✅ <b>دسترسی شما در ربات چاپ نجم فعال شد</b>`,
      '',
      linkedAdmin
        ? `👤 حساب شما به ادمین <b>${linkedAdmin.name}</b> (${linkedAdmin.email}) متصل شد.`
        : `👤 دسترسی شما توسط مدیریت تأیید گردید.`,
      'برای مشاهده منوی ربات، دستور /start را ارسال کنید.'
    ]
    await sendDirectBotMessage(platform, chatId, lines.join('\n')).catch(() => {})
  }

  return { ok: true, chat: record as BotChatRecord }
})
