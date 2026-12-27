<!-- components/dash/telemetry/DashTrafficChart.vue -->
<!-- Zero-dependency Retina HTML5 Canvas trend chart for traffic overview (sessions & pageviews). -->
<template>
  <div class="rounded-2xl bg-white border border-slate-200/90 p-4 md:p-5 space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="min-w-0">
        <h3 class="text-sm font-bold text-slate-900">روند بازدید در طول زمان</h3>
        <p class="text-[11px] text-slate-500 mt-0.5">{{ rangeSubtitle }}</p>
      </div>
      <div class="flex items-center gap-3 text-[11px] font-semibold shrink-0">
        <span class="inline-flex items-center gap-1.5 text-slate-700">
          <span class="w-2.5 h-2.5 rounded-full bg-najmgreen"></span>
          <span>بازدید صفحه</span>
        </span>
        <span class="inline-flex items-center gap-1.5 text-slate-600">
          <span class="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
          <span>نشست</span>
        </span>
      </div>
    </div>

    <div v-if="!hasData" class="h-36 flex items-center justify-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-400">
      هنوز ترافیکی در این بازه زمانی ثبت نشده است.
    </div>

    <div v-else ref="wrapRef" class="relative h-44 md:h-52 w-full select-none" @mousemove="onMove" @mouseleave="hoverIdx = -1">
      <canvas ref="canvasRef" class="block w-full h-full"></canvas>

      <!-- Minimal floating tooltip -->
      <div
        v-if="hoverIdx >= 0 && points[hoverIdx]"
        class="pointer-events-none absolute top-1 z-10 px-2.5 py-1.5 rounded-lg bg-slate-900/95 text-white text-[11px] shadow-md whitespace-nowrap"
        :style="tooltipStyle"
      >
        <div class="font-bold text-slate-200 mb-0.5">{{ toFa(points[hoverIdx].hour) }}</div>
        <div class="flex items-center gap-2.5 tabular-nums">
          <span class="text-emerald-300">{{ toFa(points[hoverIdx].pageviews) }} بازدید</span>
          <span class="text-sky-300">{{ toFa(points[hoverIdx].sessions) }} نشست</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'

interface TimelinePoint {
  hour: string
  timestamp: string
  pageviews: number
  sessions: number
}

const props = defineProps<{
  data?: TimelinePoint[]
  timeRange?: string
}>()

const wrapRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const hoverIdx = ref(-1)
let resizeObs: ResizeObserver | null = null
let chartW = 0
let chartH = 0
const PAD = { top: 14, right: 12, bottom: 26, left: 32 }

const points = computed(() => props.data || [])
const hasData = computed(() => points.value.some((p) => p.pageviews > 0 || p.sessions > 0))

const rangeSubtitle = computed(() => {
  switch (props.timeRange) {
    case '1h': return 'بخش‌بندی ۵ دقیقه‌ای — ۱ ساعت گذشته'
    case '2h': return 'بخش‌بندی ۱۰ دقیقه‌ای — ۲ ساعت گذشته'
    case '4h': return 'بخش‌بندی ۱۵ دقیقه‌ای — ۴ ساعت گذشته'
    case '24h': return 'بخش‌بندی ساعتی (به وقت تهران) — ۲۴ ساعت گذشته'
    case '7d': return 'بخش‌بندی روزانه — ۷ روز گذشته'
    case '30d': return 'بخش‌بندی روزانه — ۳۰ روز گذشته'
    default: return 'بخش‌بندی روزانه — کل تاریخچه'
  }
})

