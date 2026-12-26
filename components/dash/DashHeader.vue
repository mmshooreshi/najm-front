<!-- components/dash/DashHeader.vue -->
<template>
  <header class="h-16 shrink-0 bg-white/95 border-b border-slate-200 px-3.5 sm:px-6 flex items-center justify-between gap-2 backdrop-blur-md sticky top-0 z-20 text-slate-900">
    <!-- Title -->
    <div class="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
      <button
        type="button"
        @click="$emit('openMobile')"
        class="md:hidden w-10 h-10 rounded-xl bg-slate-100 active:bg-slate-200 text-slate-700 flex items-center justify-center border border-slate-200 transition-colors cursor-pointer shrink-0"
        aria-label="باز کردن منو"
      >
        <AdminIcon name="menu" class="w-4.5 h-4.5" />
      </button>

      <h1 class="text-sm sm:text-base font-bold text-slate-900 font-d4 truncate min-w-0">
        {{ currentTitle }}
      </h1>
    </div>

    <!-- Quick Actions -->
    <div class="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
      <NuxtLink
        v-if="canVisualEdit"
        to="/?edit=true"
        target="_blank"
        class="flex items-center justify-center gap-1.5 px-2.5 sm:px-3 min-h-[36px] rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer font-d4"
      >
        <AdminIcon name="sparkles" class="w-3.5 h-3.5 shrink-0" />
        <span class="hidden sm:inline">ویرایش بصری سایت</span>
      </NuxtLink>

      <div
        class="px-2.5 min-h-[36px] rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-1.5 text-xs font-bold text-emerald-700"
        :title="roleProfile.description"
      >
        <span class="truncate max-w-[76px] sm:max-w-[120px]">{{ userProfile.name }}</span>
        <span class="hidden sm:inline text-[10px] font-normal px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800">{{ roleProfile.label }}</span>
      </div>

      <button
        type="button"
        @click="logout"
        title="خروج از پنل"
        class="flex items-center justify-center gap-1 px-2.5 min-h-[36px] rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 border border-slate-200 text-xs transition-colors cursor-pointer"
      >
        <AdminIcon name="logout" class="w-3.5 h-3.5 shrink-0" />
        <span class="hidden sm:inline">خروج</span>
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
const { userProfile, roleProfile, canVisualEdit } = useDashRole()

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
