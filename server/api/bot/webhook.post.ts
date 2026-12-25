// server/api/bot/webhook.post.ts
import { defineEventHandler, readBody } from 'h3'
import { updateLead, getAllLeads } from '~/server/utils/leadsStore'
import { readBotConfigAsync, sendMessengerReply } from '~/server/utils/botGateway'
import { flushBuffer } from '~/server/utils/telemetryBuffer'
import {
  getTrafficStatsOverview,
  getLiveRealTimeStats,
  getUniqueUsersList,
  getUniqueUserDetail,
  addExcludedFingerprint,
  removeExcludedFingerprint,
  getExcludedFingerprints
} from '~/server/utils/telemetryDb'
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

const SOURCE_FA: Record<string, string> = {
  google_organic: 'جست‌وجوی گوگل',
  google_ads: 'تبلیغات گوگل',
  chatgpt: 'ChatGPT',
  ai_assistant: 'هوش مصنوعی',
  social: 'شبکه اجتماعی',
  utm: 'کمپین UTM',
  referral: 'ارجاعی',
  direct: 'مستقیم'
}

function toFa(val: number | string) {
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function ltr(val: string) {
  return `\u2066${val}\u2069`
}

function formatDurationFa(sec = 0) {
  if (!sec || sec <= 0) return '۰ ثانیه'
  if (sec < 60) return `${toFa(Math.round(sec))} ثانیه`
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return s > 0 ? `${toFa(m)} د ${toFa(s)} ث` : `${toFa(m)} دقیقه`
}

function formatTimeAgoFa(iso?: string) {
  if (!iso) return ''
  const diff = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (diff < 60) return `${toFa(diff)} ثانیه پیش`
  if (diff < 3600) return `${toFa(Math.floor(diff / 60))} دقیقه پیش`
  if (diff < 86400) return `${toFa(Math.floor(diff / 3600))} ساعت پیش`
  return `${toFa(Math.floor(diff / 86400))} روز پیش`
}

function getUniqueOnlineCount(live: any): number {
  const list = live?.active_sessions || []
  if (list.length === 0) return live?.active_visitors || 0
  return new Set(list.map((s: any) => s.visitor_id || s.fingerprint || s.ip_hash || s.session_id)).size
}

function makeBar(pct: number, width = 8): string {
  const filled = Math.max(0, Math.min(width, Math.round((pct / 100) * width)))
  return '█'.repeat(filled) + '░'.repeat(width - filled)
}

const MAIN_MENU_KEYBOARD = {
  inline_keyboard: [
    [
      { text: '📊 ۲۴ ساعت', callback_data: 'cmd:stats' },
      { text: '📅 ۷ روز', callback_data: 'cmd:7d' },
      { text: '📈 کل تاریخچه', callback_data: 'cmd:all' }
    ],
    [
      { text: '🟢 آنلاین‌ها', callback_data: 'cmd:live' },
      { text: '👥 اشخاص و مسیرها', callback_data: 'cmd:users:0' }
    ],
    [
      { text: '🎯 قیف و وب‌وایتالز', callback_data: 'cmd:funnel' },
      { text: '🔥 صفحات پربازدید', callback_data: 'cmd:pages' }
    ],
    [
      { text: '📥 آخرین استعلام‌ها', callback_data: 'cmd:leads' }
    ]
  ]
}

async function ensureTelemetryHydrated(force = false) {
  try {
    await flushBuffer()
    await Promise.race([
      hydrateEventsFromPocketBase(force, 2),
      new Promise<void>((resolve) => setTimeout(resolve, 3000))
    ])
  } catch {}
}

async function sendOrEditReply(
  cfg: any,
  platform: 'bale' | 'telegram',
  chatId: string | number,
  text: string,
  replyMarkup?: any,
  editMessageId?: number
) {
  if (editMessageId) {
    const targetBase = platform === 'bale' ? 'https://tapi.bale.ai' : 'https://api.telegram.org'
    const token = platform === 'bale' ? cfg.bale?.botToken : cfg.telegram?.botToken
    if (token) {
      const edited = await $fetch(`${targetBase}/bot${token}/editMessageText`, {
        method: 'POST',
        body: {
          chat_id: chatId,
          message_id: editMessageId,
          text,
          ...(replyMarkup ? { reply_markup: replyMarkup } : {})
        },
        timeout: 4500
      }).catch(() => null)
      if (edited) return
    }
  }
  await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
}

async function buildStatsReport(range: '24h' | '7d' | 'all' = '24h') {
  await ensureTelemetryHydrated(true)
  const stats = getTrafficStatsOverview({ timeRange: range, excludeAdmin: true })
  const live = getLiveRealTimeStats(15, true)
  const onlineCount = getUniqueOnlineCount(live)
  const allStats = range !== 'all' ? getTrafficStatsOverview({ timeRange: 'all', excludeAdmin: true }) : stats

  const topPages = [...(stats.page_interactions || [])]
    .sort((a: any, b: any) => (b.views || 0) - (a.views || 0))
    .slice(0, 4)
  const topSources = (stats.source_breakdown || []).slice(0, 4)
  const topDevices = (stats.device_breakdown || []).slice(0, 3)

  const title =
    range === '24h'
      ? '📊 گزارش ۲۴ ساعت گذشته چاپ نجم'
      : range === '7d'
        ? '📅 گزارش ۷ روز اخیر چاپ نجم'
        : '📈 گزارش کل تاریخچه چاپ نجم'

  const lines = [
    title,
    '━━━━━━━━━━━━━━━━',
    `🟢 آنلاین هم‌اکنون: ${toFa(onlineCount)} کاربر یکتا`,
    '',
    `• نشست‌ها: ${toFa(stats.total_sessions)}  |  بازدیدها: ${toFa(stats.total_pageviews)}`,
    `• اشخاص یکتا: ${toFa(stats.unique_visitors ?? stats.total_sessions)}  (بازگشتی: ${toFa(stats.returning_rate_pct ?? 0)}٪)`,
    `• نرخ پرش: ${toFa(stats.bounce_rate_pct ?? 0)}٪  |  ماندگاری: ${formatDurationFa(stats.avg_duration_sec || 0)}`,
    `• رویدادهای تعاملی: ${toFa(stats.total_events || 0)}`
  ]

  if (range !== 'all' && allStats.total_sessions > stats.total_sessions) {
    lines.push(`• کل تاریخچه: ${toFa(allStats.total_sessions)} نشست / ${toFa(allStats.total_pageviews)} بازدید`)
  }

  // Mini funnel summary
  const funnel = stats.conversion_funnel || []
  if (funnel.length >= 4) {
    const conv = funnel[3]
    lines.push(`• تبدیل (تماس/واتساپ/استعلام): ${toFa(conv.count)} نشست (${toFa(conv.percentage)}٪)`)
  }

  // Web Vitals & Errors quick pulse
  const wv = stats.web_vitals
  if (wv && (wv.avg_lcp_ms != null || wv.avg_inp_ms != null)) {
    const lcp = wv.avg_lcp_ms != null ? `LCP ${toFa(wv.avg_lcp_ms)}ms` : ''
    const inp = wv.avg_inp_ms != null ? `INP ${toFa(wv.avg_inp_ms)}ms` : ''
    const cls = wv.avg_cls != null ? `CLS ${toFa(wv.avg_cls)}` : ''
    const parts = [lcp, inp, cls].filter(Boolean).join(' · ')
    if (parts) lines.push(`⚡ سرعت واقعی: ${ltr(parts)}`)
  }
  const errCount = stats.error_diagnostics?.length || 0
  if (errCount > 0) {
    lines.push(`⚠️ خطاهای فنی: ${toFa(errCount)} مورد`)
  }

  if (topPages.length > 0) {
    lines.push('', '🔥 صفحات پربازدید:')
    for (const p of topPages) {
      lines.push(`  ▸ ${ltr(p.url || '/')} — ${toFa(p.views || 0)} بازدید`)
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

async function buildFunnelReport() {
  await ensureTelemetryHydrated(true)
  const stats = getTrafficStatsOverview({ timeRange: 'all', excludeAdmin: true })
  const funnel = stats.conversion_funnel || []
  const wv = stats.web_vitals
  const errs = stats.error_diagnostics || []

  const lines = [
    '🎯 قیف تبدیل، بازگشت و سرعت واقعی (PostHog Parity)',
    '━━━━━━━━━━━━━━━━',
    `👥 اشخاص یکتا: ${toFa(stats.unique_visitors ?? stats.total_sessions)} نفر`,
    `🔁 کاربران بازگشتی: ${toFa(stats.returning_visitors ?? 0)} نفر (${toFa(stats.returning_rate_pct ?? 0)}٪)`,
    '',
    '📊 مراحل قیف تبدیل:'
  ]

  funnel.forEach((stage: any, idx: number) => {
    lines.push(`${toFa(idx + 1)}. ${stage.label}`)
    lines.push(`   ${makeBar(stage.percentage)} ${toFa(stage.count)} (${toFa(stage.percentage)}٪)`)
  })

  lines.push('', '⚡ Core Web Vitals (تجربه کاربران واقعی):')
  lines.push(`• LCP: ${wv?.avg_lcp_ms != null ? ltr(`${toFa(wv.avg_lcp_ms)} ms`) : 'در حال جمع‌آوری'}`)
  lines.push(`• INP: ${wv?.avg_inp_ms != null ? ltr(`${toFa(wv.avg_inp_ms)} ms`) : 'در حال جمع‌آوری'}`)
  lines.push(`• CLS: ${wv?.avg_cls != null ? ltr(toFa(wv.avg_cls)) : 'در حال جمع‌آوری'}`)
  lines.push(`• TTFB: ${wv?.avg_ttfb_ms != null ? ltr(`${toFa(wv.avg_ttfb_ms)} ms`) : 'در حال جمع‌آوری'}`)

  if (errs.length > 0) {
    lines.push('', `⚠️ خطاهای رصدشده (${toFa(errs.length)} مورد):`)
    errs.slice(0, 3).forEach((e: any) => {
      lines.push(`  ▸ ${ltr(e.url)} (${toFa(e.count)}×): ${e.message.slice(0, 60)}`)
    })
  } else {
    lines.push('', '✅ خطای فنی یا مشکل چیدمان موبایل ثبت نشده است.')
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

  if (live.active_sessions && live.active_sessions.length > 0) {
    lines.push('', '👤 بازدیدکنندگان فعال:')
    const seen = new Set<string>()
    for (const s of live.active_sessions) {
      const k = s.visitor_id || s.fingerprint || s.ip_hash || s.session_id
      if (seen.has(k)) continue
      seen.add(k)
      const dev = s.device?.name || (s.device_type === 'mobile' ? 'موبایل' : 'دسکتاپ')
      const curPage = s.pages?.[s.pages.length - 1] || '/'
      lines.push(`  ▸ ${dev} · ${s.region || 'ایران'} · ${ltr(curPage)} (${formatTimeAgoFa(s.last_seen)})`)
      if (seen.size >= 5) break
    }
  }

  if (live.active_pages && live.active_pages.length > 0) {
    lines.push('', '👁 صفحات در حال مشاهده:')
    for (const p of live.active_pages.slice(0, 5)) {
      lines.push(`  ▸ ${ltr(p.url || '/')} — ${toFa(p.count ?? 1)} بازدید فعال`)
    }
  } else {
    lines.push('', 'در ۱۵ دقیقه اخیر بازدیدکننده‌ای در سایت نبوده است.')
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
    lines.push(`${toFa(i + 1)}. ${ltr(p.url || '/')}\n   👁 ${toFa(p.views || 0)} بازدید${avgSec}${taps}`)
  })
  return lines.join('\n')
}

async function buildUsersListReport(page = 0) {
  await ensureTelemetryHydrated(true)
  const visitors = getUniqueUsersList({ timeRange: 'all', excludeAdmin: true, limit: 50 })
  const perPage = 5
  const totalPages = Math.max(1, Math.ceil(visitors.length / perPage))
  const safePage = Math.max(0, Math.min(page, totalPages - 1))
  const slice = visitors.slice(safePage * perPage, safePage * perPage + perPage)

  if (slice.length === 0) {
    return {
      text: '👥 هنوز بازدیدکننده یکتایی ثبت نشده است.',
      replyMarkup: MAIN_MENU_KEYBOARD
    }
  }

  const lines = [
    `👥 اشخاص و پروفایل‌ها (صفحه ${toFa(safePage + 1)} از ${toFa(totalPages)})`,
    '━━━━━━━━━━━━━━━━'
  ]

  const buttons: any[][] = []
  slice.forEach((v, idx) => {
    const num = safePage * perPage + idx + 1
    const name = v.alias || `کاربر ${ltr(v.short_id)}`
    const badge = v.is_online ? '🟢 ' : v.conversions?.length ? '✅ ' : ''
    const src = SOURCE_FA[v.source_type] || 'مستقیم'
    lines.push(
      `${toFa(num)}. ${badge}${name} (${v.device?.name || 'دستگاه'} · ${v.region || 'ایران'})`,
      `   👁 ${toFa(v.total_pageviews)} صفحه · ⏱ ${formatDurationFa(v.total_dwell_sec)} · 📜 ${toFa(v.max_scroll_pct)}٪ · 🌐 ${src}`
    )
    buttons.push([{ text: `🔍 پروفایل ${num}: ${v.alias || v.short_id}`, callback_data: `cmd:user:${v.short_id}` }])
  })

  const navRow: any[] = []
  if (safePage > 0) navRow.push({ text: '⬅️ قبلی', callback_data: `cmd:users:${safePage - 1}` })
  if (safePage + 1 < totalPages) navRow.push({ text: 'بعدی ➡️', callback_data: `cmd:users:${safePage + 1}` })
  if (navRow.length > 0) buttons.push(navRow)
  buttons.push([{ text: '🏠 منوی اصلی', callback_data: 'cmd:help' }])

  return {
    text: lines.join('\n'),
    replyMarkup: { inline_keyboard: buttons }
  }
}

async function buildUserDossierReport(shortId: string) {
  await ensureTelemetryHydrated(true)
  const detail = getUniqueUserDetail(shortId, { timeRange: 'all', excludeAdmin: false, includeExcluded: true })
  if (!detail) {
    return {
      text: `❌ پروفایل کاربر ${ltr(shortId)} یافت نشد.`,
      replyMarkup: MAIN_MENU_KEYBOARD
    }
  }

  const excludedList = getExcludedFingerprints()
  const isExcl = Boolean(detail.fingerprint && excludedList.includes(detail.fingerprint)) || detail.is_excluded

  const lines = [
    `👤 پروفایل کامل: ${detail.alias || ltr(detail.short_id)}`,
    '━━━━━━━━━━━━━━━━',
    `${detail.is_online ? '🟢 آنلاین هم‌اکنون' : `🕒 آخرین بازدید: ${formatTimeAgoFa(detail.last_seen)}`}`,
    `📱 دستگاه: ${detail.device?.name || '-'} · ${detail.browser?.name || '-'}`,
    `📍 موقعیت: ${detail.region || 'ایران'}${detail.ip ? ` (${ltr(detail.ip)})` : ''}`,
    `🌐 منبع: ${SOURCE_FA[detail.source_type] || 'مستقیم'}${detail.utm_campaign ? ` · ${ltr(detail.utm_campaign)}` : ''}`,
    ...(detail.search_query ? [`🔎 جست‌وجو: «${detail.search_query}»`] : []),
    '',
    `• نشست‌ها: ${toFa(detail.session_count)}  |  صفحات: ${toFa(detail.total_pageviews)}`,
    `• کل ماندگاری: ${formatDurationFa(detail.total_dwell_sec)}  |  اسکرول: ${toFa(detail.max_scroll_pct)}٪`,
    `• کلیک‌ها: ${toFa(detail.total_taps)}${detail.conversions?.length ? `  |  ✅ تبدیل: ${detail.conversions.join('، ')}` : ''}`
  ]

  if (detail.pages?.length) {
    lines.push('', '📄 صفحات دیده‌شده:')
    detail.pages.slice(0, 5).forEach((p) => {
      lines.push(`  ▸ ${ltr(p.url)} — ${toFa(p.views)}× · ${toFa(p.max_scroll_pct)}٪ اسکرول`)
    })
  }

  if (detail.timeline?.length) {
    lines.push('', '🕒 آخرین تعاملات:')
    detail.timeline.slice(-5).reverse().forEach((ev) => {
      lines.push(`  ▸ ${ev.event_name} در ${ltr(ev.url)} (${formatTimeAgoFa(ev.timestamp)})`)
    })
  }

  const buttons: any[][] = []
  if (detail.fingerprint) {
    buttons.push([
      {
        text: isExcl ? '✅ بازگرداندن به آمار' : '🚫 حذف این دستگاه از آمار',
        callback_data: `cmd:excl:${detail.short_id}`
      }
    ])
  }
  buttons.push([
    { text: '🔄 بروزرسانی', callback_data: `cmd:user:${detail.short_id}` },
    { text: '👥 لیست اشخاص', callback_data: 'cmd:users:0' }
  ])
  buttons.push([{ text: '🏠 منوی اصلی', callback_data: 'cmd:help' }])

  return {
    text: lines.join('\n'),
    replyMarkup: { inline_keyboard: buttons }
  }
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
      if (l.createdAtTehran) lines.push(`   🗓 ثبت: ${toFa(l.createdAtTehran)}`)
      lines.push(`   📞 ${ltr(l.phone || '---')}`)
      lines.push(`   📦 ${prod}  |  🔢 ${toFa(l.quantity || '-')}`)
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
  try {
    const body = await readBody(event).catch(() => null)
    const cfg = await readBotConfigAsync()

    // 1) Handle text commands (/stats, /7d, /all, /live, /users, /funnel, /leads, /pages, /help, /start)
    const message = body?.message
    if (message?.text && message?.chat?.id) {
      const txt = String(message.text).trim().toLowerCase()
      const chatId = message.chat.id
      const platform = detectPlatform(cfg, chatId)

      if (txt.startsWith('/stats')) {
        await sendMessengerReply(platform, chatId, await buildStatsReport('24h'), MAIN_MENU_KEYBOARD, undefined, cfg)
        return { ok: true, command: 'stats' }
      }
      if (txt.startsWith('/7d')) {
        await sendMessengerReply(platform, chatId, await buildStatsReport('7d'), MAIN_MENU_KEYBOARD, undefined, cfg)
        return { ok: true, command: '7d' }
      }
      if (txt.startsWith('/all')) {
        await sendMessengerReply(platform, chatId, await buildStatsReport('all'), MAIN_MENU_KEYBOARD, undefined, cfg)
        return { ok: true, command: 'all' }
      }
      if (txt.startsWith('/live')) {
        await sendMessengerReply(platform, chatId, await buildLiveReport(), MAIN_MENU_KEYBOARD, undefined, cfg)
        return { ok: true, command: 'live' }
      }
      if (txt.startsWith('/funnel')) {
        await sendMessengerReply(platform, chatId, await buildFunnelReport(), MAIN_MENU_KEYBOARD, undefined, cfg)
        return { ok: true, command: 'funnel' }
      }
      if (txt.startsWith('/users')) {
        const { text, replyMarkup } = await buildUsersListReport(0)
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'users' }
      }
      if (txt.startsWith('/pages')) {
        await sendMessengerReply(platform, chatId, await buildPagesReport(), MAIN_MENU_KEYBOARD, undefined, cfg)
        return { ok: true, command: 'pages' }
      }
      if (txt.startsWith('/leads')) {
        const { text, replyMarkup } = await buildLeadsReport()
        await sendMessengerReply(platform, chatId, text, replyMarkup, undefined, cfg)
        return { ok: true, command: 'leads' }
      }
      if (txt.startsWith('/help') || txt.startsWith('/start')) {
        const reply = [
          '🤖 دستیار هوشمند آمار و CRM مجتمع چاپ و بسته‌بندی نجم',
          '━━━━━━━━━━━━━━━━',
          '📊 /stats — گزارش ۲۴ ساعت اخیر + قیف و سرعت',
          '📅 /7d — گزارش ۷ روز اخیر',
          '📈 /all — گزارش کل تاریخچه سایت',
          '🟢 /live — کاربران یکتای آنلاین هم‌اکنون',
          '👥 /users — لیست اشخاص، پروفایل کامل و مسیرها',
          '🎯 /funnel — قیف تبدیل، بازگشت، وب‌وایتالز و خطاها',
          '🔥 /pages — ۸ صفحه پربازدید سایت',
          '📥 /leads — لیست استعلام‌ها و ثبت فوری وضعیت',
          '',
          'از دکمه‌های زیر هم می‌توانید سریع گزارش بگیرید:'
        ].join('\n')
        await sendMessengerReply(platform, chatId, reply, MAIN_MENU_KEYBOARD, undefined, cfg)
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
      await answerCb('در حال دریافت...')
      if (cmd === 'stats') {
        await sendOrEditReply(cfg, platform, chatId, await buildStatsReport('24h'), MAIN_MENU_KEYBOARD, msgId)
      } else if (cmd === '7d') {
        await sendOrEditReply(cfg, platform, chatId, await buildStatsReport('7d'), MAIN_MENU_KEYBOARD, msgId)
      } else if (cmd === 'all') {
        await sendOrEditReply(cfg, platform, chatId, await buildStatsReport('all'), MAIN_MENU_KEYBOARD, msgId)
      } else if (cmd === 'live') {
        await sendOrEditReply(cfg, platform, chatId, await buildLiveReport(), MAIN_MENU_KEYBOARD, msgId)
      } else if (cmd === 'funnel') {
        await sendOrEditReply(cfg, platform, chatId, await buildFunnelReport(), MAIN_MENU_KEYBOARD, msgId)
      } else if (cmd === 'pages') {
        await sendOrEditReply(cfg, platform, chatId, await buildPagesReport(), MAIN_MENU_KEYBOARD, msgId)
      } else if (cmd.startsWith('users:')) {
        const page = Number(cmd.split(':')[1] || 0) || 0
        const { text, replyMarkup } = await buildUsersListReport(page)
        await sendOrEditReply(cfg, platform, chatId, text, replyMarkup, msgId)
      } else if (cmd.startsWith('user:')) {
        const shortId = cmd.slice(5)
        const { text, replyMarkup } = await buildUserDossierReport(shortId)
        await sendOrEditReply(cfg, platform, chatId, text, replyMarkup, msgId)
      } else if (cmd.startsWith('excl:')) {
        const shortId = cmd.slice(5)
        const detail = getUniqueUserDetail(shortId, { timeRange: 'all', excludeAdmin: false, includeExcluded: true })
        if (detail?.fingerprint) {
          const excludedList = getExcludedFingerprints()
          if (excludedList.includes(detail.fingerprint)) {
            removeExcludedFingerprint(detail.fingerprint)
          } else {
            addExcludedFingerprint(detail.fingerprint)
          }
        }
        const { text, replyMarkup } = await buildUserDossierReport(shortId)
        await sendOrEditReply(cfg, platform, chatId, text, replyMarkup, msgId)
      } else if (cmd === 'leads') {
        const { text, replyMarkup } = await buildLeadsReport()
        await sendOrEditReply(cfg, platform, chatId, text, replyMarkup, msgId)
      } else {
        await sendOrEditReply(cfg, platform, chatId, '🤖 منوی دستیار چاپ نجم:', MAIN_MENU_KEYBOARD, msgId)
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
      await sendMessengerReply(platform, chatId, `✅ ${answerText} (کد ${ltr(leadId)})`, undefined, undefined, cfg)
    }

    return { ok: Boolean(updated), leadId, status: nextStatus }
  } catch (err) {
    console.error('[BotWebhook] Handler error:', err)
    return { ok: true, handledError: true }
  }
})
