<!-- pages/index.vue -->
<template>
  <div class="home-page-root w-full">
    <div class="section-snap hero-snap flex flex-col justify-center items-center">
      <SceneHero />
    </div>

    <div class="section-snap">
      <SceneServicesAndCapabilities />
    </div>

    <div class="section-snap">
      <SW />
    </div>

    <div class="section-snap">
      <SceneApplicationsAndIndustries />
    </div>

    <div class="section-snap cv-auto-section">
      <SceneFacilities />
    </div>

    <div class="section-snap">
      <SceneProducts />
    </div>

    <div class="section-snap cv-auto-section">
      <ScenePromo />
    </div>

    <SceneCustomers />

    <div class="section-snap cv-auto-faq">
      <SceneFaq />
    </div>
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, hydrateOnVisible, provide } from 'vue'
import SceneHero from '~/components/scenes/SceneHero.vue'
import { usePageUI } from '@/composables/ui/usePageUI'
import { useAdminEditable } from '@/composables/useAdminEditable'

const hydrateNearViewport = hydrateOnVisible({ rootMargin: '150px' })

const SceneServicesAndCapabilities = defineAsyncComponent({
  loader: () => import('@/components/scenes/SceneServicesAndCapabilities.vue'),
  hydrate: hydrateNearViewport
})
const SW = defineAsyncComponent({
  loader: () => import('@/components/SW.vue'),
  hydrate: hydrateNearViewport
})
const SceneApplicationsAndIndustries = defineAsyncComponent({
  loader: () => import('@/components/scenes/SceneApplicationsAndIndustries.vue'),
  hydrate: hydrateNearViewport
})
const SceneFacilities = defineAsyncComponent({
  loader: () => import('~/components/scenes/SceneFacilities.vue'),
  hydrate: hydrateNearViewport
})
const SceneProducts = defineAsyncComponent({
  loader: () => import('@/components/scenes/SceneProducts.vue'),
  hydrate: hydrateNearViewport
})
const ScenePromo = defineAsyncComponent({
  loader: () => import('@/components/scenes/ScenePromo.vue'),
  hydrate: hydrateNearViewport
})
const SceneCustomers = defineAsyncComponent({
  loader: () => import('@/components/scenes/SceneCustomers.vue'),
  hydrate: hydrateNearViewport
})
const SceneFaq = defineAsyncComponent({
  loader: () => import('~/components/scenes/SceneFaq.vue'),
  hydrate: hydrateNearViewport
})

const { ui } = usePageUI('home')

provide('homeUI', ui)                 // now all children can inject
/* Register slug/language for the edit system */
useAdminEditable('home')

// Google Search Vitrine, Sitelinks SearchBox, Knowledge Graph & FAQ Rich Results
useAppSeo({
  title: {
    fa: 'چاپخانه و جعبه‌سازی در تهران | چاپ نجم',
    en: 'Najm Printing & Packaging | Offset Printing & Rigid Boxes',
    ar: 'مجمع نجم للطباعة والتغليف | طباعة أوفست وتغليف فاخر'
  },
  description: {
    fa: 'چاپ افست، جعبه‌سازی و خدمات پس از چاپ در تهران؛ از طراحی و ماکت تا تولید و تحویل. مشاوره و استعلام قیمت از چاپ نجم.',
    en: 'Najm Printing & Packaging Complex: Custom cardboard boxes, luxury rigid boxes, and premium packaging solutions with highest printing quality in Tehran.',
    ar: 'مجمع نجم للطباعة والتغليف: تصميم وتصنيع علب الكرتون الفاخرة، هاردبوكس، والتغليف الدوائي بأعلى معايير الجودة في طهران.'
  },
  slug: '/'
})

definePageMeta({
  name: 'چاپ نجم - خانه',
  layout: 'home',
})
</script>


<style scoped>


/* in your Layout.vue or global styles */
.section-snap {
  position: relative;              /* make ::before sit on top */
  min-height: calc(100vh - 64px);
  min-height: calc(100svh - 64px);
}

.cv-auto-section {
  contain-intrinsic-size: auto 760px;
}

.cv-auto-faq {
  contain-intrinsic-size: auto 680px;
}

@media (min-width: 1024px) and (hover: hover) {
  .cv-auto-section {
    content-visibility: auto;
  }

  .cv-auto-faq {
    content-visibility: auto;
  }
}

.section-snap.debug-grid::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;            /* clicks pass through */
  background-image: repeating-linear-gradient(
    to right,
    rgba(255, 0, 0, 0.25),          /* line color */
    rgba(255, 0, 0, 0.25) 1px,
    transparent 1px,
    transparent calc(100%/12)
  );
  /* if you also want horizontal lines every row-height: */
  /* background-image:
       repeating-linear-gradient(to right, rgba(255,0,0,0.25) 1px, transparent 1px calc(100%/12)),
       repeating-linear-gradient(to bottom, rgba(0,0,255,0.25) 1px, transparent 1px 4rem); */
  z-index: 10;
}

</style>