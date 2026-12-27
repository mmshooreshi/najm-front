// server/utils/botReports.ts
import { getAllLeads } from '~/server/utils/leadsStore'
import { flushBuffer } from '~/server/utils/telemetryBuffer'
import {
  getTrafficStatsOverview,
  getLiveRealTimeStats,
  getUniqueUsersList,
  getUniqueUserDetail,
  getExcludedFingerprints
} from '~/server/utils/telemetryDb'
import { getOwnerRegistry } from '~/server/utils/telemetryOwner'
import { hydrateEventsFromPocketBase } from '~/server/utils/telemetryRemote'
import {
  CATEGORY_FA,
  HR,
  LEAD_STATUS_FA,
  LEAD_STATUS_SHORT,
  MAIN_MENU_KEYBOARD,
  SOURCE_FA,
  b,
  buildMainMenuKeyboard,
  buildRangeKeyboardRows,
  code,
  deltaBadge,
  escHtml,
  findLeadByToken,
  formatDurationFa,
  formatJourneyCompact,
  formatRangeLabel,
  formatTehranDateTime,
  formatTimeAgoFa,
  getUniqueOnlineCount,
  italic,
  leadCmdToken,
  ltr,
  makeBar,
  parseTimeRangeInput,
  quote,
  rangeToHours,
  rtlDoc,
  toFa
} from '~/server/utils/botFormatters'
import { getQuickUnreadMailCount, type TelegramActorContext } from '~/server/utils/botMailReports'

export type TimeRange = string
export type PagesFilter = 'all' | 'products' | 'services' | 'fa' | 'intl'
export type UsersMode = 'real' | 'online' | 'converted' | 'self'
export type LeadsFilter = 'priority' | 'all' | 'contacted' | 'completed'

export async function ensureTelemetryHydrated(force = false) {
  try {
    await Promise.race([
      (async () => {
        await flushBuffer()
        await Promise.allSettled([
          hydrateEventsFromPocketBase(force, 2),
          getOwnerRegistry(false)
        ])
      })(),
      new Promise<void>((resolve) => setTimeout(resolve, 2500))
    ])
  } catch {}
}

export async function buildHomeWelcome(actor?: TelegramActorContext) {
  const [, leads, unreadMail] = await Promise.all([
    ensureTelemetryHydrated(false),
    getAllLeads().catch(() => []),
    actor?.allowedMailboxes?.length ? getQuickUnreadMailCount(actor.allowedMailboxes) : Promise.resolve(null)
  ])
  const live = getLiveRealTimeStats(15, true)
  const stats24 = getTrafficStatsOverview({ timeRange: '24h', excludeAdmin: true })

  const onlineCount = getUniqueOnlineCount(live)
  const openLeads = leads.filter(l => !l.archived && (l.status === 'new' || l.status === 'called_no_answer')).length
  const totalSessions = stats24?.total_sessions || 0
  const uniqueToday = stats24?.unique_visitors ?? totalSessions

  const lines = [
    `✨ ${b('دستیار اجرایی مجتمع چاپ و بسته‌بندی نجم')}`,
    ...(actor?.isLinkedAdmin || actor?.isPrimaryBotChat
      ? [`👤 کاربر متصل: ${b(actor.displayName)}${actor.personalMailbox ? ` · ${code(actor.personalMailbox)}` : ''}`]
      : []),
    HR,
    `🟢 آنلاین هم‌اکنون: ${b(`${toFa(onlineCount)} کاربر یکتا`)}`,
    `📊 ترافیک ۲۴ ساعت: ${b(toFa(totalSessions))} نشست (${toFa(uniqueToday)} نفر یکتا)`,
    `📥 استعلام‌های در انتظار پیگیری: ${b(`${toFa(openLeads)} مورد`)}`,
    ...(unreadMail !== null ? [`📬 ایمیل‌های خوانده‌نشده: ${b(`${toFa(unreadMail)} پیام`)}`] : []),
    '',
    italic('بخش یا بازه زمانی مورد نظر را انتخاب کنید (یا مثلاً /stats 3 یا /h 5 بفرستید):')
  ]

  const replyMarkup = buildMainMenuKeyboard({
    onlineCount,
    openLeads,
    unreadMail: unreadMail ?? undefined,
    showMail: !actor || actor.allowedMailboxes.length > 0
  })

  return { text: rtlDoc(lines), replyMarkup }
}

