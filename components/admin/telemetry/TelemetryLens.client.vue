<!-- components/admin/telemetry/TelemetryLens.client.vue -->
<template>
  <div class="telemetry-lens-root font-d4 select-none" dir="rtl">
    <!-- =============================================================== -->
    <!-- 1. On-Page Visual Overlays (Click Pins + Slim Scroll Rail)       -->
    <!-- =============================================================== -->
    <template v-if="isOpen">
      <!-- Anchored Click Heatmap Pins -->
      <div
        v-if="showHeatmapPins && anchoredTapPins.length > 0"
        class="absolute top-0 left-0 w-full pointer-events-none z-[99993]"
        :style="{ height: `${docHeight}px` }"
        dir="ltr"
      >
        <div
          v-for="pin in anchoredTapPins"
          :key="pin.key"
          class="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto group cursor-pointer"
          :style="{ left: `${pin.x}px`, top: `${pin.y}px` }"
          @click.stop="highlightElementById(pin.targetId)"
        >
          <div
            class="rounded-full blur-[2px] opacity-80 transition-transform group-hover:scale-125"
            :style="{
              width: `${Math.min(64, 28 + pin.count * 5)}px`,
              height: `${Math.min(64, 28 + pin.count * 5)}px`,
              background: pin.count >= 8
                ? 'radial-gradient(circle, rgba(244,63,94,0.85) 0%, rgba(244,63,94,0) 72%)'
                : pin.count >= 3
                  ? 'radial-gradient(circle, rgba(245,158,11,0.8) 0%, rgba(245,158,11,0) 72%)'
                  : 'radial-gradient(circle, rgba(16,185,129,0.8) 0%, rgba(16,185,129,0) 72%)'
            }"
          />
          <div class="absolute inset-0 m-auto w-5 h-5 rounded-full bg-zinc-950 text-white border-2 border-rose-500 shadow-lg flex items-center justify-center text-[10px] font-bold">
            {{ formatFaNumber(pin.count) }}
          </div>
          <div class="hidden group-hover:block absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-lg bg-zinc-950 text-white text-[11px] whitespace-nowrap shadow-xl border border-white/15 z-50" dir="rtl">
            <span class="font-bold text-emerald-300">{{ pin.label }}</span>
            <span class="text-zinc-400 mx-1">•</span>
            <span>{{ formatFaNumber(pin.count) }} کلیک</span>
          </div>
        </div>
      </div>

      <!-- Slim Right-Edge Scroll Depth Rail -->
      <div
        v-if="showScrollRail"
        class="fixed top-0 right-0 w-1.5 hover:w-2.5 h-full z-[99994] transition-all cursor-pointer"
        :style="{ background: scrollRailGradient }"
        @mousemove="onRailHover"
        @mouseleave="railTip.visible = false"
        @click="onRailClick"
      >
        <div
          v-if="railTip.visible"
          class="fixed right-4 px-2.5 py-1 rounded-lg bg-zinc-950/95 text-zinc-100 border border-white/15 text-[11px] shadow-xl pointer-events-none whitespace-nowrap"
          :style="{ top: `${railTip.y}px`, transform: 'translateY(-50%)' }"
        >
          <span>عمق {{ formatFaNumber(railTip.pct) }}٪</span>
          <span class="text-zinc-500 mx-1">•</span>
          <span class="text-emerald-300">{{ formatFaNumber(Math.round(railTip.dwell * 10) / 10) }} ثانیه مکث</span>
        </div>
      </div>

      <!-- Explicit Element Inspector Spotlight (OFF by default) -->
      <div v-if="inspectorEnabled && inspectedRect" class="fixed inset-0 pointer-events-none z-[99996]" dir="ltr">
        <div
          class="fixed rounded-lg border-2 border-emerald-400 bg-emerald-500/10 shadow-[0_0_18px_rgba(16,185,129,0.35)]"
          :style="{
            left: `${inspectedRect.left - 3}px`,
            top: `${inspectedRect.top - 3}px`,
            width: `${inspectedRect.width + 6}px`,
            height: `${inspectedRect.height + 6}px`
          }"
        />
        <div
          class="fixed z-[99997] w-72 p-3 rounded-2xl bg-zinc-950/95 border border-emerald-500/40 text-zinc-100 shadow-2xl pointer-events-auto text-xs space-y-1.5"
          :style="{ left: `${inspectorCardPos.x}px`, top: `${inspectorCardPos.y}px` }"
          dir="rtl"
        >
          <div class="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
            <span class="font-bold text-emerald-300 truncate">{{ inspectedInfo.label }}</span>
            <button type="button" @click="inspectedRect = null" class="text-zinc-400 hover:text-white px-1 cursor-pointer">✕</button>
          </div>
          <div class="text-[11px] text-zinc-400 font-mono truncate" dir="ltr">#{{ inspectedInfo.id }}</div>
          <div class="grid grid-cols-3 gap-1.5 pt-1 text-center text-[11px]">
            <div class="p-1.5 rounded-lg bg-white/5">
              <div class="text-zinc-400 text-[10px]">کلیک</div>
              <div class="font-bold text-white">{{ formatFaNumber(inspectedMetric.tap_count) }}</div>
            </div>
            <div class="p-1.5 rounded-lg bg-white/5">
              <div class="text-zinc-400 text-[10px]">تردید</div>
              <div class="font-bold text-amber-300">{{ formatFaNumber(inspectedMetric.hesitations) }}</div>
            </div>
            <div class="p-1.5 rounded-lg bg-white/5">
              <div class="text-zinc-400 text-[10px]">خطا</div>
              <div class="font-bold text-rose-300">{{ formatFaNumber(inspectedMetric.errors) }}</div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- =============================================================== -->
    <!-- 2. Closed Floating Pill (Bottom-Left, avoids RotatoryPane)      -->
    <!-- =============================================================== -->
    <button
      v-if="!isOpen"
      type="button"
      @click="isOpen = true"
      class="fixed bottom-4 left-4 z-[99995] flex items-center gap-2 px-3.5 py-2 rounded-full bg-zinc-950/95 hover:bg-zinc-900 text-white border border-emerald-500/50 shadow-2xl backdrop-blur-xl text-xs font-bold cursor-pointer active:scale-95 transition-all"
      title="باز کردن لنز تحلیل زنده"
    >
      <span class="relative flex h-2 w-2">
        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
      </span>
      <span>لنز زنده</span>
    </button>

    <!-- =============================================================== -->
    <!-- 3. TelemetryLens V2 Docked Panel                                -->
    <!-- =============================================================== -->
    <aside
      v-else
      class="fixed bottom-3 left-3 z-[99998] w-[400px] max-w-[calc(100vw-24px)] h-[540px] max-h-[calc(100vh-84px)] rounded-2xl bg-zinc-950/96 text-zinc-100 border border-white/15 shadow-[0_24px_64px_rgba(0,0,0,0.65)] backdrop-blur-2xl flex flex-col overflow-hidden"
    >
      <!-- Top Header -->
      <div class="px-3.5 py-2.5 bg-zinc-900/90 border-b border-white/10 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="relative flex h-2.5 w-2.5 shrink-0">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
          </span>
          <span class="font-bold text-xs text-white truncate">لنز تحلیل زنده</span>
          <span class="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold shrink-0">
            {{ formatFaNumber(liveData.active_visitors) }} آنلاین
          </span>
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <button
            type="button"
            @click="inspectorEnabled = !inspectorEnabled"
            class="px-2 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer"
            :class="inspectorEnabled ? 'bg-emerald-500 text-zinc-950 border-emerald-400' : 'bg-white/5 text-zinc-300 border-white/10 hover:bg-white/10'"
            title="بازرس المان روی صفحه"
          >
            🔍 بازرس
          </button>
          <button
            type="button"
            @click="refreshAll"
            class="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 text-xs cursor-pointer"
            :class="{ 'animate-spin': loading }"
            title="بروزرسانی"
          >
            ↻
          </button>
          <button
            type="button"
            @click="isOpen = false"
            class="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 text-xs cursor-pointer"
            title="بستن"
          >
            ✕
          </button>
        </div>
      </div>

      <!-- Owner Identity & Filter Strip -->
      <div class="px-3 py-2 bg-zinc-900/50 border-b border-white/10 space-y-2 text-[11px]">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 text-emerald-300 truncate">
            <span>🛡️</span>
            <span class="truncate">
              {{ ownerStatus.is_recognized ? 'شما شناسایی شدید (بدون ثبت در آمار عمومی)' : 'ثبت خودکار ادمین فعال است' }}
            </span>
          </div>
          <NuxtLink
            to="/dash/traffic"
            class="text-[10px] text-sky-300 hover:underline shrink-0"
          >
            پنل کامل ←
          </NuxtLink>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <!-- Audience Scope -->
          <select
            v-model="scope"
            @change="refreshAll"
            class="bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 text-[11px] text-zinc-200 focus:outline-none cursor-pointer"
          >
            <option value="visitors">👥 بازدیدکنندگان واقعی</option>
            <option value="me">👤 فقط تست‌های من</option>
            <option value="all">🌐 همه</option>
          </select>

          <!-- Page vs Site -->
          <button
            type="button"
            @click="pageOnly = !pageOnly; refreshAll()"
            class="px-2 py-1 rounded-lg border text-[11px] cursor-pointer transition"
            :class="pageOnly ? 'bg-sky-500/20 text-sky-300 border-sky-500/40' : 'bg-white/5 text-zinc-300 border-white/10'"
          >
            {{ pageOnly ? 'همین صفحه' : 'کل سایت' }}
          </button>

          <!-- Timeframe -->
          <select
            v-model="timeframe"
            @change="refreshAll"
            class="bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 text-[11px] text-zinc-200 focus:outline-none cursor-pointer"
          >
            <option value="15">۱۵ دقیقه اخیر</option>
            <option value="60">۱ ساعت اخیر</option>
            <option value="1440">۲۴ ساعت اخیر</option>
            <option value="0">کل</option>
          </select>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="grid grid-cols-4 gap-1 p-1.5 bg-zinc-900/70 border-b border-white/10 text-[11px]">
        <button
          v-for="t in tabs"
          :key="t.id"
          type="button"
          @click="activeTab = t.id"
          class="py-1.5 px-1 rounded-xl font-bold transition cursor-pointer text-center"
          :class="activeTab === t.id ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-white hover:bg-white/5'"
        >
          {{ t.label }}
        </button>
      </div>

      <!-- Tab Content Body -->
      <div class="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
        <!-- TAB 1: LIVE VISITORS -->
        <template v-if="activeTab === 'live'">
          <div class="flex items-center justify-between text-[11px] text-zinc-400 pb-1">
            <span>افراد آنلاین در ۵ دقیقه اخیر (تفکیک یکتا)</span>
            <span class="text-emerald-300 font-bold">{{ formatFaNumber(uniqueLiveUsers.length) }} نفر</span>
          </div>

          <div v-if="uniqueLiveUsers.length === 0" class="py-12 text-center text-zinc-500 space-y-1">
            <div class="text-2xl">🌙</div>
            <div>در ۵ دقیقه اخیر بازدیدکننده فعالی ثبت نشده است.</div>
          </div>

          <div v-else class="space-y-2">
            <div
              v-for="u in uniqueLiveUsers"
              :key="u.key"
              class="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="text-sm">{{ u.deviceType === 'mobile' ? '📱' : '💻' }}</span>
                  <span class="font-bold text-white truncate">{{ u.label }}</span>
                  <span v-if="u.isAdmin" class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px]">شما</span>
                </div>
                <span class="text-[10px] text-zinc-400 shrink-0">{{ formatAgoFa(u.lastSeen) }}</span>
              </div>
              <div class="flex items-center justify-between text-[11px] text-zinc-400">
                <span class="font-mono text-sky-300 truncate max-w-[220px]" dir="ltr">{{ u.currentPage }}</span>
                <span>{{ formatFaNumber(u.pageCount) }} صفحه • {{ formatFaNumber(u.tapCount) }} کلیک</span>
              </div>
            </div>
          </div>
        </template>

        <!-- TAB 2: CLICK HEATMAP -->
        <template v-else-if="activeTab === 'clicks'">
          <div class="flex items-center justify-between pb-1">
            <label class="flex items-center gap-2 text-[11px] text-zinc-300 cursor-pointer">
              <input type="checkbox" v-model="showHeatmapPins" class="accent-rose-500" />
              <span>نمایش پین‌های کلیک روی صفحه</span>
            </label>
            <span class="text-[11px] text-zinc-400">{{ formatFaNumber(rankedTargets.length) }} المان</span>
          </div>

          <div v-if="rankedTargets.length === 0" class="py-12 text-center text-zinc-500">
            کلیکی در این محدوده ثبت نشده است.
          </div>

          <div v-else class="space-y-1.5">
            <button
              v-for="item in rankedTargets"
              :key="item.targetId"
              type="button"
              @click="highlightElementById(item.targetId)"
              class="w-full text-right p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between gap-2 transition cursor-pointer"
            >
              <div class="min-w-0">
                <div class="font-bold text-zinc-100 truncate">{{ item.label }}</div>
                <div class="text-[10px] text-zinc-400 font-mono truncate" dir="ltr">#{{ item.targetId }}</div>
              </div>
              <span class="px-2 py-0.5 rounded-lg bg-rose-500/20 text-rose-300 font-bold text-[11px] shrink-0">
                {{ formatFaNumber(item.count) }} کلیک
              </span>
            </button>
          </div>
        </template>

        <!-- TAB 3: SCROLL DEPTH -->
        <template v-else-if="activeTab === 'scroll'">
          <div class="flex items-center justify-between pb-1">
            <label class="flex items-center gap-2 text-[11px] text-zinc-300 cursor-pointer">
              <input type="checkbox" v-model="showScrollRail" class="accent-emerald-500" />
              <span>نمایش نوار حرارتی کنار صفحه</span>
            </label>
          </div>

          <div class="space-y-2 pt-1">
            <div
              v-for="tier in scrollTiers"
              :key="tier.label"
              @click="scrollToPercent(tier.pct)"
              class="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer space-y-1.5"
            >
              <div class="flex items-center justify-between text-[11px]">
                <span class="font-bold text-zinc-200">{{ tier.label }}</span>
                <span class="text-emerald-300 font-bold">{{ formatFaNumber(Math.round(tier.dwell * 10) / 10) }} ثانیه مکث</span>
              </div>
              <div class="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div
                  class="h-full rounded-full transition-all"
                  :style="{ width: `${tier.widthPct}%`, backgroundColor: tier.color }"
                />
              </div>
            </div>
          </div>
        </template>

        <!-- TAB 4: LIVE EVENTS -->
        <template v-else>
          <div v-if="logs.length === 0" class="py-12 text-center text-zinc-500">
            رویدادی در این فیلتر ثبت نشده است.
          </div>

          <div v-else class="space-y-1.5">
            <div
              v-for="ev in logs.slice(0, 60)"
              :key="ev.id"
              @click="onEventClick(ev)"
              class="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between gap-2 cursor-pointer transition"
            >
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="px-1.5 py-0.5 rounded text-[10px] font-bold" :class="eventBadgeClass(ev.event_name)">
                    {{ eventLabelFa(ev.event_name) }}
                  </span>
                  <span v-if="ev.is_admin || ev.is_excluded" class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px]">شما</span>
                  <span class="text-[11px] text-zinc-200 truncate">
                    {{ ev.properties?.target_label || ev.properties?.section || ev.properties?.title || ev.url }}
                  </span>
                </div>
                <div class="text-[10px] text-zinc-400 font-mono truncate mt-0.5" dir="ltr">
                  {{ ev.url }}
                </div>
              </div>
              <span class="text-[10px] text-zinc-400 shrink-0">{{ formatTimeFa(ev.timestamp) }}</span>
            </div>
          </div>
        </template>
      </div>
    </aside>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import type { StoredAnalyticsEvent, ElementMetricSummary, LiveRealTimeStats, TelemetryLensResponse } from '~/types/telemetry'
