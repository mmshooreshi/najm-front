// server/utils/telemetryReportDeep.ts
// Deep behavioral & AI-ready analytics dimensions (100% aggregated, PII-free)
import type { SessionSummary, TelemetryEventRecord } from './telemetryDb'

const TEHRAN_OFFSET_MS = 210 * 60 * 1000 // UTC+03:30

function toTehranDateParts(iso: string) {
  const ms = new Date(iso).getTime()
  const shifted = new Date((Number.isNaN(ms) ? Date.now() : ms) + TEHRAN_OFFSET_MS)
  const y = shifted.getUTCFullYear()
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0')
  const d = String(shifted.getUTCDate()).padStart(2, '0')
  const hour = shifted.getUTCHours()
  let jalali = `${y}-${m}-${d}`
  try {
    jalali = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      timeZone: 'Asia/Tehran',
      month: 'short',
      day: 'numeric'
    }).format(new Date(Number.isNaN(ms) ? Date.now() : ms))
  } catch {}
  return { date: `${y}-${m}-${d}`, jalali, hour }
}

function cleanPath(raw?: string | null): string {
  const s = String(raw || '/').split('?')[0].split('#')[0].trim() || '/'
  return s.length > 1 && s.endsWith('/') ? s.slice(0, -1) : s
}

function detectLang(path: string): 'fa' | 'en' | 'ar' {
  if (path === '/en' || path.startsWith('/en/')) return 'en'
  if (path === '/ar' || path.startsWith('/ar/')) return 'ar'
  return 'fa'
}

