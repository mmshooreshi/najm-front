<!-- layouts/home.vue -->
<!-- Layout.vue -->
<template>
  <div class="min-h-screen w-full relative">
    <Header
      :menu-open="menuOpen"
      @update:menu-open="menuOpen = $event"
      class="fixed top-0 left-0 w-full z-50"
    />

    <div id="smooth-wrapper" class="relative overflow-visible min-h-screen bg-najmback overflow-x-clip touch-pan-y">
      <div id="smooth-content" class="w-full max-w-full pt-16 touch-pan-y">
        <main id="main-content" class="containerCustom gap-0 px-4 md:px-8 mx-auto flex flex-col min-h-[calc(100vh-64px)] touch-pan-y">
          <slot />
        </main>

        <Footer2 />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, nextTick } from 'vue'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useMenu } from '~/composables/useMenu'

const { isMenuOpen: menuOpen } = useMenu()
let refreshTimer: ReturnType<typeof setTimeout> | null = null

function scheduleScrollRefresh() {
  if (refreshTimer) clearTimeout(refreshTimer)
  refreshTimer = setTimeout(() => {
    try { ScrollTrigger.refresh() } catch {}
  }, 150)
}

onMounted(async () => {
  await nextTick()
  if (typeof window !== 'undefined') {
    window.addEventListener('load', scheduleScrollRefresh, { passive: true })
    if ('fonts' in document) {
      document.fonts.ready.then(scheduleScrollRefresh).catch(() => {})
    }
  }
  try { ScrollTrigger.refresh() } catch {}
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('load', scheduleScrollRefresh)
  }
  if (refreshTimer) {
    clearTimeout(refreshTimer)
    refreshTimer = null
  }
})
</script>


<style>
#smooth-wrapper {
  overflow-x: clip;
}

#smooth-content {
  overflow: visible;
}

    /* containerCustom utility CSS */
.containerCustom {
  width: 100%;
  margin-left: auto;
  margin-right: auto;
}
@media (min-width: 640px) {
  .containerCustom { max-width: 640px; }
}
@media (min-width: 768px) {
  .containerCustom { max-width: 768px; }
}
@media (min-width: 1024px) {
  .containerCustom { max-width: 1024px; }
}
@media (min-width: 1280px) {
  .containerCustom { max-width: 1280px; }
}
@media (min-width: 1536px) {
  .containerCustom { max-width: 1280px; }
}

</style>