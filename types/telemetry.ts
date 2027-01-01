// types/telemetry.ts

export interface DeviceMeta {
  model?: string | null
  os?: string | null
  os_version?: string | null
  browser?: string | null
  browser_version?: string | null
  memory_gb?: number | null
  cpu_cores?: number | null
  screen?: string | null
  viewport?: string | null
  dpr?: number | null
  network?: string | null
  language?: string | null
  timezone?: string | null
  languages?: string | null
  rtt_ms?: number | null
  downlink_mbps?: number | null
  save_data?: boolean | null
  touch_points?: number | null
  color_scheme?: 'dark' | 'light' | null
  reduced_motion?: boolean | null
  standalone?: boolean | null
  orientation?: string | null
}

/** First-touch landing attribution captured once per session (utm + ad click ids + recency) */
export interface FirstTouchAttribution {
  landing_page?: string
  landing_referrer?: string | null
  landed_at?: string
  nav_type?: string
  prerendered?: boolean
  visit_number?: number
  days_since_last_visit?: number
  first_visit_at?: string
  first_ever_source?: string | null
  [key: string]: any
}

/** Real attention metrics aggregated from page_dwell (visible / active / idle / away) */
export interface AttentionSummary {
  visible_sec: number
  active_sec: number
  idle_sec: number
  away_sec: number
  tab_switches: number
  unfocused_sec: number
}

export interface VisitorTrailPoint {
  url: string
  timestamp: string
}

export type TelemetryEventMap = {
  page_view: {
    title: string
    category: string
    utm_source?: string | null
    utm_medium?: string | null
    utm_campaign?: string | null
    utm_term?: string | null
    utm_content?: string | null
    search_query?: string | null
    device_meta?: DeviceMeta | null
    attribution?: FirstTouchAttribution | null
  }
  page_dwell: {
    dwell_sec: number
    path: string
    pv_id?: string
    active_sec?: number
    idle_sec?: number
    away_sec?: number
    tab_switches?: number
    unfocused_sec?: number
    wall_sec?: number
    reason?: 'route' | 'hidden' | 'exit'
  }
  scroll_depth: {
    scroll_pct: number
    path: string
  }
  tab_return: {
    away_sec: number
    path: string
    returns?: number
  }
  text_copy: {
    text: string
    kind: 'phone' | 'email' | 'address' | 'text'
    length: number
    path: string
  }
  dieline_download: {
    box_type: string
    dimensions: string
    file_format: string
  }
  spec_configured: {
    packaging_type: string
    dimensions_cm: { l: number; w: number; h: number }
    paper_stock: string
    gsm: number
    finishing: string[]
  }
  volume_inquired: {
    packaging_type: string
    quantity: number
    is_custom_mold: boolean
  }
  sales_handoff: {
    channel: 'whatsapp' | 'call' | 'bale' | 'form'
    spec_summary?: string
  }
  hesitation_trigger: {
    component_id: string
    dwell_ms: number
    toggle_count: number
  }
  tap_heat: {
    target_id: string
    target_label?: string
    rx: number // normalized 0.00 to 1.00 relative x coordinate
    ry: number // normalized 0.00 to 1.00 relative y coordinate
    page_x?: number // document absolute X position for page-wide heatmap
    page_y?: number // document absolute Y position for page-wide heatmap
  }
  scroll_dwell: {
    path: string
    buckets: number[] // 20 vertical 5% viewport bins
    stopped_at_pct?: number // percentage depth where visitor paused/read
    dwell_sec?: number // duration of pause in seconds
    section?: string // nearest section or heading in view
    debounce_count?: number
  }
  mobile_issue: {
    type: 'keyboard_occlusion' | 'pinch_zoom' | 'horizontal_overflow'
    details: Record<string, any>
  }
  ui_error: {
    error_message: string
    stack?: string
  }
  field_perf: {
    metric: 'LCP' | 'CLS' | 'INP' | 'TTFB'
    value: number
  }
  heartbeat: {
    active_sec?: number
    scroll_pct?: number
    idle?: boolean
  }
}

export type TelemetryEventName = keyof TelemetryEventMap

