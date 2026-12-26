<!-- components/dash/DashMobileNav.vue -->
<template>
  <div class="md:hidden fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] inset-x-3 z-40 select-none">
    <nav class="flex items-center justify-around gap-0.5 p-1.5 rounded-2xl bg-white/95 border border-slate-200 shadow-lg backdrop-blur-xl text-slate-700">
      <NuxtLink
        v-for="item in mobileItems"
        :key="item.to"
        :to="item.to"
        class="flex-1 min-w-0 flex flex-col items-center justify-center gap-1 py-1.5 px-1 min-h-[44px] rounded-xl transition-colors text-[10px] font-semibold"
        :class="route.path === item.to || (item.to !== '/dash' && route.path.startsWith(item.to))
          ? 'text-najmgreen font-bold bg-emerald-50'
          : 'text-slate-500 hover:text-slate-900'"
      >
        <AdminIcon :name="item.icon" class="w-4 h-4 shrink-0" />
        <span class="truncate max-w-full">{{ item.label }}</span>
      </NuxtLink>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import { useDashRole } from '~/composables/useDashRole'

const route = useRoute()
const { isRouteAllowed } = useDashRole()

const allMobileItems = [
  { to: '/dash', icon: 'dashboard', label: 'پیشخوان' },
  { to: '/dash/requests', icon: 'mail', label: 'استعلام‌ها' },
  { to: '/dash/messaging', icon: 'chat', label: 'ربات و پیام' },
  { to: '/dash/traffic', icon: 'chart-pie', label: 'آمار' },
  { to: '/dash/blog', icon: 'file', label: 'مقالات' },
  { to: '/dash/content', icon: 'edit', label: 'متن و سئو' },
  { to: '/dash/backups', icon: 'history', label: 'بکاپ' }
]

const mobileItems = computed(() =>
  allMobileItems.filter((item) => isRouteAllowed(item.to)).slice(0, 5)
)
</script>
