<!-- components/dash/telemetry/AnalyticsReportStudio.vue -->
<template>
  <div class="space-y-4 font-d4 text-slate-900">
    <!-- Top Controls & Export Bar -->
    <div class="p-3.5 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-3.5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 class="text-sm sm:text-base font-extrabold text-slate-900">گزارش‌ساز رسمی و تحلیل عمیق</h3>
          <p class="text-[11px] text-slate-500 mt-0.5">
            مبنای هفتهٔ ایرانی (شنبه تا جمعه به وقت تهران)، تفکیک تبدیل‌ها بدون شمارش تکراری و میانه/صدک سرعت صفحات
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-1.5 print:hidden">
          <button
            type="button"
            @click="copyAiMarkdown"
            :disabled="!report"
            class="h-9 px-3 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 text-xs font-bold transition cursor-pointer disabled:opacity-40"
            title="کپی پکیج کامل Markdown آماده برای تحویل به هوش مصنوعی (Claude / ChatGPT / Codex)"
          >
            {{ copiedAi ? '✓ پکیج AI کپی شد' : 'کپی پکیج کامل AI' }}
          </button>
          <button
            type="button"
            @click="printPdfReport"
            :disabled="!report"
            class="h-9 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold transition cursor-pointer disabled:opacity-40"
          >
            خروجی PDF / چاپ
          </button>
          <button
            type="button"
            @click="copySummaryText"
            :disabled="!report"
            class="h-9 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition cursor-pointer disabled:opacity-40"
          >
            {{ copiedSummary ? '✓ کپی شد' : 'کپی خلاصه' }}
          </button>
          <button
            type="button"
            @click="downloadFormat('md')"
            class="h-9 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition cursor-pointer"
          >
            MD (AI)
          </button>
          <button
            type="button"
            @click="downloadFormat('csv')"
            class="h-9 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition cursor-pointer"
          >
            CSV
          </button>
          <button
            type="button"
            @click="downloadFormat('json')"
            class="h-9 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition cursor-pointer"
          >
            JSON
          </button>
          <button
            type="button"
            @click="loadReport"
            :disabled="loading"
            class="h-9 px-3.5 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
          >
            {{ loading ? 'در حال محاسبه...' : 'بروزرسانی' }}
          </button>
        </div>
      </div>

      <!-- Preset & Custom Date Pickers -->
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-2.5 border-t border-slate-100">
        <div class="flex items-center gap-1 overflow-x-auto p-1 rounded-xl bg-slate-100/80 custom-scrollbar text-xs">
          <button
            v-for="p in presets"
            :key="p.id"
            type="button"
            @click="selectPreset(p.id)"
            class="px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0"
            :class="preset === p.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-900'"
          >
            {{ p.label }}
          </button>
        </div>

        <div v-if="preset === 'custom'" class="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
          <DashJalaliDatePicker
            :model-value="customSince || null"
            placeholder="از تاریخ (شمسی)"
            @update:model-value="(v) => { customSince = v || '' }"
          />
          <DashJalaliDatePicker
            :model-value="customUntil || null"
            placeholder="تا تاریخ (شمسی)"
            @update:model-value="(v) => { customUntil = v || '' }"
          />
          <button
            type="button"
            @click="loadReport"
            class="h-9 px-3 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
          >
            اعمال بازه
          </button>
        </div>

        <div v-if="report?.meta?.range" class="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
          <span class="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200/80 font-mono" dir="ltr">
            {{ report.meta.range.since_tehran }} ← {{ report.meta.range.until_tehran }}
          </span>
          <span
            class="px-2 py-0.5 rounded-full font-bold text-[10px]"
            :class="report.meta.range.is_complete ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'"
          >
            {{ report.meta.range.is_complete ? 'بازهٔ کامل و بسته' : 'بازهٔ در حال تکمیل' }}
          </span>
        </div>
      </div>
    </div>

    <!-- Loading / Error -->
    <div v-if="loading && !report" class="p-12 text-center rounded-2xl bg-white border border-slate-200 text-xs text-slate-500">
      در حال استخراج گزارش تجمیعی و شاخص‌های سرعت...
    </div>

    <template v-else-if="report">
      <!-- 1. Overview KPIs + Period Comparison -->
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        <div class="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-1">
          <div class="text-[11px] text-slate-500">بازدیدکننده یکتا</div>
          <div class="flex items-baseline gap-2">
            <span class="text-xl font-extrabold font-mono text-emerald-700">{{ fmt(report.overview.unique_visitors) }}</span>
            <span v-if="report.comparison" class="text-[10px] font-bold" :class="deltaClass(report.comparison.unique_visitors_delta_pct)">
              {{ fmtDelta(report.comparison.unique_visitors_delta_pct) }}
            </span>
          </div>
        </div>

        <div class="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-1">
          <div class="text-[11px] text-slate-500">تعداد نشست‌ها</div>
          <div class="flex items-baseline gap-2">
            <span class="text-xl font-extrabold font-mono text-slate-900">{{ fmt(report.overview.sessions) }}</span>
            <span v-if="report.comparison" class="text-[10px] font-bold" :class="deltaClass(report.comparison.sessions_delta_pct)">
              {{ fmtDelta(report.comparison.sessions_delta_pct) }}
            </span>
          </div>
        </div>

        <div class="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-1">
          <div class="text-[11px] text-slate-500">بازدید صفحه</div>
          <div class="flex items-baseline gap-2">
            <span class="text-xl font-extrabold font-mono text-slate-900">{{ fmt(report.overview.pageviews) }}</span>
            <span v-if="report.comparison" class="text-[10px] font-bold" :class="deltaClass(report.comparison.pageviews_delta_pct)">
              {{ fmtDelta(report.comparison.pageviews_delta_pct) }}
            </span>
          </div>
        </div>

        <div class="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-1">
          <div class="text-[11px] text-slate-500">نرخ پرش</div>
          <div class="text-xl font-extrabold font-mono text-slate-900">
            {{ report.overview.bounce_rate_pct != null ? `${toFa(report.overview.bounce_rate_pct)}٪` : '—' }}
          </div>
        </div>

        <div class="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-1">
          <div class="text-[11px] text-slate-500">میانگین حضور</div>
          <div class="text-xl font-extrabold font-mono text-slate-900">
            {{ report.overview.avg_duration_seconds != null ? `${toFa(report.overview.avg_duration_seconds)} ثانیه` : '—' }}
          </div>
        </div>

        <div class="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1">
          <div class="text-[11px] text-emerald-800 font-bold">نرخ تبدیل واقعی</div>
          <div class="text-xl font-extrabold font-mono text-emerald-900">
            {{ report.conversions.phone_or_inquiry_conversion_rate_pct != null ? `${toFa(report.conversions.phone_or_inquiry_conversion_rate_pct)}٪` : '—' }}
          </div>
          <div class="text-[10px] text-emerald-700">تماس یا استعلام (بدون تکرار)</div>
        </div>
      </div>

      <!-- 2. Separated Conversions & Web Vitals (Mean vs Median p50 vs p75) -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <!-- Conversions Breakdown -->
        <div class="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <h4 class="text-sm font-extrabold text-slate-900">تفکیک دقیق تبدیل‌ها (Conversions)</h4>
            <button
              type="button"
              @click="showOfflineForm = !showOfflineForm"
              class="text-[11px] px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-najmgreen border border-emerald-200 font-bold transition cursor-pointer print:hidden"
            >
              {{ showOfflineForm ? 'بستن فرم' : '+ ثبت تماس / تبدیل آفلاین' }}
            </button>
          </div>

          <!-- 1-Click Manual Offline Conversion Logger (for desktop phone calls / WhatsApp) -->
          <div v-if="showOfflineForm" class="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/80 space-y-2 text-xs print:hidden">
            <div class="text-[11px] font-bold text-najmgreen">ثبت تبدیل آفلاین (مشتریانی که شماره را از سایت دیده و مستقیم زنگ زدند یا پیام دادند):</div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <select v-model="offlineDraft.channel" class="h-8 px-2 rounded-lg bg-white border border-slate-200 text-xs">
                <option value="phone_call">تماس تلفنی</option>
                <option value="whatsapp">پیام واتساپ</option>
                <option value="in_person">مراجعه حضوری</option>
                <option value="other">سایر</option>
              </select>
              <select v-model="offlineDraft.source" class="h-8 px-2 rounded-lg bg-white border border-slate-200 text-xs">
                <option value="google">از گوگل</option>
                <option value="chatgpt">از ChatGPT</option>
                <option value="direct">مستقیم / سایت</option>
                <option value="social">شبکه اجتماعی</option>
                <option value="referral">معرفی</option>
                <option value="unknown">نامشخص</option>
              </select>
              <input v-model.number="offlineDraft.count" type="number" min="1" max="50" class="h-8 px-2 rounded-lg bg-white border border-slate-200 text-xs font-mono" placeholder="تعداد" />
              <button
                type="button"
                @click="submitOfflineConversion"
                :disabled="savingOffline"
                class="h-8 px-3 rounded-lg bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {{ savingOffline ? 'در حال ثبت...' : 'ثبت در آمار' }}
              </button>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2.5 text-xs">
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div class="text-[11px] text-slate-500">کلیک تماس / کپی شماره</div>
              <div class="text-lg font-extrabold font-mono text-slate-900 mt-0.5">{{ fmt(report.conversions.phone_clicks.unique_sessions) }} نشست</div>
              <div class="text-[10px] text-slate-400">کل رویداد: {{ fmt(report.conversions.phone_clicks.events) }}</div>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div class="text-[11px] text-slate-500">استعلام موفق (تطبیق با CRM)</div>
              <div class="text-lg font-extrabold font-mono text-emerald-700 mt-0.5">{{ fmt(report.conversions.successful_inquiries.unique_sessions) }} مورد</div>
              <div class="text-[10px] text-slate-400">تأییدشده در CRM: {{ fmt(report.conversions.successful_inquiries.crm_verified_count ?? 0) }} · آفلاین دستی: {{ fmt(report.conversions.offline_manual?.total ?? 0) }}</div>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div class="text-[11px] text-slate-500">کلیک واتساپ</div>
              <div class="text-lg font-extrabold font-mono text-slate-900 mt-0.5">{{ fmt(report.conversions.whatsapp_clicks.unique_sessions) }} نشست</div>
              <div class="text-[10px] text-slate-400">کل رویداد: {{ fmt(report.conversions.whatsapp_clicks.events) }}</div>
            </div>
            <div class="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/80">
              <div class="text-[11px] text-emerald-800 font-bold">حداقل یک تماس یا استعلام</div>
              <div class="text-lg font-extrabold font-mono text-emerald-900 mt-0.5">{{ fmt(report.conversions.sessions_with_phone_or_inquiry) }} نشست</div>
              <div class="text-[10px] text-emerald-700">مبنای نرخ تبدیل یکتا</div>
            </div>
          </div>
        </div>

        <!-- Performance / Web Vitals -->
        <div class="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
          <div class="flex items-center justify-between">
            <h4 class="text-sm font-extrabold text-slate-900">سرعت واقعی کاربران (Mean vs Median)</h4>
            <span class="text-[10px] text-slate-400">میانه (p50) معیار دقیق‌تر است</span>
          </div>
          <div class="grid grid-cols-2 gap-2.5 text-xs">
            <div v-for="m in vitalsCards" :key="m.key" class="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold text-slate-600">{{ m.label }}</span>
                <span class="text-[10px] text-slate-400">{{ toFa(m.data.sample_count) }} نمونه</span>
              </div>
              <div class="text-base font-extrabold font-mono" :class="m.colorClass">
                {{ m.data.median_p50 != null ? `${toFa(m.data.median_p50)}${m.unit}` : 'بدون داده' }}
              </div>
              <div class="text-[10px] text-slate-500 font-mono">
                میانگین: {{ m.data.mean != null ? `${toFa(m.data.mean)}${m.unit}` : '—' }} · p75: {{ m.data.p75 != null ? `${toFa(m.data.p75)}${m.unit}` : '—' }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 3. Breakdowns: Source, Landing Page, Device (including unknown) -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div v-for="blk in breakdownCards" :key="blk.title" class="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5">
          <h4 class="text-xs font-extrabold text-slate-900">{{ blk.title }}</h4>
          <div v-if="!blk.items.length" class="py-6 text-center text-[11px] text-slate-400">داده‌ای ثبت نشده است</div>
          <div v-else class="space-y-2">
            <div v-for="item in blk.items.slice(0, 8)" :key="item.key" class="space-y-1 text-[11px]">
              <div class="flex items-center justify-between gap-2">
                <span class="truncate font-medium text-slate-700" dir="auto">{{ item.key }}</span>
                <span class="font-mono font-bold text-slate-900 shrink-0">
                  {{ toFa(item.sessions) }} ({{ item.percentage != null ? `${toFa(item.percentage)}٪` : '—' }})
                </span>
              </div>
              <div class="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div class="h-full rounded-full bg-najmgreen" :style="{ width: `${Math.min(100, item.percentage || 0)}%` }"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 4. Slowest Pages Table -->
      <div v-if="report.performance_web_vitals.slowest_pages.length" class="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
        <h4 class="text-sm font-extrabold text-slate-900">کندترین صفحات سایت (بر اساس TTFB و LCP میانه)</h4>
        <div class="space-y-1.5">
          <div
            v-for="p in report.performance_web_vitals.slowest_pages"
            :key="p.url"
            class="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs"
          >
            <span class="font-mono font-bold text-slate-800 truncate max-w-full sm:max-w-xs" dir="ltr">{{ p.url }}</span>
            <div class="flex flex-wrap items-center gap-3 text-[11px] font-mono">
              <span>TTFB میانه: <strong>{{ p.ttfb_median_ms != null ? `${toFa(p.ttfb_median_ms)} ms` : '—' }}</strong></span>
              <span>LCP میانه: <strong>{{ p.lcp_median_ms != null ? `${toFa(p.lcp_median_ms)} ms` : '—' }}</strong></span>
              <span class="text-slate-400">({{ toFa(p.sample_count) }} نمونه)</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Deep Behavioral Charts, Funnel, Journeys, CTAs & AI Insights -->
      <DashTelemetryAnalyticsReportCharts :report="report" />

      <!-- 5. Read-Only API Access for Automated Reports (Codex / External) -->
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-900 text-slate-100 space-y-3 text-xs print:hidden">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 class="text-sm font-extrabold text-white">اتصال خودکار و فقط‌خواندنی برای کدکس / اسکریپت‌ها</h4>
            <p class="text-[11px] text-slate-400 mt-0.5">
              این توکن فقط‌خواندنی است و بدون افشای اطلاعات شخصی (IP خام)، دسترسی عمیق به گزارش کامل، تک‌تک نشست‌ها، بازدیدکنندگان یکتا و تایم‌لاین رویدادها را فراهم می‌کند.
            </p>
          </div>
          <button
            type="button"
            @click="rotateToken"
            :disabled="rotatingToken"
            class="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition cursor-pointer shrink-0 disabled:opacity-50"
          >
            {{ rotatingToken ? 'در حال ساخت...' : (tokenInfo?.configured ? 'ساخت توکن جدید (چرخش)' : 'ساخت توکن فقط‌خواندنی') }}
          </button>
        </div>

        <div v-if="tokenError" class="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-[11px]">
          {{ tokenError }}
        </div>
        <div v-if="freshToken" class="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-emerald-300 font-bold">توکن جدید ساخته شد (همین الان کپی کنید):</span>
            <button type="button" @click="copyText(freshToken)" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer">کپی توکن</button>
          </div>
          <div class="font-mono text-[11px] break-all text-emerald-100 select-all" dir="ltr">{{ freshToken }}</div>
        </div>
        <div v-else-if="tokenInfo?.configured" class="text-[11px] text-slate-300 font-mono" dir="ltr">
          Active Read-Only Token: {{ tokenInfo.masked }}
        </div>

        <div class="p-2.5 rounded-xl bg-slate-800/90 font-mono text-[11px] text-slate-300 overflow-x-auto space-y-1" dir="ltr">
          <div>curl -H "Authorization: Bearer &lt;TOKEN&gt;" "{{ apiOrigin }}/api/analytics/report?preset=current_week&amp;include_events=1"</div>
          <div>curl -H "Authorization: Bearer &lt;TOKEN&gt;" "{{ apiOrigin }}/api/analytics/sessions?preset=current_week&amp;include_events=1"</div>
          <div class="text-emerald-300/80"># Also accessible: /visitors?preset=current_week | /session/&lt;ID&gt; | /lens?url=/about | &amp;format=md | &amp;format=csv</div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

const props = defineProps<{
  excludeAdmin?: boolean
  includeExcluded?: boolean
}>()

const preset = ref<'last_full_week' | 'current_week' | 'last_30_days' | 'custom'>('last_full_week')
const customSince = ref('')
const customUntil = ref('')
const loading = ref(false)
const report = ref<any>(null)
const copiedSummary = ref(false)
const copiedAi = ref(false)
const showOfflineForm = ref(false)
const savingOffline = ref(false)
const offlineDraft = ref({ channel: 'phone_call', source: 'google', count: 1 })
const tokenInfo = ref<{ configured: boolean; masked: string | null } | null>(null)
const freshToken = ref('')
const rotatingToken = ref(false)
const tokenError = ref('')
const apiOrigin = computed(() => (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://chapenajm.com'))

const presets = [
  { id: 'last_full_week', label: 'هفته گذشته (شنبه تا جمعه)' },
  { id: 'current_week', label: 'هفته جاری' },
  { id: 'last_30_days', label: '۳۰ روز اخیر' },
  { id: 'custom', label: 'بازه دلخواه' }
] as const

function toFa(n: number | string | null | undefined): string {
  if (n === null || n === undefined) return '—'
  return String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function fmt(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—'
  return toFa(Number(n).toLocaleString('en-US'))
}

function fmtDelta(d: number | null | undefined): string {
  if (d === null || d === undefined) return ''
  const sign = d > 0 ? '+' : ''
  return `${sign}${toFa(d)}٪`
}

function deltaClass(d: number | null | undefined): string {
  if (!d) return 'text-slate-400'
  return d > 0 ? 'text-emerald-600' : 'text-rose-600'
}

const vitalsCards = computed(() => {
  const v = report.value?.performance_web_vitals
  if (!v) return []
  return [
    {
      key: 'ttfb',
      label: 'TTFB (پاسخ سرور)',
      unit: ' ms',
      data: v.ttfb_ms,
      colorClass: (v.ttfb_ms?.median_p50 ?? 0) <= 800 ? 'text-emerald-700' : 'text-amber-700'
    },
    {
      key: 'lcp',
      label: 'LCP (نمایش اصلی)',
      unit: ' ms',
      data: v.lcp_ms,
      colorClass: (v.lcp_ms?.median_p50 ?? 0) <= 2500 ? 'text-emerald-700' : 'text-amber-700'
    },
    {
      key: 'inp',
      label: 'INP (پاسخ کلیک)',
      unit: ' ms',
      data: v.inp_ms,
      colorClass: (v.inp_ms?.median_p50 ?? 0) <= 200 ? 'text-emerald-700' : 'text-amber-700'
    },
    {
      key: 'cls',
      label: 'CLS (پایداری چیدمان)',
      unit: '',
      data: v.cls,
      colorClass: (v.cls?.median_p50 ?? 0) <= 0.1 ? 'text-emerald-700' : 'text-amber-700'
    }
  ]
})

const breakdownCards = computed(() => {
  const b = report.value?.breakdowns
  if (!b) return []
  return [
    { title: 'نشست‌ها بر اساس منبع ورود', items: b.by_source || [] },
    { title: 'نشست‌ها بر اساس صفحه فرود', items: b.by_landing_page || [] },
    { title: 'نشست‌ها بر اساس دستگاه', items: b.by_device || [] }
  ]
})

function buildQueryParams(extra: Record<string, string> = {}) {
  const params = new URLSearchParams({
    preset: preset.value,
    exclude_admin: props.excludeAdmin === false ? '0' : '1',
    include_excluded: props.includeExcluded ? '1' : '0',
    ...extra
  })
  if (preset.value === 'custom' && customSince.value) {
    params.set('since', customSince.value)
    if (customUntil.value) params.set('until', customUntil.value)
  }
  return params.toString()
}

async function loadReport() {
  loading.value = true
  try {
    report.value = await $fetch(`/api/analytics/report?${buildQueryParams({ include_sessions: '0', include_visitors: '0' })}`)
  } catch (e) {
    console.error('[AnalyticsReportStudio] failed to load report', e)
  } finally {
    loading.value = false
  }
}

async function loadTokenInfo() {
  try {
    tokenInfo.value = await $fetch('/api/analytics/report-token')
  } catch {}
}

async function rotateToken() {
  rotatingToken.value = true
  tokenError.value = ''
  try {
    const res: any = await $fetch('/api/analytics/report-token', { method: 'POST' })
    if (res?.token) {
      freshToken.value = res.token
      await loadTokenInfo()
    } else {
      tokenError.value = 'پاسخ معتبری برای توکن جدید از سرور دریافت نشد.'
    }
  } catch (e: any) {
    tokenError.value = e?.data?.data?.message || e?.data?.message || e?.message || 'خطا در ساخت توکن جدید. لطفاً دوباره تلاش کنید.'
  } finally {
    rotatingToken.value = false
  }
}

function selectPreset(id: 'last_full_week' | 'current_week' | 'last_30_days' | 'custom') {
  preset.value = id
  if (id !== 'custom') loadReport()
}

function downloadFormat(fmtType: 'csv' | 'json' | 'md') {
  window.open(`/api/analytics/report?${buildQueryParams({ format: fmtType })}`, '_blank')
}

async function copyAiMarkdown() {
  if (!report.value) return
  try {
    const md = await $fetch<string>(`/api/analytics/report?${buildQueryParams({ format: 'md' })}`, { responseType: 'text' as any })
    if (md) {
      copyText(String(md))
      copiedAi.value = true
      setTimeout(() => { copiedAi.value = false }, 2400)
    }
  } catch (e) {
    console.error('[AnalyticsReportStudio] failed to copy AI markdown', e)
  }
}

function printPdfReport() {
  if (typeof window !== 'undefined') window.print()
}

async function submitOfflineConversion() {
  savingOffline.value = true
  try {
    await $fetch('/api/analytics/offline-conversion', {
      method: 'POST',
      body: offlineDraft.value
    })
    showOfflineForm.value = false
    offlineDraft.value = { channel: 'phone_call', source: 'google', count: 1 }
    await loadReport()
  } catch (e) {
    console.error('[AnalyticsReportStudio] failed to log offline conversion', e)
  } finally {
    savingOffline.value = false
  }
}

function copyText(txt: string) {
  navigator.clipboard?.writeText(txt)
}

function copySummaryText() {
  if (!report.value) return
  const r = report.value
  const lines = [
    `📊 گزارش آمار سایت چاپ نجم (${r.meta.range.since_tehran} تا ${r.meta.range.until_tehran})`,
    `• بازدیدکننده یکتا: ${fmt(r.overview.unique_visitors)} | نشست: ${fmt(r.overview.sessions)} | بازدید صفحه: ${fmt(r.overview.pageviews)}`,
    `• نرخ پرش: ${r.overview.bounce_rate_pct != null ? `${toFa(r.overview.bounce_rate_pct)}٪` : '—'} | میانگین حضور: ${r.overview.avg_duration_seconds != null ? `${toFa(r.overview.avg_duration_seconds)} ثانیه` : '—'}`,
    `• کلیک تماس: ${fmt(r.conversions.phone_clicks.unique_sessions)} نشست | استعلام موفق: ${fmt(r.conversions.successful_inquiries.unique_sessions)} نشست | واتساپ: ${fmt(r.conversions.whatsapp_clicks.unique_sessions)} نشست`,
    `• نشست دارای تماس یا استعلام (بدون تکرار): ${fmt(r.conversions.sessions_with_phone_or_inquiry)} (${r.conversions.phone_or_inquiry_conversion_rate_pct != null ? `${toFa(r.conversions.phone_or_inquiry_conversion_rate_pct)}٪` : '—'})`,
    `• سرعت میانه (p50): TTFB=${toFa(r.performance_web_vitals.ttfb_ms.median_p50)}ms | LCP=${toFa(r.performance_web_vitals.lcp_ms.median_p50)}ms`
  ]
  copyText(lines.join('\n'))
  copiedSummary.value = true
  setTimeout(() => { copiedSummary.value = false }, 2000)
}

onMounted(() => {
  loadReport()
  loadTokenInfo()
})
</script>

<style>
@media print {
  aside, nav, header, .print\:hidden {
    display: none !important;
  }
  body {
    background: #ffffff !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
}
</style>