export interface ClientTelemetryPayload<K extends TelemetryEventName = TelemetryEventName> {
  event_name: K
  session_id: string
  visitor_id?: string | null
  timestamp: string // ISO 8601 string
  url: string
  referrer?: string | null
  referrer_source?: string | null
  referrer_category?: 'search' | 'ai' | 'social' | 'direct' | 'referral'
  locale?: 'FA' | 'EN' | 'AR'
  fingerprint?: string | null
  is_admin?: boolean
  is_excluded?: boolean
  properties: TelemetryEventMap[K]
}

export interface StoredAnalyticsEvent {
  id: string
  event_name: string
  session_id: string
  visitor_id?: string | null
  timestamp: string
  url: string
  referrer: string | null
  referrer_source?: string | null
  referrer_category?: string | null
  locale?: 'FA' | 'EN' | 'AR' | string | null
  ip_hash: string
  user_agent: string | null
  fingerprint?: string | null
  is_admin?: boolean
  is_excluded?: boolean
  ip?: string | null
  region?: string | null
  properties: Record<string, any>
}

export interface ElementMetricSummary {
  target_id: string
  tap_count: number
  avg_dwell_ms: number
  hesitations: number
  errors: number
  last_interaction: string
}

export interface TelemetryLensResponse {
  recent_logs: StoredAnalyticsEvent[]
  element_metrics: Record<string, ElementMetricSummary>
  scroll_density: number[] // 20-bucket averaged intensity
}

export interface JourneyStep {
  step: number
  type: 'landing' | 'page' | 'tap' | 'dwell' | 'conversion' | 'exit'
  title: string
  subtitle?: string
  url?: string
  icon?: string
  badge?: string
  dwell_sec?: number
  target_id?: string
  target_label?: string
  timestamp: string
}

/** Summary of a single visitor session shown in the Users tab */
export interface SessionSummary {
  session_id: string
  visitor_id?: string | null
  first_seen: string   // ISO timestamp of first event
  last_seen: string    // ISO timestamp of most recent event
  duration_sec: number // last_seen - first_seen in seconds
  page_count: number   // distinct URLs visited
  event_count: number  // total events
  tap_count: number
  referrer: string | null
  device_type: 'mobile' | 'desktop' | 'tablet' | 'unknown'
  user_agent: string | null
  fingerprint: string | null
  is_admin?: boolean
  is_excluded?: boolean
  ip?: string | null
  ip_hash?: string | null
  region?: string | null
  browser?: { name: string; icon: string; version?: string }
  device?: { name: string; icon: string; os?: string; type: string }
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
  search_query: string | null
  source_type: 'chatgpt' | 'ai_assistant' | 'google_organic' | 'google_ads' | 'direct' | 'referral' | 'social' | 'utm' | 'other'
  pages: string[]      // list of distinct URLs visited (chronological first-visit order)
  entry_page?: string  // landing / first page URL visited in chronological order
  exit_page?: string   // final page URL visited in chronological order
  current_page?: string // most recent page URL visited in chronological order
  page_trail?: string[] // chronological sequence of pages visited (consecutive duplicates collapsed)
  max_scroll_pct?: number
  locale?: string | null
  device_meta?: DeviceMeta | null
  journey_steps?: JourneyStep[]
  attention?: AttentionSummary | null
  attribution?: FirstTouchAttribution | null
}

/** Full event list for a single session, returned by /api/analytics/session/[id] */
export interface SessionDetail {
  session_id: string
  summary: SessionSummary
  events: StoredAnalyticsEvent[]
}

export interface LiveRealTimeStats {
  active_visitors: number
  active_sessions: SessionSummary[]
  live_events: Array<{
    id: string
    event_name: string
    session_id: string
    visitor_id?: string | null
    timestamp: string
    url: string
    label?: string
    fingerprint?: string
    is_admin?: boolean
    ip?: string
    region?: string
    user_agent?: string
  }>
  active_pages: Array<{ url: string; count: number; active_users?: number }>
  timestamp: string
}

export interface OwnerRegistryState {
  visitorIds: string[]
  fingerprints: string[]
  ipHashes: string[]
  ipMeta: Record<string, { label?: string; updatedAt: string; auto?: boolean }>
  aliases: Record<string, string>
  autoExcludeOwnerIp: boolean
  updatedAt?: string
}

export interface TimeRangeQuickStat {
  visitors: number
  sessions: number
  durationSec: number
}

