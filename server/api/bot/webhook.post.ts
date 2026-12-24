// server/api/bot/webhook.post.ts
import { defineEventHandler, readBody } from 'h3'
import { updateLead, getAllLeads } from '~/server/utils/leadsStore'
import { readBotConfigAsync, sendMessengerReply } from '~/server/utils/botGateway'
import { flushBuffer } from '~/server/utils/telemetryBuffer'
import { getTrafficStatsOverview, getLiveRealTimeStats } from '~/server/utils/telemetryDb'
import { hydrateEventsFromPocketBase } from '~/server/utils/telemetryRemote'

const STATUS_LABELS: Record<string, string> = {
  contacted: 'تماس موفق ثبت شد',
  called_no_answer: 'تماس بی‌پاسخ ثبت شد',
  completed: 'درخواست به مرحله پیش‌فاکتور/تکمیل منتقل شد'
}

const LEAD_STATUS_FA: Record<string, string> = {
  new: 'جدید',
  called_no_answer: 'بی‌پاسخ',
  contacted: 'در حال پیگیری',
  completed: 'تکمیل/پیش‌فاکتور',
  cancelled: 'انصراف'
}

function toFa(val: number | string) {
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function formatDurationFa(sec = 0) {
  if (sec < 60) return `${toFa(Math.round(sec))} ثانیه`
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return `${toFa(m)} دقیقه و ${toFa(s)} ثانیه`
}

const MAIN_MENU_KEYBOARD = {
  inline_keyboard: [
    [
      { text: '📊 آمار ۲۴ساعته', callback_data: 'cmd:stats' },
      { text: '🟢 آنلاین هم‌اکنون', callback_data: 'cmd:live' }
    ],
    [
      { text: '📥 آخرین استعلام‌ها', callback_data: 'cmd:leads' },
      { text: '🔥 صفحات پربازدید', callback_data: 'cmd:pages' }
    ],
    [
      { text: '📈 گزارش کل تاریخچه', callback_data: 'cmd:all' }
    ]
  ]
}

async function ensureTelemetryHydrated(force = false) {
  try {
    await flushBuffer()
    await hydrateEventsFromPocketBase(force)
  } catch {}
}

async function buildStatsReport(range: '24h' | 'all' = '24h') {
  await ensureTelemetryHydrated(true)
  const stats = getTrafficStatsOverview({ timeRange: range, excludeAdmin: true })
  const live = getLiveRealTimeStats(15, true)
  const allStats = range === '24h' ? getTrafficStatsOverview({ timeRange: 'all', excludeAdmin: true }) : stats

  const topPages = (stats.top_pages || []).slice(0, 3)
  const topSources = (stats.source_breakdown || []).slice(0, 3)
  const title = range === '24h' ? '📊 گزارش ۲۴ ساعت گذشته چاپ نجم' : '📈 گزارش کل تاریخچه چاپ نجم'

  const lines = [
    title,
    `🟢 کاربران آنلاین هم‌اکنون: ${toFa(live.active_visitors || 0)} نفر`,
    '',
    `• نشست‌ها: ${toFa(stats.total_sessions)}`,
    `• بازدید صفحات: ${toFa(stats.total_pageviews)}`,
    `• کاربران یکتا: ${toFa(stats.unique_visitors ?? stats.total_sessions)}`,
    `• نرخ پرش: ${toFa(stats.bounce_rate || 0)}٪`,
    `• میانگین ماندگاری: ${formatDurationFa(stats.avg_duration_sec || 0)}`,
    `• کل رویدادهای تعاملی: ${toFa(stats.total_events || 0)}`
  ]

  if (range === '24h' && allStats.total_sessions > stats.total_sessions) {
    lines.push(`• مجموع کل تاریخچه: ${toFa(allStats.total_sessions)} نشست / ${toFa(allStats.total_pageviews)} بازدید`)
  }

  if (topPages.length > 0) {
    lines.push('', '🔥 صفحات پربازدید:')
    for (const p of topPages) {
      lines.push(`  – ${p.url || '/'}: ${toFa(p.count)} بازدید`)
    }
  }

  if (topSources.length > 0) {
    lines.push('', '🌐 کانال‌های ورودی:')
    for (const s of topSources) {
      lines.push(`  – ${s.label}: ${toFa(s.count)} ورود (${toFa(s.percentage)}٪)`)
    }
  }

  return lines.join('\n')
}

async function buildLiveReport() {
  await ensureTelemetryHydrated(true)
  const live = getLiveRealTimeStats(15, true)
  const lines = [
    '🟢 وضعیت زنده سایت چاپ نجم (۱۵ دقیقه اخیر)',
    `• کاربران آنلاین: ${toFa(live.active_visitors || 0)} نفر`,
    `• صفحات فعال: ${toFa(live.active_pages?.length || 0)}`
  ]

  if (live.active_pages && live.active_pages.length > 0) {
    lines.push('', '👁 صفحات در حال مشاهده:')
    for (const p of live.active_pages.slice(0, 5)) {
      lines.push(`  – ${p.url || '/'}: ${toFa(p.active_users)} کاربر`)
    }
  } else {
    lines.push('', 'در ۱۵ دقیقه اخیر بازدیدکننده‌ای در سایت نبوده است.')
  }

  if (live.live_events && live.live_events.length > 0) {
    lines.push('', '⚡ آخرین تعاملات:')
    for (const ev of live.live_events.slice(0, 4)) {
      lines.push(`  – ${ev.label || ev.event_name} در ${ev.url || '/'}`)
    }
  }

  return lines.join('\n')
}

async function buildPagesReport() {
  await ensureTelemetryHydrated(true)
  const stats = getTrafficStatsOverview({ timeRange: 'all', excludeAdmin: true })
  const pages = (stats.top_pages || []).slice(0, 8)
  if (pages.length === 0) {
    return '🔥 هنوز آماری برای صفحات ثبت نشده است.'
  }
  const lines = ['🔥 ۸ صفحه پربازدید سایت چاپ نجم:']
  pages.forEach((p: any, i: number) => {
    lines.push(`${toFa(i + 1)}. ${p.url || '/'} — ${toFa(p.count)} بازدید`)
  })
  return lines.join('\n')
}

async function buildLeadsReport() {
  const leads = await getAllLeads().catch(() => [])
  const newCount = leads.filter((l: any) => l.status === 'new').length
  const noAnsCount = leads.filter((l: any) => l.status === 'called_no_answer').length
  const contactedCount = leads.filter((l: any) => l.status === 'contacted').length
  const completedCount = leads.filter((l: any) => l.status === 'completed').length

  const lines = [
    '📥 گزارش استعلام‌ها و لیدهای CRM:',
    `• کل درخواست‌ها: ${toFa(leads.length)}`,
    `• جدید (نیازمند تماس): ${toFa(newCount)}`,
    `• تماس بی‌پاسخ: ${toFa(noAnsCount)}`,
    `• در حال پیگیری: ${toFa(contactedCount)}`,
    `• پیش‌فاکتور / تکمیل: ${toFa(completedCount)}`
  ]

  const priorityLeads = leads.filter((l: any) => l.status === 'new' || l.status === 'called_no_answer').slice(0, 5)
  const recentList = priorityLeads.length > 0 ? priorityLeads : leads.slice(0, 5)

  if (recentList.length > 0) {
    lines.push('', '📋 آخرین درخواست‌ها:')
    recentList.forEach((l: any, i: number) => {
      const st = LEAD_STATUS_FA[l.status] || l.status || 'جدید'
      const prod = l.category || l.productContext || 'مشاوره'
      lines.push(`${toFa(i + 1)}. ${l.name || 'مشتری'} (${st})`)
      lines.push(`   📞 ${l.phone || '---'} · 📦 ${prod} · 🔢 ${l.quantity || '-'}`)
      if (l.timeSlot) lines.push(`   ⏰ ${l.timeSlot}`)
    })
  }

  const topLead = recentList[0]
  const replyMarkup = topLead?.id
    ? {
        inline_keyboard: [
          [
            { text: `📞 تماس با ${topLead.name || 'مشتری'} ثبت شد`, callback_data: `lead:${topLead.id}:contacted` },
            { text: '📵 پاسخ نداد', callback_data: `lead:${topLead.id}:called_no_answer` }
          ],
          [
            { text: '✅ پیش‌فاکتور / تکمیل', callback_data: `lead:${topLead.id}:completed` },
            { text: '🏠 منوی اصلی', callback_data: 'cmd:help' }
          ]
        ]
      }
    : MAIN_MENU_KEYBOARD

  return { text: lines.join('\n'), replyMarkup }
}

function detectPlatform(cfg: any, chatId: string | number): 'bale' | 'telegram' {
  if (cfg.bale?.enabled && String(cfg.bale.chatId) === String(chatId)) return 'bale'
  if (Array.isArray(cfg.targets)) {
    const match = cfg.targets.find((t: any) => String(t.chatId) === String(chatId))
    if (match?.platform === 'bale' || match?.platform === 'telegram') return match.platform
  }
  return cfg.telegram?.enabled && cfg.telegram?.botToken ? 'telegram' : 'bale'
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event).catch(() => null)
  const cfg = await readBotConfigAsync()

  // 1) Handle text commands (/stats, /live, /leads, /pages, /all, /help, /start)
  const message = body?.message
  if (message?.text && message?.chat?.id) {
    const txt = String(message.text).trim().toLowerCase()
    const chatId = message.chat.id
    const platform = detectPlatform(cfg, chatId)

    if (txt.startsWith('/stats')) {
      const reply = await buildStatsReport('24h')
      await sendMessengerReply(platform, chatId, reply, MAIN_MENU_KEYBOARD)
      return { ok: true, command: 'stats' }
    }

    if (txt.startsWith('/all')) {
      const reply = await buildStatsReport('all')
      await sendMessengerReply(platform, chatId, reply, MAIN_MENU_KEYBOARD)
      return { ok: true, command: 'all' }
    }

    if (txt.startsWith('/live')) {
      const reply = await buildLiveReport()
      await sendMessengerReply(platform, chatId, reply, MAIN_MENU_KEYBOARD)
      return { ok: true, command: 'live' }
    }

    if (txt.startsWith('/pages')) {
      const reply = await buildPagesReport()
      await sendMessengerReply(platform, chatId, reply, MAIN_MENU_KEYBOARD)
      return { ok: true, command: 'pages' }
    }

    if (txt.startsWith('/leads')) {
      const { text, replyMarkup } = await buildLeadsReport()
      await sendMessengerReply(platform, chatId, text, replyMarkup)
      return { ok: true, command: 'leads' }
    }

    if (txt.startsWith('/help') || txt.startsWith('/start')) {
      const reply = [
        '🤖 دستیار هوشمند مجتمع چاپ و بسته‌بندی نجم',
        '',
        'دستورات سریع:',
        '/stats — گزارش کامل ۲۴ ساعت اخیر + صفحات و منابع',
        '/live — کاربران آنلاین و صفحات فعال هم‌اکنون',
        '/leads — لیست آخرین استعلام‌ها و ثبت سریع وضعیت',
        '/pages — ۸ صفحه پربازدید سایت',
        '/all — گزارش کل تاریخچه سایت',
        '',
        'همچنین از دکمه‌های زیر می‌توانید مستقیم گزارش بگیرید:'
      ].join('\n')
      await sendMessengerReply(platform, chatId, reply, MAIN_MENU_KEYBOARD)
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
    await answerCb('در حال دریافت...')
    if (cmd === 'stats') {
      await sendMessengerReply(platform, chatId, await buildStatsReport('24h'), MAIN_MENU_KEYBOARD)
    } else if (cmd === 'all') {
      await sendMessengerReply(platform, chatId, await buildStatsReport('all'), MAIN_MENU_KEYBOARD)
    } else if (cmd === 'live') {
      await sendMessengerReply(platform, chatId, await buildLiveReport(), MAIN_MENU_KEYBOARD)
    } else if (cmd === 'pages') {
      await sendMessengerReply(platform, chatId, await buildPagesReport(), MAIN_MENU_KEYBOARD)
    } else if (cmd === 'leads') {
      const { text, replyMarkup } = await buildLeadsReport()
      await sendMessengerReply(platform, chatId, text, replyMarkup)
    } else {
      await sendMessengerReply(platform, chatId, '🤖 منوی دستیار چاپ نجم:', MAIN_MENU_KEYBOARD)
    }
    return { ok: true, command: cmd }
  }

  if (!dataStr.startsWith('lead:')) {
    return { ok: true, ignored: true }
  }

  const [, leadId, nextStatus] = dataStr.split(':')
  if (!leadId || !nextStatus) {
    return { ok: false, error: 'Invalid callback payload' }
  }

  const updated = await updateLead(leadId, { status: nextStatus as any })
  const answerText = updated
    ? STATUS_LABELS[nextStatus] || 'وضعیت در داشبورد به‌روزرسانی شد'
    : 'درخواست یافت نشد'

  await answerCb(answerText)
  if (chatId && updated) {
    await sendMessengerReply(platform, chatId, `✅ ${answerText} (کد ${leadId})`)
  }

  return { ok: Boolean(updated), leadId, status: nextStatus }
})
