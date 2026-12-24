<!-- components/cards/EmblCards.vue -->
<template>
  <div :key="isRTL" :dir="isRTL ? 'rtl' : 'ltr'" ref="emblContainer" class="relative overflow-x-visible py-6">
    <div class="overflow-visible w-full touch-pan-y cursor-grab active:cursor-grabbing select-none" ref="viewportRef">
      <div class="flex">
        <div v-for="(card, idx) in cards" :key="card.id" :data-id="card.id" :class="[isRTL ? 'rtl' : 'ltr']"
          class="embla-slide shrink-0 grow-0 basis-[80%] md:basis-[70%] mx-2 h-[300px] md:h-[400px] max-h-[400px] max-w-[500px] bg-najmgrey relative rounded-[1.5rem] overflow-visible sm:max-w-[400px] sm:h-[400px] sm:min-h-[400px] sm:min-w-[300px] max-w-[80vw] h-[55vw] min-h-[260px] min-w-[220px] cursor-grab active:cursor-grabbing select-none">
          <NuxtImg
            v-gsap.magnetic
            :src="card.loop"
            :alt="card.text"
            :duration="100"
            width="400"
            height="400"
            sizes="xs:240px sm:320px md:400px"
            format="webp"
            quality="80"
            loading="lazy"
            decoding="async"
            v-media-editable="`sceneProjects.cards.${idx}.loop`"
            @mouseenter="onImageEnter"
            @mouseleave="onImageLeave"
            @touchstart.passive="onImageTouchStart"
            @touchend.passive="onImageTouchEnd"
            class="object-contain h-full w-[80%] mx-auto rounded-[1.5rem] -mt-8 cursor-grab active:cursor-grabbing select-none"
          />

          <div v-gsap.magnetic :class="[isRTL ? 'right-6' : 'left-6']" :duration="100"
            class="projects-intro absolute z-10 bottom-6 bg-[#D6E6E3]/40 px-3 py-2 rounded-[1.5625rem] rounded-br-[0.3125rem] max-h-[85px] max-w-[210px] md:max-w-[260px] text-xs md:text-sm md:font-medium text-d4">
            <span v-editable="`sceneProjects.cards.${idx}.text`">{{ card.text }}</span>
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

      <div ref="dotsContainerRef" class="flex gap-1 items-center justify-center h-8" :dir="isRTL ? 'rtl' : 'ltr'">
        <button
          v-for="(card, index) in cards"
          :key="card.id"
          @click="scrollTo(index)"
          v-show="shouldShowDot(index)"
          class="p-3 -m-2 inline-flex items-center justify-center border-none bg-transparent cursor-pointer group focus:outline-none min-w-[48px] min-h-[48px]"
          :aria-label="`Go to slide ${index + 1}`"
        >
          <span
            :class="[
              'rounded-full transition-[background-color,opacity] duration-300 ease-out group-hover:bg-najmgreen block',
              getDotClasses(index)
            ]"
          />
        </button>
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
    required: true
  },
  stackIds: {
    type: Array,
    default: () => []
  }
})

const selectedIndex = ref(0)
const canScrollPrev = ref(false)
const canScrollNext = ref(false)

let resumeAutoScrollTimer = null
function pauseThenResumeAutoScroll() {
  if (autoScrollPlugin?.stop) {
    autoScrollPlugin.stop()
  }
  if (resumeAutoScrollTimer) clearTimeout(resumeAutoScrollTimer)
  resumeAutoScrollTimer = setTimeout(() => {
    if (autoScrollPlugin?.play) {
      autoScrollPlugin.play()
    }
  }, 1800)
}

const scrollPrev = () => {
  if (!embla.value) return
  pauseThenResumeAutoScroll()
  embla.value.scrollPrev()
}
const scrollNext = () => {
  if (!embla.value) return
  pauseThenResumeAutoScroll()
  embla.value.scrollNext()
}
const scrollTo = (index) => {
  if (!embla.value) return
  pauseThenResumeAutoScroll()
  embla.value.scrollTo(index)
}

// Configuration for Instagram-style window
const MAX_VISIBLE_DOTS = 8

