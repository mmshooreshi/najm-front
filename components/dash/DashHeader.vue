<!-- components/dash/DashHeader.vue -->
<template>
  <header class="h-14 shrink-0 bg-white/95 border-b border-slate-200 px-3 md:px-5 flex items-center justify-between gap-2 backdrop-blur-md sticky top-0 z-20 text-slate-900 overflow-x-clip">
    <!-- Title -->
    <div class="flex items-center gap-2 md:gap-2.5 min-w-0 flex-1">
      <button
        type="button"
        @click="$emit('openMobile')"
        class="md:hidden w-8.5 h-8.5 rounded-lg bg-slate-100 active:bg-slate-200 text-slate-700 flex items-center justify-center border border-slate-200 transition-colors cursor-pointer shrink-0"
        aria-label="باز کردن منو"
      >
        <AdminIcon name="menu" class="w-4 h-4" />
      </button>

      <h1 class="text-sm md:text-[15px] font-bold text-slate-900 font-d4 truncate min-w-0">
        {{ currentTitle }}
      </h1>
    </div>

    <!-- Quick Actions -->
    <div class="flex items-center gap-1.5 md:gap-2 shrink-0">
      <div
        class="px-2 md:px-2.5 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 max-w-[120px] md:max-w-none"
        :title="`${userProfile.name} · ${roleProfile.description}`"
      >
        <span class="truncate max-w-[96px] md:max-w-[140px]">{{ userProfile.name }}</span>
        <span class="hidden sm:inline text-[10px] font-normal px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 whitespace-nowrap">{{ roleProfile.label }}</span>
      </div>

      <button
        type="button"
        @click="logout"
        title="خروج از پنل"
        aria-label="خروج از پنل"
        class="flex items-center justify-center gap-1 w-8 md:w-auto px-0 md:px-2.5 h-8 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 border border-slate-200 text-[11px] font-semibold transition-colors cursor-pointer"
      >
        <AdminIcon name="logout" class="w-3.5 h-3.5 shrink-0" />
        <span class="hidden md:inline whitespace-nowrap">خروج</span>
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import { useDashRole } from '~/composables/useDashRole'

defineEmits<{
  (e: 'openMobile'): void
}>()

const route = useRoute()
const { userProfile, roleProfile } = useDashRole()

const currentTitle = computed(() => {
  const path = route.path
  if (path === '/dash') return 'پیشخوان'
  if (path.startsWith('/dash/requests')) return 'درخواست‌ها و استعلام قیمت'
  if (path.startsWith('/dash/messaging')) return 'پیام‌رسان و اتصال ربات‌ها'
  if (path.startsWith('/dash/mail')) return 'ایمیل سازمانی (@chapenajm.com)'
  if (path.startsWith('/dash/products')) return 'محصولات و نمونه‌کارها'
  if (path.startsWith('/dash/resources')) return 'قالب‌های تیغ و دانلودها'
  if (path.startsWith('/dash/traffic')) return 'آمار بازدید و ترافیک'
  if (path.startsWith('/dash/content')) return 'متن‌ها، سئو و صفحات سایت'
  if (path.startsWith('/dash/blog')) return 'نوشته‌ها و مقالات'
  if (path.startsWith('/dash/media')) return 'رسانه‌ها و فایل‌ها'
  if (path.startsWith('/dash/backups')) return 'مدیریت بکاپ‌ها، بازیابی و رصد داده‌ها'
  if (path.startsWith('/dash/admins')) return 'مدیریت ادمین‌ها، دسترسی‌ها و حالت POV'
  if (path.startsWith('/dash/settings')) return 'تنظیمات سایت و اطلاعات تماس'
  return 'پیشخوان'
})

async function logout() {
  try {
    await $fetch('/api/admin/logout', { method: 'POST' })
  } catch {}
  await navigateTo('/admin-login')
}
</script>
