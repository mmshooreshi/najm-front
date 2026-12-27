<!-- layouts/home.vue -->
<!-- Layout.vue -->
<template>
  <div class="min-h-[100svh] w-full relative">
    <Header
      :menu-open="menuOpen"
      @update:menu-open="menuOpen = $event"
    />

    <div id="smooth-wrapper" class="relative min-h-[100svh] bg-najmback overflow-x-clip">
      <div id="smooth-content" class="w-full max-w-full pt-16 sm:pt-20">
        <main id="main-content" class="containerCustom gap-0 px-4 md:px-8 mx-auto flex flex-col min-h-[calc(100svh-64px)]">
          <slot />
        </main>

        <div class="cv-auto-footer">
          <Footer2 />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, defineAsyncComponent, hydrateOnVisible } from 'vue'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useMenu } from '~/composables/useMenu'

const Footer2 = defineAsyncComponent({
  loader: () => import('~/components/Footer2.vue'),
  hydrate: hydrateOnVisible({ rootMargin: '450px' })
})

const { isMenuOpen: menuOpen } = useMenu()
let refreshTimer: ReturnType<typeof setTimeout> | null = null

function scheduleScrollRefresh() {
  if (refreshTimer) clearTimeout(refreshTimer)
  refreshTimer = setTimeout(() => {
    const run = () => {
      try {
        if (ScrollTrigger.getAll().length > 0) {
          ScrollTrigger.refresh()
        }
      } catch {}
    }
    if (typeof window !== 'undefined' && typeof (window as any).requestIdleCallback === 'function') {
      ;(window as any).requestIdleCallback(run, { timeout: 2000 })
    } else {
      run()
    }
  }, 600)
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('load', scheduleScrollRefresh, { passive: true, once: true })
  }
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

.cv-auto-footer {
  contain-intrinsic-size: auto 560px;
}

@media (min-width: 1024px) and (hover: hover) {
  .cv-auto-footer {
    content-visibility: auto;
  }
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