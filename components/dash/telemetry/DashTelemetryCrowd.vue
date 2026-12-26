<!-- components/dash/telemetry/DashTelemetryCrowd.vue -->
<template>
  <div class="space-y-3 font-d4">
    <!-- Stage Toolbar -->
    <div class="px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2 text-[11px]">
        <button
          type="button"
          @click="togglePlay"
          :disabled="replayEvents.length === 0"
          class="px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          :class="isPlaying
            ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-xs'
            : 'bg-najmgreen hover:bg-emerald-800 text-white shadow-xs'"
        >
          <span>{{ isPlaying ? '⏸ توقف' : '▶ بازپخش حرکت‌ها' }}</span>
        </button>

        <button
          v-if="replayActive"
          type="button"
          @click="stopReplay"
          class="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition cursor-pointer"
        >
          پایان و نمای فعلی
        </button>

        <div class="inline-flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200/80">
          <button
            v-for="spd in speeds"
            :key="spd"
            type="button"
            @click="replaySpeed = spd"
            class="px-2 py-1 rounded-lg font-bold text-[10px] transition cursor-pointer"
            :class="replaySpeed === spd ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'"
          >
            {{ toFa(spd) }}×
          </button>
        </div>

        <span v-if="focusActorKey" class="px-2 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 font-bold flex items-center gap-1.5">
          <span>فوکوس: {{ focusActorLabel }}</span>
          <button type="button" @click="$emit('clear-focus')" class="hover:text-rose-600 cursor-pointer">×</button>
        </span>
      </div>

      <!-- Legend -->
      <div class="flex flex-wrap items-center gap-3 text-[10px] text-slate-500">
        <span class="inline-flex items-center gap-1">
          <span class="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-200" />
          آنلاین
        </span>
        <span class="inline-flex items-center gap-1">
          <span class="w-2 h-2 rounded-full bg-amber-400" />
          تبدیل‌شده
        </span>
        <span class="inline-flex items-center gap-1">
          <span class="w-2 h-2 rounded-full border border-slate-500 bg-white" />
          بازگشتی
        </span>
        <span class="font-bold text-slate-700">
          {{ toFa(visibleVisitors.length) }} نفر در {{ toFa(zones.length) }} صفحه
        </span>
      </div>
    </div>

    <!-- Replay Progress Bar -->
    <div v-if="replayActive" class="px-3.5 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-1.5">
      <div class="flex items-center justify-between gap-2 text-[11px]">
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span class="font-bold text-emerald-950 truncate">
            {{ lastMoveLabel || 'شروع بازپخش مسیر حرکت کاربران...' }}
          </span>
        </div>
        <span class="text-[10px] font-bold text-emerald-800 shrink-0 tabular-nums">
          {{ toFa(replayIndex) }} / {{ toFa(replayEvents.length) }}
        </span>
      </div>
      <div class="h-1.5 w-full rounded-full bg-emerald-100 overflow-hidden">
        <div
          class="h-full bg-emerald-600 rounded-full transition-all duration-300"
          :style="{ width: `${replayProgressPct}%` }"
        />
      </div>
    </div>

    <!-- Main Abstract Crowd Stage Canvas -->
    <div
      ref="stageRef"
      class="relative w-full rounded-2xl border border-slate-200 bg-[#f8faf9] overflow-hidden select-none"
      :style="{ height: `${stageHeight}px`, backgroundImage: 'radial-gradient(#cbd5e1 0.8px, transparent 0.8px)', backgroundSize: '18px 18px' }"
    >
      <div v-if="visibleVisitors.length === 0" class="absolute inset-0 flex items-center justify-center text-xs text-slate-500">
        کاربری در این فیلتر حضور ندارد.
      </div>

      <template v-else>
        <!-- Zone Rooms -->
        <div
          v-for="z in zones"
          :key="z.url"
          class="absolute rounded-xl bg-white/80 border border-slate-200/90 backdrop-blur-[1px] transition-colors"
          :class="activeZoneUrl === z.url ? 'border-emerald-400 bg-emerald-50/40' : ''"
          :style="{
            left: `${z.x}px`,
            top: `${z.y}px`,
            width: `${z.w}px`,
            height: `${z.h}px`
          }"
        >
          <div class="px-2 py-1 flex items-center justify-between gap-1 border-b border-slate-100/90">
            <span class="text-[10px] font-bold text-slate-700 truncate" dir="ltr" :title="z.url">
              {{ shortZoneLabel(z.url) }}
            </span>
            <span
              class="px-1.5 py-0.2 rounded-full text-[9px] font-black shrink-0 tabular-nums"
              :class="zoneCounts[z.url] ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'"
            >
              {{ toFa(zoneCounts[z.url] || 0) }}
            </span>
          </div>
        </div>

        <!-- Trajectory Lines SVG Layer -->
        <svg
          class="absolute inset-0 w-full h-full pointer-events-none"
          :viewBox="`0 0 ${stageWidth} ${stageHeight}`"
        >
          <g v-for="tr in activeTrails" :key="tr.id">
            <line
              :x1="tr.x1"
              :y1="tr.y1"
              :x2="tr.x2"
              :y2="tr.y2"
              :stroke="tr.color"
              stroke-width="1.5"
              stroke-dasharray="3 3"
              stroke-linecap="round"
              :opacity="tr.opacity"
            />
            <circle :cx="tr.x1" :cy="tr.y1" r="2" :fill="tr.color" :opacity="tr.opacity * 0.6" />
          </g>
        </svg>

        <!-- Tiny Abstract User Avatars -->
        <button
          v-for="item in positionedAvatars"
          :key="item.v.actor_key"
          type="button"
          @click="$emit('select-visitor', item.v)"
          @mouseenter="onHoverStart(item.v, $event)"
          @mousemove="onHoverMove($event)"
          @mouseleave="hoveredVisitor = null"
          class="group absolute top-0 left-0 flex items-center justify-center cursor-pointer focus:outline-none avatar-mover"
          :class="{
            'opacity-25': focusActorKey && focusActorKey !== item.v.actor_key,
            'z-30': hoveredVisitor?.actor_key === item.v.actor_key || activeActorKey === item.v.actor_key,
            'z-10': hoveredVisitor?.actor_key !== item.v.actor_key && activeActorKey !== item.v.actor_key
          }"
          :style="{
            width: `${AVATAR_SIZE}px`,
            height: `${AVATAR_SIZE}px`,
            transform: `translate3d(${item.x}px, ${item.y}px, 0)`,
            transitionDuration: `${moveDurationMs}ms`
          }"
        >
          <!-- Online Soft Pulse Ring -->
          <span
            v-if="item.v.is_online"
            class="absolute inset-0 rounded-full bg-emerald-400/25 animate-ping"
            style="animation-duration: 2.6s"
          />

          <!-- Active Move Ring during Replay -->
          <span
            v-if="activeActorKey === item.v.actor_key"
            class="absolute -inset-1 rounded-full ring-2 ring-emerald-500/80"
          />

          <!-- Subtle Idle Floating Wrapper -->
          <span
            class="relative w-full h-full flex items-center justify-center transition-transform duration-150 group-hover:scale-125 avatar-float"
            :style="{ animationDelay: `${item.floatDelay}s`, animationDuration: `${item.floatDur}s` }"
          >
            <!-- Returning Halo -->
            <span
              v-if="item.v.session_count > 1"
              class="absolute inset-0 rounded-full border border-dashed"
              :style="{ borderColor: item.stroke }"
            />

            <!-- Ultra-Minimal Abstract Pawn / Head+Shoulders SVG -->
            <svg viewBox="0 0 24 24" class="w-[20px] h-[20px] drop-shadow-[0_1px_1px_rgba(15,23,42,0.12)]">
              <circle cx="12" cy="7.5" r="4.2" :fill="item.fill" :stroke="item.stroke" stroke-width="1.3" />
              <path
                d="M5.2 20.2c0-3.9 3-6.4 6.8-6.4s6.8 2.5 6.8 6.4"
                :fill="item.fill"
                :stroke="item.stroke"
                stroke-width="1.3"
                stroke-linecap="round"
              />
            </svg>

            <!-- Converted Tiny Dot -->
            <span
              v-if="item.v.conversions && item.v.conversions.length > 0"
              class="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-400 ring-1 ring-white"
            />
            <!-- Online Tiny Dot -->
            <span
              v-else-if="item.v.is_online"
              class="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-1 ring-white"
            />
          </span>
        </button>
      </template>
    </div>

    <!-- Instant Hover Tooltip -->
    <Teleport to="body">
      <div
        v-if="hoveredVisitor"
        class="fixed z-[80] pointer-events-none w-64 p-3 rounded-2xl bg-slate-900/95 text-white shadow-xl border border-slate-700/80 text-[11px] font-d4 space-y-1.5 backdrop-blur-xs"
        dir="rtl"
        :style="tooltipStyle"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="font-black text-white truncate">
            {{ hoveredVisitor.alias || personaFor(hoveredVisitor).label }}
          </span>
          <span
            v-if="hoveredVisitor.is_online"
            class="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-bold shrink-0"
          >
            آنلاین
          </span>
          <span v-else class="text-[9px] text-slate-400 shrink-0">
            {{ formatTimeAgo(hoveredVisitor.last_seen) }}
          </span>
        </div>

        <div class="text-[10px] font-mono text-emerald-300 truncate" dir="ltr">
          {{ currentActorPage(hoveredVisitor) }}
        </div>

        <div class="grid grid-cols-2 gap-x-2 gap-y-1 pt-1 border-t border-slate-700/70 text-[10px] text-slate-200">
          <div class="truncate">
            <span class="text-slate-400">دستگاه:</span>
            {{ deviceDisplay(hoveredVisitor) }}
          </div>
          <div class="truncate">
            <span class="text-slate-400">مرورگر:</span>
            {{ browserDisplay(hoveredVisitor) }}
          </div>
          <div v-if="hoveredVisitor.device_meta?.memory_gb" class="truncate">
            <span class="text-slate-400">رم:</span>
            {{ toFa(hoveredVisitor.device_meta.memory_gb) }} GB
          </div>
          <div v-if="hoveredVisitor.device_meta?.cpu_cores" class="truncate">
            <span class="text-slate-400">هسته:</span>
            {{ toFa(hoveredVisitor.device_meta.cpu_cores) }}
          </div>
          <div v-if="hoveredVisitor.device_meta?.screen" class="truncate font-mono" dir="ltr">
            {{ hoveredVisitor.device_meta.screen }}
          </div>
          <div v-if="hoveredVisitor.device_meta?.network" class="truncate">
            <span class="text-slate-400">شبکه:</span>
            {{ hoveredVisitor.device_meta.network }}
          </div>
        </div>

        <div class="flex items-center justify-between pt-1 border-t border-slate-700/70 text-[10px] text-slate-300">
          <span>{{ toFa(hoveredVisitor.total_pageviews) }} بازدید · {{ toFa(hoveredVisitor.total_taps) }} کلیک</span>
          <span class="truncate">{{ hoveredVisitor.region || 'نامشخص' }}</span>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import type { UniqueVisitorSummary } from '~/types/telemetry'