export function buildDeepBehaviorInsights(params: {
  sessions: SessionSummary[]
  allEvents: TelemetryEventRecord[]
  anyConversionSessions: Set<string>
  phoneOrInquirySessions: Set<string>
  slowestPages: Array<{ url: string; ttfb_median_ms: number | null; lcp_median_ms: number | null; sample_count: number }>
  overview: { unique_visitors: number; total_sessions: number; bounce_rate_pct: number; avg_duration_sec: number }
}) {
  const { sessions, allEvents, anyConversionSessions, phoneOrInquirySessions, slowestPages, overview } = params
  const totalSessions = sessions.length

  // 1. Daily trend (Tehran) & 2. Hourly distribution (0..23 Tehran)
  const dailyMap = new Map<string, { date: string; jalali: string; sessions: number; visitors: Set<string>; pageviews: number; conversions: number }>()
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, sessions: 0, conversions: 0 }))

  // 3. Language, New vs Returning, Engagement Tiers, UTM campaigns
  const langCounts = { fa: 0, en: 0, ar: 0 }
  const engagementTiers = { bounce_0_5s: 0, skim_5_30s: 0, read_30_120s: 0, deep_gt_120s: 0 }
  let returningSessions = 0
  const utmMap = new Map<string, { key: string; sessions: number; conversions: number }>()

  // 4. Navigation flows (transitions, full sequences, exits)
  const transitionMap = new Map<string, number>()
  const pathSeqMap = new Map<string, { path: string; sessions: number; conversions: number }>()
  const exitMap = new Map<string, number>()

  // 5. Funnel stages
  let funnelEngaged = 0
  let funnelProductOrService = 0
  let funnelConsultOrContact = 0

  for (const s of sessions) {
    const firstIso = s.first_seen || s.last_seen || new Date().toISOString()
    const { date, jalali, hour } = toTehranDateParts(firstIso)
    const converted = anyConversionSessions.has(s.session_id)

    const dBucket = dailyMap.get(date) || { date, jalali, sessions: 0, visitors: new Set<string>(), pageviews: 0, conversions: 0 }
    dBucket.sessions++
    dBucket.visitors.add(s.visitor_id || s.fingerprint || s.ip_hash || s.session_id)
    dBucket.pageviews += Math.max(1, s.page_count || 1)
    if (converted) dBucket.conversions++
    dailyMap.set(date, dBucket)

    if (hourly[hour]) {
      hourly[hour].sessions++
      if (converted) hourly[hour].conversions++
    }

    const entry = cleanPath(s.entry_page || s.pages?.[0] || '/')
    langCounts[detectLang(entry)]++

    const dur = Number(s.duration_sec || 0)
    if (dur <= 5) engagementTiers.bounce_0_5s++
    else if (dur <= 30) engagementTiers.skim_5_30s++
    else if (dur <= 120) engagementTiers.read_30_120s++
    else engagementTiers.deep_gt_120s++

    if (Number((s as any).attribution?.visit_number || 1) > 1) returningSessions++

    if (s.utm_source || s.utm_campaign) {
      const uKey = [s.utm_source || 'none', s.utm_medium || 'none', s.utm_campaign || 'none'].join(' / ')
      const u = utmMap.get(uKey) || { key: uKey, sessions: 0, conversions: 0 }
      u.sessions++
      if (converted) u.conversions++
      utmMap.set(uKey, u)
    }

    const trail = (s.page_trail?.length ? s.page_trail : s.pages || [entry]).map(cleanPath)
    const dedupTrail: string[] = []
    for (const step of trail) {
      if (dedupTrail[dedupTrail.length - 1] !== step) dedupTrail.push(step)
    }
    const exitPage = dedupTrail[dedupTrail.length - 1] || entry
    exitMap.set(exitPage, (exitMap.get(exitPage) || 0) + 1)

    for (let i = 0; i < dedupTrail.length - 1; i++) {
      const k = `${dedupTrail[i]} → ${dedupTrail[i + 1]}`
      transitionMap.set(k, (transitionMap.get(k) || 0) + 1)
    }
    const seqKey = dedupTrail.slice(0, 10).join(' → ')
    const seq = pathSeqMap.get(seqKey) || { path: seqKey, sessions: 0, conversions: 0 }
    seq.sessions++
    if (converted) seq.conversions++
    pathSeqMap.set(seqKey, seq)

    const maxScroll = Number(s.max_scroll_pct || 0)
    if (dur >= 15 || maxScroll >= 50 || dedupTrail.length >= 2) funnelEngaged++
    if (dedupTrail.some((p) => /\/(products|services|facilities|catalog|blog)/.test(p))) funnelProductOrService++
    if (dedupTrail.some((p) => /\/(consultation|contact)/.test(p))) funnelConsultOrContact++
  }

  // 6. Per-page engagement & 7. Top clicked elements
  const pageStats = new Map<string, {
    views: number
    sessions: Set<string>
    pvDwellByKey: Map<string, number>
    fallbackDwellBySession: Map<string, number>
    scrollMaxBySession: Map<string, number>
    convSessions: Set<string>
  }>()
  const clickMap = new Map<string, { label: string; path: string; clicks: number; sessions: Set<string> }>()

  const getPageStat = (p: string) => {
    let ps = pageStats.get(p)
    if (!ps) {
      ps = {
        views: 0,
        sessions: new Set(),
        pvDwellByKey: new Map(),
        fallbackDwellBySession: new Map(),
        scrollMaxBySession: new Map(),
        convSessions: new Set()
      }
      pageStats.set(p, ps)
    }
    return ps
  }

  // Seed pageStats from every session's visited pages so exits never exceed unique_sessions
  for (const s of sessions) {
    const trail = (s.page_trail?.length ? s.page_trail : s.pages || [s.entry_page || '/']).map(cleanPath)
    for (const p of trail) {
      const ps = getPageStat(p)
      ps.sessions.add(s.session_id)
      if (anyConversionSessions.has(s.session_id)) ps.convSessions.add(s.session_id)
    }
  }

  for (const ev of allEvents) {
    const p = cleanPath(ev.url)
    const sid = ev.session_id
    const ps = getPageStat(p)
    const props = ev.properties || {}
    ps.sessions.add(sid)
    if (anyConversionSessions.has(sid)) ps.convSessions.add(sid)

    if (ev.event_name === 'page_view') ps.views++
    if (ev.event_name === 'page_dwell') {
      const d = Number(props.dwell_sec || props.active_sec || 0)
      if (d > 0 && d <= 7200) {
        const pvKey = `${sid}:${props.pv_id || ev.timestamp}`
        ps.pvDwellByKey.set(pvKey, Math.max(ps.pvDwellByKey.get(pvKey) || 0, d))
      }
    }
    if (ev.event_name === 'scroll_dwell' || ev.event_name === 'scroll_depth' || ev.event_name === 'page_leave') {
      const d = Number(props.dwell_sec || props.duration_sec || 0)
      if (d > 0 && d < 3600) {
        ps.fallbackDwellBySession.set(sid, (ps.fallbackDwellBySession.get(sid) || 0) + d)
      }
      let bucketPct = 0
      if (Array.isArray(props.buckets) && props.buckets.length > 0) {
        for (let bi = props.buckets.length - 1; bi >= 0; bi--) {
          if (Number(props.buckets[bi]) > 0) {
            bucketPct = Math.min(100, Math.round(((bi + 1) / props.buckets.length) * 100))
            break
          }
        }
      }
      const sc = Math.max(Number(props.scroll_pct || 0), Number(props.stopped_at_pct || 0), Number(props.max_scroll_pct || 0), bucketPct)
      if (sc > 0) ps.scrollMaxBySession.set(sid, Math.max(ps.scrollMaxBySession.get(sid) || 0, Math.min(100, Math.round(sc))))
    }

    if (ev.event_name === 'tap_heat' || ev.event_name === 'click' || ev.event_name === 'cta_click') {
      const label = String(props.target_label || props.label || props.text || props.track || props.target_id || '').trim().slice(0, 64)
      if (label && label !== 'body' && label !== 'div') {
        const ck = `${p}::${label}`
        const c = clickMap.get(ck) || { label, path: p, clicks: 0, sessions: new Set() }
        c.clicks++
        c.sessions.add(sid)
        clickMap.set(ck, c)
      }
    }
  }

  const topPagesEngagement = Array.from(pageStats.entries())
    .map(([path, ps]) => {
      const sessCount = Math.max(1, ps.sessions.size)
      const scrolls = Array.from(ps.scrollMaxBySession.values())
      const avgScroll = scrolls.length ? Math.round(scrolls.reduce((a, b) => a + b, 0) / scrolls.length) : null
      const pvVals = Array.from(ps.pvDwellByKey.values())
      const fbVals = Array.from(ps.fallbackDwellBySession.values())
      const avgDwell = pvVals.length
        ? Math.round(pvVals.reduce((a, b) => a + b, 0) / pvVals.length)
        : (fbVals.length ? Math.round(fbVals.reduce((a, b) => a + b, 0) / fbVals.length) : null)
      const exits = Math.min(sessCount, exitMap.get(path) || 0)
      return {
        path,
        views: Math.max(ps.views, ps.sessions.size),
        unique_sessions: ps.sessions.size,
        avg_dwell_sec: avgDwell,
        avg_scroll_pct: avgScroll,
        exits,
        exit_rate_pct: Math.min(100, Math.round((exits / sessCount) * 1000) / 10),
        conversions_assisted: ps.convSessions.size
      }
    })
    .sort((a, b) => b.views - a.views)
    .slice(0, 50)

  const dailyTrend = Array.from(dailyMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({
      date: d.date,
      jalali: d.jalali,
      sessions: d.sessions,
      unique_visitors: d.visitors.size,
      pageviews: d.pageviews,
      conversions: d.conversions
    }))

  const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : 0)
  const funnelStages = [
    { id: 'all', label: 'کل نشست‌ها', sessions: totalSessions, pct_of_total: 100, step_retention_pct: 100 },
    { id: 'engaged', label: 'تعامل واقعی (>۱۵ث یا >۵۰٪ اسکرول)', sessions: funnelEngaged, pct_of_total: pct(funnelEngaged, totalSessions), step_retention_pct: pct(funnelEngaged, totalSessions) },
    { id: 'catalog', label: 'مشاهده محصولات، خدمات یا بلاگ', sessions: funnelProductOrService, pct_of_total: pct(funnelProductOrService, totalSessions), step_retention_pct: pct(funnelProductOrService, funnelEngaged) },
    { id: 'intent', label: 'ورود به صفحه مشاوره یا تماس', sessions: funnelConsultOrContact, pct_of_total: pct(funnelConsultOrContact, totalSessions), step_retention_pct: pct(funnelConsultOrContact, funnelProductOrService) },
    { id: 'converted', label: 'تبدیل نهایی (تماس یا ثبت استعلام)', sessions: phoneOrInquirySessions.size, pct_of_total: pct(phoneOrInquirySessions.size, totalSessions), step_retention_pct: pct(phoneOrInquirySessions.size, funnelConsultOrContact) }
  ]

  // 8. Automatic AI Diagnostic Insights
  const aiInsights: Array<{ severity: 'high' | 'medium' | 'good'; category: string; title: string; detail: string }> = []
  const peakHour = [...hourly].sort((a, b) => b.sessions - a.sessions)[0]
  if (peakHour && peakHour.sessions > 0) {
    aiInsights.push({
      severity: 'good',
      category: 'timing',
      title: `اوج ترافیک روزانه: ساعت ${peakHour.hour}:00 تا ${peakHour.hour + 1}:00 تهران`,
      detail: `${peakHour.sessions} نشست در این بازه ثبت شده است؛ بهترین زمان پاسخگویی سریع فروش و انتشار محتوا.`
    })
  }
  const slowLcp = slowestPages.find((p) => (p.lcp_median_ms || 0) > 2500)
  if (slowLcp) {
    aiInsights.push({
      severity: 'high',
      category: 'performance',
      title: `صفحه کند نیازمند بهینه‌سازی: ${slowLcp.url}`,
      detail: `میانه LCP این صفحه ${slowLcp.lcp_median_ms}ms است (بالاتر از آستانه ۲۵۰۰ms گوگل).`
    })
  }
  const highExit = topPagesEngagement.find((p) => p.unique_sessions >= 3 && p.exit_rate_pct >= 70 && p.path !== '/consultation' && p.path !== '/contact')
  if (highExit) {
    aiInsights.push({
      severity: 'medium',
      category: 'ux_leak',
      title: `نرخ خروج بالا در صفحه ${highExit.path} (${highExit.exit_rate_pct}٪)`,
      detail: `از ${highExit.unique_sessions} نشست، ${highExit.exits} نشست در همین صفحه سایت را ترک کرده‌اند؛ تقویت CTA و لینک‌سازی داخلی توصیه می‌شود.`
    })
  }
  if (funnelConsultOrContact > 0 && phoneOrInquirySessions.size === 0) {
    aiInsights.push({
      severity: 'high',
      category: 'conversion',
      title: `${funnelConsultOrContact} کاربر وارد صفحه مشاوره/تماس شدند اما تبدیلی ثبت نشد`,
      detail: 'بررسی سادگی فرم موبایل، سرعت بارگذاری صفحه مشاوره و دکمه تماس مستقیم پیشنهاد می‌شود.'
    })
  }

  return {
    daily_trend: dailyTrend,
    hourly_distribution: hourly,
    top_pages_engagement: topPagesEngagement,
    navigation_flows: {
      top_transitions: Array.from(transitionMap.entries()).map(([transition, count]) => ({ transition, count })).sort((a, b) => b.count - a.count).slice(0, 60),
      top_paths: Array.from(pathSeqMap.values()).sort((a, b) => b.sessions - a.sessions).slice(0, 100),
      top_exit_pages: Array.from(exitMap.entries()).map(([path, exits]) => ({ path, exits, share_pct: pct(exits, totalSessions) })).sort((a, b) => b.exits - a.exits).slice(0, 30)
    },
    funnel_stages: funnelStages,
    top_clicked_elements: Array.from(clickMap.values()).map((c) => ({ label: c.label, path: c.path, clicks: c.clicks, unique_sessions: c.sessions.size })).sort((a, b) => b.clicks - a.clicks).slice(0, 40),
    cohort_and_quality: {
      new_vs_returning: {
        new_sessions: Math.max(0, totalSessions - returningSessions),
        returning_sessions: returningSessions,
        returning_pct: pct(returningSessions, totalSessions)
      },
      languages: {
        fa: { sessions: langCounts.fa, pct: pct(langCounts.fa, totalSessions) },
        en: { sessions: langCounts.en, pct: pct(langCounts.en, totalSessions) },
        ar: { sessions: langCounts.ar, pct: pct(langCounts.ar, totalSessions) }
      },
      engagement_tiers: engagementTiers,
      utm_campaigns: Array.from(utmMap.values()).sort((a, b) => b.sessions - a.sessions).slice(0, 10)
    },
    ai_insights: aiInsights
  }
}