export interface TrafficStatsOverview {
  total_sessions: number
  total_pageviews: number
  total_events: number
  avg_duration_sec: number
  bounce_rate_pct: number
  time_range?: string
  since?: string
  until?: string
  total_historical_sessions?: number
  earliest_event_date?: string
  latest_event_date?: string
  utm_sources: Array<{ name: string; count: number; percentage: number; conversions?: number }>
  utm_campaigns?: Array<{ name: string; count: number; percentage: number; conversions?: number }>
  utm_mediums?: Array<{ name: string; count: number; percentage: number }>
  google_queries: Array<{ query: string; count: number; landing_page: string }>
  source_breakdown: Array<{ type: string; label: string; count: number; percentage: number }>
  device_breakdown?: Array<{ device: string; count: number; percentage: number; icon: string }>
  browser_breakdown?: Array<{ browser: string; count: number; percentage: number; icon: string }>
  region_breakdown?: Array<{ region: string; count: number; percentage: number }>
  page_flows: Array<{ from: string; to: string; count: number }>
  top_landing_pages: Array<{ path: string; count: number }>
  hourly_timeline?: Array<{ hour: string; timestamp: string; pageviews: number; sessions: number }>
  debounce_stats: {
    total_debounced_scrolls: number
    avg_dwell_before_stop: number
    hesitations: number
  }
  top_clicked_targets?: Array<{ target_id: string; label: string; count: number }>
  page_interactions?: Array<{
    url: string
    views: number
    taps: number
    dwell_sec: number
    rage_taps: number
  }>
  excluded_fingerprints: string[]
  unique_visitors?: number
  returning_visitors?: number
  returning_rate_pct?: number
  conversion_funnel?: Array<{ step: string; label: string; count: number; percentage: number }>
  web_vitals?: {
    avg_lcp_ms: number | null
    avg_cls: number | null
    avg_inp_ms?: number | null
    avg_ttfb_ms?: number | null
    samples: number
  }
  error_diagnostics?: Array<{
    type: 'ui_error' | 'mobile_issue'
    message: string
    url: string
    count: number
    last_seen: string
  }>
  locale_breakdown?: Array<{ locale: string; count: number; percentage: number }>
}

export interface UniqueVisitorPageSummary {
  url: string
  views: number
  dwell_sec: number
  max_scroll_pct: number
}

export interface UniqueVisitorClickTarget {
  target_id: string
  label: string
  count: number
}

export interface UniqueVisitorTimelineItem {
  timestamp: string
  event_name: string
  url: string
  label?: string
  dwell_sec?: number
  scroll_pct?: number
}

export interface BotDetectionSignals {
  kind: 'bot_farm' | 'bot_ua' | 'datacenter_probe' | 'headless_hardware'
  distinct_visitor_ids: number
  distinct_ips: number
  regions: string[]
  threshold_vids: number
  threshold_ips: number
  indicators?: string[]
}

export interface UniqueVisitorSummary {
  actor_key: string
  short_id: string
  visitor_id: string | null
  fingerprint: string | null
  ip: string | null
  ip_hash: string | null
  region: string | null
  user_agent: string | null
  alias: string | null
  is_excluded: boolean
  is_admin: boolean
  is_online: boolean
  is_bot?: boolean
  bot_reason?: string | null
  bot_signals?: BotDetectionSignals | null
  first_seen: string
  last_seen: string
  total_duration_sec: number
  session_count: number
  total_pageviews: number
  total_events: number
  total_taps: number
  max_scroll_pct: number
  total_dwell_sec: number
  device: { name: string; icon: string; os?: string; os_version?: string; model?: string; type: string }
  browser: { name: string; icon: string; version?: string }
  device_meta?: DeviceMeta | null
  current_page?: string
  page_trail?: VisitorTrailPoint[]
  source_type: SessionSummary['source_type']
  referrer: string | null
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
  search_query: string | null
  pages: UniqueVisitorPageSummary[]
  clicked_targets: UniqueVisitorClickTarget[]
  conversions: string[]
  session_ids: string[]
  attention?: AttentionSummary | null
  attribution?: FirstTouchAttribution | null
  copies?: Array<{ text: string; kind: string; url: string; timestamp: string }>
}

export interface UniqueVisitorDetail extends UniqueVisitorSummary {
  sessions: SessionSummary[]
  timeline: UniqueVisitorTimelineItem[]
}