// Calculate the start index of the sliding window
const windowStart = computed(() => {
  const total = props.cards.length
  if (total <= MAX_VISIBLE_DOTS) return 0

  let start = selectedIndex.value - 2
  if (start < 0) start = 0
  if (start > total - MAX_VISIBLE_DOTS) start = total - MAX_VISIBLE_DOTS

  return start
})

// Helper to determine if a dot is within the visible window
const shouldShowDot = (index) => {
  return index >= windowStart.value && index < windowStart.value + MAX_VISIBLE_DOTS
}

// Helper to generate classes based on position and selection
const getDotClasses = (index) => {
  const isSelected = selectedIndex.value === index

  let classes = isSelected ? 'bg-najmgreen' : 'bg-gray-300/70'

  if (isSelected) {
    classes += ' w-6 h-2 opacity-100'
  } else {
    const isEdgeDot = index === windowStart.value || index === windowStart.value + MAX_VISIBLE_DOTS - 1
    const isEndorStart = index === props.cards.length || index === 0

    if (isEdgeDot && props.cards.length > MAX_VISIBLE_DOTS && !isEndorStart) {
      classes += ' w-1.5 h-1.5 opacity-60'
    } else {
      classes += ' w-2 h-2'
    }
  }

  return classes
}

const onSelect = () => {
  if (!embla.value) return

  selectedIndex.value = embla.value.selectedScrollSnap()
  canScrollPrev.value = embla.value.canScrollPrev()
  canScrollNext.value = embla.value.canScrollNext()

  const start = Math.max(0, selectedIndex.value - 2)
  const end = Math.min(props.cards.length, start + 5)
  const visible = props.cards.slice(start, end).map(c => c.id)
  emit('visibleStackChanged', visible)
}

let autoScrollPlugin

function onImageEnter() {
  if (autoScrollPlugin?.isPlaying?.()) {
    autoScrollPlugin.stop()
  }
}

function onImageLeave() {
  if (autoScrollPlugin && !autoScrollPlugin.isPlaying?.()) {
    autoScrollPlugin.play()
  }
}

function onImageTouchStart() {
  if (autoScrollPlugin?.isPlaying?.()) {
    autoScrollPlugin.stop()
  }
}

function onImageTouchEnd() {
  if (autoScrollPlugin && !autoScrollPlugin.isPlaying?.()) {
    setTimeout(() => {
      if (autoScrollPlugin && !autoScrollPlugin.isPlaying?.()) {
        autoScrollPlugin.play()
      }
    }, 800)
  }
}

const initializeEmbla = () => {
  if (embla.value) {
    embla.value.destroy()
    embla.value = null
  }

  autoScrollPlugin = AutoScroll({
    speed: 1.1, // silky-smooth, continuous linear marquee
    startDelay: 400,
    stopOnMouseEnter: false, // Motion stops only when mouse/tap is specifically on the photo itself!
    stopOnInteraction: false,
    playOnInit: true
  })

  embla.value = EmblaCarousel(
    viewportRef.value,
    {
      draggable: true,
      speed: 10,
      align: 'center',
      dragFree: true,
      direction: isRTL.value ? 'rtl' : 'ltr',
      loop: true
    },
    [autoScrollPlugin]
  )

  embla.value.on('select', onSelect)
  onSelect()
}

// Watch for RTL changes, wait for the new HTML to render, then restart Embla
watch(isRTL, async () => {
  await nextTick() // Wait for Vue to finish swapping the HTML elements
  initializeEmbla() // Re-attach Embla to the new HTML
})

onMounted(() => {
  initializeEmbla()

  const dotsContainer = dotsContainerRef.value
  if (dotsContainer) {
    dotsContainer.addEventListener('mouseenter', () => {
      if (autoScrollPlugin) autoScrollPlugin.stop()
    })
    dotsContainer.addEventListener('mouseleave', () => {
      if (!autoScrollPlugin || !embla.value) return
      const slides = embla.value.slideNodes ? embla.value.slideNodes() : []
      if (!slides.length) return
      autoScrollPlugin.play()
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
    window.removeEventListener('admin:motion-element-freeze', onFreeze)
    window.removeEventListener('admin:motion-global-toggle', onGlobalToggle)
  })
})
</script>