import { resolveElementIdentity, scanAndTagPage } from '~/utils/telemetrySemanticResolver'
import { formatFriendlyFingerprint } from '~/composables/useFriendlyFingerprint'

const route = useRoute()

const isOpen = ref(false)
const activeTab = ref<'live' | 'clicks' | 'scroll' | 'events'>('live')
const scope = ref<'visitors' | 'me' | 'all'>('visitors')
const pageOnly = ref(true)
const timeframe = ref<'15' | '60' | '1440' | '0'>('60')
const loading = ref(false)

const showHeatmapPins = ref(false)
const showScrollRail = ref(true)
const inspectorEnabled = ref(false)

const docHeight = ref(2000)
const logs = ref<StoredAnalyticsEvent[]>([])
const elementMetrics = ref<Record<string, ElementMetricSummary>>({})
const scrollBins = ref<number[]>(new Array(20).fill(0))
const ownerStatus = ref<{ is_recognized: boolean; visitor_id?: string; fingerprint?: string; ip_hash?: string }>({
  is_recognized: true
})
const liveData = ref<LiveRealTimeStats>({
  active_visitors: 0,
  active_sessions: [],
  live_events: [],
  active_pages: [],
  timestamp: ''
})

const tabs = [
  { id: 'live' as const, label: 'زنده' },
  { id: 'clicks' as const, label: 'کلیک‌ها' },
  { id: 'scroll' as const, label: 'اسکرول' },
  { id: 'events' as const, label: 'رویدادها' }
]

