<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="modelValue && sessionId"
        class="fixed inset-0 z-[80] bg-slate-900/25 backdrop-blur-xs flex justify-end font-d4"
        dir="rtl"
        @click.self="$emit('update:modelValue', false)"
      >
        <div class="w-full max-w-lg bg-white h-[100dvh] shadow-2xl border-r border-slate-200 flex flex-col overflow-hidden">
          <!-- Compact Drawer Header -->
          <div class="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/90">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <h3 class="text-sm font-black text-slate-900">مرور مسیر نشست</h3>
                <span v-if="detail?.summary" class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  {{ toFa(visibleEvents.length) }} رویداد
                </span>
              </div>
              <p class="text-[10px] font-mono text-slate-400 truncate mt-0.5" dir="ltr">{{ sessionId }}</p>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                @click="loadSession(true)"
                class="h-7 px-2.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-slate-700 cursor-pointer"
              >
                بروزرسانی
              </button>
              <button
                type="button"
                @click="$emit('update:modelValue', false)"
                class="h-7 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>

          <!-- Compact Body -->
          <div class="flex-1 overflow-y-auto px-4 py-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] space-y-3 custom-scrollbar">
            <div v-if="loading && !detail" class="py-12 text-center text-xs text-slate-400">
              در حال بارگذاری مسیر کاربر...
            </div>

            <template v-else-if="detail">
              <!-- Compact Single-Row Summary Strip -->
              <div class="grid grid-cols-4 divide-x divide-x-reverse divide-slate-200 rounded-xl bg-slate-50 border border-slate-200/80 overflow-hidden">
                <div class="px-2 py-2 text-center">
                  <div class="text-[10px] text-slate-500">مدت</div>
                  <div class="text-xs font-black text-slate-900 leading-5">{{ formatDurationShort(detail.summary?.duration_sec || 0) }}</div>
                </div>
                <div class="px-2 py-2 text-center">
                  <div class="text-[10px] text-slate-500">صفحه</div>
                  <div class="text-sm font-black text-sky-700">{{ toFa(detail.summary?.page_count || 0) }}</div>
                </div>
                <div class="px-2 py-2 text-center">
                  <div class="text-[10px] text-slate-500">کلیک</div>
                  <div class="text-sm font-black text-amber-600">{{ toFa(detail.summary?.tap_count || 0) }}</div>
                </div>
                <div class="px-2 py-2 text-center">
                  <div class="text-[10px] text-slate-500">دستگاه</div>
                  <div class="text-[10px] font-bold text-slate-800 leading-5 truncate" dir="ltr">{{ formatDevice(detail.summary?.user_agent) }}</div>
                </div>
              </div>

              <!-- Compact Referrer / Query / UTM -->
              <div v-if="detail.summary?.referrer || detail.summary?.search_query || detail.summary?.utm_source" class="flex flex-wrap items-center gap-1.5 text-[10px]">
                <span v-if="detail.summary?.referrer" class="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/70 text-emerald-800 font-mono truncate max-w-full" dir="ltr">
                  ref: {{ detail.summary.referrer }}
                </span>
                <span v-if="detail.summary?.search_query" class="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200/70 text-indigo-800 font-bold">
                  جست‌وجو: {{ detail.summary.search_query }}
                </span>
                <span v-if="detail.summary?.utm_source" class="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200/70 text-amber-800 font-mono" dir="ltr">
                  utm: {{ detail.summary.utm_source }}<span v-if="detail.summary?.utm_campaign"> / {{ detail.summary.utm_campaign }}</span>
                </span>
              </div>

              <!-- Compact Path Trail -->
              <div v-if="sessionTrail.length > 0" class="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200/80 flex flex-wrap items-center gap-1 text-[10px]" dir="ltr">
                <template v-for="(pUrl, pIdx) in sessionTrail" :key="pIdx">
                  <span
                    class="px-1.5 py-0.5 rounded font-mono border"
                    :class="pIdx === sessionTrail.length - 1 ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-bold' : 'bg-white border-slate-200 text-slate-700'"
                  >
                    {{ pUrl }}
                  </span>
                  <span v-if="pIdx < sessionTrail.length - 1" class="text-slate-400">→</span>
                </template>
              </div>

              <!-- Compact Timeline Header + Noise Filter -->
              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <h4 class="text-[11px] font-black text-slate-800">ترتیب زمانی تعاملات</h4>
                  <button
                    type="button"
                    @click="showSystemEvents = !showSystemEvents"
                    class="px-2 py-0.5 rounded-md text-[10px] font-bold border transition cursor-pointer"
                    :class="showSystemEvents
                      ? 'bg-slate-800 text-white border-slate-800'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'"
                  >
                    {{ showSystemEvents ? 'مخفی‌سازی پینگ و سرعت' : `نمایش پینگ و سرعت (${toFa(systemEventCount)})` }}
                  </button>
                </div>

                <div v-if="visibleEvents.length === 0" class="py-6 text-center text-xs text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                  رویداد تعاملی ثبت نشده است؛ برای دیدن پینگ و سرعت دکمه بالا را بزنید.
                </div>

                <div v-else class="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div
                    v-for="(ev, idx) in visibleEvents"
                    :key="ev.id || idx"
                    class="px-3 py-2 flex items-start justify-between gap-2 text-[11px] transition-colors"
                    :class="isHighlightEvent(ev.event_name) ? 'bg-emerald-50/35' : ''"
                  >
                    <div class="min-w-0 flex items-start gap-2 flex-1">
                      <span class="w-2 h-2 rounded-full mt-1.5 shrink-0" :class="dotColor(ev.event_name)" />
                      <div class="min-w-0 flex-1 space-y-0.5">
                        <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span class="font-bold text-slate-900">{{ translateEvent(ev) }}</span>
                          <span class="text-[10px] font-mono text-slate-400 truncate" dir="ltr">{{ ev.url || '/' }}</span>
                        </div>
                        <div v-if="eventMetaTags(ev).length > 0" class="flex flex-wrap gap-1 text-[10px]">
                          <span
                            v-for="(tag, tIdx) in eventMetaTags(ev)"
                            :key="tIdx"
                            class="px-1.5 py-0.5 rounded font-bold"
                            :class="tag.cls"
                          >
                            {{ tag.text }}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div class="text-left shrink-0 font-mono text-[10px] text-slate-400 leading-tight" dir="ltr">
                      <div>{{ formatTime(ev.timestamp) }}</div>
                      <div v-if="elapsedFromStart(ev.timestamp)" class="text-[9px] text-emerald-700/80">{{ elapsedFromStart(ev.timestamp) }}</div>
                    </div>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { useDashboardState } from '~/composables/useDashboardCache'

