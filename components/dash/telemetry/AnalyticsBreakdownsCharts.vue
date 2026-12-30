<!-- components/dash/telemetry/AnalyticsBreakdownsCharts.vue -->
<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 font-d4 text-slate-900">
    <!-- 1. Traffic Sources Donut Chart -->
    <div class="lg:col-span-5 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-3.5">
      <div class="flex items-center justify-between gap-2">
        <div>
          <h4 class="text-xs sm:text-sm font-extrabold text-slate-900">سهم کانال‌های ورودی (Traffic Mix)</h4>
          <p class="text-[11px] text-slate-400 mt-0.5">تفکیک گوگل، چت‌جی‌پی‌تی، مستقیم و ارجاعی</p>
        </div>
        <span class="text-[10px] font-bold text-slate-500 tabular-nums">{{ fa(totalSourceSessions) }} نشست</span>
      </div>

      <div v-if="sourceSlices.length" class="flex flex-col sm:flex-row items-center gap-4">
        <!-- Fixed-Aspect Circular Donut (zero distortion) -->
        <div class="relative w-36 h-36 shrink-0">
          <svg viewBox="0 0 140 140" class="w-36 h-36 -rotate-90">
            <circle cx="70" cy="70" r="52" fill="none" stroke="#f1f5f9" stroke-width="18" />
            <circle
              v-for="(s, idx) in sourceSlices"
              :key="s.key"
              cx="70"
              cy="70"
              r="52"
              fill="none"
              :stroke="s.color"
              :stroke-width="hoveredSource === idx ? 21 : 18"
              :stroke-dasharray="`${s.dash} ${CIRCUMFERENCE}`"
              :stroke-dashoffset="-s.offset"
              class="transition-all duration-200 cursor-pointer"
              @mouseenter="hoveredSource = idx"
              @mouseleave="hoveredSource = null"
            />
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
            <span class="text-lg font-black text-slate-900 tabular-nums leading-none">
              {{ hoveredSource !== null ? `${fa(sourceSlices[hoveredSource].pct)}٪` : fa(totalSourceSessions) }}
            </span>
            <span class="text-[10px] font-bold text-slate-500 mt-1 truncate max-w-[90px]">
              {{ hoveredSource !== null ? sourceSlices[hoveredSource].label : 'کل نشست‌ها' }}
            </span>
          </div>
        </div>

        <!-- Interactive Legend -->
        <div class="flex-1 w-full space-y-1.5">
          <div
            v-for="(s, idx) in sourceSlices"
            :key="'leg-' + s.key"
            class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs transition cursor-pointer"
            :class="hoveredSource === idx ? 'bg-slate-100' : 'hover:bg-slate-50'"
            @mouseenter="hoveredSource = idx"
            @mouseleave="hoveredSource = null"
          >
            <div class="flex items-center gap-2 min-w-0">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: s.color }" />
              <span class="font-bold text-slate-700 truncate">{{ s.label }}</span>
            </div>
            <div class="shrink-0 tabular-nums text-[11px]">
              <strong class="text-slate-900">{{ fa(s.sessions) }}</strong>
              <span class="text-slate-400 mr-1">({{ fa(s.pct) }}٪)</span>
            </div>
          </div>
        </div>
      </div>
      <div v-else class="text-xs text-slate-400 py-8 text-center">داده منبع ورودی ثبت نشده است.</div>
    </div>

    <!-- 2. Devices Split + Top Landing Pages Bar Chart -->
    <div class="lg:col-span-7 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
      <!-- Device Split Stacked Bar -->
      <div class="space-y-2">
        <div class="flex items-center justify-between gap-2">
          <h4 class="text-xs sm:text-sm font-extrabold text-slate-900">تفکیک دستگاه‌ها و صفحات فرود برتر</h4>
          <div class="flex items-center gap-2.5 text-[11px] font-bold">
            <span v-for="dev in deviceBars" :key="dev.key" class="inline-flex items-center gap-1.5 text-slate-700 tabular-nums">
              <span class="w-2 h-2 rounded-full" :style="{ backgroundColor: dev.color }" />
              {{ dev.label }}: {{ fa(dev.pct) }}٪
            </span>
          </div>
        </div>
        <div v-if="deviceBars.length" class="h-3 w-full rounded-full bg-slate-100 overflow-hidden flex gap-0.5">
          <div
            v-for="dev in deviceBars"
            :key="'bar-' + dev.key"
            class="h-full transition-all duration-500 first:rounded-r-full last:rounded-l-full"
            :style="{ width: `${Math.max(dev.pct, 2)}%`, backgroundColor: dev.color }"
            :title="`${dev.label}: ${fa(dev.sessions)} نشست (${fa(dev.pct)}٪)`"
          />
        </div>
      </div>

      <!-- Top Landing Pages Horizontal Bar Chart -->
      <div class="space-y-2 pt-1 border-t border-slate-100">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-extrabold text-slate-700">صفحات فرود برتر (اولین صفحه‌ای که کاربر وارد می‌شود)</span>
          <span class="text-[10px] text-slate-400">۶ صفحه اول</span>
        </div>
        <div v-if="landingBars.length" class="space-y-2">
          <div v-for="lp in landingBars" :key="lp.key" class="space-y-1">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="font-mono text-[11px] text-slate-800 truncate" dir="ltr">{{ lp.key }}</span>
              <span class="shrink-0 tabular-nums text-[11px] font-bold text-slate-700">
                {{ fa(lp.sessions) }} نشست
                <span class="text-slate-400 font-normal">({{ fa(lp.pct) }}٪)</span>
              </span>
            </div>
            <div class="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                class="h-full rounded-full bg-gradient-to-l from-najmgreen to-emerald-400 transition-all duration-500"
                :style="{ width: `${Math.max(4, lp.barWidth)}%` }"
              />
            </div>
          </div>
        </div>
        <div v-else class="text-xs text-slate-400 py-4 text-center">داده صفحه فرود ثبت نشده است.</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { toPersianDigits } from '~/utils/digits'