import { formatFriendlyFingerprint } from '~/composables/useFriendlyFingerprint'

const AVATAR_SIZE = 24
const PAD_X = 8
const HEADER_H = 26
const GAP = 4

const props = defineProps<{
  visitors: UniqueVisitorSummary[]
  focusActorKey?: string | null
  autoPlayToken?: number
}>()

const emit = defineEmits<{
  (e: 'select-visitor', v: UniqueVisitorSummary): void
  (e: 'clear-focus'): void
}>()

const stageRef = ref<HTMLElement | null>(null)
const stageWidth = ref(920)
let resizeObserver: ResizeObserver | null = null

const isPlaying = ref(false)
const replayActive = ref(false)
const replaySpeed = ref(1)
const speeds = [1, 2, 4]
const replayIndex = ref(0)
const activeActorKey = ref<string | null>(null)
const activeZoneUrl = ref<string | null>(null)
const lastMoveLabel = ref('')
const replayActorPage = ref<Record<string, string>>({})
const activeTrails = ref<Array<{ id: string; x1: number; y1: number; x2: number; y2: number; color: string; opacity: number }>>([])
let playTimer: ReturnType<typeof setTimeout> | null = null

const hoveredVisitor = ref<UniqueVisitorSummary | null>(null)
const hoverPos = ref({ x: 0, y: 0 })