function formatFaNumber(n?: number | null): string {
  if (n == null || Number.isNaN(n)) return '۰'
  return new Intl.NumberFormat('fa-IR').format(n)
}

function formatTimeFa(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      timeZone: 'Asia/Tehran',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(new Date(iso))
  } catch {
    return ''
  }
}

function formatAgoFa(iso: string): string {
  const sec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000))
  if (sec < 15) return 'هم‌اکنون'
  if (sec < 60) return `${formatFaNumber(sec)} ثانیه پیش`
  return `${formatFaNumber(Math.floor(sec / 60))} دقیقه پیش`
}

function eventLabelFa(name: string): string {
  const map: Record<string, string> = {
    page_view: 'بازدید',
    tap_heat: 'کلیک',
    scroll_dwell: 'مکث مطالعه',
    hesitation_trigger: 'تردید/تکرار',
    sales_handoff: 'تماس فروش',
    dieline_download: 'دانلود قالب',
    spec_configured: 'محاسبه ابعاد',
    volume_inquired: 'استعلام تیراژ',
    ui_error: 'خطا',
    field_perf: 'سرعت'
  }
  return map[name] || name
}

function eventBadgeClass(name: string): string {
  if (name === 'tap_heat') return 'bg-rose-500/20 text-rose-300'
  if (name === 'page_view') return 'bg-sky-500/20 text-sky-300'
  if (name === 'scroll_dwell') return 'bg-amber-500/20 text-amber-300'
  if (name === 'ui_error') return 'bg-red-500/30 text-red-200'
  return 'bg-emerald-500/20 text-emerald-300'
}

