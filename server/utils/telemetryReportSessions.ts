// server/utils/telemetryReportSessions.ts
import type { SessionSummary, StoredAnalyticsEvent } from '~/types/telemetry'
import { computeShortActorId, resolveSessionActorKey } from './telemetryDb'

function cleanPath(raw?: string | null): string {
  const s = String(raw || '/').split('?')[0].split('#')[0].trim() || '/'
  return s.length > 1 && s.endsWith('/') ? s.slice(0, -1) : s
}

const fmtTehran = (iso: string) => {
  try {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      timeZone: 'Asia/Tehran',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).format(new Date(iso))
  } catch { return iso }
}

function bucketMaxPct(buckets: unknown): number {
  if (!Array.isArray(buckets) || !buckets.length) return 0
  for (let i = buckets.length - 1; i >= 0; i--) {
    if (Number(buckets[i]) > 0) return Math.min(100, Math.round(((i + 1) / buckets.length) * 100))
  }
  return 0
}

export function buildDeepSessionDossiers(params: {
  sessions: SessionSummary[]
  allEvents: StoredAnalyticsEvent[]
  includeRawEvents?: boolean
  crmLinkedSessions?: Set<string>
}) {
  const bySession = new Map<string, StoredAnalyticsEvent[]>()
  const pageHeat = new Map<string, { samples: number; bins: number[]; sections: Map<string, number> }>()
  const copies: Array<{ timestamp: string; path: string; kind: string; text: string; session_id: string }> = []
  const packagingActions: Array<{ timestamp: string; event: string; path: string; details: Record<string, any>; session_id: string }> = []
  const uxFriction: Array<{ timestamp: string; type: string; path: string; detail: string; session_id: string }> = []

  const chronEvents = [...params.allEvents].sort((a, b) => a.timestamp.localeCompare(b.timestamp))
  for (const ev of chronEvents) {
    const list = bySession.get(ev.session_id) || []
    list.push(ev)
    bySession.set(ev.session_id, list)

    const path = cleanPath(ev.url)
    const p = ev.properties || {}
    if (ev.event_name === 'scroll_dwell') {
      const h = pageHeat.get(path) || { samples: 0, bins: new Array(20).fill(0), sections: new Map() }
      if (Array.isArray(p.buckets) && p.buckets.length === 20) {
        for (let i = 0; i < 20; i++) h.bins[i] += Number(p.buckets[i]) || 0
        h.samples++
      }
      if (p.section) h.sections.set(String(p.section), (h.sections.get(String(p.section)) || 0) + 1)
      pageHeat.set(path, h)
    } else if (ev.event_name === 'text_copy') {
      copies.push({ timestamp: ev.timestamp, path, kind: String(p.kind || 'text'), text: String(p.text || '').slice(0, 80), session_id: ev.session_id })
    } else if (['dieline_download', 'spec_configured', 'volume_inquired', 'sales_handoff', 'consultation_submit', 'lead_submitted'].includes(ev.event_name)) {
      packagingActions.push({ timestamp: ev.timestamp, event: ev.event_name, path, details: p, session_id: ev.session_id })
    } else if (ev.event_name === 'hesitation_trigger' || ev.event_name === 'mobile_issue' || ev.event_name === 'ui_error') {
      const detail = ev.event_name === 'hesitation_trigger'
        ? `component=${p.component_id} (${p.dwell_ms}ms, toggles=${p.toggle_count})`
        : ev.event_name === 'mobile_issue' ? `${p.type}: ${JSON.stringify(p.details || {}).slice(0, 100)}` : String(p.error_message || '').slice(0, 120)
      uxFriction.push({ timestamp: ev.timestamp, type: ev.event_name, path, detail, session_id: ev.session_id })
    }
  }

  const dossiers = params.sessions.map((s) => buildOneSessionDossier(s, bySession.get(s.session_id) || [], Boolean(params.includeRawEvents), Boolean(params.crmLinkedSessions?.has(s.session_id))))

  return {
    sessions_detail: dossiers,
    friction_and_intent: {
      page_scroll_heatmaps: Array.from(pageHeat.entries()).map(([path, h]) => ({
        path,
        samples: h.samples,
        vertical_bins_5pct: h.samples ? h.bins.map((v) => Math.round((v / h.samples) * 10) / 10) : h.bins,
        top_paused_sections: Array.from(h.sections.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([section, pauses]) => ({ section, pauses }))
      })).sort((a, b) => b.samples - a.samples).slice(0, 30),
      text_copies: copies.slice(-100),
      packaging_and_lead_actions: packagingActions.slice(-100),
      ux_friction_events: uxFriction.slice(-100)
    }
  }
}

