<!-- components/dash/telemetry/AnalyticsReportCharts.vue -->
<template>
  <div v-if="db" class="space-y-4 font-d4 text-slate-900">
    <!-- Auto-Generated AI Executive Diagnostic Insights -->
    <div v-if="db.ai_insights?.length" class="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <h4 class="text-xs sm:text-sm font-extrabold text-slate-900">یافته‌ها و هشدارهای هوشمند (AI Diagnostics)</h4>
        <span class="text-[10px] text-slate-400">استخراج خودکار از رفتار و سرعت واقعی</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        <div
          v-for="(ins, idx) in db.ai_insights"
          :key="idx"
          class="p-3 rounded-xl border text-xs space-y-1"
          :class="ins.severity === 'high'
            ? 'bg-rose-50/70 border-rose-200 text-rose-950'
            : ins.severity === 'medium'
              ? 'bg-amber-50/70 border-amber-200 text-amber-950'
              : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'"
        >
          <div class="font-extrabold">{{ ins.title }}</div>
          <p class="text-[11px] opacity-80 leading-relaxed">{{ ins.detail }}</p>
        </div>
      </div>
    </div>

    <!-- Row 1: Daily Trend SVG Chart + 24-Hour Tehran Activity Chart -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <!-- Daily Trend SVG Area/Bar Chart -->
      <div class="lg:col-span-7 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h4 class="text-xs sm:text-sm font-extrabold text-slate-900">روند روزانه نشست‌ها و کاربران یکتا (وقت تهران)</h4>
            <p class="text-[10px] text-slate-400 mt-0.5">ستون سبز: نشست‌ها · خط تیره: بازدیدکننده یکتا</p>
          </div>
          <span v-if="hoveredDay" class="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-bold tabular-nums">
            {{ hoveredDay.jalali }}: {{ fa(hoveredDay.sessions) }} نشست · {{ fa(hoveredDay.unique_visitors) }} یکتا
          </span>
        </div>

        <div v-if="dailyTrend.length" class="w-full overflow-x-auto">
          <svg viewBox="0 0 560 175" class="w-full h-44 min-w-[360px]">
            <defs>
              <linearGradient id="najmAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#014439" stop-opacity="0.22" />
                <stop offset="100%" stop-color="#014439" stop-opacity="0.01" />
              </linearGradient>
            </defs>
            <!-- Horizontal gridlines -->
            <line v-for="g in [30, 75, 120]" :key="g" x1="20" :y1="g" x2="545" :y2="g" stroke="#e2e8f0" stroke-dasharray="3 3" />
            <!-- Area under unique visitors -->
            <path v-if="visitorAreaPath" :d="visitorAreaPath" fill="url(#najmAreaGrad)" />
            <!-- Session Bars -->
            <g v-for="(d, i) in dailyBars" :key="d.date" @mouseenter="hoveredDay = d" @mouseleave="hoveredDay = null" class="cursor-pointer">
              <rect
                :x="d.bx"
                :y="d.by"
                :width="d.bw"
                :height="d.bh"
                rx="4"
                :fill="hoveredDay?.date === d.date ? '#014439' : '#10b981'"
                :opacity="hoveredDay?.date === d.date ? 1 : 0.72"
              />
              <text
                v-if="dailyBars.length <= 12 || i % Math.ceil(dailyBars.length / 8) === 0 || i === dailyBars.length - 1"
                :x="d.cx"
                y="162"
                text-anchor="middle"
                font-size="9"
                fill="#64748b"
              >{{ d.jalali }}</text>
            </g>
            <!-- Unique Visitors Polyline -->
            <polyline v-if="visitorLinePoints" :points="visitorLinePoints" fill="none" stroke="#0f172a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
            <circle v-for="d in dailyBars" :key="'pt-' + d.date" :cx="d.cx" :cy="d.vy" r="3" fill="#0f172a" stroke="#fff" stroke-width="1.5" />
          </svg>
        </div>
        <div v-else class="text-xs text-slate-400 py-8 text-center">داده‌ای برای رسم نمودار روزانه ثبت نشده است.</div>
      </div>

      <!-- 24-Hour Tehran Activity Bar Chart -->
      <div class="lg:col-span-5 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h4 class="text-xs sm:text-sm font-extrabold text-slate-900">توزیع ساعتی حضور کاربران (۲۴ ساعت تهران)</h4>
            <p class="text-[10px] text-slate-400 mt-0.5">ساعت‌های اوج حضور مشتریان به رنگ سبز تیره</p>
          </div>
          <span v-if="hoveredHour" class="px-2 py-0.5 rounded-lg bg-slate-900 text-white text-[10px] font-bold tabular-nums">
            ساعت {{ fa(hoveredHour.hour) }}: {{ fa(hoveredHour.sessions) }} نشست
          </span>
        </div>

        <svg viewBox="0 0 360 175" class="w-full h-44">
          <g v-for="h in hourlyBars" :key="h.hour" @mouseenter="hoveredHour = h" @mouseleave="hoveredHour = null" class="cursor-pointer">
            <rect
              :x="h.x"
              :y="h.y"
              width="10"
              :height="Math.max(3, h.height)"
              rx="3"
              :fill="h.isPeak ? '#014439' : (h.sessions > 0 ? '#34d399' : '#e2e8f0')"
            />
            <text v-if="h.hour % 3 === 0" :x="h.x + 5" y="164" text-anchor="middle" font-size="9" fill="#64748b">{{ fa(h.hour) }}</text>
          </g>
        </svg>
      </div>
    </div>

    <!-- Row 2: 5-Step Conversion Funnel + Cohort/Quality Breakdown -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <!-- Conversion Funnel -->
      <div class="lg:col-span-7 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
        <div class="flex items-center justify-between">
          <h4 class="text-xs sm:text-sm font-extrabold text-slate-900">قیف ۵ مرحله‌ای تبدیل کاربر (Conversion Funnel)</h4>
          <span class="text-[10px] text-slate-400">نرخ ماندگاری بین مراحل</span>
        </div>
        <div class="space-y-2.5">
          <div v-for="(stage, idx) in (db.funnel_stages || [])" :key="stage.id" class="space-y-1">
            <div class="flex items-center justify-between text-xs gap-2">
              <span class="font-bold text-slate-800">{{ fa(idx + 1) }}. {{ stage.label }}</span>
              <span class="tabular-nums text-[11px] font-extrabold text-slate-700">
                {{ fa(stage.sessions) }} نشست
                <span class="text-slate-400 font-normal">({{ fa(stage.pct_of_total) }}٪)</span>
              </span>
            </div>
            <div class="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                class="h-full rounded-full transition-all duration-500"
                :class="idx === 4 ? 'bg-amber-500' : 'bg-najmgreen'"
                :style="{ width: `${Math.max(stage.sessions > 0 ? 4 : 0, stage.pct_of_total)}%` }"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Engagement Depth, New vs Returning & Languages -->
      <div class="lg:col-span-5 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-3.5">
        <h4 class="text-xs sm:text-sm font-extrabold text-slate-900">کیفیت تعامل، زبان و بازگشت کاربران</h4>

        <!-- New vs Returning -->
        <div class="grid grid-cols-2 gap-2 text-xs">
          <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <div class="text-[10px] text-slate-500">کاربران جدید</div>
            <div class="text-lg font-black text-slate-900 tabular-nums">{{ fa(db.cohort_and_quality?.new_vs_returning?.new_sessions ?? 0) }}</div>
          </div>
          <div class="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/70">
            <div class="text-[10px] text-emerald-800">کاربران بازگشتی</div>
            <div class="text-lg font-black text-najmgreen tabular-nums">
              {{ fa(db.cohort_and_quality?.new_vs_returning?.returning_sessions ?? 0) }}
              <span class="text-[10px] font-bold">({{ fa(db.cohort_and_quality?.new_vs_returning?.returning_pct ?? 0) }}٪)</span>
            </div>
          </div>
        </div>

        <!-- Engagement Tiers -->
        <div class="space-y-1.5 text-[11px]">
          <div class="text-[10px] font-bold text-slate-500">عمق مطالعه نشست‌ها</div>
          <div class="grid grid-cols-2 gap-1.5">
            <div class="px-2.5 py-1.5 rounded-lg bg-rose-50/60 border border-rose-200/60 flex justify-between">
              <span>پرش (۰–۵ث)</span><strong class="tabular-nums">{{ fa(db.cohort_and_quality?.engagement_tiers?.bounce_0_5s ?? 0) }}</strong>
            </div>
            <div class="px-2.5 py-1.5 rounded-lg bg-amber-50/60 border border-amber-200/60 flex justify-between">
              <span>مرور سریع (۵–۳۰ث)</span><strong class="tabular-nums">{{ fa(db.cohort_and_quality?.engagement_tiers?.skim_5_30s ?? 0) }}</strong>
            </div>
            <div class="px-2.5 py-1.5 rounded-lg bg-sky-50/60 border border-sky-200/60 flex justify-between">
              <span>مطالعه (۳۰–۱۲۰ث)</span><strong class="tabular-nums">{{ fa(db.cohort_and_quality?.engagement_tiers?.read_30_120s ?? 0) }}</strong>
            </div>
            <div class="px-2.5 py-1.5 rounded-lg bg-emerald-50/70 border border-emerald-200/70 flex justify-between">
              <span>عمیق (+۲ دقیقه)</span><strong class="tabular-nums">{{ fa(db.cohort_and_quality?.engagement_tiers?.deep_gt_120s ?? 0) }}</strong>
            </div>
          </div>
        </div>

        <!-- Languages -->
        <div class="flex items-center gap-2 text-[11px]">
          <span class="px-2.5 py-1 rounded-lg bg-slate-100 font-bold">🇮🇷 فارسی: {{ fa(db.cohort_and_quality?.languages?.fa?.pct ?? 0) }}٪</span>
          <span class="px-2.5 py-1 rounded-lg bg-slate-100 font-bold">🇬🇧 EN: {{ fa(db.cohort_and_quality?.languages?.en?.pct ?? 0) }}٪</span>
          <span class="px-2.5 py-1 rounded-lg bg-slate-100 font-bold">🇸🇦 AR: {{ fa(db.cohort_and_quality?.languages?.ar?.pct ?? 0) }}٪</span>
        </div>
      </div>
    </div>

    <!-- Row 3: Deep Per-Page Engagement Table -->
    <div v-if="db.top_pages_engagement?.length" class="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
      <div class="flex items-center justify-between">
        <h4 class="text-xs sm:text-sm font-extrabold text-slate-900">عملکرد عمیق صفحات (زمان مطالعه، اسکرول و نرخ خروج)</h4>
        <span class="text-[10px] text-slate-400">۱۵ صفحه پربازدید</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-xs text-right border-collapse">
          <thead>
            <tr class="border-b border-slate-200 text-[10px] text-slate-500">
              <th class="py-2 px-2">مسیر صفحه</th>
              <th class="py-2 px-2">بازدید</th>
              <th class="py-2 px-2">نشست یکتا</th>
              <th class="py-2 px-2">میانگین مکث</th>
              <th class="py-2 px-2">اسکرول</th>
              <th class="py-2 px-2">نرخ خروج</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="p in db.top_pages_engagement" :key="p.path" class="hover:bg-slate-50/70">
              <td class="py-2 px-2 font-mono text-[11px] text-slate-800" dir="ltr">{{ p.path }}</td>
              <td class="py-2 px-2 font-bold tabular-nums">{{ fa(p.views) }}</td>
              <td class="py-2 px-2 tabular-nums text-slate-600">{{ fa(p.unique_sessions) }}</td>
              <td class="py-2 px-2 tabular-nums text-slate-700">{{ p.avg_dwell_sec != null ? `${fa(p.avg_dwell_sec)} ث` : '—' }}</td>
              <td class="py-2 px-2 tabular-nums text-emerald-700 font-bold">{{ p.avg_scroll_pct != null ? `${fa(p.avg_scroll_pct)}٪` : '—' }}</td>
              <td class="py-2 px-2 tabular-nums" :class="p.exit_rate_pct >= 70 ? 'text-rose-700 font-bold' : 'text-slate-600'">{{ fa(p.exit_rate_pct) }}٪</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Row 4: Top User Journeys + Top Clicked CTAs -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-2.5">
        <h4 class="text-xs sm:text-sm font-extrabold text-slate-900">پرتکرارترین مسیرهای حرکت کاربران (Top Journeys)</h4>
        <div v-if="db.navigation_flows?.top_paths?.length" class="space-y-1.5">
          <div v-for="(item, i) in db.navigation_flows.top_paths" :key="i" class="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2 text-xs">
            <span class="font-mono text-[11px] text-slate-700 truncate" dir="ltr">{{ item.path }}</span>
            <span class="shrink-0 font-bold text-najmgreen tabular-nums">{{ fa(item.sessions) }} نشست</span>
          </div>
        </div>
        <div v-else class="text-xs text-slate-400">مسیری ثبت نشده است.</div>
      </div>

      <div class="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-2.5">
        <h4 class="text-xs sm:text-sm font-extrabold text-slate-900">پرتکرارترین دکمه‌ها و المان‌های کلیک‌شده (Top CTAs)</h4>
        <div v-if="db.top_clicked_elements?.length" class="space-y-1.5">
          <div v-for="(c, i) in db.top_clicked_elements.slice(0, 10)" :key="i" class="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2 text-xs">
            <div class="min-w-0">
              <div class="font-bold text-slate-800 truncate">{{ c.label }}</div>
              <div class="text-[10px] font-mono text-slate-400 truncate" dir="ltr">{{ c.path }}</div>
            </div>
            <span class="shrink-0 font-bold text-sky-700 tabular-nums">{{ fa(c.clicks) }} کلیک</span>
          </div>
        </div>
        <div v-else class="text-xs text-slate-400">کلیک دکمه‌ای در این بازه ثبت نشده است.</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { toPersianDigits } from '~/utils/digits'

