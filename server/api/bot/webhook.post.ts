// server/api/bot/webhook.post.ts
import { defineEventHandler, readBody } from 'h3'
import { getAllLeads, updateLead } from '~/server/utils/leadsStore'
import { readBotConfigAsync, sendMessengerReply } from '~/server/utils/botGateway'
import {
  extractChatFromUpdate,
  recordBotInteraction,
  type BotChatRecord
} from '~/server/utils/botDirectory'
import {
  addExcludedFingerprint,
  getExcludedFingerprints,
  getUniqueUserDetail,
  removeExcludedFingerprint
} from '~/server/utils/telemetryDb'
import { getOwnerRegistry, saveOwnerRegistry } from '~/server/utils/telemetryOwner'
import {
  HR,
  MAIN_MENU_KEYBOARD,
  b,
  code,
  escHtml,
  italic,
  ltr,
  parseTimeRangeInput,
  rtlDoc
} from '~/server/utils/botFormatters'
import {
  buildMailDetailReport,
  buildMailListReport,
  buildWhoamiReport,
  performTelegramMailAction,
  resolveTelegramActor
} from '~/server/utils/botMailReports'
import { fetchInboxViaJmap, sendEmailViaJmap } from '~/server/utils/mailClient'
import {
  buildFunnelReport,
  buildHomeWelcome,
  buildLeadDossierReport,
  buildLeadsReport,
  buildLiveReport,
  buildPagesReport,
  buildStatsReport,
  buildUserDossierReport,
  buildUsersListReport,
  ensureTelemetryHydrated,
  type LeadsFilter,
  type PagesFilter,
  type TimeRange,
  type UsersMode
} from '~/server/utils/botReports'

const STATUS_LABELS: Record<string, string> = {
  contacted: 'تماس موفق ثبت شد',
  called_no_answer: 'تماس بی‌پاسخ ثبت شد',
  completed: 'درخواست به مرحله پیش‌فاکتور/تکمیل منتقل شد',
  cancelled: 'درخواست به عنوان انصراف ثبت شد'
}

function detectPlatform(cfg: any, chatId: string | number): 'bale' | 'telegram' {
  if (cfg.bale?.enabled && String(cfg.bale.chatId) === String(chatId)) return 'bale'
  if (Array.isArray(cfg.targets)) {
    const match = cfg.targets.find((t: any) => String(t.chatId) === String(chatId))
    if (match?.platform === 'bale' || match?.platform === 'telegram') return match.platform
  }
  return cfg.telegram?.enabled && cfg.telegram?.botToken ? 'telegram' : 'bale'
}

async function toggleUserSelfExclusion(shortId: string) {
  await ensureTelemetryHydrated(true)
  const detail = getUniqueUserDetail(shortId, { timeRange: 'all', excludeAdmin: false, includeExcluded: true })
  if (!detail) return false

  const reg = await getOwnerRegistry(true)
  const localExcl = getExcludedFingerprints()
  const currentlyExcl =
    Boolean(detail.fingerprint && (localExcl.includes(detail.fingerprint) || reg.fingerprints.includes(detail.fingerprint))) ||
    Boolean(detail.visitor_id && reg.visitorIds.includes(detail.visitor_id))

  if (currentlyExcl) {
    if (detail.fingerprint) {
      removeExcludedFingerprint(detail.fingerprint)
      reg.fingerprints = reg.fingerprints.filter((f) => f !== detail.fingerprint)
    }
    if (detail.visitor_id) {
      reg.visitorIds = reg.visitorIds.filter((v) => v !== detail.visitor_id)
    }
  } else {
    if (detail.fingerprint) {
      addExcludedFingerprint(detail.fingerprint)
      if (!reg.fingerprints.includes(detail.fingerprint)) reg.fingerprints.push(detail.fingerprint)
    }
    if (detail.visitor_id && !reg.visitorIds.includes(detail.visitor_id)) {
      reg.visitorIds.push(detail.visitor_id)
    }
  }

  await saveOwnerRegistry(reg)
  return true
}

function isOwnerOrLinked(actor: any): boolean {
  return Boolean(actor?.isPrimaryBotChat || actor?.isLinkedAdmin)
}