export async function buildStatsReport(range: TimeRange = '24h') {
  await ensureTelemetryHydrated(true)
  const normRange = parseTimeRangeInput(range, '24h')
  const stats = getTrafficStatsOverview({ timeRange: normRange, excludeAdmin: true })
  const live = getLiveRealTimeStats(15, true)
  const onlineCount = getUniqueOnlineCount(live)
  const allStats = normRange !== 'all' ? getTrafficStatsOverview({ timeRange: 'all', excludeAdmin: true }) : stats

  const hours = rangeToHours(normRange)
  let prevSessionsDelta = ''
  let prevViewsDelta = ''
  if (hours && hours > 0 && hours <= 24 * 30) {
    const doubleRange = hours < 1 ? `${Math.round(hours * 60 * 2)}m` : `${Math.round(hours * 2)}h`
    const doubleStats = getTrafficStatsOverview({ timeRange: doubleRange, excludeAdmin: true })
    const prevSessions = Math.max(0, (doubleStats.total_sessions || 0) - (stats.total_sessions || 0))
    const prevViews = Math.max(0, (doubleStats.total_pageviews || 0) - (stats.total_pageviews || 0))
    prevSessionsDelta = ` (${deltaBadge(stats.total_sessions || 0, prevSessions)})`
    prevViewsDelta = ` (${deltaBadge(stats.total_pageviews || 0, prevViews)})`
  }

  const topPages = [...(stats.page_interactions || [])]
    .sort((a: any, b: any) => (b.views || 0) - (a.views || 0))
    .slice(0, 5)
  const topSources = (stats.source_breakdown || []).slice(0, 4)
  const topDevices = (stats.device_breakdown || []).slice(0, 3)

  const rangeLabel = formatRangeLabel(normRange)
  const lines = [
    `📊 ${b(`گزارش ترافیک چاپ نجم (${rangeLabel})`)}`,
    HR,
    `🟢 آنلاین هم‌اکنون: ${b(`${toFa(onlineCount)} کاربر یکتا`)}`,
    '',
    `• نشست‌ها: ${b(toFa(stats.total_sessions))}${prevSessionsDelta}`,
    `• بازدید صفحات: ${b(toFa(stats.total_pageviews))}${prevViewsDelta}`,
    `• اشخاص یکتا: ${b(toFa(stats.unique_visitors ?? stats.total_sessions))} (بازگشتی: ${toFa(stats.returning_rate_pct ?? 0)}٪)`,
    `• نرخ پرش: ${toFa(stats.bounce_rate_pct ?? 0)}٪  |  ماندگاری: ${b(formatDurationFa(stats.avg_duration_sec || 0))}`,
    `• رویدادهای تعاملی: ${toFa(stats.total_events || 0)}`
  ]

  if (normRange !== 'all' && allStats.total_sessions > stats.total_sessions) {
    lines.push(`• کل تاریخچه: ${toFa(allStats.total_sessions)} نشست / ${toFa(allStats.total_pageviews)} بازدید`)
  }

  const funnel = stats.conversion_funnel || []
  if (funnel.length >= 4) {
    const conv = funnel[3]
    lines.push(`• تبدیل نهایی: ${b(toFa(conv.count))} نشست (${toFa(conv.percentage)}٪)`)
  }

  const wv = stats.web_vitals
  if (wv && (wv.avg_lcp_ms != null || wv.avg_inp_ms != null)) {
    const parts = [
      wv.avg_lcp_ms != null ? `LCP ${toFa(wv.avg_lcp_ms)}ms` : '',
      wv.avg_inp_ms != null ? `INP ${toFa(wv.avg_inp_ms)}ms` : '',
      wv.avg_cls != null ? `CLS ${toFa(wv.avg_cls)}` : ''
    ].filter(Boolean).join(' · ')
    if (parts) lines.push(`⚡ سرعت واقعی: ${code(parts)}`)
  }

  if ((stats.error_diagnostics?.length || 0) > 0) {
    lines.push(`⚠️ خطاهای فنی: ${b(`${toFa(stats.error_diagnostics!.length)} مورد`)}`)
  }

  if (topPages.length > 0) {
    lines.push('', `🔥 ${b('صفحات پربازدید:')}`)
    for (const p of topPages) {
      lines.push(`  ▸ ${code(p.url || '/')} — ${toFa(p.views || 0)} بازدید`)
    }
  }

  if (topSources.length > 0) {
    lines.push('', `🌐 ${b('کانال‌های ورودی:')}`)
    for (const s of topSources) {
      lines.push(`  ▸ ${escHtml(s.label)}: ${toFa(s.count)} (${toFa(s.percentage)}٪)`)
    }
  }

  if (topDevices.length > 0) {
    lines.push('', `📱 ${b('دستگاه‌ها:')}`)
    for (const d of topDevices) {
      lines.push(`  ▸ ${escHtml(d.device)}: ${toFa(d.count)} (${toFa(d.percentage)}٪)`)
    }
  }

  const replyMarkup = {
    inline_keyboard: [
      ...buildRangeKeyboardRows((r) => `cmd:stats:${r}`, normRange, 'stats'),
      [
        { text: '🔄 بروزرسانی', callback_data: `cmd:stats:${normRange}` },
        { text: '🏠 منوی اصلی', callback_data: 'cmd:help' }
      ]
    ]
  }

  return { text: rtlDoc(lines), replyMarkup }
}

