<!-- components/dash/telemetry/TimeRangePicker.vue -->
<!-- Compact, icon-led segmented time-range control with a GPU-only sliding indicator.
     Click, drag-to-scrub (pointer) and arrow keys; RTL-aware. Zero layout thrash:
     the indicator moves with transform only and geometry is measured once per resize. -->
<template>
  <div
    ref="rootRef"
    role="radiogroup"
    aria-label="بازه زمانی"
    tabindex="0"
    class="trp relative inline-flex items-center h-8 p-0.5 rounded-xl bg-slate-100/90 border border-slate-200/80 shadow-2xs select-none touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-najmgreen/30"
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

    <!-- Sliding indicator -->
    <span
      class="trp-indicator absolute top-0.5 bottom-0.5 left-0 rounded-[10px] bg-white shadow-sm ring-1 ring-black/[0.04] pointer-events-none"
      :class="{ 'trp-indicator--ready': ready, 'trp-indicator--drag': dragging }"
      :style="indicatorStyle"
      aria-hidden="true"
    >
      <span v-if="loading" class="trp-shimmer absolute inset-0 rounded-[10px] overflow-hidden"></span>
    </span>

    <button
      v-for="(opt, i) in options"
      :key="opt.value"
      :ref="(el) => setBtnRef(el as HTMLElement | null, i)"
      type="button"
      role="radio"
      tabindex="-1"
      :aria-checked="opt.value === modelValue"
      :title="opt.label"
      class="trp-btn relative z-10 h-full min-w-[2.15rem] px-2 rounded-[10px] text-[11px] font-bold tabular-nums whitespace-nowrap flex items-center justify-center gap-1"
      :class="i === visualIndex ? 'text-najmgreen' : 'text-slate-500 hover:text-slate-800'"
    >
      <svg v-if="opt.value === 'all'" viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
        <path d="M6.5 15.5c-2 0-3.5-1.6-3.5-3.5s1.5-3.5 3.5-3.5c3.5 0 7.5 7 11 7 2 0 3.5-1.6 3.5-3.5s-1.5-3.5-3.5-3.5c-3.5 0-7.5 7-11 7z" />
      </svg>
      <span v-else>{{ opt.short }}</span>
      <span
        v-if="cached?.[opt.value] && opt.value !== modelValue"
        class="absolute bottom-[3px] left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-emerald-400/80"
        aria-hidden="true"
      ></span>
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

const props = defineProps<{
  modelValue: string
  options: TimeRangeOption[]
  loading?: boolean
  cached?: Record<string, boolean>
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
  geometry.value = btnEls.map((el) => {
    if (!el) return { x: 0, w: 0 }
    const r = el.getBoundingClientRect()
    return { x: r.left - rootRect.left, w: r.width }
  })
  if (!ready.value) requestAnimationFrame(() => { ready.value = true })
}

function indexFromClientX(clientX: number): number {
  const root = rootRef.value
  if (!root || geometry.value.length === 0) return selectedIndex.value
  const x = clientX - root.getBoundingClientRect().left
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

onMounted(() => {
  nextTick(measure)
  if (typeof ResizeObserver !== 'undefined' && rootRef.value) {
    resizeObs = new ResizeObserver(() => measure())
    resizeObs.observe(rootRef.value)
  }
  // Fonts (Persian digits) can shift widths after first paint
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
    transform 0.34s cubic-bezier(0.32, 0.72, 0, 1),
    width 0.34s cubic-bezier(0.32, 0.72, 0, 1),
    opacity 0.2s ease;
}
.trp-indicator--drag {
  transition:
    transform 0.16s cubic-bezier(0.32, 0.72, 0, 1),
    width 0.16s cubic-bezier(0.32, 0.72, 0, 1);
  box-shadow: 0 2px 8px rgba(13, 92, 69, 0.18);
}
.trp-btn {
  transition: color 0.2s ease, transform 0.12s ease;
  -webkit-tap-highlight-color: transparent;
}
.trp-btn:active {
  transform: scale(0.94);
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
  .trp-indicator--drag { transition: none; }
  .trp-hand--spin,
  .trp-shimmer::after { animation: none; }
}
</style>
