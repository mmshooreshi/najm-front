<!-- components/dash/AdminImpersonationBanner.vue -->
<template>
  <div
    v-if="isImpersonating"
    class="shrink-0 bg-amber-500 text-slate-950 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-amber-600/30 shadow-sm z-30"
  >
    <div class="flex items-center gap-2.5 min-w-0">
      <div class="w-7 h-7 rounded-lg bg-slate-950/15 flex items-center justify-center shrink-0">
        <AdminIcon name="eye" class="w-4 h-4 text-slate-950" />
      </div>
      <div class="text-xs font-bold leading-relaxed font-d4 min-w-0">
        <span>در حال مشاهده پنل از زاویه دید (POV):</span>
        <span class="mx-1 underline decoration-slate-950/40">{{ userProfile.name }}</span>
        <span class="px-1.5 py-0.5 rounded-md bg-slate-950/15 text-[11px] font-semibold">
          {{ roleProfile.label }}
        </span>
      </div>
    </div>

    <button
      type="button"
      :disabled="exiting"
      @click="exitPov"
      class="px-3.5 py-2 min-h-[36px] rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-1.5 shrink-0 font-d4"
    >
      <AdminIcon :name="exiting ? 'loader-2' : 'arrow-back-up'" class="w-3.5 h-3.5" :class="{ 'animate-spin': exiting }" />
      <span>{{ exiting ? 'در حال بازگشت...' : 'بازگشت به حساب سوپر ادمین' }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import { useDashRole } from '~/composables/useDashRole'

const { isImpersonating, userProfile, roleProfile } = useDashRole()
const exiting = ref(false)

async function exitPov() {
  exiting.value = true
  try {
    const res = await $fetch<{ ok: boolean; redirectTo?: string }>('/api/admin/impersonate/stop', {
      method: 'POST'
    })
    if (res?.ok) {
      if (typeof window !== 'undefined') {
        window.location.href = res.redirectTo || '/dash/admins'
      } else {
        await navigateTo(res.redirectTo || '/dash/admins')
      }
    }
  } catch (err: any) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('toast', {
          detail: { type: 'error', text: err?.data?.statusMessage || 'خطا در خروج از حالت POV' }
        })
      )
    }
  } finally {
    exiting.value = false
  }
}
</script>