export function reportToAiMarkdown(report: any): string {
  const m = report.meta || {}
  const ov = report.overview || {}
  const cv = report.conversions || {}
  const wv = report.performance_web_vitals || {}
  const db = report.deep_behavior || {}

  const lines: string[] = [
    `# Najm Printing (chapenajm.com) — AI-Ready Deep Analytics Dossier`,
    `- **Period (Tehran)**: ${m.range?.since_tehran} → ${m.range?.until_tehran} (${m.range?.is_complete ? 'CLOSED/COMPLETE' : 'IN PROGRESS'})`,
    `- **Privacy**: PII-free (${m.pii_free}), Bots excluded (${m.bots_excluded}), Admin excluded (${m.admin_excluded})`,
    '',
    '## 1. Executive KPIs',
    `| Metric | Value | Period Delta |`,
    `|---|---|---|`,
    `| Unique Visitors | ${ov.unique_visitors ?? 'N/A'} | ${report.comparison?.unique_visitors_delta_pct ?? 'N/A'}% |`,
    `| Sessions | ${ov.sessions ?? 'N/A'} | ${report.comparison?.sessions_delta_pct ?? 'N/A'}% |`,
    `| Pageviews | ${ov.pageviews ?? 'N/A'} | ${report.comparison?.pageviews_delta_pct ?? 'N/A'}% |`,
    `| Bounce Rate | ${ov.bounce_rate_pct ?? 'N/A'}% | — |`,
    `| Avg Duration | ${ov.avg_duration_seconds ?? 'N/A'}s | — |`,
    `| Real Conversion Rate (Phone/Inquiry) | ${cv.phone_or_inquiry_conversion_rate_pct ?? 'N/A'}% (${cv.sessions_with_phone_or_inquiry ?? 0} sessions) | — |`,
    '',
    '## 2. Conversion Funnel',
    ...(db.funnel_stages || []).map((f: any) => `- **${f.label}**: ${f.sessions} sessions (${f.pct_of_total}% of total, step retention ${f.step_retention_pct}%)`),
    '',
    '## 3. Core Web Vitals (Median p50 / Mean / p75)',
    `- **TTFB**: p50=${wv.ttfb_ms?.median_p50 ?? 'N/A'}ms | mean=${wv.ttfb_ms?.mean ?? 'N/A'}ms | p75=${wv.ttfb_ms?.p75 ?? 'N/A'}ms (n=${wv.ttfb_ms?.sample_count ?? 0})`,
    `- **LCP**: p50=${wv.lcp_ms?.median_p50 ?? 'N/A'}ms | mean=${wv.lcp_ms?.mean ?? 'N/A'}ms | p75=${wv.lcp_ms?.p75 ?? 'N/A'}ms (n=${wv.lcp_ms?.sample_count ?? 0})`,
    `- **INP**: p50=${wv.inp_ms?.median_p50 ?? 'N/A'}ms | mean=${wv.inp_ms?.mean ?? 'N/A'}ms | p75=${wv.inp_ms?.p75 ?? 'N/A'}ms (n=${wv.inp_ms?.sample_count ?? 0})`,
    `- **CLS**: p50=${wv.cls?.median_p50 ?? 'N/A'} | mean=${wv.cls?.mean ?? 'N/A'} | p75=${wv.cls?.p75 ?? 'N/A'} (n=${wv.cls?.sample_count ?? 0})`,
    '',
    '## 4. Top Pages Engagement & Exit Rates',
    '| Path | Views | Sessions | Avg Dwell | Avg Scroll | Exit Rate | Conv Assisted |',
    '|---|---:|---:|---:|---:|---:|---:|',
    ...(db.top_pages_engagement || []).map((p: any) => `| \`${p.path}\` | ${p.views} | ${p.unique_sessions} | ${p.avg_dwell_sec ?? '—'}s | ${p.avg_scroll_pct ?? '—'}% | ${p.exit_rate_pct}% | ${p.conversions_assisted} |`),
    '',
    '## 5. Top User Navigation Paths',
    ...(db.navigation_flows?.top_paths || []).map((p: any) => `- \`${p.path}\` — ${p.sessions} sessions (${p.conversions} converted)`),
    '',
    '## 6. Top Clicked Elements (CTAs)',
    ...(db.top_clicked_elements || []).map((c: any) => `- **${c.label}** on \`${c.path}\` — ${c.clicks} clicks (${c.unique_sessions} sessions)`),
    '',
    '## 7. Automated Diagnostic Insights',
    ...(db.ai_insights || []).map((i: any) => `- [${i.severity.toUpperCase()}] **${i.title}**: ${i.detail}`),
    '',
    `## 8. Deep Per-Session Behavioral Log (${(report.sessions_detail || []).length} sessions)`,
    ...(report.sessions_detail || []).slice(0, 200).map((s: any, idx: number) => {
      const trail = (s.page_trail || []).join(' → ') || s.entry_page
      const clickLabels = (s.clicks || []).map((c: any) => c.label || c.target_id).filter(Boolean).slice(0, 6).join(', ')
      const conv = s.converted ? `CONVERTED (${(s.conversion_types || []).join(',')})` : 'no-conv'
      return `- **#${idx + 1}** \`${s.session_id}\` (actor:\`${s.actor_short_id}\` visit#${s.visit_number}) | ${s.first_seen_tehran} | ${s.duration_sec}s (active:${s.attention?.active_sec ?? '—'}s, scroll:${s.max_scroll_pct ?? 0}%) | ${s.device_type}/${s.device?.os || ''} (${s.locale || 'FA'}) | src:${s.source_type}${s.referrer ? ` (${s.referrer})` : ''}${s.utm_source ? ` utm:${s.utm_source}/${s.utm_campaign || ''}` : ''} | ${conv}\n  - Path: \`${trail}\`${clickLabels ? `\n  - Clicks: ${clickLabels}` : ''}`
    })
  ]
  return lines.join('\n')
}