const uniqueLiveUsers = computed(() => {
  const byActor = new Map<string, {
    key: string
    label: string
    deviceType: string
    currentPage: string
    pageCount: number
    tapCount: number
    lastSeen: string
    isAdmin: boolean
  }>()

  for (const s of liveData.value.active_sessions || []) {
    const key = s.visitor_id || s.fingerprint || s.ip_hash || s.session_id
    const persona = formatFriendlyFingerprint(s.fingerprint || key, s.user_agent)
    const cur = byActor.get(key)
    if (!cur) {
      byActor.set(key, {
        key,
        label: persona.label,
        deviceType: s.device_type || 'desktop',
        currentPage: s.pages?.[s.pages.length - 1] || '/',
        pageCount: s.page_count || 1,
        tapCount: s.tap_count || 0,
        lastSeen: s.last_seen,
        isAdmin: Boolean(s.is_admin || s.is_excluded)
      })
    } else {
      cur.pageCount = Math.max(cur.pageCount, s.page_count || 1)
      cur.tapCount += s.tap_count || 0
      if (new Date(s.last_seen).getTime() > new Date(cur.lastSeen).getTime()) {
        cur.lastSeen = s.last_seen
        cur.currentPage = s.pages?.[s.pages.length - 1] || cur.currentPage
      }
    }
  }

  return Array.from(byActor.values()).sort(
    (a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime()
  )
})

const rankedTargets = computed(() => {
  const map = new Map<string, { targetId: string; label: string; count: number; rx: number; ry: number; pageX?: number; pageY?: number }>()
  for (const ev of logs.value) {
    if (ev.event_name !== 'tap_heat') continue
    const tid = ev.properties?.target_id || 'unknown'
    const existing = map.get(tid)
    if (existing) {
      existing.count++
    } else {
      map.set(tid, {
        targetId: tid,
        label: ev.properties?.target_label || tid,
        count: 1,
        rx: Number(ev.properties?.rx ?? 0.5),
        ry: Number(ev.properties?.ry ?? 0.5),
        pageX: ev.properties?.page_x,
        pageY: ev.properties?.page_y
      })
    }
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count)
})

const anchoredTapPins = computed(() => {
  if (typeof document === 'undefined' || !showHeatmapPins.value) return []
  const pins: Array<{ key: string; targetId: string; label: string; count: number; x: number; y: number }> = []
  for (const item of rankedTargets.value.slice(0, 35)) {
    const el = document.querySelector(`[data-track="${CSS.escape(item.targetId)}"]`) as HTMLElement | null
    if (el) {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) {
        pins.push({
          key: item.targetId,
          targetId: item.targetId,
          label: item.label,
          count: item.count,
          x: Math.round(r.left + window.scrollX + item.rx * r.width),
          y: Math.round(r.top + window.scrollY + item.ry * r.height)
        })
        continue
      }
    }
    if (item.pageX && item.pageY) {
      pins.push({
        key: item.targetId,
        targetId: item.targetId,
        label: item.label,
        count: item.count,
        x: item.pageX,
        y: item.pageY
      })
    }
  }
  return pins
})

