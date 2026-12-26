<!-- components/dash/telemetry/TimeRangePicker.vue -->
<!-- Compact, icon-led segmented time-range control with per-range unique visitor count,
     proportional total-duration bar, and a GPU-only sliding indicator.
     Click, drag-to-scrub (pointer) and arrow keys; RTL-aware. -->
<template>
  <div
    ref="rootRef"
    role="radiogroup"
    aria-label="بازه زمانی"
    tabindex="0"
    class="trp relative inline-flex items-center h-11 p-1 gap-0.5 rounded-2xl bg-slate-100/90 border border-slate-200/80 shadow-2xs select-none touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-najmgreen/35 focus-visible:border-najmgreen/40 overflow-x-auto max-w-full"
    :class="dragging ? 'cursor-grabbing' : 'cursor-pointer'"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerCancel"
    @keydown="onKeydown"
  >
    <!-- Leading clock icon (ticks while loading) -->
    <span class="relative z-10 flex items-center justify-center w-6 h-full text-slate-400 shrink-0" aria-hidden="true">
      <svg viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 12V7.5" class="trp-hand" :class="{ 'trp-hand--spin': loading }" />
        <path d="M12 12l3 2" />
      </svg>
    </span>

    <!-- Sliding active pill indicator (GPU transform only, no clashing border) -->
    <span
      class="trp-indicator absolute top-1 bottom-1 left-0 rounded-xl bg-white shadow-[0_1px_4px_rgba(15,23,42,0.10),0_0_0_1px_rgba(1,68,57,0.12)] pointer-events-none"
      :class="{ 'trp-indicator--ready': ready, 'trp-indicator--drag': dragging }"
      :style="indicatorStyle"
      aria-hidden="true"
    >
      <span v-if="loading" class="trp-shimmer absolute inset-0 rounded-xl overflow-hidden"></span>
    </span>

    <button
      v-for="(opt, i) in options"
      :key="opt.value"
      :ref="(el) => setBtnRef(el as HTMLElement | null, i)"
      type="button"
      role="radio"
      tabindex="-1"
      :aria-checked="opt.value === modelValue"
      :title="tooltipFor(opt)"
      class="trp-btn relative z-10 h-full min-w-[2.95rem] px-2.5 pt-1 pb-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 whitespace-nowrap outline-none shrink-0"
      :class="i === visualIndex ? 'text-najmgreen' : 'text-slate-600 hover:text-slate-900'"
    >
      <!-- Top row: range label + tiny avatar count -->
      <span class="inline-flex items-center gap-1 leading-none">
        <svg v-if="opt.value === 'all'" viewBox="0 0 24 24" class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
          <path d="M6.5 15.5c-2 0-3.5-1.6-3.5-3.5s1.5-3.5 3.5-3.5c3.5 0 7.5 7 11 7 2 0 3.5-1.6 3.5-3.5s-1.5-3.5-3.5-3.5c-3.5 0-7.5 7-11 7z" />
        </svg>
        <span v-else class="text-[11px] font-extrabold">{{ opt.short }}</span>

        <span
          v-if="hasMeta(opt.value)"
          class="inline-flex items-center gap-[2px] text-[9px] font-bold leading-none tabular-nums"
          :class="i === visualIndex ? 'text-emerald-700' : 'text-slate-400'"
        >
          <svg viewBox="0 0 24 24" class="w-2.5 h-2.5 shrink-0" fill="currentColor" aria-hidden="true">
            <circle cx="12" cy="8.5" r="3.5" />
            <path d="M5.5 19c0-3.2 2.9-5.5 6.5-5.5s6.5 2.3 6.5 5.5" />
          </svg>
          <span>{{ toFa(metaFor(opt.value).visitors) }}</span>
        </span>
      </span>

      <!-- Bottom thin proportional total-duration bar -->
      <span class="w-full h-[3px] rounded-full bg-slate-200/80 overflow-hidden mt-[2px]" aria-hidden="true">
        <span
          class="trp-bar block h-full rounded-full origin-right"
          :class="i === visualIndex ? 'bg-najmgreen' : (metaFor(opt.value).durationSec > 0 ? 'bg-emerald-500/55' : 'bg-transparent')"
          :style="{ transform: `scaleX(${barRatio(opt.value)})` }"
        />
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'

