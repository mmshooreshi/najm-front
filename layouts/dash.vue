<!-- layouts/dash.vue -->
<template>
  <div dir="rtl" class="min-h-screen bg-[#070D0C] text-zinc-100 font-sans flex flex-col md:flex-row antialiased selection:bg-emerald-500 selection:text-white">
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
      class="md:hidden fixed inset-0 z-40 bg-black/75 backdrop-blur-xs transition-opacity cursor-pointer"
    ></div>

    <!-- Main Workspace Area -->
    <div class="flex-1 flex flex-col min-w-0 pb-16 md:pb-0">
      <!-- Header -->
      <DashHeader @open-mobile="isMobileMenuOpen = true" />

      <!-- Page Content -->
      <main class="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto overflow-x-hidden">
        <slot />
      </main>
    </div>

    <!-- Floating Mobile Bottom Navigation (Hidden when sidebar drawer is open) -->
    <DashMobileNav v-if="!isMobileMenuOpen" />

    <!-- Global Dashboard Toast Stack -->
    <div
      v-if="toasts.length"
      class="fixed bottom-20 md:bottom-6 left-4 sm:left-6 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      <div
        v-for="t in toasts"
        :key="t.id"
        class="pointer-events-auto px-4 py-3 rounded-xl border text-xs font-semibold shadow-2xl backdrop-blur-md flex items-center justify-between gap-3"
        :class="t.type === 'error'
          ? 'bg-rose-950/90 border-rose-500/40 text-rose-100'
          : 'bg-emerald-950/90 border-emerald-500/40 text-emerald-100'"
      >
        <span class="leading-relaxed">{{ t.text }}</span>
        <button type="button" @click="dismissToast(t.id)" class="text-zinc-400 hover:text-white cursor-pointer shrink-0">×</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import DashSidebar from '~/components/dash/DashSidebar.vue'
import DashHeader from '~/components/dash/DashHeader.vue'
import DashMobileNav from '~/components/dash/DashMobileNav.vue'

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
})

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
  background: rgba(255, 255, 255, 0.15);
  border-radius: 9999px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.3);
}
</style>
