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

const CATEGORY_FA: Record<string, string> = {
  hardbox: 'هاردباکس لوکس',
  'folding-carton': 'جعبه مقوایی و ایندربرد',
  folding_carton: 'جعبه مقوایی و ایندربرد',
  'laminated-carton': 'کارتن لمینتی صادراتی',
  laminated_carton: 'کارتن لمینتی صادراتی',
  'shopping-bag': 'ساک دستی تبلیغاتی',
  shopping_bag: 'ساک دستی تبلیغاتی',
  catalog_brochure: 'کاتالوگ و بروشور',
  'offset-print': 'چاپ افست اختصاصی'
}

function toFa(val: number | string) {
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function formatDurationFa(sec = 0) {
  if (sec < 60) return `${toFa(Math.round(sec))} ثانیه`
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return `${toFa(m)} د ${toFa(s)} ث`
}

function getUniqueOnlineCount(live: any): number {
  const list = live?.active_sessions || []
  if (list.length === 0) return live?.active_visitors || 0
  return new Set(list.map((s: any) => s.fingerprint || s.ip_hash || s.session_id)).size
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
  const onlineCount = getUniqueOnlineCount(live)
  const allStats = range === '24h' ? getTrafficStatsOverview({ timeRange: 'all', excludeAdmin: true }) : stats

  const topPages = [...(stats.page_interactions || [])]
    .sort((a: any, b: any) => (b.views || 0) - (a.views || 0))
    .slice(0, 4)
  const topSources = (stats.source_breakdown || []).slice(0, 4)
  const topDevices = (stats.device_breakdown || []).slice(0, 3)

  const title = range === '24h' ? '📊 گزارش ۲۴ ساعت گذشته چاپ نجم' : '📈 گزارش کل تاریخچه چاپ نجم'

  const lines = [
    title,
    '━━━━━━━━━━━━━━━━',
    `🟢 آنلاین هم‌اکنون: ${toFa(onlineCount)} کاربر یکتا`,
    '',
    `• نشست‌ها: ${toFa(stats.total_sessions)}`,
    `• بازدید صفحات: ${toFa(stats.total_pageviews)}`,
    `• کاربران یکتا: ${toFa(stats.unique_visitors ?? stats.total_sessions)}`,
    `• نرخ پرش: ${toFa(stats.bounce_rate || 0)}٪`,
    `• میانگین ماندگاری: ${formatDurationFa(stats.avg_duration_sec || 0)}`,
    `• کل رویدادهای تعاملی: ${toFa(stats.total_events || 0)}`
  ]

  if (range === '24h' && allStats.total_sessions > stats.total_sessions) {
    lines.push(`• کل تاریخچه: ${toFa(allStats.total_sessions)} نشست / ${toFa(allStats.total_pageviews)} بازدید`)
  }

  if (topPages.length > 0) {
    lines.push('', '🔥 صفحات پربازدید:')
    for (const p of topPages) {
      lines.push(`  ▸ ${p.url || '/'} — ${toFa(p.views || 0)} بازدید`)
    }
  }

  if (topSources.length > 0) {
    lines.push('', '🌐 کانال‌های ورودی:')
    for (const s of topSources) {
      lines.push(`  ▸ ${s.label}: ${toFa(s.count)} (${toFa(s.percentage)}٪)`)
    }
  }

  if (topDevices.length > 0) {
    lines.push('', '📱 دستگاه‌ها:')
    for (const d of topDevices) {
      lines.push(`  ▸ ${d.device}: ${toFa(d.count)} (${toFa(d.percentage)}٪)`)
    }
  }

  return lines.join('\n')
}

async function buildLiveReport() {
  await ensureTelemetryHydrated(true)
  const live = getLiveRealTimeStats(15, true)
  const onlineCount = getUniqueOnlineCount(live)

  const lines = [
    '🟢 وضعیت زنده سایت چاپ نجم (۱۵ دقیقه اخیر)',
    '━━━━━━━━━━━━━━━━',
    `• کاربران یکتای آنلاین: ${toFa(onlineCount)} نفر`,
    `• صفحات فعال: ${toFa(live.active_pages?.length || 0)}`
  ]

  if (live.active_pages && live.active_pages.length > 0) {
    lines.push('', '👁 صفحات در حال مشاهده:')
    for (const p of live.active_pages.slice(0, 5)) {
      lines.push(`  ▸ ${p.url || '/'} — ${toFa(p.count ?? 1)} بازدید فعال`)
    }
  } else {
    lines.push('', 'در ۱۵ دقیقه اخیر بازدیدکننده‌ای در سایت نبوده است.')
  }

  const recentUrls = Array.from(
    new Set(
      (live.live_events || []).map((ev: any) => {
        const typeLabel = ev.event_name === 'page_view' || ev.event_name === 'pageview' ? 'مشاهده' : ev.event_name
        return `${typeLabel} ${ev.url || '/'}`
      })
    )
  ).slice(0, 4)

  if (recentUrls.length > 0) {
    lines.push('', '⚡ آخرین تعاملات:')
    for (const item of recentUrls) {
      lines.push(`  ▸ ${item}`)
    }
  }

  return lines.join('\n')
}

async function buildPagesReport() {
  await ensureTelemetryHydrated(true)
  const stats = getTrafficStatsOverview({ timeRange: 'all', excludeAdmin: true })
  const pages = [...(stats.page_interactions || [])]
    .sort((a: any, b: any) => (b.views || 0) - (a.views || 0))
    .slice(0, 8)

  if (pages.length === 0) {
    return '🔥 هنوز آماری برای صفحات ثبت نشده است.'
  }

  const lines = ['🔥 صفحات پربازدید سایت چاپ نجم', '━━━━━━━━━━━━━━━━']
  pages.forEach((p: any, i: number) => {
    const avgSec = p.dwell_sec ? ` · مکث ${formatDurationFa(p.dwell_sec)}` : ''
    const taps = p.taps ? ` · ${toFa(p.taps)} کلیک` : ''
    lines.push(`${toFa(i + 1)}. ${p.url || '/'}\n   👁 ${toFa(p.views || 0)} بازدید${avgSec}${taps}`)
  })
  return lines.join('\n')
}

async function buildLeadsReport() {
  const leads = await getAllLeads().catch(() => [])
  const activeLeads = leads.filter((l: any) => !l.archived)
  const newCount = activeLeads.filter((l: any) => l.status === 'new').length
  const noAnsCount = activeLeads.filter((l: any) => l.status === 'called_no_answer').length
  const contactedCount = activeLeads.filter((l: any) => l.status === 'contacted').length
  const completedCount = activeLeads.filter((l: any) => l.status === 'completed').length

  const lines = [
    '📥 گزارش استعلام‌ها و لیدهای CRM',
    '━━━━━━━━━━━━━━━━',
    `• کل استعلام‌های فعال: ${toFa(activeLeads.length)}`,
    `• جدید: ${toFa(newCount)}  |  بی‌پاسخ: ${toFa(noAnsCount)}`,
    `• در حال پیگیری: ${toFa(contactedCount)}  |  تکمیل: ${toFa(completedCount)}`
  ]

  const priorityLeads = activeLeads.filter((l: any) => l.status === 'new' || l.status === 'called_no_answer').slice(0, 5)
  const recentList = priorityLeads.length > 0 ? priorityLeads : activeLeads.slice(0, 5)

  if (recentList.length > 0) {
    lines.push('', '📋 آخرین درخواست‌های نیازمند پیگیری:')
    recentList.forEach((l: any, i: number) => {
      const st = LEAD_STATUS_FA[l.status] || l.status || 'جدید'
      const rawCat = l.category || l.productContext || ''
      const prod = CATEGORY_FA[rawCat] || rawCat || 'مشاوره بسته‌بندی'
      lines.push(`\n${toFa(i + 1)}. ${l.name || 'مشتری'} (${st})`)
      lines.push(`   📞 ${l.phone || '---'}`)
      lines.push(`   📦 ${prod}  |  🔢 ${l.quantity || '-'}`)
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
        '━━━━━━━━━━━━━━━━',
        '📊 /stats — گزارش ۲۴ ساعت اخیر + صفحات و منابع',
        '🟢 /live — کاربران یکتای آنلاین هم‌اکنون',
        '📥 /leads — لیست استعلام‌ها و ثبت فوری وضعیت',
        '🔥 /pages — ۸ صفحه پربازدید سایت',
        '📈 /all — گزارش کل تاریخچه سایت',
        '',
        'از دکمه‌های زیر هم می‌توانید سریع گزارش بگیرید:'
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