function toFa(val: number | string): string {
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

const tooltipStyle = computed(() => {
  if (hoverIdx.value < 0 || !points.value.length || !chartW) return { display: 'none' }
  const plotW = Math.max(1, chartW - PAD.left - PAD.right)
  const step = points.value.length > 1 ? plotW / (points.value.length - 1) : 0
  const x = PAD.left + hoverIdx.value * step
  const left = Math.min(Math.max(8, x - 58), Math.max(8, chartW - 132))
  return { left: `${Math.round(left)}px` }
})

function draw() {
  const wrap = wrapRef.value
  const canvas = canvasRef.value
  if (!wrap || !canvas || !points.value.length) return

  const rect = wrap.getBoundingClientRect()
  const w = Math.max(200, Math.round(rect.width))
  const h = Math.max(120, Math.round(rect.height))
  chartW = w
  chartH = h

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = w * dpr
  canvas.height = h * dpr
  canvas.style.width = `${w}px`
  canvas.style.height = `${h}px`

  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)

  const list = points.value
  const plotW = Math.max(10, w - PAD.left - PAD.right)
  const plotH = Math.max(10, h - PAD.top - PAD.bottom)

  let maxVal = 2
  for (const p of list) {
    if (p.pageviews > maxVal) maxVal = p.pageviews
    if (p.sessions > maxVal) maxVal = p.sessions
  }
  const niceMax = Math.ceil(maxVal * 1.15)

  // Horizontal grid lines & Y labels
  ctx.font = '10px Vazirmatn, sans-serif'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  const gridLines = 3
  for (let i = 0; i <= gridLines; i++) {
    const val = Math.round((niceMax / gridLines) * i)
    const y = PAD.top + plotH - (val / niceMax) * plotH
    ctx.strokeStyle = i === 0 ? '#cbd5e1' : '#f1f5f9'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(PAD.left, y)
    ctx.lineTo(w - PAD.right, y)
    ctx.stroke()

    ctx.fillStyle = '#94a3b8'
    ctx.fillText(toFa(val), PAD.left - 6, y)
  }

  const getX = (i: number) =>
    list.length > 1 ? PAD.left + (i / (list.length - 1)) * plotW : PAD.left + plotW / 2
  const getY = (v: number) => PAD.top + plotH - (v / niceMax) * plotH

  // Pageviews filled area
  const pvGrad = ctx.createLinearGradient(0, PAD.top, 0, PAD.top + plotH)
  pvGrad.addColorStop(0, 'rgba(1, 68, 57, 0.16)')
  pvGrad.addColorStop(1, 'rgba(1, 68, 57, 0.01)')

  ctx.beginPath()
  list.forEach((p, i) => {
    const x = getX(i)
    const y = getY(p.pageviews)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.lineTo(getX(list.length - 1), PAD.top + plotH)
  ctx.lineTo(getX(0), PAD.top + plotH)
  ctx.closePath()
  ctx.fillStyle = pvGrad
  ctx.fill()

  // Pageviews line
  ctx.beginPath()
  list.forEach((p, i) => {
    const x = getX(i)
    const y = getY(p.pageviews)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.strokeStyle = '#014439'
  ctx.lineWidth = 2
  ctx.lineJoin = 'round'
  ctx.stroke()

  // Sessions line
  ctx.beginPath()
  list.forEach((p, i) => {
    const x = getX(i)
    const y = getY(p.sessions)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.strokeStyle = '#0ea5e9'
  ctx.lineWidth = 1.75
  ctx.lineJoin = 'round'
  ctx.stroke()

  // X labels (spaced so never overlapping on mobile)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillStyle = '#94a3b8'
  const maxLabels = w < 460 ? 4 : 7
  const step = Math.max(1, Math.ceil(list.length / maxLabels))
  for (let i = 0; i < list.length; i += step) {
    ctx.fillText(toFa(list[i].hour), getX(i), PAD.top + plotH + 8)
  }
  if (list.length > 1 && (list.length - 1) % step !== 0) {
    ctx.fillText(toFa(list[list.length - 1].hour), getX(list.length - 1), PAD.top + plotH + 8)
  }

  // Hover indicator
  if (hoverIdx.value >= 0 && list[hoverIdx.value]) {
    const p = list[hoverIdx.value]
    const x = getX(hoverIdx.value)
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 1
    ctx.setLineDash([3, 3])
    ctx.beginPath()
    ctx.moveTo(x, PAD.top)
    ctx.lineTo(x, PAD.top + plotH)
    ctx.stroke()
    ctx.setLineDash([])

    ctx.fillStyle = '#014439'
    ctx.beginPath()
    ctx.arc(x, getY(p.pageviews), 3.5, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#0ea5e9'
    ctx.beginPath()
    ctx.arc(x, getY(p.sessions), 3.5, 0, Math.PI * 2)
    ctx.fill()
  }
}

function onMove(e: MouseEvent) {
  const wrap = wrapRef.value
  if (!wrap || !points.value.length) return
  const rect = wrap.getBoundingClientRect()
  const relX = e.clientX - rect.left - PAD.left
  const plotW = Math.max(1, rect.width - PAD.left - PAD.right)
  const ratio = Math.min(1, Math.max(0, relX / plotW))
  hoverIdx.value = Math.round(ratio * (points.value.length - 1))
}

watch(() => [props.data, hoverIdx.value], () => nextTick(draw), { deep: true })

onMounted(() => {
  nextTick(draw)
  if (typeof ResizeObserver !== 'undefined' && wrapRef.value) {
    resizeObs = new ResizeObserver(() => draw())
    resizeObs.observe(wrapRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObs?.disconnect()
  resizeObs = null
})
</script>
