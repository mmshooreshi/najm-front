<!-- components/dash/telemetry/TimeRangePicker.vue -->
<!-- Clean, responsive segmented time-range control with GPU sliding indicator.
     Zero horizontal clipping on mobile (320px+), crisp tooltips on desktop, RTL-aware. -->
<template>
  <div
    ref="rootRef"
    role="radiogroup"
    aria-label="بازه زمانی"
    tabindex="0"
    class="trp relative flex items-center w-full md:w-auto h-10 p-1 gap-0.5 rounded-xl bg-slate-100/90 border border-slate-200/80 select-none outline-none focus-visible:ring-2 focus-visible:ring-najmgreen/35"
    @keydown="onKeydown"
  >
    <!-- Sliding active pill indicator (GPU transform only) -->
    <span
      class="trp-indicator absolute top-1 bottom-1 left-0 rounded-lg bg-white shadow-[0_1px_3px_rgba(15,23,42,0.10),0_0_0_1px_rgba(1,68,57,0.10)] pointer-events-none"
      :class="{ 'trp-indicator--ready': ready }"
      :style="indicatorStyle"
      aria-hidden="true"
    >
      <span v-if="loading" class="trp-shimmer absolute inset-0 rounded-lg overflow-hidden"></span>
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
      @click="commit(i)"
      class="trp-btn relative z-10 flex-1 md:flex-none h-full min-w-0 md:min-w-[3.1rem] px-1 md:px-2.5 rounded-lg flex flex-col items-center justify-center whitespace-nowrap outline-none cursor-pointer"
      :class="i === selectedIndex ? 'text-najmgreen font-extrabold' : 'text-slate-600 hover:text-slate-900 font-semibold'"
    >
      <span class="text-[11px] leading-none tracking-tight">{{ opt.short }}</span>
      <span
        v-if="hasMeta(opt.value) && metaFor(opt.value).visitors > 0"
        class="hidden md:block w-4 h-[2px] rounded-full mt-1 transition-transform origin-center"
        :class="i === selectedIndex ? 'bg-najmgreen' : 'bg-emerald-500/45'"
        :style="{ transform: `scaleX(${barRatio(opt.value)})` }"
        aria-hidden="true"
      />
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
let resizeObs: ResizeObserver | null = null

const selectedIndex = computed(() => Math.max(0, props.options.findIndex((o) => o.value === props.modelValue)))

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
  return Math.min(1, Math.max(0.2, d / max))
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
  return `${opt.label} · ${toFa(st.visitors)} شخص یکتا · حضور ${formatDurationFa(st.durationSec)}`
}

const indicatorStyle = computed(() => {
  const g = geometry.value[selectedIndex.value]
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
  geometry.value = btnEls.map((el) => {
    if (!el) return { x: 0, w: 0 }
    const r = el.getBoundingClientRect()
    return { x: r.left - rootRect.left, w: r.width }
  })
  if (!ready.value) requestAnimationFrame(() => { ready.value = true })
}

function commit(i: number) {
  const opt = props.options[i]
  if (!opt || opt.value === props.modelValue) return
  emit('update:modelValue', opt.value)
  emit('change', opt.value)
}

function onKeydown(e: KeyboardEvent) {
  const rtl = rootRef.value ? getComputedStyle(rootRef.value).direction === 'rtl' : true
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
watch(() => props.modelValue, () => nextTick(measure))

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
.trp-indicator {
  will-change: transform, width;
  opacity: 0;
}
.trp-indicator--ready {
  opacity: 1;
  transition:
    transform 0.26s cubic-bezier(0.32, 0.72, 0, 1),
    width 0.26s cubic-bezier(0.32, 0.72, 0, 1),
    opacity 0.16s ease;
}
.trp-btn {
  transition: color 0.15s ease, transform 0.1s ease;
  -webkit-tap-highlight-color: transparent;
}
.trp-btn:active {
  transform: scale(0.95);
}
.trp-shimmer::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, rgba(16, 185, 129, 0.16), transparent);
  transform: translateX(-100%);
  animation: trp-shimmer 1.1s ease-in-out infinite;
}
@keyframes trp-shimmer {
  to { transform: translateX(100%); }
}
@media (prefers-reduced-motion: reduce) {
  .trp-indicator--ready { transition: none; }
  .trp-shimmer::after { animation: none; }
}
</style>