export async function buildLiveReport(minutes = 15) {
  await ensureTelemetryHydrated(true)
  const safeMin = Math.max(5, Math.min(180, Math.round(minutes || 15)))
  const live = getLiveRealTimeStats(safeMin, true)
  const onlineCount = getUniqueOnlineCount(live)

  const lines = [
    `🟢 ${b(`وضعیت زنده سایت چاپ نجم (${toFa(safeMin)} دقیقه اخیر)`)}`,
    HR,
    `• کاربران یکتای آنلاین: ${b(`${toFa(onlineCount)} نفر`)}`,
    `• صفحات فعال: ${b(toFa(live.active_pages?.length || 0))}`
  ]

  if (live.active_sessions && live.active_sessions.length > 0) {
    const visitors = getUniqueUsersList({ timeRange: '24h', excludeAdmin: true, limit: 100 })
    const visitorByActor = new Map(visitors.map((v) => [v.visitor_id || v.fingerprint || v.ip_hash, v]))

    lines.push('', `👤 ${b('بازدیدکنندگان فعال:')}`)
    const seen = new Set<string>()
    for (const s of live.active_sessions) {
      const k = s.visitor_id || s.fingerprint || s.ip_hash || s.session_id
      if (seen.has(k)) continue
      seen.add(k)
      const v = visitorByActor.get(k)
      const dev = s.device?.name || (s.device_type === 'mobile' ? 'موبایل' : 'دسکتاپ')
      const curPage = s.pages?.[s.pages.length - 1] || '/'
      const cmdHint = v?.short_id ? `  ·  ${ltr(`/u_${v.short_id}`)}` : ''
      const journey = formatJourneyCompact(s.pages)
      lines.push(`  ▸ ${b(v?.alias || dev)} (${escHtml(s.region || 'ایران')})${cmdHint}`)
      lines.push(`    📍 اکنون: ${code(curPage)} (${formatTimeAgoFa(s.last_seen)})`)
      if (journey && (s.pages?.length || 0) > 1) lines.push(`    ${escHtml(journey)}`)
      if (seen.size >= 8) break
    }
  }

  if (live.active_pages && live.active_pages.length > 0) {
    lines.push('', `👁 ${b('صفحات در حال مشاهده:')}`)
    for (const p of live.active_pages.slice(0, 5)) {
      lines.push(`  ▸ ${code(p.url || '/')} — ${toFa(p.count ?? 1)} بازدید فعال`)
    }
  } else {
    lines.push('', italic(`در ${toFa(safeMin)} دقیقه اخیر بازدیدکننده‌ای در سایت نبوده است.`))
  }

  const replyMarkup = {
    inline_keyboard: [
      [
        { text: safeMin === 15 ? '• ۱۵ دقیقه •' : '۱۵ دقیقه', callback_data: 'cmd:live:15' },
        { text: safeMin === 60 ? '• ۱ ساعت •' : '۱ ساعت', callback_data: 'cmd:live:60' }
      ],
      [
        { text: '🔄 بروزرسانی زنده', callback_data: `cmd:live:${safeMin}` },
        { text: '👥 اشخاص آنلاین', callback_data: 'cmd:users:online:24h:0' }
      ],
      [{ text: '🏠 منوی اصلی', callback_data: 'cmd:help' }]
    ]
  }

  return { text: rtlDoc(lines), replyMarkup }
}

function vitalRating(metric: 'LCP' | 'INP' | 'CLS' | 'TTFB', val: number): string {
  if (metric === 'LCP') return val <= 2500 ? '🟢 خوب' : val <= 4000 ? '🟡 متوسط' : '🔴 ضعیف'
  if (metric === 'INP') return val <= 200 ? '🟢 خوب' : val <= 500 ? '🟡 متوسط' : '🔴 ضعیف'
  if (metric === 'CLS') return val <= 0.1 ? '🟢 خوب' : val <= 0.25 ? '🟡 متوسط' : '🔴 ضعیف'
  return val <= 800 ? '🟢 خوب' : val <= 1800 ? '🟡 متوسط' : '🔴 ضعیف'
}

export async function buildFunnelReport(range: TimeRange = 'all') {
  await ensureTelemetryHydrated(true)
  const normRange = parseTimeRangeInput(range, 'all')
  const stats = getTrafficStatsOverview({ timeRange: normRange, excludeAdmin: true })
  const funnel = stats.conversion_funnel || []
  const wv = stats.web_vitals
  const errs = stats.error_diagnostics || []

  const rangeLabel = formatRangeLabel(normRange)
  const lines = [
    `🎯 ${b(`قیف تبدیل، بازگشت و سرعت (${rangeLabel})`)}`,
    HR,
    `👥 اشخاص یکتا: ${b(`${toFa(stats.unique_visitors ?? stats.total_sessions)} نفر`)}`,
    `🔁 کاربران بازگشتی: ${b(`${toFa(stats.returning_visitors ?? 0)} نفر`)} (${toFa(stats.returning_rate_pct ?? 0)}٪)`,
    `⏱ میانگین ماندگاری: ${b(formatDurationFa(stats.avg_duration_sec || 0))}  |  نرخ پرش: ${toFa(stats.bounce_rate_pct ?? 0)}٪`,
    '',
    `📊 ${b('مراحل قیف تبدیل:')}`
  ]

  funnel.forEach((stage: any, idx: number) => {
    const prev = idx > 0 ? funnel[idx - 1] : null
    const stepRate = prev && prev.count > 0 ? Math.round((stage.count / prev.count) * 100) : null
    const stepInfo = stepRate !== null ? ` · حفظ از مرحله قبل: ${toFa(stepRate)}٪` : ''
    lines.push(`${toFa(idx + 1)}. ${b(stage.label)}`)
    lines.push(`   ${code(makeBar(stage.percentage))} ${b(toFa(stage.count))} (${toFa(stage.percentage)}٪)${stepInfo}`)
  })

  lines.push('', `⚡ ${b('Core Web Vitals (تجربه کاربران واقعی):')}`)
  lines.push(`• LCP: ${wv?.avg_lcp_ms != null ? `${code(`${toFa(wv.avg_lcp_ms)} ms`)} (${vitalRating('LCP', wv.avg_lcp_ms)})` : 'در حال جمع‌آوری'}`)
  lines.push(`• INP: ${wv?.avg_inp_ms != null ? `${code(`${toFa(wv.avg_inp_ms)} ms`)} (${vitalRating('INP', wv.avg_inp_ms)})` : 'در حال جمع‌آوری'}`)
  lines.push(`• CLS: ${wv?.avg_cls != null ? `${code(toFa(wv.avg_cls))} (${vitalRating('CLS', wv.avg_cls)})` : 'در حال جمع‌آوری'}`)
  lines.push(`• TTFB: ${wv?.avg_ttfb_ms != null ? `${code(`${toFa(wv.avg_ttfb_ms)} ms`)} (${vitalRating('TTFB', wv.avg_ttfb_ms)})` : 'در حال جمع‌آوری'}`)

  if (errs.length > 0) {
    lines.push('', `⚠️ ${b(`خطاهای رصدشده (${toFa(errs.length)} مورد):`)}`)
    errs.slice(0, 3).forEach((e: any) => {
      lines.push(`  ▸ ${code(e.url)} (${toFa(e.count)}×): ${escHtml(String(e.message || '').slice(0, 60))}`)
    })
  } else {
    lines.push('', '✅ خطای فنی یا مشکل چیدمان موبایل ثبت نشده است.')
  }

  const replyMarkup = {
    inline_keyboard: [
      ...buildRangeKeyboardRows((r) => `cmd:funnel:${r}`, normRange, 'funnel'),
      [
        { text: '🔄 بروزرسانی', callback_data: `cmd:funnel:${normRange}` },
        { text: '🏠 منوی اصلی', callback_data: 'cmd:help' }
      ]
    ]
  }

  return { text: rtlDoc(lines), replyMarkup }
}