const props = defineProps<{
  modelValue: boolean
  sessionId: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', val: boolean): void
}>()

const sessionDetailCache = useDashboardState<Record<string, { data: any; ts: number }>>('session-detail-cache', () => ({}))
const loading = ref(false)
const detail = ref<any>(null)
const showSystemEvents = ref(false)

function toFa(val: number | string) {
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function formatDuration(sec: number) {
  if (sec < 60) return `${toFa(Math.round(sec))} ثانیه`
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return `${toFa(m)} دقیقه و ${toFa(s)} ثانیه`
}

function formatDurationShort(sec: number) {
  if (!sec || sec <= 0) return '۰ ث'
  if (sec < 60) return `${toFa(Math.round(sec))} ث`
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return s > 0 ? `${toFa(m)}د ${toFa(s)}ث` : `${toFa(m)} د`
}

function formatTime(iso?: string) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  } catch {
    return iso
  }
}

function elapsedFromStart(iso?: string): string {
  const startIso = detail.value?.events?.[0]?.timestamp || detail.value?.summary?.first_seen
  if (!iso || !startIso) return ''
  const diffSec = Math.max(0, Math.round((new Date(iso).getTime() - new Date(startIso).getTime()) / 1000))
  if (diffSec === 0) return '+0:00'
  const m = Math.floor(diffSec / 60)
  const s = diffSec % 60
  return `+${m}:${String(s).padStart(2, '0')}`
}