const props = defineProps<{
  breakdowns: {
    by_source?: Array<{ key: string; sessions: number; percentage: number | null }>
    by_device?: Array<{ key: string; sessions: number; percentage: number | null }>
    by_landing_page?: Array<{ key: string; sessions: number; percentage: number | null }>
  } | null
}>()

const fa = (v: any) => toPersianDigits(String(v ?? ''))
const hoveredSource = ref<number | null>(null)
const CIRCUMFERENCE = 2 * Math.PI * 52

const SOURCE_PALETTE = ['#014439', '#8b5cf6', '#0ea5e9', '#f59e0b', '#10b981', '#64748b']

function formatSourceLabel(raw: string): string {
  const s = (raw || '').toLowerCase()
  if (!s || s === 'unknown' || s === 'direct') return 'ورود مستقیم / نامشخص'
  if (s.includes('chatgpt') || s.includes('openai')) return 'ChatGPT (AI)'
  if (s.includes('perplexity') || s.includes('claude') || s.includes('gemini')) return 'موتورهای AI'
  if (s.includes('google')) return 'جستجوی گوگل'
  if (s.includes('bing') || s.includes('yandex')) return 'سایر موتورهای جستجو'
  if (s.includes('instagram') || s.includes('t.me') || s.includes('linkedin') || s.includes('whatsapp')) return 'شبکه‌های اجتماعی'
  return raw
}

const totalSourceSessions = computed(() =>
  (props.breakdowns?.by_source || []).reduce((acc, item) => acc + Number(item.sessions || 0), 0)
)

const sourceSlices = computed(() => {
  const raw = props.breakdowns?.by_source || []
  if (!raw.length || totalSourceSessions.value <= 0) return []
  const top = raw.slice(0, 5)
  const restSessions = raw.slice(5).reduce((a, b) => a + Number(b.sessions || 0), 0)
  const merged = restSessions > 0 ? [...top, { key: 'other', sessions: restSessions, percentage: null }] : top

  let offset = 0
  return merged.map((item, idx) => {
    const pct = Math.round((item.sessions / totalSourceSessions.value) * 1000) / 10
    const dash = (item.sessions / totalSourceSessions.value) * CIRCUMFERENCE
    const slice = {
      key: item.key,
      label: item.key === 'other' ? 'سایر منابع' : formatSourceLabel(item.key),
      sessions: item.sessions,
      pct,
      dash,
      offset,
      color: SOURCE_PALETTE[idx % SOURCE_PALETTE.length]
    }
    offset += dash
    return slice
  })
})

const deviceBars = computed(() => {
  const raw = props.breakdowns?.by_device || []
  const total = raw.reduce((a, b) => a + Number(b.sessions || 0), 0)
  if (!total) return []
  const mapMeta: Record<string, { label: string; color: string }> = {
    mobile: { label: 'موبایل', color: '#014439' },
    desktop: { label: 'دسکتاپ', color: '#0ea5e9' },
    tablet: { label: 'تبلت', color: '#f59e0b' }
  }
  return raw.map((d) => {
    const k = String(d.key || '').toLowerCase()
    const meta = mapMeta[k] || { label: d.key || 'سایر', color: '#94a3b8' }
    return {
      key: d.key,
      label: meta.label,
      color: meta.color,
      sessions: d.sessions,
      pct: Math.round((d.sessions / total) * 100)
    }
  })
})

const landingBars = computed(() => {
  const raw = (props.breakdowns?.by_landing_page || []).slice(0, 6)
  const max = Math.max(1, ...raw.map((l) => Number(l.sessions || 0)))
  const total = (props.breakdowns?.by_landing_page || []).reduce((a, b) => a + Number(b.sessions || 0), 0)
  return raw.map((l) => ({
    key: l.key,
    sessions: l.sessions,
    pct: total > 0 ? Math.round((l.sessions / total) * 100) : 0,
    barWidth: Math.round((l.sessions / max) * 100)
  }))
})
</script>
