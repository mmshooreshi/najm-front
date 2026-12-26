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
        class="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end font-d4"
        dir="rtl"
        @click.self="$emit('update:modelValue', false)"
      >
        <div class="w-full max-w-xl bg-white h-[100dvh] shadow-2xl border-r border-slate-200 flex flex-col overflow-hidden">
          <!-- Drawer Header -->
          <div class="px-4 py-3.5 sm:px-6 sm:py-5 border-b border-slate-100 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 bg-slate-50/70">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <h3 class="text-sm sm:text-base font-bold text-slate-900">مرور گام‌به‌گام مسیر کاربر</h3>
                <span v-if="detail?.summary" class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                  {{ toFa(detail.events?.length || 0) }} رویداد
                </span>
              </div>
              <p class="text-xs font-mono text-slate-400 truncate mt-0.5" dir="ltr">{{ sessionId }}</p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button
                type="button"
                @click="loadSession(true)"
                class="h-9 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                بروزرسانی
              </button>
              <button
                type="button"
                @click="$emit('update:modelValue', false)"
                class="h-9 px-3 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>

          <!-- Body -->
          <div class="flex-1 overflow-y-auto p-4 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] space-y-6">
            <div v-if="loading && !detail" class="py-16 text-center text-sm text-slate-400">
              در حال بارگذاری مسیر کاربر...
            </div>

            <template v-else-if="detail">
              <!-- Summary Strip -->
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div class="text-xs text-slate-500">مدت حضور</div>
                  <div class="text-base font-bold text-slate-900">{{ formatDuration(detail.summary?.duration_sec || 0) }}</div>
                </div>
                <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div class="text-xs text-slate-500">صفحات دیده‌شده</div>
                  <div class="text-base font-bold text-slate-900">{{ toFa(detail.summary?.page_count || 0) }} صفحه</div>
                </div>
                <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1 col-span-2 sm:col-span-1">
                  <div class="text-xs text-slate-500">دستگاه و مرورگر</div>
                  <div class="text-xs font-bold text-slate-800 truncate" dir="ltr">{{ formatDevice(detail.summary?.user_agent) }}</div>
                </div>
              </div>

              <!-- Referrer / Entry -->
              <div v-if="detail.summary?.referrer" class="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200/70 flex items-center justify-between gap-3 text-xs">
                <span class="font-bold text-emerald-900">منبع ورود:</span>
                <span class="font-mono text-emerald-800 truncate" dir="ltr">{{ detail.summary.referrer }}</span>
              </div>

              <!-- Step-by-Step Timeline -->
              <div class="space-y-1">
                <h4 class="text-sm font-bold text-slate-800 mb-3">ترتیب زمانی تعاملات</h4>

                <div v-if="!detail.events || detail.events.length === 0" class="py-10 text-center text-sm text-slate-400">
                  جزئیاتی برای این نشست ثبت نشده است.
                </div>

                <div v-else class="relative pr-6 space-y-4 before:content-[''] before:absolute before:top-2 before:bottom-2 before:right-2.5 before:w-0.5 before:bg-slate-200">
                  <div
                    v-for="(ev, idx) in detail.events"
                    :key="ev.id || idx"
                    class="relative p-4 rounded-2xl border bg-white transition-colors"
                    :class="isHighlightEvent(ev.event_name) ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200'"
                  >
                    <span
                      class="absolute -right-[21px] top-5 w-3 h-3 rounded-full ring-4 ring-white"
                      :class="dotColor(ev.event_name)"
                    />

                    <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <span class="text-sm font-bold text-slate-900">{{ translateEvent(ev) }}</span>
                      <span class="text-xs font-mono text-slate-400" dir="ltr">{{ formatTime(ev.timestamp) }}</span>
                    </div>

                    <div class="text-xs font-mono text-slate-600 truncate" dir="ltr">{{ ev.url || '/' }}</div>

                    <div v-if="ev.target_text || ev.target_selector || ev.scroll_depth" class="mt-2 flex flex-wrap gap-2 text-xs">
                      <span v-if="ev.target_text" class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold">
                        «{{ ev.target_text }}»
                      </span>
                      <span v-if="ev.scroll_depth" class="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 font-bold">
                        اسکرول {{ toFa(ev.scroll_depth) }}٪
                      </span>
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
const props = defineProps<{
  modelValue: boolean
  sessionId: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', val: boolean): void
}>()

const loading = ref(false)
const detail = ref<any>(null)

function toFa(val: number | string) {
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function formatDuration(sec: number) {
  if (sec < 60) return `${toFa(Math.round(sec))} ثانیه`
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return `${toFa(m)} دقیقه و ${toFa(s)} ثانیه`
}

function formatTime(iso?: string) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  } catch {
    return iso
  }
}

function formatDevice(ua?: string | null) {
  if (!ua) return 'نامشخص'
  const os = /iPhone|iPad/i.test(ua) ? 'iOS' : /Android/i.test(ua) ? 'Android' : /Mac OS/i.test(ua) ? 'macOS' : /Windows/i.test(ua) ? 'Windows' : /Linux/i.test(ua) ? 'Linux' : 'OS'
  const br = /Chrome/i.test(ua) && !/Edg/i.test(ua) ? 'Chrome' : /Safari/i.test(ua) && !/Chrome/i.test(ua) ? 'Safari' : /Firefox/i.test(ua) ? 'Firefox' : 'Browser'
  return `${os} · ${br}`
}

function isHighlightEvent(name: string) {
  return ['consultation_submit', 'phone_click', 'whatsapp_click', 'dieline_download', 'tap_heat'].includes(name)
}

function dotColor(name: string) {
  if (name === 'consultation_submit') return 'bg-emerald-600'
  if (name === 'phone_click' || name === 'whatsapp_click') return 'bg-teal-500'
  if (name === 'tap_heat' || name === 'click') return 'bg-amber-500'
  if (name === 'scroll_depth') return 'bg-sky-500'
  return 'bg-slate-400'
}

function translateEvent(ev: any) {
  const map: Record<string, string> = {
    pageview: 'مشاهده صفحه',
    scroll_depth: 'اسکرول صفحه',
    tap_heat: 'کلیک / لمس روی صفحه',
    click: 'کلیک کاربر',
    phone_click: 'کلیک روی شماره تماس',
    whatsapp_click: 'کلیک روی واتس‌اپ',
    consultation_submit: 'ثبت فرم استعلام / مشاوره',
    dieline_download: 'دانلود فایل قالب تیغ',
    page_leave: 'خروج از صفحه'
  }
  return map[ev.event_name] || ev.event_name || 'رویداد'
}

async function loadSession(silent = false) {
  if (!props.sessionId) return
  if (!silent) loading.value = true
  try {
    const res = await $fetch(`/api/analytics/session/${encodeURIComponent(props.sessionId)}`, {
      credentials: 'include'
    })
    detail.value = res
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
      detail.value = null
      loadSession()
    }
  },
  { immediate: true }
)
</script>