function formatDevice(ua?: string | null) {
  if (!ua) return 'نامشخص'
  const os = /iPhone|iPad/i.test(ua) ? 'iOS' : /Android/i.test(ua) ? 'Android' : /Mac OS/i.test(ua) ? 'macOS' : /Windows/i.test(ua) ? 'Windows' : /Linux/i.test(ua) ? 'Linux' : 'OS'
  const br = /Edg\//i.test(ua) ? 'Edge' : /OPR\//i.test(ua) ? 'Opera' : /Chrome/i.test(ua) ? 'Chrome' : /Safari/i.test(ua) ? 'Safari' : /Firefox/i.test(ua) ? 'Firefox' : 'Browser'
  return `${os} · ${br}`
}

const sessionTrail = computed<string[]>(() => {
  const s = detail.value?.summary
  if (!s) return []
  if (Array.isArray(s.page_trail) && s.page_trail.length > 0) return s.page_trail
  return Array.isArray(s.pages) ? s.pages : []
})

const systemEventCount = computed(() => {
  const raw = detail.value?.events || []
  return raw.filter((ev: any) => ev.event_name === 'heartbeat' || ev.event_name === 'field_perf').length
})

const visibleEvents = computed(() => {
  const raw = detail.value?.events || []
  if (showSystemEvents.value) return raw
  return raw.filter((ev: any) => ev.event_name !== 'heartbeat' && ev.event_name !== 'field_perf')
})

function isHighlightEvent(name: string) {
  return ['sales_handoff', 'consultation_submit', 'dieline_download', 'spec_configured', 'volume_inquired', 'tap_heat'].includes(name)
}

function dotColor(name: string) {
  if (['sales_handoff', 'consultation_submit', 'dieline_download', 'spec_configured', 'volume_inquired'].includes(name)) return 'bg-emerald-600'
  if (name === 'tap_heat' || name === 'click') return 'bg-amber-500'
  if (name === 'scroll_depth' || name === 'scroll_dwell' || name === 'page_dwell') return 'bg-sky-500'
  if (name === 'page_view' || name === 'pageview') return 'bg-indigo-500'
  if (name === 'field_perf') return 'bg-violet-400'
  if (name === 'heartbeat') return 'bg-slate-300'
  if (name === 'ui_error' || name === 'hesitation_trigger') return 'bg-rose-500'
  if (name === 'text_copy') return 'bg-amber-600'
  if (name === 'tab_return') return 'bg-slate-300'
  return 'bg-slate-400'
}

function translateEvent(ev: any) {
  const map: Record<string, string> = {
    page_view: 'مشاهده صفحه',
    pageview: 'مشاهده صفحه',
    scroll_depth: 'اسکرول صفحه',
    scroll_dwell: 'مطالعه و مکث',
    page_dwell: 'زمان حضور در صفحه',
    tap_heat: 'کلیک / لمس روی المان',
    click: 'کلیک کاربر',
    hesitation_trigger: 'تردید یا کلیک مکرر',
    sales_handoff: 'ارتباط با فروش',
    spec_configured: 'محاسبه ابعاد جعبه',
    volume_inquired: 'استعلام تیراژ',
    dieline_download: 'دانلود فایل قالب تیغ',
    ui_error: 'خطای رابط کاربری',
    mobile_issue: 'مشکل نمایش موبایل',
    heartbeat: 'پینگ حضور (زنده)',
    field_perf: 'سنجش سرعت صفحه',
    tab_return: 'برگشت به تب سایت',
    text_copy: 'کپی متن'
  }
  return map[ev.event_name] || ev.event_name || 'رویداد'
}