function buildPendingAccessMessage(chatId: string | number, displayName: string, username?: string) {
  return {
    text: rtlDoc([
      `🔒 ${b('درخواست دسترسی شما ثبت شد')}`,
      HR,
      `سلام ${b(escHtml(displayName || 'کاربر گرامی'))}،`,
      'حساب تلگرام شما در حال حاضر منتظر تأیید مدیریت است و تا پیش از فعال‌سازی، دسترسی به آمار و اطلاعات داخلی ندارید.',
      '',
      `🆔 شناسه عددی شما: ${code(String(chatId))}`,
      ...(username ? [`👤 نام کاربری: ${code(`@${username}`)}`] : []),
      '',
      italic('پیام شما در داشبورد مدیریت ثبت شده است؛ پس از تأیید دسترسی یا اتصال ایمیل ادمین، می‌توانید از ربات استفاده کنید.')
    ]),
    replyMarkup: {
      inline_keyboard: [[{ text: '🔄 بررسی مجدد وضعیت دسترسی', callback_data: 'cmd:check_access' }]]
    }
  }
}

function buildDeniedSectionMessage(sectionLabel: string) {
  return {
    text: rtlDoc([
      `⛔ ${b('دسترسی محدود شده است')}`,
      HR,
      `شما مجوز مشاهده بخش «${b(sectionLabel)}» را ندارید.`,
      italic('در صورت نیاز، از مدیریت بخواهید این مجوز را در صفحه ربات داشبورد برای شما فعال کند.')
    ]),
    replyMarkup: {
      inline_keyboard: [[{ text: '🏠 بازگشت به منوی اصلی', callback_data: 'cmd:help' }]]
    }
  }
}

