<!-- components/dash/DashHeader.vue -->
<template>
  <header class="h-16 shrink-0 bg-zinc-950/80 border-b border-white/10 px-4 sm:px-6 flex items-center justify-between backdrop-blur-md sticky top-0 z-20 text-white">
    <!-- Title -->
    <div class="flex items-center gap-3">
      <button
        type="button"
        @click="$emit('openMobile')"
        class="md:hidden w-10 h-10 rounded-xl bg-zinc-900 active:bg-zinc-800 text-zinc-200 flex items-center justify-center border border-white/10 transition-colors cursor-pointer shrink-0"
        aria-label="باز کردن منو"
      >
        <AdminIcon name="menu" class="w-4.5 h-4.5" />
      </button>

      <h1 class="text-sm sm:text-base font-bold text-zinc-100 font-d4">
        {{ currentTitle }}
      </h1>
    </div>

    <!-- Quick Actions -->
    <div class="flex items-center gap-2.5">
      <NuxtLink
        to="/?edit=true"
        target="_blank"
        class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer font-d4"
      >
        <AdminIcon name="sparkles" class="w-3.5 h-3.5" />
        <span class="hidden xs:inline">ویرایش بصری سایت</span>
      </NuxtLink>

      <div class="w-8 h-8 rounded-xl bg-zinc-800 border border-white/15 flex items-center justify-center text-xs font-bold text-emerald-400">
        مدیر
      </div>

      <button
        type="button"
        @click="logout"
        title="خروج از پنل"
        class="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-rose-950/60 text-zinc-400 hover:text-rose-300 border border-white/10 text-xs transition-colors cursor-pointer"
      >
        <AdminIcon name="logout" class="w-3.5 h-3.5" />
        <span class="hidden sm:inline">خروج</span>
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AdminIcon from '~/components/admin/AdminIcon.vue'

defineEmits<{
  (e: 'openMobile'): void
}>()

const route = useRoute()

const currentTitle = computed(() => {
  const path = route.path
  if (path === '/dash') return 'پیشخوان'
  if (path.startsWith('/dash/requests')) return 'درخواست‌ها و استعلام قیمت'
  if (path.startsWith('/dash/products')) return 'محصولات و نمونه‌کارها'
  if (path.startsWith('/dash/resources')) return 'قالب‌های تیغ و دانلودها'
  if (path.startsWith('/dash/traffic')) return 'آمار بازدید و ترافیک'
  if (path.startsWith('/dash/content')) return 'متن‌ها، سئو و صفحات سایت'
  if (path.startsWith('/dash/blog')) return 'نوشته‌ها و مقالات'
  if (path.startsWith('/dash/media')) return 'رسانه‌ها و فایل‌ها'
  if (path.startsWith('/dash/backups')) return 'مدیریت بکاپ‌ها، بازیابی و رصد داده‌ها'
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
