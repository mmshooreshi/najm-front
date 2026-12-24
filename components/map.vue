<!-- components/map.vue -->
<script setup lang="ts">
import { ref, computed, defineAsyncComponent, defineComponent, h, onMounted, onBeforeUnmount } from 'vue'
import { useLocale } from '~/composables/useLocale'

const { currentLangCode, isRTL } = useLocale()

const mapRetryKey = ref(0)

const MapLoadingState = defineComponent({
  setup() {
    const label = computed(() => {
      if (currentLangCode.value === 'en') return 'Loading interactive map...'
      if (currentLangCode.value === 'ar') return 'جاري تحميل الخريطة...'
      return 'در حال بارگذاری نقشه...'
    })
    return () => h('div', {
      class: 'flex-1 min-h-0 w-full h-full flex flex-col items-center justify-center bg-[#0a1815] text-white gap-3'
    }, [
      h('div', { class: 'w-11 h-11 rounded-full border-3 border-emerald-400 border-t-transparent animate-spin' }),
      h('span', { class: 'text-sm font-bold text-emerald-300' }, label.value)
    ])
  }
})

const MapErrorState = defineComponent({
  setup() {
    const msg = computed(() => {
      if (currentLangCode.value === 'en') return 'Could not load interactive map.'
      if (currentLangCode.value === 'ar') return 'تعذر تحميل الخريطة التفاعلية.'
      return 'بارگذاری نقشه تعاملی با خطا مواجه شد.'
    })
    const retryText = computed(() => {
      if (currentLangCode.value === 'en') return 'Retry'
      if (currentLangCode.value === 'ar') return 'إعادة المحاولة'
      return 'تلاش مجدد'
    })
    return () => h('div', {
      class: 'flex-1 min-h-0 w-full h-full flex flex-col items-center justify-center bg-[#0a1815] text-white gap-4 p-6 text-center'
    }, [
      h('p', { class: 'text-sm font-bold text-zinc-200' }, msg.value),
      h('div', { class: 'flex flex-wrap items-center justify-center gap-2.5' }, [
        h('button', {
          type: 'button',
          class: 'px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition',
          onClick: () => { mapRetryKey.value++ }
        }, retryText.value),
        h('a', {
          href: 'https://www.google.com/maps/dir/?api=1&destination=35.6735935,51.3085833',
          target: '_blank',
          rel: 'noopener noreferrer',
          class: 'px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition'
        }, 'Google Maps'),
        h('a', {
          href: 'https://neshan.org/maps/@35.673594,51.308583,17.5z,0p/places',
          target: '_blank',
          rel: 'noopener noreferrer',
          class: 'px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition'
        }, 'نشان (Neshan)')
      ])
    ])
  }
})

/* lazy‑load the client‑only map container with immediate loading & error fallback */
const MapboxContainer = defineAsyncComponent({
  loader: () => import('~/components/mapbox-container.client.vue'),
  loadingComponent: MapLoadingState,
  errorComponent: MapErrorState,
  delay: 0,
  timeout: 15000
})

const isFullScreen = ref(false)
const isMounted = ref(false)

const thumbnailText = computed(() => {
  if (currentLangCode.value === 'en') return 'Directions & Full Map'
  if (currentLangCode.value === 'ar') return 'الملاحة وعرض الخريطة كاملة'
  return 'مسیریابی و مشاهده نقشه کامل'
})

const closeLabel = computed(() => {
  if (currentLangCode.value === 'en') return 'Close map (ESC)'
  if (currentLangCode.value === 'ar') return 'إغلاق الخريطة (ESC)'
  return 'بستن نقشه (ESC)'
})

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && isFullScreen.value) {
    closeMap()
  }
}

onMounted(() => {
  isMounted.value = true
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleKeydown)
  }
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeydown)
  }
})

const preloadMap = () => {
  // Preload component code in the background on hover or interaction
  import('~/components/mapbox-container.client.vue').catch(() => {})
}

const openMap = () => {
  preloadMap()
  isFullScreen.value = true
}

const closeMap = () => {
  isFullScreen.value = false
}
</script>

<template>
  <!-- ────────────────  Thumbnail  ──────────────── -->
  <div
    v-motion-pop-visible
    class="w-full h-full min-h-[220px] sm:min-h-[260px] rounded-2xl overflow-hidden relative bg-gray-100 dark:bg-gray-800 cursor-pointer transition-[transform,box-shadow] duration-300 hover:shadow-md group select-none"
    :dir="isRTL ? 'rtl' : 'ltr'"
    @click="openMap"
    @pointerenter="preloadMap"
  >
    <!-- a tiny blurred preview image for faster paint; swap for your own -->
    <img
      src="/images/map.avif"
      alt="map thumbnail"
      class="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
      decoding="async"
      loading="lazy"
    />
    <!-- Click to Expand Pill Badge -->
    <div class="absolute bottom-3 inset-x-0 flex justify-center pointer-events-none">
      <span class="px-3.5 py-1.5 rounded-full bg-najmgreen/95 text-white text-[11px] font-bold font-d4 shadow-md backdrop-blur-xs flex items-center gap-1.5 group-hover:bg-najmgreen transition-colors border border-white/20">
        <Icon name="mdi:map-marker-radius" class="w-3.5 h-3.5 text-emerald-300" />
        {{ thumbnailText }}
      </span>
    </div>
  </div>

  <!-- ────────────────  Fullscreen modal  ──────────────── -->
  <Teleport to="body" v-if="isMounted">
    <Transition name="bounce-up">
      <div
        v-if="isFullScreen"
        class="fixed inset-0 z-100 flex flex-col bg-najmgreen dark:bg-black font-d4"
        :dir="isRTL ? 'rtl' : 'ltr'"
      >
        <!-- close btn -->
        <button
          class="self-end m-3 p-2 rounded-full 
                 bg-black/40 hover:bg-black/70 backdrop-blur-md border border-white/20
                 text-2xl leading-none hover:scale-110 active:scale-95 transition text-white cursor-pointer z-50 shadow-lg"
          @click="closeMap"
          :aria-label="closeLabel"
          :title="closeLabel"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M18 6L6 18M18 18L6 6" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>

        <!-- 100 vh map -->
        <MapboxContainer :key="mapRetryKey" class="flex-1 min-h-0 w-full h-full mt-0 overflow-hidden" />
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* subtle fade + scale for the modal */
.fade-scale-enter-active,
.fade-scale-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.fade-scale-enter-from,
.fade-scale-leave-to {
  opacity: 0;
  transform: scale(0.98);
}


/* slide-up transition */
.slide-up-enter-active,
.slide-up-leave-active {
  transition: transform 0.5s ease, opacity 0.5s ease;
}

.slide-up-enter-from,
.slide-up-leave-to {
  transform: translateY(-100%);
  opacity: 0;
}

.slide-up-enter-to,
.slide-up-leave-from {
  transform: translateY(0);
  opacity: 1;
}


.bounce-up-enter-active {
  animation: bounceEnter 0.3s ease-in-out both;
}
.bounce-up-leave-active {
  animation: bounceLeave 0.3s ease-in-out both;
}

@keyframes bounceEnter {
  0% {
    transform: translateY(120%) scale(1);
    opacity: 0;
  }
  100% {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
 
}

@keyframes bounceLeave {
  to {
    transform: translateY(120%) scale(1);
    opacity: 0;
  }
}

</style>