function buildOneSessionDossier(s: SessionSummary, evs: StoredAnalyticsEvent[], includeRawEvents: boolean, crmLinked = false) {
  const actorShortId = computeShortActorId(resolveSessionActorKey(s))
  const pvDwell = new Map<string, { path: string; d: number; a: number; w: number }>()
  const pageMap = new Map<string, {
    path: string; title: string | null; views: number; fallbackDwell: number; maxScroll: number
    sections: Set<string>; taps: number; ttfb: number | null; lcp: number | null; inp: number | null; cls: number | null
  }>()
  const clicks: Array<{ timestamp: string; path: string; target_id: string; label: string; rx?: number; ry?: number }> = []
  const copies: Array<{ timestamp: string; path: string; kind: string; text: string }> = []
  const tabReturns: Array<{ timestamp: string; path: string; away_sec: number }> = []
  const conversions = new Set<string>()
  let maxScrollSession = Number(s.max_scroll_pct || 0)

  const ensurePage = (path: string) => {
    let pm = pageMap.get(path)
    if (!pm) {
      pm = { path, title: null, views: 0, fallbackDwell: 0, maxScroll: 0, sections: new Set(), taps: 0, ttfb: null, lcp: null, inp: null, cls: null }
      pageMap.set(path, pm)
    }
    return pm
  }
  for (const url of (s.page_trail?.length ? s.page_trail : s.pages || [])) ensurePage(cleanPath(url))

  for (const ev of evs) {
    const path = cleanPath(ev.url)
    const pm = ensurePage(path)
    const p = ev.properties || {}
    if (ev.event_name === 'page_view') {
      pm.views++
      if (p.title && !pm.title) pm.title = String(p.title)
    } else if (ev.event_name === 'page_dwell') {
      const pvKey = p.pv_id ? String(p.pv_id) : `${path}:${ev.timestamp}`
      const prev = pvDwell.get(pvKey) || { path, d: 0, a: 0, w: 0 }
      pvDwell.set(pvKey, {
        path,
        d: Math.max(prev.d, Math.min(7200, Number(p.dwell_sec || 0))),
        a: Math.max(prev.a, Math.min(7200, Number(p.active_sec || 0))),
        w: Math.max(prev.w, Math.min(7200, Number(p.away_sec || 0)))
      })
    } else if (ev.event_name === 'scroll_dwell' || ev.event_name === 'scroll_depth') {
      const sc = Math.max(Number(p.scroll_pct || 0), Number(p.stopped_at_pct || 0), bucketMaxPct(p.buckets))
      if (sc > pm.maxScroll) pm.maxScroll = Math.min(100, Math.round(sc))
      if (sc > maxScrollSession) maxScrollSession = Math.min(100, Math.round(sc))
      if (p.dwell_sec) pm.fallbackDwell += Math.min(600, Number(p.dwell_sec || 0))
      if (p.section) pm.sections.add(String(p.section))
    } else if (ev.event_name === 'tap_heat' || ev.event_name === 'click' || ev.event_name === 'cta_click') {
      pm.taps++
      const label = String(p.target_label || p.label || p.text || p.target_id || '').trim().slice(0, 80)
      clicks.push({ timestamp: ev.timestamp, path, target_id: String(p.target_id || ''), label, rx: p.rx, ry: p.ry })
      const targetStr = `${p.href || ''} ${p.target_id || ''} ${label}`.toLowerCase()
      if (targetStr.includes('tel:')) conversions.add('phone_click')
      if (targetStr.includes('wa.me') || targetStr.includes('whatsapp')) conversions.add('whatsapp_click')
    } else if (ev.event_name === 'text_copy') {
      copies.push({ timestamp: ev.timestamp, path, kind: String(p.kind || 'text'), text: String(p.text || '').slice(0, 80) })
      if (p.kind === 'phone') conversions.add('phone_copy')
    } else if (ev.event_name === 'tab_return') {
      tabReturns.push({ timestamp: ev.timestamp, path, away_sec: Math.round(Number(p.away_sec || 0)) })
    } else if (ev.event_name === 'field_perf') {
      const m = String(p.metric || '').toUpperCase()
      const val = Number(p.value)
      if (Number.isFinite(val)) {
        if (m === 'TTFB') pm.ttfb = Math.round(val)
        else if (m === 'LCP') pm.lcp = Math.round(val)
        else if (m === 'INP') pm.inp = Math.round(val)
        else if (m === 'CLS') pm.cls = Math.round(val * 1000) / 1000
      }
    }
    if (['sales_handoff', 'consultation_submit', 'lead_submitted', 'dieline_download', 'spec_configured', 'volume_inquired', 'phone_click', 'whatsapp_click'].includes(ev.event_name)) {
      conversions.add(ev.event_name === 'sales_handoff' ? `handoff_${p.channel || 'direct'}` : ev.event_name)
    }
  }

  const pageDwellAgg = new Map<string, { d: number; a: number; w: number }>()
  for (const v of pvDwell.values()) {
    const cur = pageDwellAgg.get(v.path) || { d: 0, a: 0, w: 0 }
    pageDwellAgg.set(v.path, { d: cur.d + v.d, a: cur.a + v.a, w: cur.w + v.w })
  }

  const pagesBreakdown = Array.from(pageMap.values()).map((pm) => {
    const dw = pageDwellAgg.get(pm.path)
    return {
      path: pm.path, title: pm.title, views: Math.max(1, pm.views),
      visible_dwell_sec: Math.round(dw ? dw.d : pm.fallbackDwell) || null,
      active_sec: dw ? Math.round(dw.a) : null, away_sec: dw ? Math.round(dw.w) : null,
      max_scroll_pct: pm.maxScroll || null, stopped_sections: Array.from(pm.sections), taps: pm.taps,
      web_vitals: (pm.ttfb !== null || pm.lcp !== null || pm.inp !== null || pm.cls !== null)
        ? { ttfb_ms: pm.ttfb, lcp_ms: pm.lcp, inp_ms: pm.inp, cls: pm.cls } : null
    }
  })

  if (crmLinked) conversions.add('crm_verified_inquiry')
  const attr = (s.attribution || {}) as Record<string, any>
  return {
    session_id: s.session_id, actor_short_id: actorShortId,
    visitor_id: s.visitor_id || null, fingerprint: s.fingerprint || null, ip_hash: s.ip_hash || null, region: s.region || null,
    is_returning: Number(attr.visit_number || 1) > 1, visit_number: Number(attr.visit_number || 1),
    days_since_last_visit: attr.days_since_last_visit ?? null, first_ever_source: attr.first_ever_source ?? null,
    first_seen: s.first_seen, last_seen: s.last_seen, first_seen_tehran: fmtTehran(s.first_seen), last_seen_tehran: fmtTehran(s.last_seen),
    duration_sec: s.duration_sec, attention: s.attention || null,
    entry_page: cleanPath(s.entry_page || s.page_trail?.[0] || s.pages?.[0] || '/'),
    exit_page: cleanPath(s.exit_page || s.current_page || s.pages?.[s.pages.length - 1] || '/'),
    page_count: s.page_count, event_count: s.event_count, tap_count: s.tap_count, max_scroll_pct: maxScrollSession,
    page_trail: (s.page_trail?.length ? s.page_trail : s.pages || []).map(cleanPath),
    source_type: s.source_type, referrer: s.referrer,
    utm_source: s.utm_source, utm_medium: s.utm_medium, utm_campaign: s.utm_campaign, search_query: s.search_query,
    attribution: s.attribution || null,
    locale: s.locale || null, device_type: s.device_type, device: s.device, browser: s.browser,
    device_meta: s.device_meta || null, user_agent: s.user_agent,
    converted: conversions.size > 0, conversion_types: Array.from(conversions),
    pages_breakdown: pagesBreakdown, clicks, copies, tab_returns: tabReturns,
    journey_steps: s.journey_steps || [],
    ...(includeRawEvents ? { events: evs.map((e) => ({ ...e, ip: null })) } : {})
  }
}
