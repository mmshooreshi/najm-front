<!-- components/dash/telemetry/DashTrafficChart.vue -->
<!-- Zero-dependency Retina HTML5 Canvas trend chart for traffic overview (sessions & pageviews). -->
<template>
  <div class="rounded-2xl bg-white border border-slate-200/90 p-3.5 md:p-4 space-y-2.5 shadow-2xs">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2.5 min-w-0">
        <div class="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200/70 flex items-center justify-center shrink-0">
          <span class="w-2 h-2 rounded-full bg-najmgreen" />
        </div>
        <div class="min-w-0">
          <h3 class="text-xs md:text-sm font-black text-slate-900 truncate">روند بازدید در طول زمان</h3>
          <p class="text-[10px] text-slate-500 truncate">{{ rangeSubtitle }}</p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[10px] md:text-[11px] font-bold shrink-0">
        <span v-if="hasData" class="px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200/80 text-slate-600 tabular-nums">
          اوج: <b class="text-slate-900">{{ toFa(peakPageviews) }}</b>
        </span>
        <button
          type="button"
          @click="showPageviews = !showPageviews"
          class="px-2 py-0.5 rounded-lg border transition cursor-pointer inline-flex items-center gap-1.5"
          :class="showPageviews ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-400'"
        >
          <span class="w-2 h-2 rounded-full bg-najmgreen" :class="{ 'opacity-35': !showPageviews }" />
          <span>بازدید</span>
          <span class="font-mono tabular-nums text-[10px]">{{ toFa(totalPageviews) }}</span>
        </button>
        <button
          type="button"
          @click="showSessions = !showSessions"
          class="px-2 py-0.5 rounded-lg border transition cursor-pointer inline-flex items-center gap-1.5"
          :class="showSessions ? 'bg-sky-50/80 border-sky-200 text-sky-900' : 'bg-slate-50 border-slate-200 text-slate-400'"
        >
          <span class="w-2 h-2 rounded-full bg-sky-500" :class="{ 'opacity-35': !showSessions }" />
          <span>نشست</span>
          <span class="font-mono tabular-nums text-[10px]">{{ toFa(totalSessions) }}</span>
        </button>
      </div>
    </div>

    <div v-if="!hasData" class="h-32 flex items-center justify-center rounded-xl bg-slate-50/80 border border-dashed border-slate-200 text-xs text-slate-400">
      هنوز ترافیکی در این بازه زمانی ثبت نشده است.
    </div>

    <div v-else ref="wrapRef" class="relative h-36 md:h-44 w-full select-none" @mousemove="onMove" @mouseleave="hoverIdx = -1">
      <canvas ref="canvasRef" class="block w-full h-full"></canvas>

      <!-- Rich Floating Glass Tooltip (offset to the side of the crosshair so it never covers the curve) -->
      <div
        v-if="hoverIdx >= 0 && points[hoverIdx]"
        class="pointer-events-none absolute top-1.5 z-10 px-2.5 py-1.5 rounded-xl bg-slate-900/95 backdrop-blur-xs text-white text-[11px] shadow-lg border border-white/10 whitespace-nowrap transition-[left] duration-75"
        :style="tooltipStyle"
      >
        <div class="font-bold text-slate-300 text-[10px] mb-1 border-b border-white/10 pb-0.5">{{ toFa(points[hoverIdx].hour) }}</div>
        <div class="flex items-center gap-3 tabular-nums">
          <span class="inline-flex items-center gap-1 text-emerald-300 font-bold">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            {{ toFa(points[hoverIdx].pageviews) }} بازدید
          </span>
          <span class="inline-flex items-center gap-1 text-sky-300 font-bold">
            <span class="w-1.5 h-1.5 rounded-full bg-sky-400" />
            {{ toFa(points[hoverIdx].sessions) }} نشست
          </span>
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
const showPageviews = ref(true)
const showSessions = ref(true)
let resizeObs: ResizeObserver | null = null
let chartW = 0
let chartH = 0
const PAD = { top: 12, right: 12, bottom: 22, left: 28 }

const points = computed(() => props.data || [])
const hasData = computed(() => points.value.some((p) => p.pageviews > 0 || p.sessions > 0))
const totalPageviews = computed(() => points.value.reduce((s, p) => s + (p.pageviews || 0), 0))
const totalSessions = computed(() => points.value.reduce((s, p) => s + (p.sessions || 0), 0))
const peakPageviews = computed(() => points.value.reduce((m, p) => Math.max(m, p.pageviews || 0, p.sessions || 0), 0))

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
  const tipW = 148
  const placeRight = x + 14 + tipW <= chartW - 4
  const left = placeRight ? x + 14 : Math.max(4, x - tipW - 14)
  return { left: `${Math.round(left)}px` }
})

function traceSmoothCurve(
  ctx: CanvasRenderingContext2D,
  pts: Array<{ x: number; y: number }>,
  baseY: number
) {
  if (!pts.length) return
  ctx.moveTo(pts[0].x, pts[0].y)
  if (pts.length === 1) return
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i]
    const p1 = pts[i + 1]
    const midX = (p0.x + p1.x) / 2
    const y0 = Math.min(baseY, p0.y)
    const y1 = Math.min(baseY, p1.y)
    ctx.bezierCurveTo(midX, y0, midX, y1, p1.x, y1)
  }
}