export async function buildPagesReport(
  range: TimeRange = 'all',
  filter: PagesFilter = 'all',
  page = 0
) {
  await ensureTelemetryHydrated(true)
  const normRange = parseTimeRangeInput(range, 'all')
  const stats = getTrafficStatsOverview({ timeRange: normRange, excludeAdmin: true })
  const visitors = getUniqueUsersList({ timeRange: normRange, excludeAdmin: true, limit: 400 })

  const pageExtra = new Map<string, { uniqueCount: number; scrollSum: number; scrollCount: number; convCount: number }>()
  for (const v of visitors) {
    const hasConv = (v.conversions?.length || 0) > 0
    for (const p of v.pages || []) {
      const clean = (p.url || '/').split('?')[0] || '/'
      let cur = pageExtra.get(clean)
      if (!cur) {
        cur = { uniqueCount: 0, scrollSum: 0, scrollCount: 0, convCount: 0 }
        pageExtra.set(clean, cur)
      }
      cur.uniqueCount += 1
      if (p.max_scroll_pct > 0) {
        cur.scrollSum += p.max_scroll_pct
        cur.scrollCount += 1
      }
      if (hasConv) cur.convCount += 1
    }
  }

  let items = [...(stats.page_interactions || [])].sort((a: any, b: any) => (b.views || 0) - (a.views || 0))

  items = items.filter((p: any) => {
    const u = String(p.url || '/').toLowerCase()
    if (filter === 'products') return u.includes('/products')
    if (filter === 'services') return u.includes('/services') || u.includes('/facilities')
    if (filter === 'fa') return !u.startsWith('/en') && !u.startsWith('/ar')
    if (filter === 'intl') return u.startsWith('/en') || u.startsWith('/ar')
    return true
  })

  const perPage = 6
  const totalPages = Math.max(1, Math.ceil(items.length / perPage))
  const safePage = Math.max(0, Math.min(page, totalPages - 1))
  const slice = items.slice(safePage * perPage, safePage * perPage + perPage)

  const rangeLabel = formatRangeLabel(normRange)
  const filterLabels: Record<PagesFilter, string> = {
    all: 'همه صفحات',
    products: 'محصولات',
    services: 'خدمات و تجهیزات',
    fa: 'نسخه فارسی',
    intl: 'انگلیسی و عربی'
  }

  const lines = [
    `🔥 ${b(`صفحات پربازدید (${rangeLabel} · ${filterLabels[filter]})`)}`,
    `صفحه ${toFa(safePage + 1)} از ${toFa(totalPages)} · مجموع ${toFa(items.length)} مسیر`,
    HR
  ]

  if (slice.length === 0) {
    lines.push('', italic('در این بازه و فیلتر صفحه‌ای ثبت نشده است.'))
  } else {
    slice.forEach((p: any, idx: number) => {
      const num = safePage * perPage + idx + 1
      const clean = (p.url || '/').split('?')[0] || '/'
      const ex = pageExtra.get(clean)
      const uniq = ex?.uniqueCount ? ` · 👤 ${toFa(ex.uniqueCount)} یکتا` : ''
      const dwell = p.dwell_sec ? ` · ⏱ ${formatDurationFa(p.dwell_sec)}` : ''
      const avgScroll = ex && ex.scrollCount > 0 ? ` · 📜 ${toFa(Math.round(ex.scrollSum / ex.scrollCount))}٪` : ''
      const taps = p.taps ? ` · 👆 ${toFa(p.taps)}` : ''
      const conv = ex && ex.convCount > 0 ? ` · ✅ ${toFa(ex.convCount)}` : ''
      lines.push(`${toFa(num)}. ${code(p.url || '/')}`)
      lines.push(`   👁 ${b(toFa(p.views || 0))} بازدید${uniq}${dwell}${avgScroll}${taps}${conv}`)
    })
  }

  const buttons: any[][] = [
    [
      { text: normRange === '1h' ? '• ۱س •' : '۱س', callback_data: `cmd:pages:1h:${filter}:0` },
      { text: normRange === '6h' ? '• ۶س •' : '۶س', callback_data: `cmd:pages:6h:${filter}:0` },
      { text: normRange === '24h' ? '• ۲۴س •' : '۲۴س', callback_data: `cmd:pages:24h:${filter}:0` },
      { text: normRange === '7d' ? '• ۷ر •' : '۷ر', callback_data: `cmd:pages:7d:${filter}:0` },
      { text: normRange === 'all' ? '• کل •' : 'کل', callback_data: `cmd:pages:all:${filter}:0` }
    ],
    [
      { text: filter === 'all' ? '• همه' : 'همه', callback_data: `cmd:pages:${normRange}:all:0` },
      { text: filter === 'products' ? '• محصولات' : 'محصولات', callback_data: `cmd:pages:${normRange}:products:0` },
      { text: filter === 'services' ? '• خدمات' : 'خدمات', callback_data: `cmd:pages:${normRange}:services:0` },
      { text: filter === 'fa' ? '• فارسی' : 'فارسی', callback_data: `cmd:pages:${normRange}:fa:0` },
      { text: filter === 'intl' ? '• EN/AR' : 'EN/AR', callback_data: `cmd:pages:${normRange}:intl:0` }
    ]
  ]

  const navRow: any[] = []
  if (safePage > 0) navRow.push({ text: '⬅️ قبلی', callback_data: `cmd:pages:${normRange}:${filter}:${safePage - 1}` })
  if (safePage + 1 < totalPages) navRow.push({ text: 'بعدی ➡️', callback_data: `cmd:pages:${normRange}:${filter}:${safePage + 1}` })
  if (navRow.length > 0) buttons.push(navRow)

  buttons.push([
    { text: '🔄 بروزرسانی', callback_data: `cmd:pages:${normRange}:${filter}:${safePage}` },
    { text: '🏠 منوی اصلی', callback_data: 'cmd:help' }
  ])

  return { text: rtlDoc(lines), replyMarkup: { inline_keyboard: buttons } }
}

