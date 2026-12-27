<!-- layouts/dash.vue -->
<template>
  <div dir="rtl" class="min-h-[100dvh] md:h-screen md:overflow-hidden bg-[#F4F7F6] text-slate-800 font-sans flex flex-col md:flex-row antialiased selection:bg-emerald-600 selection:text-white">
    <!-- Desktop & Mobile Sidebar -->
    <DashSidebar
      :is-mobile-open="isMobileMenuOpen"
      :is-mobile="isMobile"
      @close-mobile="isMobileMenuOpen = false"
    />

    <!-- Mobile Backdrop -->
    <div
      v-if="isMobileMenuOpen"
      @click="isMobileMenuOpen = false"
      class="md:hidden fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs transition-opacity cursor-pointer"
    ></div>

    <!-- Main Workspace Area -->
    <div class="flex-1 flex flex-col min-w-0 min-h-0 pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-0 md:h-screen md:overflow-hidden">
      <!-- Impersonation / POV Banner (Rendered only when super admin is in POV mode) -->
      <AdminImpersonationBanner />

      <!-- Header -->
      <DashHeader @open-mobile="isMobileMenuOpen = true" />

      <!-- Page Content -->
      <main class="flex-1 min-h-0 overflow-x-hidden md:overflow-y-auto custom-scrollbar px-3 py-3 md:p-6 lg:p-8">
        <div class="max-w-7xl w-full mx-auto min-w-0">
          <slot />
        </div>
      </main>
    </div>

    <!-- Floating Mobile Bottom Navigation (Hidden when sidebar drawer is open) -->
    <DashMobileNav v-if="!isMobileMenuOpen" />

    <!-- Global Dashboard Toast Stack -->
    <div
      v-if="toasts.length"
      class="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:bottom-6 left-4 sm:left-6 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      <div
        v-for="t in toasts"
        :key="t.id"
        class="pointer-events-auto px-4 py-3 rounded-xl border text-xs font-semibold shadow-lg backdrop-blur-md flex items-center justify-between gap-3"
        :class="t.type === 'error'
          ? 'bg-rose-50 border-rose-200 text-rose-900'
          : 'bg-emerald-50 border-emerald-200 text-emerald-900'"
      >
        <span class="leading-relaxed">{{ t.text }}</span>
        <button type="button" @click="dismissToast(t.id)" class="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0">×</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import DashSidebar from '~/components/dash/DashSidebar.vue'
import DashHeader from '~/components/dash/DashHeader.vue'
import DashMobileNav from '~/components/dash/DashMobileNav.vue'
import AdminImpersonationBanner from '~/components/dash/AdminImpersonationBanner.vue'

const route = useRoute()
let lastPingKey = ''
let lastPingTime = 0

function sendSectionActivityPing(path: string) {
  if (typeof window === 'undefined' || !path.startsWith('/dash')) return
  const now = Date.now()
  if (path === lastPingKey && now - lastPingTime < 30_000) return
  lastPingKey = path
  lastPingTime = now
  $fetch('/api/admin/activity/ping', {
    method: 'POST',
    body: { path }
  }).catch(() => {})
}

const isMobileMenuOpen = ref(false)
const isMobile = ref(false)
const toasts = ref<Array<{ id: number; type: 'success' | 'error'; text: string }>>([])
let toastSeq = 0

function dismissToast(id: number) {
  toasts.value = toasts.value.filter((t) => t.id !== id)
}

function onToastEvent(e: Event) {
  const detail = (e as CustomEvent)?.detail || {}
  if (!detail?.text) return
  const id = ++toastSeq
  toasts.value.push({ id, type: detail.type === 'error' ? 'error' : 'success', text: String(detail.text) })
  setTimeout(() => dismissToast(id), 4500)
}

watch(isMobileMenuOpen, (isOpen) => {
  if (typeof document !== 'undefined') {
    document.body.style.overflow = isOpen ? 'hidden' : ''
  }
})

function checkMobile() {
  if (typeof window !== 'undefined') {
    isMobile.value = window.innerWidth < 768
    if (!isMobile.value) isMobileMenuOpen.value = false
  }
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile, { passive: true })
  window.addEventListener('toast', onToastEvent)
  sendSectionActivityPing(route.path)
})

watch(
  () => route.path,
  (newPath) => {
    sendSectionActivityPing(newPath)
  }
)

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', checkMobile)
    window.removeEventListener('toast', onToastEvent)
  }
})
</script>

<style>
/* Custom subtle scrollbar for dashboard */
.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
  height: 5px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(15, 23, 42, 0.16);
  border-radius: 9999px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(15, 23, 42, 0.3);
}
</style>
