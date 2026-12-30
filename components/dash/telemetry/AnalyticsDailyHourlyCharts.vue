<!-- components/dash/telemetry/AnalyticsDailyHourlyCharts.vue -->
<template>
  <div class="grid grid-cols-1 xl:grid-cols-12 gap-4 font-d4 text-slate-900">
    <!-- 1. Interactive Daily Trend Chart -->
    <div class="xl:col-span-7 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between gap-3.5">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 class="text-xs sm:text-sm font-extrabold text-slate-900">روند روزانه ترافیک و تبدیل (وقت تهران)</h4>
          <p class="text-[11px] text-slate-400 mt-0.5">
            <template v-if="dailyMode === 'sessions'">ستون سبز: نشست‌ها · خط تیره: کاربران یکتا · نقطه طلایی: تبدیل</template>
            <template v-else-if="dailyMode === 'pageviews'">تعداد کل صفحات دیده‌شده در هر روز</template>
            <template v-else>تعداد نشست‌های منجر به تبدیل در هر روز</template>
          </p>
        </div>
        <!-- Metric Switcher -->
        <div class="flex items-center gap-1 p-0.5 rounded-xl bg-slate-100 border border-slate-200/80 text-[10px] font-bold">
          <button
            v-for="m in dailyModes"
            :key="m.id"
            type="button"
            class="px-2.5 py-1 rounded-lg transition cursor-pointer"
            :class="dailyMode === m.id ? 'bg-white text-najmgreen shadow-xs' : 'text-slate-500 hover:text-slate-800'"
            @click="dailyMode = m.id"
          >
            {{ m.label }}
          </button>
        </div>
      </div>

      <!-- Quick KPI Summary Pills -->
      <div v-if="dailyList.length" class="flex flex-wrap items-center gap-2 text-[11px]">
        <span class="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200/70 text-emerald-900 font-bold tabular-nums">
          اوج: {{ dailyStats.peakJalali }} ({{ fa(dailyStats.peakVal) }} {{ activeUnit }})
        </span>
        <span class="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70 text-slate-700 font-bold tabular-nums">
          میانگین روزانه: {{ fa(dailyStats.avg) }}
        </span>
        <span class="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70 text-slate-700 font-bold tabular-nums">
          مجموع: {{ fa(dailyStats.total) }}
        </span>
        <span
          v-if="hoveredDay"
          class="mr-auto px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold tabular-nums text-[10px]"
        >
          {{ hoveredDay.jalali }} — {{ fa(hoveredDay.sessions) }} نشست · {{ fa(hoveredDay.unique_visitors) }} یکتا · {{ fa(hoveredDay.pageviews) }} صفحه
          <template v-if="hoveredDay.conversions > 0"> · {{ fa(hoveredDay.conversions) }} تبدیل</template>
        </span>
      </div>

      <!-- Hybrid Crisp Chart Plot Area (HTML axes + bars + SVG smooth line) -->
      <div v-if="dailyList.length" class="relative pt-2 select-none" dir="ltr">
        <div class="flex items-stretch gap-2 h-44">
          <!-- Y-Axis Labels -->
          <div class="w-7 shrink-0 flex flex-col justify-between text-[10px] font-bold text-slate-400 tabular-nums text-right pr-1 pb-6">
            <span>{{ fa(dailyMax) }}</span>
            <span>{{ fa(Math.round(dailyMax / 2)) }}</span>
            <span>۰</span>
          </div>

          <!-- Plot Canvas -->
          <div class="relative flex-1 flex flex-col">
            <div class="relative flex-1 border-b border-slate-200">
              <!-- Horizontal Dashed Gridlines -->
              <div class="absolute inset-0 flex flex-col justify-between pointer-events-none">
                <div class="border-t border-dashed border-slate-200/90 w-full" />
                <div class="border-t border-dashed border-slate-200/90 w-full" />
                <div class="w-full" />
              </div>

              <!-- Smooth Visitors Overlay Curve (only in sessions mode) -->
              <svg
                v-if="dailyMode === 'sessions' && dailyList.length >= 2"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                class="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible"
              >
                <defs>
                  <linearGradient id="najmVisitorGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#0f172a" stop-opacity="0.14" />
                    <stop offset="100%" stop-color="#0f172a" stop-opacity="0" />
                  </linearGradient>
                </defs>
                <path :d="visitorAreaPath" fill="url(#najmVisitorGrad)" />
                <polyline
                  :points="visitorLinePoints"
                  fill="none"
                  stroke="#0f172a"
                  stroke-width="2"
                  vector-effect="non-scaling-stroke"
                  stroke-linejoin="round"
                  stroke-linecap="round"
                />
              </svg>

              <!-- Interactive Columns -->
              <div class="relative z-20 h-full flex items-end justify-around gap-1 px-1">
                <div
                  v-for="(d, idx) in dailyList"
                  :key="d.date"
                  class="group relative flex-1 h-full flex flex-col items-center justify-end cursor-pointer"
                  @mouseenter="hoveredDay = d"
                  @mouseleave="hoveredDay = null"
                  @click="hoveredDay = hoveredDay?.date === d.date ? null : d"
                >
                  <!-- Subtle hover column backdrop -->
                  <div
                    class="absolute inset-y-0 inset-x-0.5 rounded-t-lg transition-colors pointer-events-none"
                    :class="hoveredDay?.date === d.date ? 'bg-emerald-50/70' : 'group-hover:bg-slate-50/70'"
                  />

                  <!-- Value badge above bar when <= 10 days or hovered -->
                  <span
                    v-if="dailyList.length <= 10 || hoveredDay?.date === d.date"
                    class="relative z-10 text-[10px] font-extrabold tabular-nums mb-1 transition-colors"
                    :class="hoveredDay?.date === d.date ? 'text-najmgreen scale-110' : 'text-slate-500'"
                  >
                    {{ fa(metricVal(d)) }}
                  </span>

                  <!-- Bar -->
                  <div
                    class="relative z-10 w-full max-w-[34px] rounded-t-lg transition-all duration-300"
                    :class="barColorClass(d, idx)"
                    :style="{ height: `${Math.max(metricVal(d) > 0 ? 6 : 2, Math.round((metricVal(d) / dailyMax) * 100))}%` }"
                  >
                    <!-- Gold dot for conversions -->
                    <span
                      v-if="d.conversions > 0 && dailyMode === 'sessions'"
                      class="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-amber-400 border-2 border-white shadow-xs"
                      :title="`${fa(d.conversions)} تبدیل`"
                    />
                  </div>
                </div>
              </div>
            </div>

            <!-- Crisp HTML X-Axis Date Labels -->
            <div class="h-6 flex items-center justify-around px-1 pt-1.5">
              <span
                v-for="(d, idx) in dailyList"
                :key="'lbl-' + d.date"
                class="flex-1 text-center text-[10px] font-bold truncate tabular-nums"
                :class="hoveredDay?.date === d.date ? 'text-slate-900' : 'text-slate-500'"
                dir="rtl"
              >
                {{ showDayLabel(idx) ? d.jalali : '' }}
              </span>
            </div>
          </div>
        </div>
      </div>
      <div v-else class="text-xs text-slate-400 py-10 text-center">داده‌ای برای رسم نمودار روزانه ثبت نشده است.</div>
    </div>

    <!-- 2. Interactive 24-Hour Tehran Activity Chart -->
    <div class="xl:col-span-5 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between gap-3.5">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h4 class="text-xs sm:text-sm font-extrabold text-slate-900">توزیع ۲۴ ساعته حضور کاربران (تهران)</h4>
          <p class="text-[11px] text-slate-400 mt-0.5">سبز تیره: اوج حضور · سبز: ساعت کاری (۸–۱۷) · بنفش: خارج ساعت کاری</p>
        </div>
      </div>

      <!-- Working-Hours vs After-Hours B2B Insight Pills -->
      <div class="flex flex-wrap items-center gap-1.5 text-[10px] font-bold tabular-nums">
        <span class="px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200/70 text-emerald-900">
          ساعت کاری: {{ fa(hourlySummary.workPct) }}٪ ({{ fa(hourlySummary.workSessions) }})
        </span>
        <span class="px-2 py-1 rounded-lg bg-indigo-50 border border-indigo-200/70 text-indigo-900">
          خارج ساعت کاری: {{ fa(hourlySummary.afterPct) }}٪ ({{ fa(hourlySummary.afterSessions) }})
        </span>
        <span class="px-2 py-1 rounded-lg bg-slate-900 text-white">
          <template v-if="hoveredHour">
            ساعت {{ fa(String(hoveredHour.hour).padStart(2, '0')) }}:۰۰ — {{ fa(hoveredHour.sessions) }} نشست ({{ fa(hoveredHour.pct) }}٪)
          </template>
          <template v-else>
            اوج: ساعت {{ fa(hourlySummary.peakHour) }} ({{ fa(hourlySummary.peakCount) }} نشست)
          </template>
        </span>
      </div>

      <!-- 24 Crisp Interactive Columns -->
      <div class="relative pt-2 select-none" dir="ltr">
        <div class="relative h-44 flex flex-col">
          <div class="relative flex-1 border-b border-slate-200">
            <!-- Working-Hours Shaded Background Band (hours 8..17 => 8/24=33.3% to 18/24=75%) -->
            <div
              class="absolute inset-y-0 bg-emerald-50/55 border-x border-dashed border-emerald-200/80 pointer-events-none"
              style="left: 33.33%; width: 41.66%;"
            >
              <span class="absolute top-1 left-1/2 -translate-x-1/2 text-[9px] font-bold text-emerald-700/70 whitespace-nowrap" dir="rtl">
                ساعت کاری
              </span>
            </div>

            <!-- Horizontal gridlines -->
            <div class="absolute inset-0 flex flex-col justify-between pointer-events-none">
              <div class="border-t border-dashed border-slate-200/80 w-full" />
              <div class="border-t border-dashed border-slate-200/80 w-full" />
              <div class="w-full" />
            </div>

            <!-- 24 Bars -->
            <div class="relative z-10 h-full flex items-end gap-[3px] px-0.5 pt-5">
              <div
                v-for="h in hourlyList"
                :key="h.hour"
                class="flex-1 h-full flex flex-col items-center justify-end cursor-pointer group"
                @mouseenter="hoveredHour = h"
                @mouseleave="hoveredHour = null"
                @click="hoveredHour = hoveredHour?.hour === h.hour ? null : h"
              >
                <div
                  class="w-full rounded-t-md transition-all duration-200"
                  :class="hourBarClass(h)"
                  :style="{ height: `${Math.max(h.sessions > 0 ? 8 : 3, Math.round((h.sessions / hourlyMax) * 100))}%` }"
                />
              </div>
            </div>
          </div>

          <!-- Crisp HTML X-Axis Hour Ticks -->
          <div class="h-6 flex items-center pt-1.5">
            <span
              v-for="h in hourlyList"
              :key="'hlbl-' + h.hour"
              class="flex-1 text-center text-[10px] font-bold tabular-nums"
              :class="hoveredHour?.hour === h.hour ? 'text-slate-900' : 'text-slate-400'"
            >
              {{ h.hour % 3 === 0 ? fa(h.hour) : '' }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { toPersianDigits } from '~/utils/digits'

const props = defineProps<{
  dailyTrend: Array<{ date: string; jalali: string; sessions: number; unique_visitors: number; pageviews: number; conversions: number }>
  hourlyDistribution: Array<{ hour: number; sessions: number; conversions: number }>
}>()

const fa = (v: any) => toPersianDigits(String(v ?? ''))

const dailyModes = [
  { id: 'sessions', label: 'نشست و یکتا' },
  { id: 'pageviews', label: 'بازدید صفحه' },
  { id: 'conversions', label: 'تبدیل‌ها' }
] as const
const dailyMode = ref<'sessions' | 'pageviews' | 'conversions'>('sessions')
const hoveredDay = ref<any>(null)
const hoveredHour = ref<any>(null)

const dailyList = computed(() => props.dailyTrend || [])
const metricVal = (d: any) => {
  if (dailyMode.value === 'pageviews') return Number(d.pageviews || 0)
  if (dailyMode.value === 'conversions') return Number(d.conversions || 0)
  return Number(d.sessions || 0)
}
const activeUnit = computed(() => (dailyMode.value === 'pageviews' ? 'صفحه' : dailyMode.value === 'conversions' ? 'تبدیل' : 'نشست'))

const dailyMax = computed(() => Math.max(1, ...dailyList.value.map((d) => Math.max(metricVal(d), dailyMode.value === 'sessions' ? Number(d.unique_visitors || 0) : 0))))

const dailyStats = computed(() => {
  const list = dailyList.value
  if (!list.length) return { peakJalali: '—', peakVal: 0, avg: 0, total: 0 }
  let total = 0
  let peak = list[0]
  for (const d of list) {
    total += metricVal(d)
    if (metricVal(d) >= metricVal(peak)) peak = d
  }
  return {
    peakJalali: peak.jalali,
    peakVal: metricVal(peak),
    avg: Math.round((total / list.length) * 10) / 10,
    total
  }
})

const showDayLabel = (idx: number) => {
  const n = dailyList.value.length
  if (n <= 10) return true
  const step = Math.ceil(n / 7)
  return idx === 0 || idx === n - 1 || idx % step === 0
}

const barColorClass = (d: any, _idx: number) => {
  const isHovered = hoveredDay.value?.date === d.date
  if (dailyMode.value === 'conversions') return isHovered ? 'bg-amber-600' : 'bg-amber-400/90'
  if (dailyMode.value === 'pageviews') return isHovered ? 'bg-sky-700' : 'bg-sky-500/80'
  return isHovered ? 'bg-najmgreen shadow-sm' : 'bg-emerald-500/80 group-hover:bg-emerald-600'
}

const visitorLinePoints = computed(() => {
  const list = dailyList.value
  if (list.length < 2) return ''
  const max = dailyMax.value
  return list
    .map((d, i) => {
      const x = ((i + 0.5) / list.length) * 100
      const y = 100 - (Number(d.unique_visitors || 0) / max) * 100
      return `${x.toFixed(2)},${Math.max(2, Math.min(98, y)).toFixed(2)}`
    })
    .join(' ')
})

const visitorAreaPath = computed(() => {
  const list = dailyList.value
  if (list.length < 2) return ''
  const max = dailyMax.value
  const pts = list.map((d, i) => {
    const x = ((i + 0.5) / list.length) * 100
    const y = Math.max(2, Math.min(98, 100 - (Number(d.unique_visitors || 0) / max) * 100))
    return { x, y }
  })
  return `M ${pts[0].x.toFixed(2)},100 ` + pts.map((p) => `L ${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ') + ` L ${pts[pts.length - 1].x.toFixed(2)},100 Z`
})

const hourlyMax = computed(() => Math.max(1, ...(props.hourlyDistribution || []).map((h) => Number(h.sessions || 0))))
const hourlyTotal = computed(() => (props.hourlyDistribution || []).reduce((acc, h) => acc + Number(h.sessions || 0), 0))

const hourlyList = computed(() =>
  (props.hourlyDistribution || []).map((h) => ({
    ...h,
    pct: hourlyTotal.value > 0 ? Math.round((h.sessions / hourlyTotal.value) * 100) : 0,
    isWork: h.hour >= 8 && h.hour <= 17,
    isPeak: h.sessions > 0 && h.sessions >= hourlyMax.value * 0.8
  }))
)

const hourlySummary = computed(() => {
  let workSessions = 0
  let afterSessions = 0
  let peakHour = 12
  let peakCount = 0
  for (const h of hourlyList.value) {
    if (h.isWork) workSessions += h.sessions
    else afterSessions += h.sessions
    if (h.sessions > peakCount) {
      peakCount = h.sessions
      peakHour = h.hour
    }
  }
  const total = Math.max(1, workSessions + afterSessions)
  return {
    workSessions,
    afterSessions,
    workPct: Math.round((workSessions / total) * 100),
    afterPct: Math.round((afterSessions / total) * 100),
    peakHour,
    peakCount
  }
})

const hourBarClass = (h: any) => {
  if (hoveredHour.value?.hour === h.hour) return 'bg-slate-900 scale-x-110'
  if (h.sessions === 0) return 'bg-slate-200/70'
  if (h.isPeak) return 'bg-najmgreen'
  return h.isWork ? 'bg-emerald-400 group-hover:bg-emerald-500' : 'bg-indigo-400 group-hover:bg-indigo-500'
}
</script>
