<!-- components/dash/telemetry/DashTelemetryVisitors.vue -->
<template>
  <div class="space-y-5 font-d4">
    <!-- Top Search & Segment Bar -->
    <div class="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <AdminIcon name="users" class="w-4 h-4 text-emerald-700 shrink-0" />
          <h3 class="text-sm font-bold text-slate-900">اشخاص و پروفایل بازدیدکنندگان (Persons & Profiles)</h3>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            {{ toFa(filteredVisitors.length) }} شخص
          </span>
        </div>

        <div class="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <input
            v-model="search"
            type="text"
            placeholder="جستجو نام، شهر، IP، UTM یا صفحه..."
            class="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 w-full sm:w-60 flex-1 min-w-0"
          />
          <button
            type="button"
            @click="$emit('refresh')"
            class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
            :disabled="loading"
          >
            <AdminIcon name="refresh" class="w-3.5 h-3.5" :class="{ 'animate-spin': loading }" />
            <span>بروزرسانی</span>
          </button>
        </div>
      </div>

      <!-- Cohort / Segment Pills -->
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <button
          v-for="seg in segments"
          :key="seg.key"
          type="button"
          @click="segment = seg.key"
          class="px-3 py-1.5 rounded-xl font-bold transition cursor-pointer flex items-center gap-1.5 border"
          :class="segment === seg.key
            ? 'bg-najmgreen text-white border-najmgreen shadow-xs'
            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'"
        >
          <span>{{ seg.label }}</span>
          <span class="text-[11px] opacity-80">({{ toFa(seg.count) }})</span>
        </button>
      </div>
    </div>

    <!-- Empty / Loading State -->
    <div v-if="loading && visitors.length === 0" class="p-12 rounded-2xl bg-white border border-slate-200 text-center text-xs text-slate-400">
      در حال بارگذاری پروفایل اشخاص...
    </div>

    <div v-else-if="filteredVisitors.length === 0" class="p-12 rounded-2xl bg-white border border-slate-200 text-center text-xs text-slate-500">
      شخصی با فیلترهای انتخاب‌شده یافت نشد.
    </div>

    <!-- Persons Grid -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div
        v-for="v in filteredVisitors.slice(0, 60)"
        :key="v.actor_key"
        @click="openVisitor(v)"
        class="p-4 rounded-2xl bg-white border border-slate-200 hover:border-najmgreen hover:shadow-sm transition cursor-pointer space-y-3"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <div
              class="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 border"
              :class="[personaFor(v).palette.bg, personaFor(v).palette.text, personaFor(v).palette.border]"
            >
              {{ personaFor(v).avatarChar }}
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-sm font-bold text-slate-900 truncate">{{ v.alias || personaFor(v).label }}</span>
                <span
                  v-if="v.is_online"
                  class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"
                >
                  آنلاین
                </span>
                <span
                  v-if="v.session_count > 1"
                  class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200"
                >
                  بازگشتی ({{ toFa(v.session_count) }} نشست)
                </span>
                <span
                  v-if="v.conversions?.length"
                  class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200"
                >
                  تبدیل‌شده
                </span>
              </div>
              <div class="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5 flex-wrap">
                <span>{{ v.device?.name || personaFor(v).device.label }}</span>
                <span>·</span>
                <span>{{ v.browser?.name || personaFor(v).browser.name }}</span>
                <span v-if="v.region">· {{ v.region }}</span>
              </div>
            </div>
          </div>

          <span class="text-[11px] text-slate-400 shrink-0">{{ formatTimeAgo(v.last_seen) }}</span>
        </div>

        <!-- Metrics Strip -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center bg-slate-50 rounded-xl p-2 border border-slate-100">
          <div>
            <div class="text-[10px] text-slate-400">بازدید</div>
            <div class="text-xs font-bold text-slate-800">{{ toFa(v.total_pageviews) }}</div>
          </div>
          <div>
            <div class="text-[10px] text-slate-400">ماندگاری</div>
            <div class="text-xs font-bold text-slate-800">{{ formatDuration(v.total_dwell_sec) }}</div>
          </div>
          <div>
            <div class="text-[10px] text-slate-400">حداکثر اسکرول</div>
            <div class="text-xs font-bold text-emerald-700">{{ toFa(v.max_scroll_pct) }}٪</div>
          </div>
          <div>
            <div class="text-[10px] text-slate-400">کلیک‌ها</div>
            <div class="text-xs font-bold text-slate-800">{{ toFa(v.total_taps) }}</div>
          </div>
        </div>

        <!-- Source & Top Pages -->
        <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold">
              {{ sourceLabel(v.source_type) }}
            </span>
            <span v-if="v.utm_campaign" class="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 font-mono" dir="ltr">
              {{ v.utm_campaign }}
            </span>
            <span v-if="v.search_query" class="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 truncate max-w-[160px]">
              «{{ v.search_query }}»
            </span>
          </div>
          <span class="text-emerald-700 font-bold">پروفایل کامل ←</span>
        </div>
      </div>
    </div>

    <!-- Person Detail Slide-Over Drawer -->
    <Teleport to="body">
      <div
        v-if="drawerOpen"
        class="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end font-d4"
        dir="rtl"
        @click.self="drawerOpen = false"
      >
        <div class="w-full max-w-2xl bg-white h-[100dvh] shadow-2xl border-r border-slate-200 flex flex-col overflow-hidden">
          <div class="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <h3 class="text-base font-bold text-slate-900 truncate">
                  {{ selectedDetail?.alias || (selectedSummary ? personaFor(selectedSummary).label : 'پروفایل کاربر') }}
                </h3>
                <span v-if="selectedDetail?.is_online" class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  آنلاین
                </span>
              </div>
              <p class="text-[11px] font-mono text-slate-400 truncate mt-0.5" dir="ltr">
                {{ selectedSummary?.short_id }} · {{ selectedSummary?.fingerprint || selectedSummary?.visitor_id }}
              </p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button
                v-if="selectedSummary?.fingerprint"
                type="button"
                @click="$emit('open-alias-modal', selectedSummary.fingerprint)"
                class="h-8 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                ✏️ نامگذاری
              </button>
              <button
                type="button"
                @click="drawerOpen = false"
                class="h-8 px-3 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>

          <div class="flex-1 overflow-y-auto p-4 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] space-y-6">
            <div v-if="detailLoading" class="py-16 text-center text-xs text-slate-400">
              در حال دریافت تاریخچه کامل شخص...
            </div>

            <template v-else-if="selectedDetail">
              <!-- Summary KPIs -->
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div class="text-[11px] text-slate-500">تعداد نشست</div>
                  <div class="text-lg font-bold text-slate-900 mt-0.5">{{ toFa(selectedDetail.session_count) }}</div>
                </div>
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div class="text-[11px] text-slate-500">صفحات دیده‌شده</div>
                  <div class="text-lg font-bold text-sky-700 mt-0.5">{{ toFa(selectedDetail.total_pageviews) }}</div>
                </div>
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div class="text-[11px] text-slate-500">کل زمان حضور</div>
                  <div class="text-lg font-bold text-purple-700 mt-0.5">{{ formatDuration(selectedDetail.total_dwell_sec) }}</div>
                </div>
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div class="text-[11px] text-slate-500">عمق اسکرول</div>
                  <div class="text-lg font-bold text-emerald-700 mt-0.5">{{ toFa(selectedDetail.max_scroll_pct) }}٪</div>
                </div>
              </div>

              <!-- Pages Visited -->
              <div class="space-y-2">
                <h4 class="text-xs font-bold text-slate-800">صفحات بررسی‌شده توسط این شخص</h4>
                <div class="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  <div
                    v-for="p in selectedDetail.pages"
                    :key="p.url"
                    class="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3 text-xs"
                  >
                    <span class="font-mono text-slate-700 truncate" dir="ltr">{{ p.url }}</span>
                    <div class="flex items-center gap-3 shrink-0 text-[11px] text-slate-500">
                      <span>{{ toFa(p.views) }} بازدید</span>
                      <span>{{ formatDuration(p.dwell_sec) }}</span>
                      <span class="font-bold text-emerald-700">{{ toFa(p.max_scroll_pct) }}٪ اسکرول</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Sessions List -->
              <div class="space-y-2">
                <h4 class="text-xs font-bold text-slate-800">نشست‌های ثبت‌شده ({{ toFa(selectedDetail.sessions.length) }})</h4>
                <div class="space-y-2">
                  <button
                    v-for="s in selectedDetail.sessions"
                    :key="s.session_id"
                    type="button"
                    @click="$emit('open-session', s.session_id)"
                    class="w-full p-3 rounded-xl bg-slate-50 hover:bg-emerald-50/40 border border-slate-200 hover:border-najmgreen transition flex items-center justify-between gap-3 text-xs text-right cursor-pointer"
                  >
                    <div class="min-w-0">
                      <div class="font-bold text-slate-800">{{ formatDuration(s.duration_sec) }} · {{ toFa(s.page_count) }} صفحه</div>
                      <div class="text-[11px] text-slate-400 font-mono mt-0.5 truncate" dir="ltr">{{ s.pages.slice(0, 3).join(' → ') }}</div>
                    </div>
                    <span class="text-emerald-700 font-bold shrink-0">مرور مسیر ←</span>
                  </button>
                </div>
              </div>

              <!-- Cross-Session Event Timeline -->
              <div class="space-y-2">
                <h4 class="text-xs font-bold text-slate-800">خط زمانی رویدادهای اخیر</h4>
                <div class="space-y-2">
                  <div
                    v-for="(ev, i) in selectedDetail.timeline.slice().reverse().slice(0, 25)"
                    :key="i"
                    class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2 text-xs"
                  >
                    <div class="min-w-0">
                      <span class="font-bold text-slate-800">{{ eventLabel(ev) }}</span>
                      <span class="text-[11px] font-mono text-slate-400 mr-2" dir="ltr">{{ ev.url }}</span>
                    </div>
                    <span class="text-[11px] text-slate-400 shrink-0">{{ formatTimeAgo(ev.timestamp) }}</span>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import type { UniqueVisitorSummary, UniqueVisitorDetail, UniqueVisitorTimelineItem } from '~/types/telemetry'
