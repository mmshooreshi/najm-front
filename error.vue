<!-- error.vue -->
<template>
  <div dir="rtl" class="min-h-[100svh] bg-[#F8FAF9] flex items-center justify-center p-6 font-d4 text-slate-900">
    <div class="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-sm p-7 text-center space-y-5">
      <template v-if="recovering">
        <div class="w-12 h-12 mx-auto rounded-2xl bg-[#014439]/10 text-[#014439] flex items-center justify-center">
          <span class="w-6 h-6 rounded-full border-2 border-[#014439] border-t-transparent animate-spin" />
        </div>
        <div class="space-y-1.5">
          <h1 class="text-base font-extrabold text-slate-900">در حال همگام‌سازی نسخه جدید سایت...</h1>
          <p class="text-xs text-slate-500 leading-relaxed">
            صفحه به‌صورت خودکار به‌روزرسانی می‌شود.
          </p>
        </div>
      </template>

      <template v-else>
        <div class="inline-flex items-center justify-center px-3.5 py-1 rounded-full bg-[#014439]/10 text-[#014439] text-xs font-extrabold tabular-nums">
          {{ statusCode }}
        </div>
        <div class="space-y-1.5">
          <h1 class="text-lg font-extrabold text-slate-900">
            {{ isNotFound ? 'صفحه مورد نظر پیدا نشد' : 'اختلال موقت در بارگذاری صفحه' }}
          </h1>
          <p class="text-xs text-slate-500 leading-relaxed">
            {{ isNotFound ? 'ممکن است نشانی صفحه تغییر کرده یا حذف شده باشد.' : 'لطفاً یک بار صفحه را تازه کنید تا نسخه جدید بارگذاری شود.' }}
          </p>
        </div>
        <div class="flex items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            class="px-5 py-2.5 rounded-xl bg-[#014439] hover:bg-emerald-900 text-white text-xs font-bold transition cursor-pointer"
            @click="reloadFresh"
          >
            بارگذاری مجدد
          </button>
          <button
            type="button"
            class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
            @click="goHome"
          >
            صفحه اصلی
          </button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { clearError } from '#app'

const props = defineProps<{ error: any }>()

const CHUNK_RE =
  /couldn'?t resolve component|failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|loading chunk|chunkloaderror/i

const statusCode = computed(() => Number(props.error?.statusCode || 500))
const isNotFound = computed(() => statusCode.value === 404)
const isChunkErr = computed(() => CHUNK_RE.test(String(props.error?.message || props.error?.statusMessage || '')))
const recovering = ref(false)

function reloadFresh() {
  if (typeof window === 'undefined') return
  try {
    const url = new URL(window.location.href)
    url.searchParams.set('_v', String(Date.now()).slice(-6))
    window.location.replace(url.toString())
  } catch {
    window.location.reload()
  }
}

function goHome() {
  clearError({ redirect: '/' })
}

onMounted(() => {
  if (!isChunkErr.value) return
  try {
    const key = 'najm_err_reload_ts'
    const last = Number(window.sessionStorage.getItem(key) || 0)
    if (Date.now() - last < 12_000) return
    window.sessionStorage.setItem(key, String(Date.now()))
    recovering.value = true
    reloadFresh()
  } catch {}
})
</script>