const scrollTiers = computed(() => {
  const bins = scrollBins.value
  const sliceAvg = (start: number, end: number) => {
    const sub = bins.slice(start, end)
    return sub.reduce((a, b) => a + b, 0) / Math.max(1, sub.length)
  }
  const raw = [
    { label: '۰٪ تا ۲۵٪ (ابتدای صفحه)', pct: 10, dwell: sliceAvg(0, 5), color: '#10b981' },
    { label: '۲۵٪ تا ۵۰٪ (بخش میانی بالا)', pct: 35, dwell: sliceAvg(5, 10), color: '#38bdf8' },
    { label: '۵۰٪ تا ۷۵٪ (بخش میانی پایین)', pct: 62, dwell: sliceAvg(10, 15), color: '#f59e0b' },
    { label: '۷۵٪ تا ۱۰۰٪ (انتهای صفحه و فوتر)', pct: 88, dwell: sliceAvg(15, 20), color: '#f43f5e' }
  ]
  const maxD = Math.max(1, ...raw.map((r) => r.dwell))
  return raw.map((r) => ({ ...r, widthPct: Math.round((r.dwell / maxD) * 100) }))
})

const scrollRailGradient = computed(() => {
  const bins = scrollBins.value
  const maxVal = Math.max(1, ...bins)
  const stops = bins.map((v, i) => {
    const ratio = v / maxVal
    const color =
      ratio > 0.7 ? 'rgba(244,63,94,0.9)' :
      ratio > 0.35 ? 'rgba(245,158,11,0.85)' :
      ratio > 0.08 ? 'rgba(16,185,129,0.75)' :
      'rgba(39,39,42,0.35)'
    return `${color} ${i * 5}%, ${color} ${(i + 1) * 5}%`
  })
  return `linear-gradient(to bottom, ${stops.join(', ')})`
})