import { formatFriendlyFingerprint } from '~/composables/useFriendlyFingerprint'

const props = defineProps<{
  visitors: UniqueVisitorSummary[]
  loading?: boolean
  authHeaders?: Record<string, string>
}>()

defineEmits<{
  (e: 'refresh'): void
  (e: 'open-session', sessionId: string): void
  (e: 'open-alias-modal', fingerprint: string): void
}>()

const search = ref('')
const segment = ref<'all' | 'returning' | 'converted' | 'online'>('all')
const drawerOpen = ref(false)
const detailLoading = ref(false)
const selectedSummary = ref<UniqueVisitorSummary | null>(null)
const selectedDetail = ref<UniqueVisitorDetail | null>(null)

function toFa(val: number | string | null | undefined): string {
  if (val === null || val === undefined) return '۰'
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return '۰ ثانیه'
  if (sec < 60) return `${toFa(Math.round(sec))} ثانیه`
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return s > 0 ? `${toFa(m)} دقیقه و ${toFa(s)} ثانیه` : `${toFa(m)} دقیقه`
}

function formatTimeAgo(iso: string): string {
  if (!iso) return ''
  const diff = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (diff < 60) return `${toFa(diff)} ثانیه پیش`
  if (diff < 3600) return `${toFa(Math.floor(diff / 60))} دقیقه پیش`
  if (diff < 86400) return `${toFa(Math.floor(diff / 3600))} ساعت پیش`
  return `${toFa(Math.floor(diff / 86400))} روز پیش`
}