function draw() {
  const wrap = wrapRef.value
  const canvas = canvasRef.value
  if (!wrap || !canvas || !points.value.length) return

  const rect = wrap.getBoundingClientRect()
  const w = Math.max(200, Math.round(rect.width))
  const h = Math.max(110, Math.round(rect.height))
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
  const baseY = PAD.top + plotH

  let maxVal = 2
  for (const p of list) {
    if (showPageviews.value && p.pageviews > maxVal) maxVal = p.pageviews
    if (showSessions.value && p.sessions > maxVal) maxVal = p.sessions
  }
  const niceMax = Math.max(3, Math.ceil(maxVal * 1.18))

  // Clean dashed horizontal grid lines & unique integer Y labels
  ctx.font = '600 10px Vazirmatn, sans-serif'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  const gridSteps = niceMax <= 4 ? niceMax : 3
  for (let i = 0; i <= gridSteps; i++) {
    const val = Math.round((niceMax / gridSteps) * i)
    const y = baseY - (val / niceMax) * plotH
    ctx.strokeStyle = i === 0 ? '#cbd5e1' : '#eef2f6'
    ctx.lineWidth = 1
    if (i > 0) ctx.setLineDash([3, 3])
    ctx.beginPath()
    ctx.moveTo(PAD.left, y)
    ctx.lineTo(w - PAD.right, y)
    ctx.stroke()
    ctx.setLineDash([])

    ctx.fillStyle = '#94a3b8'
    ctx.fillText(toFa(val), PAD.left - 6, y)
  }

  const getX = (i: number) =>
    list.length > 1 ? PAD.left + (i / (list.length - 1)) * plotW : PAD.left + plotW / 2
  const getY = (v: number) => baseY - (v / niceMax) * plotH

  const pvPts = list.map((p, i) => ({ x: getX(i), y: getY(p.pageviews), v: p.pageviews }))
  const sesPts = list.map((p, i) => ({ x: getX(i), y: getY(p.sessions), v: p.sessions }))

  // Pageviews smooth area + spline
  if (showPageviews.value) {
    const pvGrad = ctx.createLinearGradient(0, PAD.top, 0, baseY)
    pvGrad.addColorStop(0, 'rgba(1, 68, 57, 0.22)')
    pvGrad.addColorStop(0.75, 'rgba(1, 68, 57, 0.05)')
    pvGrad.addColorStop(1, 'rgba(1, 68, 57, 0.0)')

    ctx.beginPath()
    traceSmoothCurve(ctx, pvPts, baseY)
    ctx.lineTo(pvPts[pvPts.length - 1].x, baseY)
    ctx.lineTo(pvPts[0].x, baseY)
    ctx.closePath()
    ctx.fillStyle = pvGrad
    ctx.fill()

    ctx.beginPath()
    traceSmoothCurve(ctx, pvPts, baseY)
    ctx.strokeStyle = '#014439'
    ctx.lineWidth = 2.25
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()

    for (const pt of pvPts) {
      if (pt.v > 0) {
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#014439'
        ctx.lineWidth = 1.75
        ctx.stroke()
      }
    }
  }

  // Sessions smooth area + spline
  if (showSessions.value) {
    const sesGrad = ctx.createLinearGradient(0, PAD.top, 0, baseY)
    sesGrad.addColorStop(0, 'rgba(14, 165, 233, 0.14)')
    sesGrad.addColorStop(1, 'rgba(14, 165, 233, 0.0)')

    ctx.beginPath()
    traceSmoothCurve(ctx, sesPts, baseY)
    ctx.lineTo(sesPts[sesPts.length - 1].x, baseY)
    ctx.lineTo(sesPts[0].x, baseY)
    ctx.closePath()
    ctx.fillStyle = sesGrad
    ctx.fill()

    ctx.beginPath()
    traceSmoothCurve(ctx, sesPts, baseY)
    ctx.strokeStyle = '#0ea5e9'
    ctx.lineWidth = 1.85
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()

    for (const pt of sesPts) {
      if (pt.v > 0) {
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, 2.75, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#0ea5e9'
        ctx.lineWidth = 1.5
        ctx.stroke()
      }
    }
  }

  // X labels (spaced so never overlapping on mobile)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillStyle = '#94a3b8'
  const maxLabels = w < 460 ? 4 : 7
  const step = Math.max(1, Math.ceil(list.length / maxLabels))
  for (let i = 0; i < list.length; i += step) {
    ctx.fillText(toFa(list[i].hour), getX(i), baseY + 6)
  }
  if (list.length > 1 && (list.length - 1) % step !== 0) {
    ctx.fillText(toFa(list[list.length - 1].hour), getX(list.length - 1), baseY + 6)
  }

  // Hover indicator with halo
  if (hoverIdx.value >= 0 && list[hoverIdx.value]) {
    const p = list[hoverIdx.value]
    const x = getX(hoverIdx.value)
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 1
    ctx.setLineDash([3, 3])
    ctx.beginPath()
    ctx.moveTo(x, PAD.top)
    ctx.lineTo(x, baseY)
    ctx.stroke()
    ctx.setLineDash([])

    if (showPageviews.value) {
      const yPv = getY(p.pageviews)
      ctx.fillStyle = 'rgba(1, 68, 57, 0.18)'
      ctx.beginPath()
      ctx.arc(x, yPv, 7, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#014439'
      ctx.beginPath()
      ctx.arc(x, yPv, 3.5, 0, Math.PI * 2)
      ctx.fill()
    }

    if (showSessions.value) {
      const ySes = getY(p.sessions)
      ctx.fillStyle = 'rgba(14, 165, 233, 0.18)'
      ctx.beginPath()
      ctx.arc(x, ySes, 7, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#0ea5e9'
      ctx.beginPath()
      ctx.arc(x, ySes, 3.5, 0, Math.PI * 2)
      ctx.fill()
    }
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

watch(() => [props.data, hoverIdx.value, showPageviews.value, showSessions.value], () => nextTick(draw), { deep: true })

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