export interface TimeRangeOption {
  value: string
  label: string
  short: string
}

export interface TimeRangeStat {
  visitors: number
  durationSec: number
}

const props = defineProps<{
  modelValue: string
  options: TimeRangeOption[]
  loading?: boolean
  stats?: Record<string, TimeRangeStat>
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: string): void
  (e: 'change', v: string): void
}>()

const rootRef = ref<HTMLElement | null>(null)
const btnEls: (HTMLElement | null)[] = []
const geometry = ref<Array<{ x: number; w: number }>>([])
const ready = ref(false)
const dragging = ref(false)
const previewIndex = ref<number | null>(null)

let pointerStartX = 0
let pointerMoved = false
let activePointer: number | null = null
let resizeObs: ResizeObserver | null = null

const selectedIndex = computed(() => Math.max(0, props.options.findIndex((o) => o.value === props.modelValue)))
const visualIndex = computed(() => previewIndex.value ?? selectedIndex.value)

const maxDuration = computed(() => {
  const s = props.stats
  if (!s) return 0
  let max = 0
  for (const opt of props.options) {
    const d = Number(s[opt.value]?.durationSec || 0)
    if (d > max) max = d
  }
  return max
})

function hasMeta(val: string): boolean {
  return Boolean(props.stats && props.stats[val] !== undefined)
}

function metaFor(val: string): TimeRangeStat {
  return props.stats?.[val] || { visitors: 0, durationSec: 0 }
}

function barRatio(val: string): number {
  const max = maxDuration.value
  const d = metaFor(val).durationSec
  if (max <= 0 || d <= 0) return 0
  // Slight floor so non-zero ranges remain visually perceptible
  return Math.min(1, Math.max(0.08, d / max))
}