function personaFor(v: UniqueVisitorSummary) {
  return formatFriendlyFingerprint(v.fingerprint || v.actor_key, v.user_agent)
}

function sourceLabel(src: string): string {
  const map: Record<string, string> = {
    google_organic: 'جست‌وجوی گوگل',
    google_ads: 'تبلیغات گوگل',
    chatgpt: 'ChatGPT',
    ai_assistant: 'دستیار هوش مصنوعی',
    social: 'شبکه اجتماعی',
    utm: 'کمپین UTM',
    referral: 'ارجاعی',
    direct: 'مستقیم'
  }
  return map[src] || 'مستقیم'
}

function eventLabel(ev: UniqueVisitorTimelineItem): string {
  const map: Record<string, string> = {
    page_view: 'مشاهده صفحه',
    tap_heat: `کلیک روی ${ev.label || 'المان'}`,
    scroll_dwell: `مطالعه (${toFa(ev.scroll_pct || 0)}٪)`,
    sales_handoff: 'اقدام تماس / واتساپ',
    volume_inquired: 'ثبت استعلام تیراژ',
    dieline_download: 'دانلود قالب تیغ',
    spec_configured: 'محاسبه‌گر ابعاد',
    hesitation_trigger: 'تردید / کلیک مکرر',
    ui_error: 'خطای صفحه'
  }
  return map[ev.event_name] || ev.event_name
}

const segments = computed(() => [
  { key: 'all' as const, label: 'همه اشخاص', count: props.visitors.length },
  { key: 'returning' as const, label: 'بازگشتی‌ها', count: props.visitors.filter((v) => v.session_count > 1).length },
  { key: 'converted' as const, label: 'تبدیل‌شده‌ها', count: props.visitors.filter((v) => (v.conversions?.length || 0) > 0).length },
  { key: 'online' as const, label: 'آنلاین', count: props.visitors.filter((v) => v.is_online).length }
])

const filteredVisitors = computed(() => {
  const q = search.value.trim().toLowerCase()
  return props.visitors.filter((v) => {
    if (segment.value === 'returning' && v.session_count <= 1) return false
    if (segment.value === 'converted' && (!v.conversions || v.conversions.length === 0)) return false
    if (segment.value === 'online' && !v.is_online) return false
    if (!q) return true
    const hay = [
      v.alias,
      personaFor(v).label,
      v.short_id,
      v.region,
      v.ip,
      v.utm_campaign,
      v.utm_source,
      v.search_query,
      ...(v.pages || []).map((p) => p.url)
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return hay.includes(q)
  })
})

async function openVisitor(v: UniqueVisitorSummary) {
  selectedSummary.value = v
  selectedDetail.value = null
  drawerOpen.value = true
  detailLoading.value = true
  try {
    const res = await $fetch<{ detail: UniqueVisitorDetail | null }>('/api/analytics/visitors', {
      query: { key: v.actor_key },
      credentials: 'include',
      headers: props.authHeaders || {}
    })
    selectedDetail.value = res?.detail || null
  } catch {
    selectedDetail.value = null
  } finally {
    detailLoading.value = false
  }
}
</script>