export async function buildUsersListReport(
  mode: UsersMode = 'real',
  range: TimeRange = 'all',
  page = 0
) {
  await ensureTelemetryHydrated(true)

  const normRange = parseTimeRangeInput(range, 'all')
  const isSelf = mode === 'self'
  let visitors = getUniqueUsersList({
    timeRange: normRange,
    excludeAdmin: !isSelf,
    includeExcluded: isSelf,
    onlyAdmin: isSelf,
    limit: 150
  })

  if (mode === 'online') visitors = visitors.filter((v) => v.is_online)
  if (mode === 'converted') visitors = visitors.filter((v) => (v.conversions?.length || 0) > 0)

  const perPage = 5
  const totalPages = Math.max(1, Math.ceil(visitors.length / perPage))
  const safePage = Math.max(0, Math.min(page, totalPages - 1))
  const slice = visitors.slice(safePage * perPage, safePage * perPage + perPage)

  const modeTitle: Record<UsersMode, string> = {
    real: '👥 بازدیدکنندگان واقعی',
    online: '🟢 کاربران آنلاین',
    converted: '✅ کاربران تبدیل‌شده',
    self: '🏠 آمار دستگاه‌های خودمون (ادمین)'
  }
  const rangeLabel = formatRangeLabel(normRange)

  const lines = [
    b(`${modeTitle[mode]} (${rangeLabel})`),
    `صفحه ${toFa(safePage + 1)} از ${toFa(totalPages)} · مجموع ${b(`${toFa(visitors.length)} نفر`)}`,
    HR
  ]

  if (isSelf) {
    const selfStats = getTrafficStatsOverview({
      timeRange: normRange,
      excludeAdmin: false,
      includeExcluded: true,
      onlyAdmin: true
    })
    lines.push(
      `📊 ${b('جمع ترافیک خودمون (جدا از آمار مشتریان):')}`,
      `   • نشست‌ها: ${toFa(selfStats.total_sessions)} · بازدید: ${toFa(selfStats.total_pageviews)} · ماندگاری: ${formatDurationFa(selfStats.avg_duration_sec || 0)}`,
      ''
    )
  } else {
    const selfList = getUniqueUsersList({
      timeRange: normRange,
      excludeAdmin: false,
      includeExcluded: true,
      onlyAdmin: true,
      limit: 50
    })
    if (selfList.length > 0) {
      lines.push(`🛡 ${toFa(selfList.length)} دستگاه خودمون از این آمار جدا شده (مشاهده: ${ltr('/self')})`)
    }
  }

  if (slice.length === 0) {
    lines.push('', italic(isSelf ? 'هنوز دستگاهی به عنوان خودمون علامت‌گذاری نشده است.' : 'در این فیلتر و بازه کاربری ثبت نشده است.'))
  } else {
    slice.forEach((v, idx) => {
      const num = safePage * perPage + idx + 1
      const name = v.alias || `کاربر ${ltr(v.short_id)}`
      const badge = v.is_online ? '🟢 ' : v.conversions?.length ? '✅ ' : v.session_count > 1 ? '🔁 ' : ''
      const src = SOURCE_FA[v.source_type] || 'مستقیم'
      const devName = v.device?.name || 'دستگاه'
      const loc = v.region || 'ایران'
      const journey = formatJourneyCompact(v.pages)

      lines.push('')
      lines.push(`${toFa(num)}. ${badge}${b(name)}  ·  ${ltr(`/u_${v.short_id}`)}`)
      lines.push(`   📱 ${escHtml(devName)} · 🌐 ${escHtml(src)} · 📍 ${escHtml(loc)}`)
      lines.push(
        `   👁 ${toFa(v.total_pageviews)} صفحه · ⏱ ${formatDurationFa(v.total_dwell_sec)} · 📜 ${toFa(v.max_scroll_pct)}٪ · 🕒 ${formatTimeAgoFa(v.last_seen)}`
      )
      if (journey) lines.push(`   ${escHtml(journey)}`)
    })
  }

  const buttons: any[][] = [
    [
      { text: mode === 'real' ? '• واقعی‌ها' : '👥 واقعی‌ها', callback_data: `cmd:users:real:${normRange}:0` },
      { text: mode === 'online' ? '• آنلاین' : '🟢 آنلاین', callback_data: `cmd:users:online:${normRange}:0` },
      { text: mode === 'converted' ? '• تبدیل‌ها' : '✅ تبدیل‌ها', callback_data: `cmd:users:converted:${normRange}:0` },
      { text: mode === 'self' ? '• خودمون' : '🏠 خودمون', callback_data: `cmd:users:self:${normRange}:0` }
    ],
    [
      { text: normRange === '1h' ? '• ۱س •' : '۱س', callback_data: `cmd:users:${mode}:1h:0` },
      { text: normRange === '6h' ? '• ۶س •' : '۶س', callback_data: `cmd:users:${mode}:6h:0` },
      { text: normRange === '24h' ? '• ۲۴س •' : '۲۴س', callback_data: `cmd:users:${mode}:24h:0` },
      { text: normRange === '7d' ? '• ۷ر •' : '۷ر', callback_data: `cmd:users:${mode}:7d:0` },
      { text: normRange === 'all' ? '• کل •' : 'کل', callback_data: `cmd:users:${mode}:all:0` }
    ]
  ]

  const navRow: any[] = []
  if (safePage > 0) navRow.push({ text: '⬅️ قبلی', callback_data: `cmd:users:${mode}:${normRange}:${safePage - 1}` })
  if (safePage + 1 < totalPages) navRow.push({ text: 'بعدی ➡️', callback_data: `cmd:users:${mode}:${normRange}:${safePage + 1}` })
  if (navRow.length > 0) buttons.push(navRow)

  buttons.push([
    { text: '🔄 بروزرسانی', callback_data: `cmd:users:${mode}:${normRange}:${safePage}` },
    { text: '🏠 منوی اصلی', callback_data: 'cmd:help' }
  ])

  return { text: rtlDoc(lines), replyMarkup: { inline_keyboard: buttons } }
}

