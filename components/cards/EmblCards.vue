<!-- components/cards/EmblCards.vue -->
<template>
  <div :key="isRTL" :dir="isRTL ? 'rtl' : 'ltr'" ref="emblContainer" class="relative overflow-visible py-6">
    <div class="overflow-visible relative left-1/2 -translate-x-1/2 w-screen touch-pan-y cursor-grab active:cursor-grabbing select-none" ref="viewportRef">
      <div class="flex">
        <div v-for="(card, idx) in renderedCards" :key="`${card.id}-${idx}`" :data-id="card.id" :class="[isRTL ? 'rtl' : 'ltr']"
          class="embla-slide shrink-0 grow-0 basis-[80%] md:basis-[70%] mx-2 h-[300px] md:h-[400px] max-h-[400px] max-w-[500px] bg-najmgrey relative rounded-[1.5rem] overflow-visible sm:max-w-[400px] sm:h-[400px] sm:min-h-[400px] sm:min-w-[300px] max-w-[80vw] h-[55vw] min-h-[260px] min-w-[220px] cursor-grab active:cursor-grabbing select-none">
          <img
            v-if="card.loop && (card.loop.includes('/videos/') || card.loop.includes('/videosOriginal/'))"
            v-gsap.magnetic
            :src="card.loop"
            :alt="card.text"
            width="360"
            height="360"
            loading="lazy"
            decoding="async"
            fetchpriority="low"
            v-media-editable="`sceneProjects.cards.${idx % safeCards.length}.loop`"
            @mouseenter="onImageEnter"
            @mouseleave="onImageLeave"
            @touchstart.passive="onImageTouchStart"
            @touchend.passive="onImageTouchEnd"
            class="object-contain h-full w-[80%] mx-auto rounded-[1.5rem] -mt-8 cursor-grab active:cursor-grabbing select-none"
          />
          <NuxtImg
            v-else
            v-gsap.magnetic
            :src="card.loop"
            :alt="card.text"
            :duration="100"
            width="320"
            height="320"
            sizes="xs:220px sm:280px md:320px"
            format="webp"
            quality="75"
            loading="lazy"
            decoding="async"
            fetchpriority="low"
            v-media-editable="`sceneProjects.cards.${idx % safeCards.length}.loop`"
            @mouseenter="onImageEnter"
            @mouseleave="onImageLeave"
            @touchstart.passive="onImageTouchStart"
            @touchend.passive="onImageTouchEnd"
            class="object-contain h-full w-[80%] mx-auto rounded-[1.5rem] -mt-8 cursor-grab active:cursor-grabbing select-none"
          />

          <div v-gsap.magnetic :class="[isRTL ? 'right-6' : 'left-6']" :duration="100"
            class="projects-intro absolute z-10 bottom-6 bg-[#D6E6E3]/40 px-3 py-2 rounded-[1.5625rem] rounded-br-[0.3125rem] max-h-[85px] max-w-[210px] md:max-w-[260px] text-xs md:text-sm md:font-medium text-d4">
            <span v-editable="`sceneProjects.cards.${idx % safeCards.length}.text`">{{ card.text }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="flex justify-between items-center mt-6 projects-intro">
      <div class="flex gap-2">
        <!-- PREV BUTTON (Left Arrow) -->
        <button
          type="button"
          class="bg-white/60 active:scale-105 active:bg-white hover:bg-white rounded-xl p-3 disabled:opacity-30 disabled:cursor-default w-10 h-10 flex items-center justify-center cursor-pointer"
          :disabled="!canScrollPrev" @click="scrollPrev" aria-label="Prev Slide">
          <svg :class="[isRTL ? 'rotate-180' : '']" class="transition-transform" viewBox="0 0 24 24" height="16">
            <path fill="#014439" fill-rule="evenodd" clip-rule="evenodd"
              d="M15.28 5.22a.75.75 0 0 1 0 1.06L9.56 12l5.72 5.72a.75.75 0 1 1-1.06 1.06l-6.25-6.25a.75.75 0 0 1 0-1.06l6.25-6.25a.75.75 0 0 1 1.06 0Z" />
          </svg>
        </button>

        <!-- NEXT BUTTON (Right Arrow) -->
        <button
          type="button"
          class="bg-white/60 active:scale-105 active:bg-white hover:bg-white rounded-xl p-3 disabled:opacity-10 disabled:cursor-default w-10 h-10 flex items-center justify-center cursor-pointer"
          :disabled="!canScrollNext" @click="scrollNext" aria-label="Next slide">
          <svg :class="[isRTL ? 'rotate-180' : '']" class="transition-transform" viewBox="0 0 24 24" height="16">
            <path fill="#014439" fill-rule="evenodd" clip-rule="evenodd"
              d="M8.72 5.22a.75.75 0 0 1 1.06 0l6.25 6.25a.75.75 0 0 1 0 1.06l-6.25 6.25a.75.75 0 1 1-1.06-1.06L14.44 12 8.72 6.28a.75.75 0 0 1 0-1.06Z" />
          </svg>
        </button>
      </div>

      <div
        v-if="safeCards.length > 1"
        ref="dotsContainerRef"
        class="relative overflow-hidden h-8 flex items-center"
        :style="{ width: `${dotsViewportWidth}px` }"
        dir="ltr"
      >
        <div
          class="flex items-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
          :style="{ transform: `translate3d(${dotsTrackOffset}px, 0, 0)` }"
        >
          <button
            v-for="(card, index) in safeCards"
            :key="card.id"
            type="button"
            @click="scrollTo(index)"
            class="w-6 h-8 shrink-0 inline-flex items-center justify-center border-none bg-transparent cursor-pointer group focus:outline-none"
            :aria-label="`Go to slide ${index + 1}`"
          >
            <span
              :class="[
                'rounded-full transition-[width,height,background-color,opacity,transform] duration-300 ease-out group-hover:bg-najmgreen block',
                getDotClasses(index)
              ]"
            />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import EmblaCarousel from 'embla-carousel'