function eventMetaTags(ev: any): Array<{ text: string; cls: string }> {
  const props = ev.properties || {}
  const tags: Array<{ text: string; cls: string }> = []
  if (ev.event_name === 'field_perf') {
    const metric = props.metric || props.name || ''
    const val = props.value != null ? Number(props.value) : null
    const rating = props.rating === 'good' ? 'خوب' : props.rating === 'needs-improvement' ? 'نیازمند بهبود' : props.rating === 'poor' ? 'ضعیف' : ''
    const ratingCls = props.rating === 'good' ? 'bg-emerald-50 text-emerald-700' : props.rating === 'poor' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'
    if (metric) {
      const formattedVal = val != null ? (metric === 'CLS' ? val.toFixed(3) : `${Math.round(val)}ms`) : ''
      tags.push({ text: `${metric}: ${formattedVal}${rating ? ` (${rating})` : ''}`, cls: ratingCls })
    }
    return tags
  }
  if (ev.event_name === 'page_dwell' && props.active_sec != null) {
    tags.push({ text: `دیده‌شده ${toFa(Math.round(Number(props.dwell_sec || 0)))} ث`, cls: 'bg-sky-50 text-sky-700' })
    tags.push({ text: `فعال ${toFa(Math.round(Number(props.active_sec || 0)))} ث`, cls: 'bg-emerald-50 text-emerald-700' })
    if (Number(props.idle_sec) > 0) tags.push({ text: `بیکار ${toFa(Math.round(Number(props.idle_sec)))} ث`, cls: 'bg-amber-50 text-amber-800' })
    if (Number(props.away_sec) > 0) tags.push({ text: `تب دیگر ${toFa(Math.round(Number(props.away_sec)))} ث`, cls: 'bg-slate-100 text-slate-600' })
    return tags
  }
  if (ev.event_name === 'tab_return') {
    tags.push({ text: `غیبت ${toFa(Math.round(Number(props.away_sec || 0)))} ث`, cls: 'bg-slate-100 text-slate-600' })
    return tags
  }
  if (ev.event_name === 'text_copy') {
    tags.push({ text: `«${String(props.text || '').slice(0, 60)}»`, cls: 'bg-amber-50 text-amber-800' })
    return tags
  }
  if (props.title && ev.event_name === 'page_view') {
    tags.push({ text: String(props.title), cls: 'bg-indigo-50 text-indigo-700' })
  }
  const targetLabel = props.target_label || ev.target_text
  if (targetLabel) {
    tags.push({ text: `«${targetLabel}»`, cls: 'bg-slate-100 text-slate-700' })
  }
  const scrollPct = props.stopped_at_pct ?? props.scroll_pct ?? ev.scroll_depth
  if (scrollPct != null && Number(scrollPct) > 0) {
    tags.push({ text: `عمق ${toFa(Math.round(Number(scrollPct)))}٪`, cls: 'bg-sky-50 text-sky-700' })
  }
  if (props.dwell_sec && Number(props.dwell_sec) > 0) {
    tags.push({ text: `${toFa(Math.round(Number(props.dwell_sec)))} ث مکث`, cls: 'bg-amber-50 text-amber-800' })
  }
  if (props.section) {
    tags.push({ text: String(props.section), cls: 'bg-slate-100 text-slate-600' })
  }
  if (props.channel) {
    tags.push({ text: `کانال: ${props.channel}`, cls: 'bg-emerald-50 text-emerald-700' })
  }
  return tags
}

async function loadSession(silent = false) {
  const id = props.sessionId
  if (!id) return
  if (!silent) loading.value = true
  try {
    const res = await $fetch(`/api/analytics/session/${encodeURIComponent(id)}`, {
      credentials: 'include'
    })
    sessionDetailCache.value[id] = { data: res, ts: Date.now() }
    if (props.sessionId === id) {
      detail.value = res
    }
  } catch (err) {
    console.error('Failed to load session timeline:', err)
  } finally {
    loading.value = false
  }
}

function onKeyDownEsc(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.modelValue) {
    emit('update:modelValue', false)
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDownEsc)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDownEsc)
})

watch(
  () => [props.modelValue, props.sessionId],
  ([open, id]) => {
    if (open && id) {
      const cached = sessionDetailCache.value[String(id)]
      if (cached?.data) {
        detail.value = cached.data
        loading.value = false
        if (Date.now() - cached.ts > 45_000) {
          loadSession(true)
        }
      } else {
        detail.value = null
        loadSession()
      }
    }
  },
  { immediate: true }
)
</script>