export async function buildUserDossierReport(shortId: string) {
  await ensureTelemetryHydrated(true)
  const detail = getUniqueUserDetail(shortId, { timeRange: 'all', excludeAdmin: false, includeExcluded: true })
  if (!detail) {
    return {
      text: `❌ پروفایل کاربر ${ltr(shortId)} یافت نشد.`,
      replyMarkup: MAIN_MENU_KEYBOARD
    }
  }

  const excludedList = getExcludedFingerprints()
  const ownerReg = await getOwnerRegistry(false)
  const isExcl =
    Boolean(detail.fingerprint && (excludedList.includes(detail.fingerprint) || ownerReg.fingerprints.includes(detail.fingerprint))) ||
    Boolean(detail.visitor_id && ownerReg.visitorIds.includes(detail.visitor_id)) ||
    detail.is_excluded

  const lines = [
    `👤 ${b(`پروفایل کامل: ${detail.alias || ltr(detail.short_id)}`)}`,
    isExcl ? '🏠 وضعیت: علامت‌گذاری‌شده به عنوان دستگاه خودمون' : '👥 وضعیت: بازدیدکننده عادی',
    HR,
    detail.is_online
      ? '🟢 آنلاین هم‌اکنون'
      : `🕒 آخرین بازدید: ${formatTimeAgoFa(detail.last_seen)} (${toFa(formatTehranDateTime(detail.last_seen))})`,
    `📱 دستگاه: ${escHtml(detail.device?.name || '-')} · مرورگر: ${escHtml(detail.browser?.name || '-')}`,
    `📍 موقعیت: ${escHtml(detail.region || 'ایران')}${detail.ip ? ` · ${code(detail.ip)}` : ''}`,
    `🌐 منبع: ${escHtml(SOURCE_FA[detail.source_type] || 'مستقیم')}${detail.utm_campaign ? ` · ${code(detail.utm_campaign)}` : ''}`,
    ...(detail.search_query ? [`🔎 جست‌وجو: «${escHtml(detail.search_query)}»`] : []),
    '',
    `• نشست‌ها: ${b(toFa(detail.session_count))}  |  صفحات: ${b(toFa(detail.total_pageviews))}`,
    `• کل ماندگاری: ${b(formatDurationFa(detail.total_dwell_sec))}  |  اسکرول: ${b(`${toFa(detail.max_scroll_pct)}٪`)}`,
    `• کلیک‌ها: ${toFa(detail.total_taps)}${detail.conversions?.length ? `  |  ✅ تبدیل: ${b(detail.conversions.join('، '))}` : ''}`
  ]

  const journey = formatJourneyCompact(detail.pages)
  if (journey) lines.push('', `🧭 ${b('مسیر کلی:')} ${escHtml(journey)}`)

  if (detail.pages?.length) {
    lines.push('', `📄 ${b('جزئیات صفحات دیده‌شده:')}`)
    detail.pages.slice(0, 6).forEach((p) => {
      lines.push(`  ▸ ${code(p.url)} — ${toFa(p.views)}× · ${formatDurationFa(p.dwell_sec)} · ${toFa(p.max_scroll_pct)}٪ اسکرول`)
    })
  }

  if (detail.timeline?.length) {
    lines.push('', `🕒 ${b('آخرین تعاملات:')}`)
    detail.timeline.slice(-5).reverse().forEach((ev) => {
      lines.push(`  ▸ ${escHtml(ev.event_name)} در ${code(ev.url)} (${formatTimeAgoFa(ev.timestamp)})`)
    })
  }

  const buttons: any[][] = []
  if (detail.fingerprint || detail.visitor_id) {
    buttons.push([
      {
        text: isExcl ? '✅ بازگرداندن به آمار واقعی' : '🏠 علامت‌گذاری به عنوان خودمون',
        callback_data: `cmd:excl:${detail.short_id}`
      }
    ])
  }
  buttons.push([
    { text: '🔄 بروزرسانی', callback_data: `cmd:user:${detail.short_id}` },
    { text: '👥 لیست اشخاص', callback_data: 'cmd:users:real:all:0' }
  ])
  buttons.push([
    { text: '🏠 آمار خودمون', callback_data: 'cmd:users:self:all:0' },
    { text: '🏠 منوی اصلی', callback_data: 'cmd:help' }
  ])

  return { text: rtlDoc(lines), replyMarkup: { inline_keyboard: buttons } }
}