const railTip = reactive({ visible: false, y: 0, pct: 0, dwell: 0 })

function onRailHover(e: MouseEvent) {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const ratio = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)))
  const binIdx = Math.min(19, Math.floor(ratio * 20))
  railTip.visible = true
  railTip.y = e.clientY
  railTip.pct = Math.round(ratio * 100)
  railTip.dwell = scrollBins.value[binIdx] || 0
}

function onRailClick(e: MouseEvent) {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const ratio = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)))
  scrollToPercent(ratio * 100)
}

function scrollToPercent(pct: number) {
  if (typeof window === 'undefined') return
  const maxScroll = Math.max(1, docHeight.value - window.innerHeight)
  window.scrollTo({ top: (pct / 100) * maxScroll, behavior: 'smooth' })
}

function highlightElementById(targetId: string) {
  if (typeof document === 'undefined' || !targetId) return
  const el = document.querySelector(`[data-track="${CSS.escape(targetId)}"]`) as HTMLElement | null
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  el.classList.add('admin-lens-pulse')
  setTimeout(() => el.classList.remove('admin-lens-pulse'), 2200)
}

function onEventClick(ev: StoredAnalyticsEvent) {
  const tid = ev.properties?.target_id || ev.properties?.component_id
  if (tid) highlightElementById(tid)
}

