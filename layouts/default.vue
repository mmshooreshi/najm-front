<!-- layouts/default.vue -->
<template>
  <div class="min-h-[100svh] w-full relative">
    <!-- Background -->
    <BackgroundGradient />

    <!-- Fixed Header -->
    <Header
      :menu-open="menuOpen"
      @update:menu-open="menuOpen = $event"
    />

    <!-- Page Wrapper -->
    <div class="bg-najmback w-full overflow-x-clip min-h-[100svh] pt-16 sm:pt-20 flex flex-col justify-between">
      <main class="w-full overflow-x-clip mx-auto flex-grow">
        <slot />
      </main>
      <Footer2 />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, defineAsyncComponent, hydrateOnVisible } from 'vue'
import Header from '~/components/Header.vue'
import BackgroundGradient from '~/components/BackgroundGradient.vue'
import { useMenu } from '~/composables/useMenu'

const Footer2 = defineAsyncComponent({
  loader: () => import('~/components/Footer2.vue'),
  hydrate: hydrateOnVisible({ rootMargin: '450px' })
})

const { isMenuOpen: menuOpen } = useMenu()

onMounted(() => {
  useHead({
    bodyAttrs: {
      class: 'debugg'
    }
  })
})
</script>