export async function buildLeadsReport(page = 0, filter: LeadsFilter = 'priority') {
  const leads = await getAllLeads().catch(() => [])
  const activeLeads = leads.filter((l: any) => !l.archived)
  const newCount = activeLeads.filter((l: any) => l.status === 'new').length
  const noAnsCount = activeLeads.filter((l: any) => l.status === 'called_no_answer').length
  const contactedCount = activeLeads.filter((l: any) => l.status === 'contacted').length
  const completedCount = activeLeads.filter((l: any) => l.status === 'completed').length

  let filtered = activeLeads
  if (filter === 'priority') {
    filtered = activeLeads.filter((l: any) => l.status === 'new' || l.status === 'called_no_answer')
  } else if (filter === 'contacted') {
    filtered = activeLeads.filter((l: any) => l.status === 'contacted')
  } else if (filter === 'completed') {
    filtered = activeLeads.filter((l: any) => l.status === 'completed')
  }

  const perPage = 4
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage))
  const safePage = Math.max(0, Math.min(page, totalPages - 1))
  const slice = filtered.slice(safePage * perPage, safePage * perPage + perPage)

  const filterNames: Record<LeadsFilter, string> = {
    priority: 'نیازمند پیگیری (جدید و بی‌پاسخ)',
    all: 'همه استعلام‌های فعال',
    contacted: 'در حال پیگیری',
    completed: 'تکمیل / پیش‌فاکتور'
  }

  const lines = [
    `📥 ${b('گزارش استعلام‌ها و لیدهای CRM')}`,
    HR,
    `• کل فعال: ${b(toFa(activeLeads.length))}  (🆕 جدید: ${toFa(newCount)} · 📵 بی‌پاسخ: ${toFa(noAnsCount)})`,
    `• 📞 در پیگیری: ${toFa(contactedCount)}  |  ✅ تکمیل: ${toFa(completedCount)}`,
    `📋 ${b(filterNames[filter])} — صفحه ${toFa(safePage + 1)} از ${toFa(totalPages)}`
  ]

  if (slice.length === 0) {
    lines.push('', italic('در این دسته استعلامی وجود ندارد.'))
  } else {
    slice.forEach((l: any, i: number) => {
      const num = safePage * perPage + i + 1
      const st = LEAD_STATUS_SHORT[l.status] || l.status || 'جدید'
      const rawCat = l.category || l.productContext || ''
      const prod = CATEGORY_FA[rawCat] || rawCat || 'مشاوره بسته‌بندی'
      const ts = l.timestamp || l.createdAt
      const ago = ts ? formatTimeAgoFa(ts) : ''
      const exact = ts ? formatTehranDateTime(ts) : (l.created ? `${l.created}${l.createdTime ? ` · ${l.createdTime}` : ''}` : '')
      const whenLine = [ago, exact ? `(${toFa(exact)})` : ''].filter(Boolean).join(' ')

      lines.push(`\n${toFa(num)}. ${b(l.name || 'مشتری')}${l.company ? ` (${escHtml(l.company)})` : ''} · ${escHtml(st)}`)
      if (whenLine) lines.push(`   🕒 ثبت: ${whenLine}`)
      lines.push(`   📞 ${code(l.phone || '---')}`)
      lines.push(`   📦 ${escHtml(prod)}  |  🔢 ${toFa(l.quantity || '-')}`)
      if (l.timeSlot) lines.push(`   ⏰ ${toFa(l.timeSlot)}${l.mockupRequested ? '  |  🎨 ماکت درخواستی' : ''}`)
      if (l.description) {
        const desc = String(l.description).trim()
        lines.push(`   📝 ${italic(desc.length > 70 ? `${desc.slice(0, 70)}…` : desc)}`)
      }
      if (l.id) lines.push(`   🔍 جزئیات و اقدام: ${ltr(`/l_${leadCmdToken(String(l.id))}`)}`)
    })
  }

  const buttons: any[][] = [
    [
      { text: filter === 'priority' ? '• پیگیری فوری' : '🆕 پیگیری فوری', callback_data: 'cmd:leads:0:priority' },
      { text: filter === 'all' ? '• همه' : '📋 همه', callback_data: 'cmd:leads:0:all' },
      { text: filter === 'contacted' ? '• در پیگیری' : '📞 در پیگیری', callback_data: 'cmd:leads:0:contacted' },
      { text: filter === 'completed' ? '• تکمیل' : '✅ تکمیل', callback_data: 'cmd:leads:0:completed' }
    ]
  ]

  const navRow: any[] = []
  if (safePage > 0) navRow.push({ text: '⬅️ قبلی', callback_data: `cmd:leads:${safePage - 1}:${filter}` })
  if (safePage + 1 < totalPages) navRow.push({ text: 'بعدی ➡️', callback_data: `cmd:leads:${safePage + 1}:${filter}` })
  if (navRow.length > 0) buttons.push(navRow)

  buttons.push([
    { text: '🔄 بروزرسانی', callback_data: `cmd:leads:${safePage}:${filter}` },
    { text: '🏠 منوی اصلی', callback_data: 'cmd:help' }
  ])

  return { text: rtlDoc(lines), replyMarkup: { inline_keyboard: buttons } }
}