import AutoScroll from 'embla-carousel-auto-scroll'
import { useLocale } from '@/composables/useLocale'

const emit = defineEmits(['visibleStackChanged'])

const emblContainer = ref(null)
const viewportRef = ref(null)
const embla = ref(null)
const dotsContainerRef = ref(null)

const { language } = useLocale()
const isRTL = computed(() => language.value === 'FA' || language.value === 'AR')

const props = defineProps({
  cards: {
    type: Array,
    default: () => []
  },
  stackIds: {
    type: Array,
    default: () => []
  }
})

const safeCards = computed(() => (Array.isArray(props.cards) ? props.cards : []))
const renderedCards = computed(() => {
  const list = safeCards.value
  if (list.length === 0) return []
  return list.length < 10 ? [...list, ...list] : list
})

const selectedIndex = ref(0)
const canScrollPrev = ref(false)
const canScrollNext = ref(false)

const NORMAL_SCROLL_SPEED = 1.25
const SLOW_SCROLL_SPEED = 0.5

let resumeAutoScrollTimer = null
function setAutoScrollSpeed(speed) {
  if (autoScrollPlugin?.options) {
    autoScrollPlugin.options.speed = speed
  }
}

function slowThenRestoreAutoScroll(delayMs = 1200) {
  setAutoScrollSpeed(SLOW_SCROLL_SPEED)
  if (autoScrollPlugin && !autoScrollPlugin.isPlaying?.() && embla.value) {
    autoScrollPlugin.play()
  }
  if (resumeAutoScrollTimer) clearTimeout(resumeAutoScrollTimer)
  resumeAutoScrollTimer = setTimeout(() => {
    setAutoScrollSpeed(NORMAL_SCROLL_SPEED)
    if (autoScrollPlugin?.play && embla.value && !autoScrollPlugin.isPlaying?.()) {
      autoScrollPlugin.play()
    }
  }, delayMs)
}

function navigateWithPause(action) {
  if (!embla.value) return
  // Temporarily yield AutoScroll's scrollBody so Embla's spring transition executes scrollPrev/scrollNext/scrollTo
  if (autoScrollPlugin?.isPlaying?.()) {
    autoScrollPlugin.stop()
  }
  action()
  if (resumeAutoScrollTimer) clearTimeout(resumeAutoScrollTimer)
  resumeAutoScrollTimer = setTimeout(() => {
    setAutoScrollSpeed(NORMAL_SCROLL_SPEED)
    if (autoScrollPlugin?.play && embla.value) {
      autoScrollPlugin.play()
    }
  }, 1100)
}

const scrollPrev = () => navigateWithPause(() => embla.value.scrollPrev())
const scrollNext = () => navigateWithPause(() => embla.value.scrollNext())
const scrollTo = (index) => navigateWithPause(() => embla.value.scrollTo(index))

// Smooth Instagram-style sliding dot track (zero sudden jumps on fast swipes)
const MAX_VISIBLE_DOTS = 7
const DOT_STEP_PX = 24

const windowStart = computed(() => {
  const total = safeCards.value.length
  if (total <= MAX_VISIBLE_DOTS) return 0
  const half = Math.floor(MAX_VISIBLE_DOTS / 2)
  let start = selectedIndex.value - half
  if (start < 0) start = 0
  if (start > total - MAX_VISIBLE_DOTS) start = total - MAX_VISIBLE_DOTS
  return start
})

const dotsViewportWidth = computed(() => {
  const visibleCount = Math.min(safeCards.value.length, MAX_VISIBLE_DOTS)
  return visibleCount * DOT_STEP_PX
})