// Explicit Inspector Mode (only active when user toggles inspectorEnabled)
const inspectedRect = ref<{ left: number; top: number; width: number; height: number } | null>(null)
const inspectedInfo = reactive({ id: '', label: '' })
const inspectedMetric = computed<ElementMetricSummary>(() =>
  elementMetrics.value[inspectedInfo.id] || {
    target_id: inspectedInfo.id,
    tap_count: 0,
    avg_dwell_ms: 0,
    hesitations: 0,
    errors: 0,
    last_interaction: ''
  }
)

const inspectorCardPos = computed(() => {
  if (!inspectedRect.value || typeof window === 'undefined') return { x: 16, y: 16 }
  const r = inspectedRect.value
  const w = 288
  const x = Math.max(12, Math.min(window.innerWidth - w - 12, r.left))
  const y = r.bottom + 180 < window.innerHeight ? r.bottom + 12 : Math.max(12, r.top - 140)
  return { x: Math.round(x), y: Math.round(y) }
})

function onInspectHover(e: MouseEvent) {
  if (!isOpen.value || !inspectorEnabled.value) return
  const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null
  if (!el || el.closest('.telemetry-lens-root')) return
  const target = el.closest('[data-track], button, a, input, select, [role="button"]') as HTMLElement | null
  if (!target) {
    inspectedRect.value = null
    return
  }
  const identity = resolveElementIdentity(target)
  inspectedInfo.id = identity.id
  inspectedInfo.label = identity.label
  const r = target.getBoundingClientRect()
  inspectedRect.value = { left: r.left, top: r.top, width: r.width, height: r.height }
}

function updateDocHeight() {
  if (typeof document === 'undefined') return
  docHeight.value = Math.max(
    document.body?.scrollHeight || 0,
    document.documentElement?.scrollHeight || 0,
    window.innerHeight || 800
  )
}

async function refreshAll() {
  if (typeof document !== 'undefined' && document.hidden) return
  loading.value = true
  try {
    updateDocHeight()
    const tf = Number(timeframe.value)
    const lensQuery: Record<string, any> = {
      scope: scope.value,
      url: pageOnly.value ? route.path : ''
    }
    if (tf > 0) lensQuery.timeframe = tf

    const [lensRes, liveRes] = await Promise.all([
      $fetch<TelemetryLensResponse & { owner_status?: any }>('/api/analytics/lens', {
        query: lensQuery,
        credentials: 'include'
      }),
      $fetch<{ live: LiveRealTimeStats }>('/api/analytics/live', {
        query: {
          minutes: 5,
          exclude_admin: scope.value === 'visitors' ? 'true' : 'false',
          include_excluded: scope.value === 'visitors' ? 'false' : 'true'
        },
        credentials: 'include'
      }).catch(() => null)
    ])

    if (lensRes) {
      logs.value = lensRes.recent_logs || []
      elementMetrics.value = lensRes.element_metrics || {}
      if (Array.isArray(lensRes.scroll_density)) {
        scrollBins.value = lensRes.scroll_density
      }
      if (lensRes.owner_status) {
        ownerStatus.value = lensRes.owner_status
      }
    }
    if (liveRes?.live) {
      liveData.value = liveRes.live
    }
  } catch (err) {
    console.warn('[TelemetryLens] Refresh skipped:', err)
  } finally {
    loading.value = false
  }
}

let pollTimer: any = null

function startPolling() {
  stopPolling()
  pollTimer = setInterval(refreshAll, 5000)
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

watch(isOpen, (open) => {
  if (open) {
    scanAndTagPage()
    updateDocHeight()
    refreshAll()
    startPolling()
    window.addEventListener('mousemove', onInspectHover, { passive: true })
    window.addEventListener('resize', updateDocHeight, { passive: true })
  } else {
    stopPolling()
    inspectedRect.value = null
    inspectorEnabled.value = false
    window.removeEventListener('mousemove', onInspectHover)
    window.removeEventListener('resize', updateDocHeight)
  }
})

watch(() => route.fullPath, () => {
  if (isOpen.value) {
    scanAndTagPage()
    updateDocHeight()
    refreshAll()
  }
})

onMounted(() => {
  // Keyboard shortcut Ctrl+Shift+Z to toggle Lens
  window.addEventListener('keydown', onKeyDown)
})

function onKeyDown(e: KeyboardEvent) {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    isOpen.value = !isOpen.value
  }
}

onBeforeUnmount(() => {
  stopPolling()
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('mousemove', onInspectHover)
  window.removeEventListener('resize', updateDocHeight)
})
</script>