const ABSTRACTS_COLORS = [
  { fill: '#dbeafe', stroke: '#2563eb' },
  { fill: '#d1fae5', stroke: '#059669' },
  { fill: '#fef3c7', stroke: '#d97706' },
  { fill: '#ede9fe', stroke: '#7c3aed' },
  { fill: '#ffe4e6', stroke: '#e11d48' },
  { fill: '#cffafe', stroke: '#0891b2' },
  { fill: '#fce7f3', stroke: '#db2777' },
  { fill: '#e0e7ff', stroke: '#4f46e5' },
  { fill: '#dcfce7', stroke: '#16a34a' },
  { fill: '#f1f5f9', stroke: '#475569' }
]

function hashStr(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function toFa(val: number | string | null | undefined): string {
  if (val === null || val === undefined) return '۰'
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function personaFor(v: UniqueVisitorSummary) {
  return formatFriendlyFingerprint(v.fingerprint || v.actor_key, v.user_agent)
}

function formatTimeAgo(iso: string): string {
  if (!iso) return ''
  const diff = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (diff < 60) return `${toFa(diff)} ثانیه پیش`
  if (diff < 3600) return `${toFa(Math.floor(diff / 60))} دقیقه پیش`
  if (diff < 86400) return `${toFa(Math.floor(diff / 3600))} ساعت پیش`
  return `${toFa(Math.floor(diff / 86400))} روز پیش`
}

function shortZoneLabel(url: string): string {
  if (!url || url === '/') return '/ (خانه)'
  if (url.length <= 22) return url
  return url.slice(0, 21) + '…'
}

function deviceDisplay(v: UniqueVisitorSummary): string {
  const m = v.device_meta
  const model = m?.model || v.device?.model
  const os = m?.os || v.device?.os || v.device?.name || 'نامشخص'
  const osVer = m?.os_version || v.device?.os_version
  return [model, `${os}${osVer ? ' ' + osVer : ''}`].filter(Boolean).join(' · ')
}

function browserDisplay(v: UniqueVisitorSummary): string {
  const b = v.device_meta?.browser || v.browser?.name || 'نامشخص'
  const ver = v.device_meta?.browser_version || v.browser?.version
  return ver ? `${b} ${ver}` : b
}

const visibleVisitors = computed(() => props.visitors)

const focusActorLabel = computed(() => {
  if (!props.focusActorKey) return ''
  const found = props.visitors.find((v) => v.actor_key === props.focusActorKey)
  return found ? (found.alias || personaFor(found).label) : ''
})

function currentActorPage(v: UniqueVisitorSummary): string {
  if (replayActive.value && replayActorPage.value[v.actor_key]) {
    return replayActorPage.value[v.actor_key]
  }
  return v.current_page || v.pages?.[0]?.url || '/'
}

// Chronological list of all page transitions for replay
const replayEvents = computed(() => {
  const pool = props.focusActorKey
    ? visibleVisitors.value.filter((v) => v.actor_key === props.focusActorKey)
    : visibleVisitors.value

  const evs: Array<{ actor_key: string; label: string; url: string; timestamp: string }> = []
  for (const v of pool) {
    const label = v.alias || personaFor(v).label
    const trail = v.page_trail && v.page_trail.length > 0
      ? v.page_trail
      : (v.pages || []).map((p) => ({ url: p.url, timestamp: v.first_seen }))
    for (const pt of trail) {
      if (pt.url) {
        evs.push({ actor_key: v.actor_key, label, url: pt.url, timestamp: pt.timestamp })
      }
    }
  }
  return evs.sort((a, b) => a.timestamp.localeCompare(b.timestamp))
})

const replayProgressPct = computed(() => {
  if (replayEvents.value.length === 0) return 0
  return Math.min(100, Math.round((replayIndex.value / replayEvents.value.length) * 100))
})

const moveDurationMs = computed(() => {
  if (!replayActive.value) return 480
  return Math.max(160, Math.round(520 / replaySpeed.value))
})

// Determine all unique page zones (current pages + replay trail pages so nothing jumps out of bounds)
const zoneUrls = computed(() => {
  const counts = new Map<string, number>()
  for (const v of visibleVisitors.value) {
    const cur = v.current_page || v.pages?.[0]?.url || '/'
    counts.set(cur, (counts.get(cur) || 0) + 1)
    if (replayActive.value && v.page_trail) {
      for (const pt of v.page_trail) {
        if (!counts.has(pt.url)) counts.set(pt.url, 0)
      }
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([u]) => u)
})

const zoneCounts = computed(() => {
  const map: Record<string, number> = {}
  for (const v of visibleVisitors.value) {
    const p = currentActorPage(v)
    map[p] = (map[p] || 0) + 1
  }
  return map
})

const stageHeight = computed(() => {
  const n = Math.max(1, zoneUrls.value.length)
  const cols = stageWidth.value >= 760 ? 3 : (stageWidth.value >= 480 ? 2 : 1)
  const rows = Math.ceil(n / cols)
  if (rows <= 1) return 300
  if (rows === 2) return 360
  if (rows === 3) return 430
  return Math.min(540, 130 * rows)
})

interface ZoneRect {
  url: string
  x: number
  y: number
  w: number
  h: number
}

const zones = computed<ZoneRect[]>(() => {
  const urls = zoneUrls.value
  const n = urls.length
  if (n === 0) return []
  const outerPad = 12
  const gutter = 10
  const cols = stageWidth.value >= 760 ? Math.min(3, n) : (stageWidth.value >= 480 ? Math.min(2, n) : 1)
  const rows = Math.ceil(n / cols)
  const cellW = (stageWidth.value - outerPad * 2 - gutter * (cols - 1)) / cols
  const cellH = (stageHeight.value - outerPad * 2 - gutter * (rows - 1)) / rows

  return urls.map((url, idx) => {
    const col = idx % cols
    const row = Math.floor(idx / cols)
    return {
      url,
      x: Math.round(outerPad + col * (cellW + gutter)),
      y: Math.round(outerPad + row * (cellH + gutter)),
      w: Math.round(cellW),
      h: Math.round(cellH)
    }
  })
})

const zoneRectMap = computed(() => {
  const m = new Map<string, ZoneRect>()
  for (const z of zones.value) m.set(z.url, z)
  return m
})

const positionedAvatars = computed(() => {
  const grouped = new Map<string, UniqueVisitorSummary[]>()
  const fallbackZone = zones.value[0]?.url || '/'
  for (const v of visibleVisitors.value) {
    const rawPage = currentActorPage(v)
    const targetUrl = zoneRectMap.value.has(rawPage) ? rawPage : fallbackZone
    if (!grouped.has(targetUrl)) grouped.set(targetUrl, [])
    grouped.get(targetUrl)!.push(v)
  }

  const out: Array<{
    v: UniqueVisitorSummary
    x: number
    y: number
    fill: string
    stroke: string
    floatDelay: number
    floatDur: number
  }> = []

  for (const [url, list] of grouped.entries()) {
    const z = zoneRectMap.value.get(url)
    if (!z) continue
    const innerW = Math.max(AVATAR_SIZE, z.w - PAD_X * 2)
    const cols = Math.max(1, Math.floor((innerW + GAP) / (AVATAR_SIZE + GAP)))
    const sorted = list.slice().sort((a, b) => a.actor_key.localeCompare(b.actor_key))

    sorted.forEach((v, idx) => {
      const col = idx % cols
      const row = Math.floor(idx / cols)
      const h = hashStr(v.actor_key)
      const color = ABSTRACTS_COLORS[h % ABSTRACTS_COLORS.length]
      const jitterX = ((h % 7) - 3) * 0.6
      const jitterY = (((h >> 3) % 7) - 3) * 0.6
      const x = Math.min(z.x + z.w - AVATAR_SIZE - 4, z.x + PAD_X + col * (AVATAR_SIZE + GAP) + jitterX)
      const y = Math.min(z.y + z.h - AVATAR_SIZE - 4, z.y + HEADER_H + 6 + row * (AVATAR_SIZE + GAP) + jitterY)
      out.push({
        v,
        x: Math.round(x),
        y: Math.round(y),
        fill: color.fill,
        stroke: color.stroke,
        floatDelay: Number(((h % 30) * 0.1).toFixed(1)),
        floatDur: Number((3.2 + (h % 16) * 0.12).toFixed(1))
      })
    })
  }
  return out
})

function findAvatarCenter(actorKey: string): { x: number; y: number; color: string } | null {
  const item = positionedAvatars.value.find((a) => a.v.actor_key === actorKey)
  if (!item) return null
  return { x: item.x + AVATAR_SIZE / 2, y: item.y + AVATAR_SIZE / 2, color: item.stroke }
}

function addTrail(x1: number, y1: number, x2: number, y2: number, color: string) {
  const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  activeTrails.value.push({ id, x1, y1, x2, y2, color, opacity: 0.75 })
  if (activeTrails.value.length > 10) activeTrails.value.shift()
  setTimeout(() => {
    const idx = activeTrails.value.findIndex((t) => t.id === id)
    if (idx >= 0) activeTrails.value[idx].opacity = 0.2
  }, 450)
  setTimeout(() => {
    activeTrails.value = activeTrails.value.filter((t) => t.id !== id)
  }, 2200)
}

function clearTimer() {
  if (playTimer) {
    clearTimeout(playTimer)
    playTimer = null
  }
}

function stepReplay() {
  if (!isPlaying.value) return
  const list = replayEvents.value
  if (replayIndex.value >= list.length) {
    isPlaying.value = false
    activeActorKey.value = null
    activeZoneUrl.value = null
    return
  }

  const ev = list[replayIndex.value]
  const prev = findAvatarCenter(ev.actor_key)
  replayActorPage.value = {
    ...replayActorPage.value,
    [ev.actor_key]: ev.url
  }
  activeActorKey.value = ev.actor_key
  activeZoneUrl.value = ev.url
  lastMoveLabel.value = `${ev.label} → ${shortZoneLabel(ev.url)}`
  replayIndex.value += 1

  // Compute destination center on next frame to draw trajectory line
  if (prev) {
    requestAnimationFrame(() => {
      const next = findAvatarCenter(ev.actor_key)
      if (next && (Math.abs(next.x - prev.x) > 4 || Math.abs(next.y - prev.y) > 4)) {
        addTrail(prev.x, prev.y, next.x, next.y, prev.color)
      }
    })
  }

  const delay = Math.max(180, Math.round(780 / replaySpeed.value))
  playTimer = setTimeout(stepReplay, delay)
}

function startReplay() {
  clearTimer()
  if (replayEvents.value.length === 0) return
  if (!replayActive.value || replayIndex.value >= replayEvents.value.length) {
    replayActive.value = true
    replayIndex.value = 0
    // Place everyone at their first trail page before stepping
    const initial: Record<string, string> = {}
    for (const v of visibleVisitors.value) {
      initial[v.actor_key] = v.page_trail?.[0]?.url || v.pages?.[0]?.url || v.current_page || '/'
    }
    replayActorPage.value = initial
    activeTrails.value = []
  }
  isPlaying.value = true
  playTimer = setTimeout(stepReplay, 200)
}

function togglePlay() {
  if (isPlaying.value) {
    isPlaying.value = false
    clearTimer()
  } else {
    startReplay()
  }
}

function stopReplay() {
  clearTimer()
  isPlaying.value = false
  replayActive.value = false
  replayIndex.value = 0
  activeActorKey.value = null
  activeZoneUrl.value = null
  lastMoveLabel.value = ''
  replayActorPage.value = {}
  activeTrails.value = []
}

watch(
  () => props.autoPlayToken,
  (val) => {
    if (val) {
      stopReplay()
      startReplay()
    }
  }
)

function onHoverStart(v: UniqueVisitorSummary, e: MouseEvent) {
  hoveredVisitor.value = v
  hoverPos.value = { x: e.clientX, y: e.clientY }
}

function onHoverMove(e: MouseEvent) {
  hoverPos.value = { x: e.clientX, y: e.clientY }
}

const tooltipStyle = computed(() => {
  const maxX = typeof window !== 'undefined' ? window.innerWidth - 270 : 800
  const maxY = typeof window !== 'undefined' ? window.innerHeight - 200 : 600
  const x = Math.min(Math.max(12, hoverPos.value.x - 128), Math.max(12, maxX))
  const y = hoverPos.value.y + 18 > maxY ? Math.max(12, hoverPos.value.y - 175) : hoverPos.value.y + 18
  return { left: `${x}px`, top: `${y}px` }
})

function updateStageWidth() {
  if (stageRef.value) {
    stageWidth.value = Math.max(300, stageRef.value.clientWidth)
  }
}

onMounted(() => {
  updateStageWidth()
  if (typeof ResizeObserver !== 'undefined' && stageRef.value) {
    resizeObserver = new ResizeObserver(updateStageWidth)
    resizeObserver.observe(stageRef.value)
  }
})

onBeforeUnmount(() => {
  clearTimer()
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
})
</script>

<style scoped>
.avatar-mover {
  transition-property: transform, opacity;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}

@keyframes avatarDrift {
  0%, 100% { transform: translate3d(0, 0, 0); }
  50% { transform: translate3d(0, -1.5px, 0); }
}

.avatar-float {
  animation-name: avatarDrift;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  will-change: transform;
}
</style>