function canUsePermission(
  chatRecord: BotChatRecord | null,
  actor: any,
  perm: 'stats' | 'leads' | 'leadActions' | 'users' | 'mail'
): boolean {
  if (actor?.isPrimaryBotChat || actor?.isSuperAdmin) return true
  if (perm === 'mail') {
    return Boolean(actor?.allowedMailboxes?.length > 0 && (!chatRecord || chatRecord.permissions.mail !== false))
  }
  if (!chatRecord) return Boolean(actor?.isLinkedAdmin)
  if (chatRecord.access !== 'approved') return false
  return Boolean(chatRecord.permissions?.[perm])
}

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event).catch(() => null)
    const cfg = await readBotConfigAsync()
    const extracted = extractChatFromUpdate(body)
    const incomingChatId = extracted.chat?.id

    // Resolve actor early so we can strictly authorize AND accurately record the event
    const actor = incomingChatId !== undefined ? await resolveTelegramActor(incomingChatId, cfg) : null
    const incomingPlatform = incomingChatId !== undefined ? detectPlatform(cfg, incomingChatId) : 'telegram'

    // Track EVERY interaction in persistent bot-directory (awaited for Vercel serverless!)
    let chatRecord: BotChatRecord | null = null
    if (incomingChatId !== undefined && extracted.chat) {
      const autoApprove = isOwnerOrLinked(actor)
      chatRecord = await recordBotInteraction({
        platform: incomingPlatform,
        chat: extracted.chat,
        from: extracted.from,
        kind: extracted.kind,
        text: extracted.text,
        autoApprove,
        allowed: autoApprove
      }).catch(() => null)
    }

    const isAuthorized = Boolean(
      isOwnerOrLinked(actor) || (chatRecord && chatRecord.access === 'approved')
    )
    const isBlocked = Boolean(chatRecord && chatRecord.access === 'blocked' && !actor?.isPrimaryBotChat)

    // 1) Handle slash commands & forced replies
    const message = body?.message
    if (message?.text && message?.chat?.id) {
      const textMsg = String(message.text).trim()
      const parts = textMsg.split(/\s+/)
      const rawCmd = parts[0].split('@')[0]
      const arg = parts.slice(1).join(' ').trim()
      const cmd = rawCmd.toLowerCase()
      const chatId = message.chat.id
      const platform = incomingPlatform
      const currentActor = actor || (await resolveTelegramActor(chatId, cfg))

      if (isBlocked) {
        return { ok: true, blocked: true }
      }

      if (!isAuthorized) {
        if (cmd === '/id' || cmd === '/whoami') {
          const { text, replyMarkup } = await buildWhoamiReport(currentActor)
          await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
          return { ok: true, command: 'id', pending: true }
        }
        const pending = buildPendingAccessMessage(
          chatId,
          chatRecord?.title || message.from?.first_name || 'کاربر گرامی',
          chatRecord?.username || message.from?.username
        )
        await sendMessengerReply(platform, chatId, pending.text, pending.replyMarkup, undefined, cfg)
        return { ok: true, pending: true }
      }

      // Handle forced reply to custom range or mail quick reply
      const replyText = String(message.reply_to_message?.text || '')
      if (replyText && !textMsg.startsWith('/')) {
        const rangeMatch = replyText.match(/#customrange_(stats|funnel)/i)
        if (rangeMatch) {
          const target = rangeMatch[1].toLowerCase()
          const parsed = parseTimeRangeInput(textMsg, '24h')
          const report = target === 'funnel' ? await buildFunnelReport(parsed) : await buildStatsReport(parsed)
          await sendMessengerReply(platform, chatId, report.text, report.replyMarkup, undefined, cfg)
          return { ok: true, command: `customrange_${target}`, range: parsed }
        }

        const mailReplyMatch = replyText.match(/#mailreply:(\d+):([a-z]+):([^\s\n]+)/i)
        if (mailReplyMatch) {
          const mbIdx = Number(mailReplyMatch[1]) || 0
          const folder = (mailReplyMatch[2] || 'inbox') as any
          const emailId = mailReplyMatch[3]
          const mailbox = actor.allowedMailboxes[mbIdx]
          if (!mailbox) {
            await sendMessengerReply(
              platform,
              chatId,
              rtlDoc([`❌ شما دسترسی ارسال از این صندوق ایمیل را ندارید.`]),
              MAIN_MENU_KEYBOARD,
              undefined,
              cfg
            )
            return { ok: false, error: 'forbidden_mailbox' }
          }

          const inboxRes = await fetchInboxViaJmap(mailbox, 60, folder).catch(() => null)
          const orig = inboxRes?.ok ? (inboxRes.messages || []).find((m: any) => m.id === emailId) : null
          const toAddr = orig?.fromEmail || ''
          if (!toAddr) {
            await sendMessengerReply(
              platform,
              chatId,
              rtlDoc([`❌ نشانی فرستنده اصلی یافت نشد.`]),
              { inline_keyboard: [[{ text: '🔙 بازگشت به ایمیل', callback_data: `cmd:mail:${mbIdx}:${folder}:0` }]] },
              undefined,
              cfg
            )
            return { ok: false, error: 'missing_recipient' }
          }

          const subj = orig?.subject?.startsWith('Re:') ? orig.subject : `Re: ${orig?.subject || '(بدون موضوع)'}`
          const sendRes = await sendEmailViaJmap(toAddr, subj, textMsg, mailbox)
          if (sendRes.ok) {
            await sendMessengerReply(
              platform,
              chatId,
              rtlDoc([
                `✅ ${b('پاسخ ایمیل با موفقیت ارسال شد')}`,
                HR,
                `📧 از: ${code(mailbox)}`,
                `📥 به: ${code(toAddr)}`,
                `📌 موضوع: ${escHtml(subj)}`
              ]),
              {
                inline_keyboard: [
                  [{ text: '📬 بازگشت به صندوق ایمیل', callback_data: `cmd:mail:${mbIdx}:${folder}:0` }],
                  [{ text: '🏠 منوی اصلی', callback_data: 'cmd:help' }]
                ]
              },
              undefined,
              cfg
            )
            return { ok: true, command: 'mail_reply_sent' }
          } else {
            await sendMessengerReply(
              platform,
              chatId,
              rtlDoc([`❌ خطا در ارسال پاسخ: ${escHtml(sendRes.error || 'نامشخص')}`]),
              { inline_keyboard: [[{ text: '🔙 بازگشت به صندوق', callback_data: `cmd:mail:${mbIdx}:${folder}:0` }]] },
              undefined,
              cfg
            )
            return { ok: false, error: sendRes.error }
          }
        }
      }

      if (cmd === '/stats') {
        if (!canUsePermission(chatRecord, currentActor, 'stats')) {
          const d = buildDeniedSectionMessage('آمار سایت')
          await sendMessengerReply(platform, chatId, d.text, d.replyMarkup, undefined, cfg)
          return { ok: false, forbidden: 'stats' }
        }
        const range = parseTimeRangeInput(arg, '24h')
        const { text, replyMarkup } = await buildStatsReport(range)
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'stats', range }
      }
      if (cmd === '/h') {
        if (!canUsePermission(chatRecord, currentActor, 'stats')) {
          const d = buildDeniedSectionMessage('آمار سایت')
          await sendMessengerReply(platform, chatId, d.text, d.replyMarkup, undefined, cfg)
          return { ok: false, forbidden: 'stats' }
        }
        const range = parseTimeRangeInput(arg || '1h', '1h')
        const { text, replyMarkup } = await buildStatsReport(range)
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'h', range }
      }
      if (cmd === '/7d') {
        if (!canUsePermission(chatRecord, currentActor, 'stats')) {
          const d = buildDeniedSectionMessage('آمار سایت')
          await sendMessengerReply(platform, chatId, d.text, d.replyMarkup, undefined, cfg)
          return { ok: false, forbidden: 'stats' }
        }
        const { text, replyMarkup } = await buildStatsReport('7d')
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: '7d' }
      }
      if (cmd === '/all') {
        if (!canUsePermission(chatRecord, currentActor, 'stats')) {
          const d = buildDeniedSectionMessage('آمار سایت')
          await sendMessengerReply(platform, chatId, d.text, d.replyMarkup, undefined, cfg)
          return { ok: false, forbidden: 'stats' }
        }
        const { text, replyMarkup } = await buildStatsReport('all')
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'all' }
      }
      if (cmd === '/live') {
        if (!canUsePermission(chatRecord, currentActor, 'stats')) {
          const d = buildDeniedSectionMessage('کاربران آنلاین')
          await sendMessengerReply(platform, chatId, d.text, d.replyMarkup, undefined, cfg)
          return { ok: false, forbidden: 'stats' }
        }
        const mins = Number(arg) || 15
        const { text, replyMarkup } = await buildLiveReport(mins)
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'live' }
      }
      if (cmd === '/funnel') {
        if (!canUsePermission(chatRecord, currentActor, 'stats')) {
          const d = buildDeniedSectionMessage('قیف تبدیل')
          await sendMessengerReply(platform, chatId, d.text, d.replyMarkup, undefined, cfg)
          return { ok: false, forbidden: 'stats' }
        }
        const range = parseTimeRangeInput(arg, 'all')
        const { text, replyMarkup } = await buildFunnelReport(range)
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'funnel', range }
      }
      if (cmd === '/pages') {
        if (!canUsePermission(chatRecord, currentActor, 'stats')) {
          const d = buildDeniedSectionMessage('صفحات پربازدید')
          await sendMessengerReply(platform, chatId, d.text, d.replyMarkup, undefined, cfg)
          return { ok: false, forbidden: 'stats' }
        }
        const range = arg ? parseTimeRangeInput(arg, 'all') : 'all'
        const { text, replyMarkup } = await buildPagesReport(range, 'all', 0)
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'pages' }
      }
      if (cmd === '/users') {
        if (!canUsePermission(chatRecord, currentActor, 'users')) {
          const d = buildDeniedSectionMessage('بازدیدکنندگان')
          await sendMessengerReply(platform, chatId, d.text, d.replyMarkup, undefined, cfg)
          return { ok: false, forbidden: 'users' }
        }
        const range = arg ? parseTimeRangeInput(arg, 'all') : 'all'
        const { text, replyMarkup } = await buildUsersListReport('real', range, 0)
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'users' }
      }
      if (cmd === '/self') {
        if (!canUsePermission(chatRecord, currentActor, 'users')) {
          const d = buildDeniedSectionMessage('آمار تیم')
          await sendMessengerReply(platform, chatId, d.text, d.replyMarkup, undefined, cfg)
          return { ok: false, forbidden: 'users' }
        }
        const range = arg ? parseTimeRangeInput(arg, 'all') : 'all'
        const { text, replyMarkup } = await buildUsersListReport('self', range, 0)
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'self' }
      }
      if (cmd.startsWith('/u_') || cmd.startsWith('/user_')) {
        if (!canUsePermission(chatRecord, currentActor, 'users')) {
          const d = buildDeniedSectionMessage('جزئیات کاربر')
          await sendMessengerReply(platform, chatId, d.text, d.replyMarkup, undefined, cfg)
          return { ok: false, forbidden: 'users' }
        }
        const shortId = rawCmd.replace(/^\/u(?:ser)?_/i, '')
        const { text, replyMarkup } = await buildUserDossierReport(shortId)
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'user_detail', shortId }
      }
      if (cmd === '/leads') {
        if (!canUsePermission(chatRecord, currentActor, 'leads')) {
          const d = buildDeniedSectionMessage('استعلام‌ها')
          await sendMessengerReply(platform, chatId, d.text, d.replyMarkup, undefined, cfg)
          return { ok: false, forbidden: 'leads' }
        }
        const { text, replyMarkup } = await buildLeadsReport(0, 'priority')
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'leads' }
      }
      if (cmd.startsWith('/l_') || cmd.startsWith('/lead_')) {
        if (!canUsePermission(chatRecord, currentActor, 'leads')) {
          const d = buildDeniedSectionMessage('پرونده استعلام')
          await sendMessengerReply(platform, chatId, d.text, d.replyMarkup, undefined, cfg)
          return { ok: false, forbidden: 'leads' }
        }
        const token = rawCmd.replace(/^\/l(?:ead)?_/i, '')
        const { text, replyMarkup } = await buildLeadDossierReport(token)
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'lead_detail', token }
      }
      if (cmd === '/mail') {
        const folder = arg || 'inbox'
        const { text, replyMarkup } = await buildMailListReport(actor, 0, folder, 0)
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'mail', folder }
      }
      if (cmd.startsWith('/m_')) {
        const mParts = rawCmd.slice(3).split('_')
        const mbIdx = Number(mParts[0]) || 0
        const emailId = mParts.slice(1).join('_')
        const { text, replyMarkup } = await buildMailDetailReport(actor, mbIdx, emailId, 'inbox')
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'mail_detail', emailId }
      }
      if (cmd === '/id' || cmd === '/whoami') {
        const { text, replyMarkup } = await buildWhoamiReport(actor)
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'id' }
      }
      if (cmd === '/help' || cmd === '/start' || cmd === '/home') {
        const { text, replyMarkup } = await buildHomeWelcome(actor)
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'help' }
      }
    }

    // 2) Handle inline button callback_query
    const callback = body?.callback_query
    if (!callback?.data) {
      return { ok: true, ignored: true }
    }

    const dataStr = String(callback.data)
    const chatId = callback.message?.chat?.id
    const msgId = callback.message?.message_id as number | undefined
    const platform = chatId ? detectPlatform(cfg, chatId) : 'telegram'

    const answerCb = async (text: string) => {
      if (!callback.id) return
      const targetBase = platform === 'bale' ? 'https://tapi.bale.ai' : 'https://api.telegram.org'
      const token = platform === 'bale' ? cfg.bale.botToken : cfg.telegram.botToken
      if (token) {
        await $fetch(`${targetBase}/bot${token}/answerCallbackQuery`, {
          method: 'POST',
          body: { callback_query_id: callback.id, text },
          timeout: 4000
        }).catch(() => {})
      }
    }

    if (dataStr.startsWith('cmd:') && chatId) {
      const cmd = dataStr.slice(4)
      const cbActor = actor || (await resolveTelegramActor(chatId, cfg))

      if (isBlocked) {
        await answerCb('دسترسی شما مسدود شده است.')
        return { ok: false, blocked: true }
      }

      if (cmd === 'check_access') {
        if (isAuthorized) {
          const [, home] = await Promise.all([
            answerCb('دسترسی شما فعال است!'),
            buildHomeWelcome(cbActor)
          ])
          await sendMessengerReply(platform, chatId, home.text, home.replyMarkup, msgId, cfg)
          return { ok: true, command: 'check_access_ok' }
        }
        await answerCb('هنوز منتظر تأیید مدیریت هستید.')
        return { ok: true, command: 'check_access_pending' }
      }

      if (!isAuthorized) {
        await answerCb('دسترسی شما هنوز تأیید نشده است.')
        const pending = buildPendingAccessMessage(
          chatId,
          chatRecord?.title || callback.from?.first_name || 'کاربر گرامی',
          chatRecord?.username || callback.from?.username
        )
        await sendMessengerReply(platform, chatId, pending.text, pending.replyMarkup, msgId, cfg)
        return { ok: false, pending: true }
      }

      // Per-section permission enforcement for inline buttons
      const needsStats = cmd === 'stats' || cmd === '7d' || cmd === 'all' || cmd.startsWith('stats:') || cmd === 'live' || cmd.startsWith('live:') || cmd === 'funnel' || cmd.startsWith('funnel:') || cmd === 'pages' || cmd.startsWith('pages:') || cmd.startsWith('customrange:')
      const needsUsers = cmd.startsWith('users:') || cmd.startsWith('user:') || cmd.startsWith('excl:')
      const needsLeads = cmd === 'leads' || cmd.startsWith('leads:') || cmd.startsWith('lead:')
      const needsMail = cmd === 'mail' || cmd.startsWith('mail:')

      if (needsStats && !canUsePermission(chatRecord, cbActor, 'stats')) {
        await answerCb('دسترسی به آمار سایت محدود شده است.')
        return { ok: false, forbidden: 'stats' }
      }
      if (needsUsers && !canUsePermission(chatRecord, cbActor, 'users')) {
        await answerCb('دسترسی به لیست بازدیدکنندگان محدود شده است.')
        return { ok: false, forbidden: 'users' }
      }
      if (needsLeads && !canUsePermission(chatRecord, cbActor, 'leads')) {
        await answerCb('دسترسی به استعلام‌ها محدود شده است.')
        return { ok: false, forbidden: 'leads' }
      }
      if (needsMail && !canUsePermission(chatRecord, cbActor, 'mail')) {
        await answerCb('دسترسی به ایمیل فعال نیست.')
        return { ok: false, forbidden: 'mail' }
      }

      if (cmd.startsWith('customrange:')) {
        const target = cmd.split(':')[1] === 'funnel' ? 'funnel' : 'stats'
        await answerCb('بازه زمانی را بنویسید')
        await sendMessengerReply(
          platform,
          chatId,
          rtlDoc([
            `⏱ ${b('بازه زمانی دلخواه')}`,
            'لطفاً عدد ساعت، روز یا دقیقه را ارسال کنید:',
            `مثال: ${code('3h')} (۳ ساعت)، ${code('5')} (۵ ساعت)، ${code('45m')} (۴۵ دقیقه)، ${code('14d')} (۱۴ روز)`,
            '',
            code(`#customrange_${target}`)
          ]),
          { force_reply: true, selective: true },
          undefined,
          cfg
        )
        return { ok: true, command: 'customrange_prompt', target }
      }

      const buildReport = async () => {
        if (cmd === 'stats' || cmd === '7d' || cmd === 'all' || cmd.startsWith('stats:')) {
          const range: TimeRange = cmd.startsWith('stats:') ? cmd.slice(6) : cmd === 'stats' ? '24h' : cmd
          return buildStatsReport(range)
        }
        if (cmd === 'live' || cmd.startsWith('live:')) {
          const mins = cmd.startsWith('live:') ? Number(cmd.slice(5)) || 15 : 15
          return buildLiveReport(mins)
        }
        if (cmd === 'funnel' || cmd.startsWith('funnel:')) {
          const range = (cmd.split(':')[1] || 'all') as TimeRange
          return buildFunnelReport(range)
        }
        if (cmd === 'pages' || cmd.startsWith('pages:')) {
          const [, range = 'all', filter = 'all', pageStr = '0'] = cmd.split(':')
          return buildPagesReport(range as TimeRange, filter as PagesFilter, Number(pageStr) || 0)
        }
        if (cmd.startsWith('users:')) {
          const parts = cmd.split(':')
          // Supports both legacy cmd:users:<page> and new cmd:users:<mode>:<range>:<page>
          const isLegacy = parts.length === 2
          const mode = (isLegacy ? 'real' : parts[1] || 'real') as UsersMode
          const range = (isLegacy ? 'all' : parts[2] || 'all') as TimeRange
          const page = Number(isLegacy ? parts[1] : parts[3]) || 0
          return buildUsersListReport(mode, range, page)
        }
        if (cmd.startsWith('user:')) {
          return buildUserDossierReport(cmd.slice(5))
        }
        if (cmd.startsWith('excl:')) {
          const shortId = cmd.slice(5)
          await toggleUserSelfExclusion(shortId)
          return buildUserDossierReport(shortId)
        }
        if (cmd === 'leads' || cmd.startsWith('leads:')) {
          const [, pageStr = '0', filter = 'priority'] = cmd.split(':')
          return buildLeadsReport(Number(pageStr) || 0, filter as LeadsFilter)
        }
        if (cmd.startsWith('lead:')) {
          return buildLeadDossierReport(cmd.slice(5))
        }
        if (cmd === 'mail' || cmd.startsWith('mail:')) {
          const [, mbStr = '0', folder = 'inbox', pageStr = '0'] = cmd.split(':')
          return buildMailListReport(cbActor, Number(mbStr) || 0, folder, Number(pageStr) || 0)
        }
        if (cmd === 'id') {
          return buildWhoamiReport(cbActor)
        }
        return buildHomeWelcome(cbActor)
      }

      const [, report] = await Promise.all([
        answerCb('در حال دریافت...'),
        buildReport()
      ])
      await sendMessengerReply(platform, chatId, report.text, report.replyMarkup, msgId, cfg)

      return { ok: true, command: cmd }
    }

    if (dataStr.startsWith('mact:') && chatId) {
      const mActor = actor || (await resolveTelegramActor(chatId, cfg))
      if (!isAuthorized || !canUsePermission(chatRecord, mActor, 'mail')) {
        await answerCb('دسترسی به عملیات ایمیل ندارید.')
        return { ok: false, forbidden: 'mail' }
      }
      const [, mbStr = '0', folder = 'inbox', emailId = '', action = 'read'] = dataStr.split(':')
      const mbIdx = Number(mbStr) || 0
      const res = await performTelegramMailAction(mActor, mbIdx, folder, emailId, action as any)
      await answerCb(res.message)
      if (res.ok) {
        const nextReport =
          action === 'archive' || action === 'trash'
            ? await buildMailListReport(mActor, mbIdx, folder, 0)
            : await buildMailDetailReport(mActor, mbIdx, emailId, folder)
        await sendMessengerReply(platform, chatId, nextReport.text, nextReport.replyMarkup, msgId, cfg)
      }
      return { ok: res.ok, action }
    }

    if (dataStr.startsWith('mreply:') && chatId) {
      const mActor = actor || (await resolveTelegramActor(chatId, cfg))
      if (!isAuthorized || !canUsePermission(chatRecord, mActor, 'mail')) {
        await answerCb('دسترسی به پاسخ ایمیل ندارید.')
        return { ok: false, forbidden: 'mail' }
      }
      const [, mbStr = '0', folder = 'inbox', emailId = ''] = dataStr.split(':')
      await answerCb('متن پاسخ را بنویسید')
      await sendMessengerReply(
        platform,
        chatId,
        rtlDoc([
          `↩️ ${b('پاسخ سریع به ایمیل')}`,
          'متن پاسخ خود را در ریپلای همین پیام بنویسید و ارسال کنید:',
          '',
          code(`#mailreply:${mbStr}:${folder}:${emailId}`)
        ]),
        { force_reply: true, selective: true },
        undefined,
        cfg
      )
      return { ok: true, command: 'mail_reply_prompt', emailId }
    }

    if (!dataStr.startsWith('lead:')) {
      return { ok: true, ignored: true }
    }

    if (!isAuthorized || !canUsePermission(chatRecord, actor, 'leadActions')) {
      await answerCb('دسترسی تغییر وضعیت استعلام ندارید.')
      return { ok: false, forbidden: 'leadActions' }
    }

    const [, leadId, nextStatus] = dataStr.split(':')
    if (!leadId || !nextStatus) {
      return { ok: false, error: 'Invalid callback payload' }
    }

    const allLeads = await getAllLeads().catch(() => [])
    const existing = allLeads.find((l: any) => l.id === leadId)
    const nowIso = new Date().toISOString()
    const isCall = nextStatus === 'contacted' || nextStatus === 'called_no_answer'
    const patch: any = { status: nextStatus }
    if (isCall && existing) {
      patch.callAttempts = (existing.callAttempts || 0) + 1
      patch.lastCalledAt = nowIso
      patch.callHistory = [
        ...(Array.isArray(existing.callHistory) ? existing.callHistory : []),
        { time: nowIso, status: nextStatus, source: 'telegram_bot' }
      ]
    }

    const updated = await updateLead(leadId, patch)
    const answerText = updated
      ? STATUS_LABELS[nextStatus] || 'وضعیت در داشبورد به‌روزرسانی شد'
      : 'درخواست یافت نشد'

    if (chatId && updated) {
      const [, dossier] = await Promise.all([
        answerCb(answerText),
        buildLeadDossierReport(leadId)
      ])
      await sendMessengerReply(platform, chatId, dossier.text, dossier.replyMarkup, msgId, cfg)
    } else {
      await answerCb(answerText)
    }

    return { ok: Boolean(updated), leadId, status: nextStatus, ref: ltr(leadId) }
  } catch (err) {
    console.error('[BotWebhook] Handler error:', err)
    return { ok: true, handledError: true }
  }
})