const props = defineProps<{ report: any }>()
const fa = (v: any) => toPersianDigits(String(v ?? ''))

const db = computed(() => props.report?.deep_behavior || null)
const hoveredDay = ref<any>(null)
const hoveredHour = ref<any>(null)

const dailyTrend = computed(() => db.value?.daily_trend || [])

const dailyBars = computed(() => {
  const list = dailyTrend.value
  if (!list.length) return []
  const maxVal = Math.max(1, ...list.map((d: any) => Math.max(d.sessions, d.unique_visitors)))
  const left = 24
  const width = 520
  const step = width / list.length
  const bw = Math.min(28, Math.max(6, step * 0.52))
  return list.map((d: any, i: number) => {
    const cx = left + step * i + step / 2
    const bh = Math.max(4, (d.sessions / maxVal) * 115)
    const by = 142 - bh
    const vy = 142 - (d.unique_visitors / maxVal) * 115
    return { ...d, cx, bx: cx - bw / 2, by, bw, bh, vy }
  })
})

const visitorLinePoints = computed(() => dailyBars.value.map((d: any) => `${d.cx.toFixed(1)},${d.vy.toFixed(1)}`).join(' '))

const visitorAreaPath = computed(() => {
  const pts = dailyBars.value
  if (pts.length < 2) return ''
  const first = pts[0]
  const last = pts[pts.length - 1]
  return `M ${first.cx},142 ` + pts.map((d: any) => `L ${d.cx.toFixed(1)},${d.vy.toFixed(1)}`).join(' ') + ` L ${last.cx},142 Z`
})

const hourlyBars = computed(() => {
  const list = db.value?.hourly_distribution || []
  const maxVal = Math.max(1, ...list.map((h: any) => h.sessions))
  return list.map((h: any, i: number) => {
    const height = (h.sessions / maxVal) * 120
    return {
      ...h,
      x: 12 + i * 14.2,
      y: 145 - Math.max(3, height),
      height,
      isPeak: h.sessions > 0 && h.sessions >= maxVal * 0.75
    }
  })
})
</script>