function toFa(n: number | string): string {
  return String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function formatDurationFa(sec: number): string {
  if (!sec || sec <= 0) return '۰ ثانیه'
  if (sec < 60) return `${toFa(Math.round(sec))} ثانیه`
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  if (h > 0) return m > 0 ? `${toFa(h)} ساعت و ${toFa(m)} دقیقه` : `${toFa(h)} ساعت`
  return `${toFa(m)} دقیقه`
}

function tooltipFor(opt: TimeRangeOption): string {
  if (!hasMeta(opt.value)) return opt.label
  const st = metaFor(opt.value)
  return `${opt.label} · ${toFa(st.visitors)} شخص یکتا · مجموع حضور ${formatDurationFa(st.durationSec)}`
}

const indicatorStyle = computed(() => {
  const g = geometry.value[visualIndex.value]
  if (!g) return { opacity: 0 }
  return {
    width: `${g.w}px`,
    transform: `translate3d(${g.x}px,0,0)`
  }
})

function setBtnRef(el: HTMLElement | null, i: number) {
  btnEls[i] = el
}

function measure() {
  const root = rootRef.value
  if (!root) return
  const rootRect = root.getBoundingClientRect()
  const scrollLeft = root.scrollLeft
  geometry.value = btnEls.map((el) => {
    if (!el) return { x: 0, w: 0 }
    const r = el.getBoundingClientRect()
    return { x: r.left - rootRect.left + scrollLeft, w: r.width }
  })
  if (!ready.value) requestAnimationFrame(() => { ready.value = true })
}

function indexFromClientX(clientX: number): number {
  const root = rootRef.value
  if (!root || geometry.value.length === 0) return selectedIndex.value
  const x = clientX - root.getBoundingClientRect().left + root.scrollLeft
  let best = 0
  let bestDist = Infinity
  geometry.value.forEach((g, i) => {
    const d = Math.abs(g.x + g.w / 2 - x)
    if (d < bestDist) { bestDist = d; best = i }
  })
  return best
}

function commit(i: number) {
  const opt = props.options[i]
  if (!opt || opt.value === props.modelValue) return
  emit('update:modelValue', opt.value)
  emit('change', opt.value)
}

function onPointerDown(e: PointerEvent) {
  if (e.button !== 0) return
  activePointer = e.pointerId
  pointerStartX = e.clientX
  pointerMoved = false
  previewIndex.value = indexFromClientX(e.clientX)
}

function onPointerMove(e: PointerEvent) {
  if (activePointer !== e.pointerId) return
  if (!pointerMoved && Math.abs(e.clientX - pointerStartX) > 4) {
    pointerMoved = true
    dragging.value = true
    try { rootRef.value?.setPointerCapture(e.pointerId) } catch {}
  }
  if (pointerMoved) previewIndex.value = indexFromClientX(e.clientX)
}

function onPointerUp(e: PointerEvent) {
  if (activePointer !== e.pointerId) return
  const target = previewIndex.value ?? indexFromClientX(e.clientX)
  endPointer(e)
  commit(target)
}

function onPointerCancel(e: PointerEvent) {
  endPointer(e)
}

function endPointer(e: PointerEvent) {
  try { rootRef.value?.releasePointerCapture(e.pointerId) } catch {}
  activePointer = null
  dragging.value = false
  previewIndex.value = null
}

function onKeydown(e: KeyboardEvent) {
  const rtl = rootRef.value ? getComputedStyle(rootRef.value).direction === 'rtl' : false
  let delta = 0
  if (e.key === 'ArrowRight') delta = rtl ? -1 : 1
  else if (e.key === 'ArrowLeft') delta = rtl ? 1 : -1
  else if (e.key === 'Home') { e.preventDefault(); commit(0); return }
  else if (e.key === 'End') { e.preventDefault(); commit(props.options.length - 1); return }
  if (!delta) return
  e.preventDefault()
  const next = Math.min(props.options.length - 1, Math.max(0, selectedIndex.value + delta))
  commit(next)
}

watch(() => props.options.length, () => nextTick(measure))
watch(() => props.stats, () => nextTick(measure), { deep: true })

onMounted(() => {
  nextTick(measure)
  if (typeof ResizeObserver !== 'undefined' && rootRef.value) {
    resizeObs = new ResizeObserver(() => measure())
    resizeObs.observe(rootRef.value)
  }
  ;(document as any).fonts?.ready?.then?.(() => measure())
})

onBeforeUnmount(() => {
  resizeObs?.disconnect()
  resizeObs = null
})
</script>

<style scoped>
.trp {
  scrollbar-width: none;
}
.trp::-webkit-scrollbar {
  display: none;
}
.trp-indicator {
  will-change: transform, width;
  opacity: 0;
}
.trp-indicator--ready {
  opacity: 1;
  transition:
    transform 0.32s cubic-bezier(0.32, 0.72, 0, 1),
    width 0.32s cubic-bezier(0.32, 0.72, 0, 1),
    opacity 0.2s ease;
}
.trp-indicator--drag {
  transition:
    transform 0.14s cubic-bezier(0.32, 0.72, 0, 1),
    width 0.14s cubic-bezier(0.32, 0.72, 0, 1);
  box-shadow: 0 2px 10px rgba(1, 68, 57, 0.14);
}
.trp-btn {
  transition: color 0.18s ease, transform 0.12s ease;
  -webkit-tap-highlight-color: transparent;
}
.trp-btn:active {
  transform: scale(0.96);
}
.trp-bar {
  transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease;
  will-change: transform;
}
.trp-hand {
  transform-origin: 12px 12px;
}
.trp-hand--spin {
  animation: trp-tick 1s linear infinite;
}
@keyframes trp-tick {
  to { transform: rotate(360deg); }
}
.trp-shimmer::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, rgba(16, 185, 129, 0.14), transparent);
  transform: translateX(-100%);
  animation: trp-shimmer 1.1s ease-in-out infinite;
}
@keyframes trp-shimmer {
  to { transform: translateX(100%); }
}
@media (prefers-reduced-motion: reduce) {
  .trp-indicator--ready,
  .trp-indicator--drag,
  .trp-bar { transition: none; }
  .trp-hand--spin,
  .trp-shimmer::after { animation: none; }
}
</style>