export async function buildLeadDossierReport(tokenOrId: string) {
  const leads = await getAllLeads().catch(() => [])
  const l = findLeadByToken(leads, tokenOrId)
  if (!l) {
    return {
      text: rtlDoc([`❌ استعلام مورد نظر یافت نشد.`]),
      replyMarkup: MAIN_MENU_KEYBOARD
    }
  }

  const st = LEAD_STATUS_FA[l.status] || l.status || 'جدید'
  const rawCat = l.category || l.productContext || ''
  const prod = CATEGORY_FA[rawCat] || rawCat || 'مشاوره بسته‌بندی'
  const ts = l.timestamp || l.createdAt
  const ago = ts ? formatTimeAgoFa(ts) : ''
  const exact = ts ? formatTehranDateTime(ts) : (l.created ? `${l.created}${l.createdTime ? ` · ${l.createdTime}` : ''}` : '')

  const lines = [
    `📋 ${b(`پرونده استعلام: ${l.name || 'مشتری'}${l.company ? ` (${l.company})` : ''}`)}`,
    `وضعیت فعلی: ${b(st)}`,
    HR,
    `🕒 زمان ثبت: ${[ago, exact ? `(${toFa(exact)})` : ''].filter(Boolean).join(' ') || 'نامشخص'}`,
    `📞 شماره تماس: ${code(l.phone || '---')}`,
    `📦 محصول: ${b(prod)}`,
    `🔢 تیراژ: ${code(toFa(l.quantity || 'نامشخص'))}`,
    ...(l.assignedToName ? [`👤 مسئول پیگیری: ${b(l.assignedToName)}`] : []),
    ...(l.timeSlot ? [`⏰ زمان مناسب تماس: ${toFa(l.timeSlot)}`] : []),
    ...(l.mockupRequested ? [`🎨 درخواست ماکت: ${b('بله')}`] : []),
    ...(l.sourcePage ? [`🌐 صفحه ثبت: ${code(l.sourcePage)}`] : []),
    ...(l.referer && l.referer !== 'ورود مستقیم' ? [`🔗 منبع ورود: ${escHtml(l.referer)}`] : []),
    ...(l.journey ? [`🧭 مسیر در سایت: ${code(l.journey)}`] : []),
    ...(l.description ? ['', `📝 ${b('توضیحات مشتری:')}`, quote(l.description)] : []),
    ...(l.notes ? ['', `🗒 ${b('یادداشت CRM:')}`, quote(l.notes)] : []),
    '',
    `📞 تماس‌های ثبت‌شده: ${b(toFa(l.callAttempts || 0))}  |  💬 پیامک: ${b(toFa(l.smsSentCount || 0))}`
  ]

  if (Array.isArray(l.callHistory) && l.callHistory.length > 0) {
    lines.push(`🕒 ${b('آخرین پیگیری‌ها:')}`)
    l.callHistory.slice(-3).reverse().forEach((h: any) => {
      const hSt = LEAD_STATUS_SHORT[h.status] || h.status || 'تماس'
      lines.push(`  ▸ ${escHtml(hSt)} (${formatTimeAgoFa(h.time || h.at)})`)
    })
  }

  const replyMarkup = {
    inline_keyboard: [
      [
        { text: '📞 تماس گرفتم', callback_data: `lead:${l.id}:contacted` },
        { text: '📵 پاسخ نداد', callback_data: `lead:${l.id}:called_no_answer` }
      ],
      [
        { text: '✅ تکمیل / پیش‌فاکتور', callback_data: `lead:${l.id}:completed` },
        { text: '❌ انصراف', callback_data: `lead:${l.id}:cancelled` }
      ],
      [
        { text: '🔙 بازگشت به استعلام‌ها', callback_data: 'cmd:leads:0:priority' },
        { text: '🏠 منوی اصلی', callback_data: 'cmd:help' }
      ]
    ]
  }

  return { text: rtlDoc(lines), replyMarkup }
}