const dotsTrackOffset = computed(() => {
  return -(windowStart.value * DOT_STEP_PX)
})

const getDotClasses = (index) => {
  const total = safeCards.value.length
  const isSelected = selectedIndex.value === index
  if (isSelected) {
    return 'bg-najmgreen w-5 h-2 opacity-100 scale-100'
  }
  const distFromStart = index - windowStart.value
  const distFromEnd = (windowStart.value + MAX_VISIBLE_DOTS - 1) - index
  const isEdge = total > MAX_VISIBLE_DOTS && (
    (distFromStart === 0 && windowStart.value > 0) ||
    (distFromEnd === 0 && windowStart.value + MAX_VISIBLE_DOTS < total)
  )
  if (isEdge) {
    return 'bg-gray-300/70 w-1.5 h-1.5 opacity-55 scale-90'
  }
  return 'bg-gray-300/80 w-2 h-2 opacity-85 scale-100'
}

const onSelect = () => {
  if (!embla.value) return
  const list = safeCards.value
  const rawSnap = embla.value.selectedScrollSnap()
  selectedIndex.value = list.length > 0 ? rawSnap % list.length : 0
  canScrollPrev.value = embla.value.canScrollPrev()
  canScrollNext.value = embla.value.canScrollNext()

  if (list.length > 0) {
    const start = Math.max(0, selectedIndex.value - 2)
    const end = Math.min(list.length, start + 5)
    const visible = list.slice(start, end).map(c => c.id)
    emit('visibleStackChanged', visible)
  }
}

let autoScrollPlugin

function onImageEnter() {
  if (resumeAutoScrollTimer) clearTimeout(resumeAutoScrollTimer)
  setAutoScrollSpeed(SLOW_SCROLL_SPEED)
}

function onImageLeave() {
  slowThenRestoreAutoScroll(400)
}

function onImageTouchStart() {
  if (resumeAutoScrollTimer) clearTimeout(resumeAutoScrollTimer)
  setAutoScrollSpeed(SLOW_SCROLL_SPEED)
}

function onImageTouchEnd() {
  slowThenRestoreAutoScroll(1200)
}

const initializeEmbla = () => {
  if (embla.value) {
    embla.value.destroy()
    embla.value = null
  }
  if (!viewportRef.value || safeCards.value.length === 0) return

  autoScrollPlugin = AutoScroll({
    speed: NORMAL_SCROLL_SPEED,
    startDelay: 400,
    stopOnMouseEnter: false,
    stopOnInteraction: false,
    playOnInit: true
  })

  embla.value = EmblaCarousel(
    viewportRef.value,
    {
      draggable: true,
      duration: 24,
      align: 'center',
      dragFree: true,
      direction: isRTL.value ? 'rtl' : 'ltr',
      loop: true
    },
    [autoScrollPlugin]
  )

  embla.value.on('select', onSelect)
  embla.value.on('pointerDown', () => {
    if (resumeAutoScrollTimer) clearTimeout(resumeAutoScrollTimer)
    setAutoScrollSpeed(SLOW_SCROLL_SPEED)
  })
  embla.value.on('settle', () => slowThenRestoreAutoScroll(1200))
  onSelect()
}

watch([isRTL, () => safeCards.value.length], async () => {
  await nextTick()
  initializeEmbla()
})

onMounted(() => {
  initializeEmbla()

  const dotsContainer = dotsContainerRef.value
  if (dotsContainer) {
    dotsContainer.addEventListener('mouseenter', () => {
      if (resumeAutoScrollTimer) clearTimeout(resumeAutoScrollTimer)
      setAutoScrollSpeed(SLOW_SCROLL_SPEED)
    })
    dotsContainer.addEventListener('mouseleave', () => {
      slowThenRestoreAutoScroll(350)
    })
  }

  // Pause/resume autoScroll on admin motion freeze events
  const onFreeze = (e) => {
    if (!autoScrollPlugin) return
    const target = e.detail?.el
    if (!target || target === emblContainer.value || emblContainer.value?.contains(target)) {
      if (e.detail?.paused) autoScrollPlugin.stop()
      else autoScrollPlugin.play()
    }
  }

  const onGlobalToggle = (e) => {
    if (!autoScrollPlugin) return
    if (e.detail?.paused) autoScrollPlugin.stop()
    else autoScrollPlugin.play()
  }

  window.addEventListener('admin:motion-element-freeze', onFreeze)
  window.addEventListener('admin:motion-global-toggle', onGlobalToggle)

  onBeforeUnmount(() => {
    if (resumeAutoScrollTimer) {
      clearTimeout(resumeAutoScrollTimer)
      resumeAutoScrollTimer = null
    }
    window.removeEventListener('admin:motion-element-freeze', onFreeze)
    window.removeEventListener('admin:motion-global-toggle', onGlobalToggle)
  })
})
</script>
