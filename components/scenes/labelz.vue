<!-- components/scenes/labelz.vue -->
<template>
  <div class="w-full h-36 overflow-visible relative flex flex-col items-center justify-center">
    <div
      v-for="(lbl, idx) in labelsList"
      :key="idx"
      class="label absolute top-1/2 -translate-y-1/2 rounded-2xl text-d4 text-sm sm:text-base px-4 py-1.5 font-extrabold cursor-pointer select-none whitespace-nowrap shadow-xs transition-all duration-300"
      :class="{
        '-translate-y-[calc(50%+44px)] scale-90 z-10 opacity-75': nextIndex === idx,
        '-translate-y-1/2 scale-105 z-30 opacity-100 py-2 px-5 ring-2 ring-white/40 shadow-md': activeIndex === idx,
        '-translate-y-[calc(50%-44px)] scale-90 z-20 opacity-90': prevIndex === idx,
        '-translate-y-[calc(50%+64px)] scale-50 z-0 opacity-0 pointer-events-none': next2Index === idx,
        '-translate-y-[calc(50%-64px)] scale-50 z-0 opacity-0 pointer-events-none': next3Index === idx
      }"
      :style="{ background: activeIndex === idx ? (lbl.bg || '#B9ADFF') : 'rgba(229, 231, 235, 0.92)' }"
      v-editable="`sceneFacilities.labels.${idx}.text`"
      @click="handleLabelClick(idx)"
      @focus="handleLabelFocus(idx)"
      @blur="handleLabelBlur"
    >
      {{ lbl.text }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps<{
  labels?: { text: string; bg: string }[]
}>()

const labelsList = computed(() => props.labels && props.labels.length > 0 ? props.labels : [
  { text: 'تجربه و تخصص', bg: '#B9ADFF' },
  { text: 'دقت و سرعت', bg: '#FFEBB7' },
  { text: 'یکپارچگی در فرایند', bg: '#F4FFD0' },
  { text: 'تعادل بین کیفیت و هزینه', bg: '#ADFAFF' },
  { text: 'انعطاف‌پذیری در اجرا', bg: '#FFD0F4' }
])

const activeIndex = ref(0)
const isPaused = ref(false)
let userInteracting = false
let resumeTimer: any = null

const count = computed(() => labelsList.value.length || 1)
const prevIndex = computed(() => (activeIndex.value - 1 + count.value) % count.value)
const nextIndex = computed(() => (activeIndex.value + 1) % count.value)
const next2Index = computed(() => (activeIndex.value + 2) % count.value)
const next3Index = computed(() => (activeIndex.value + 3) % count.value)

let intervalId: any = null

function startTimer() {
  stopTimer()
  if (isPaused.value || count.value <= 1) return
  intervalId = window.setInterval(() => {
    activeIndex.value = nextIndex.value
  }, 1200)
}

function stopTimer() {
  if (intervalId) {
    clearInterval(intervalId)
    intervalId = null
  }
}

function togglePlay() {
  isPaused.value = !isPaused.value
  if (isPaused.value) {
    stopTimer()
  } else {
    userInteracting = false
    startTimer()
  }
}

function handleLabelClick(idx: number) {
  activeIndex.value = idx
  isPaused.value = true
  stopTimer()
}

function handleLabelFocus(idx: number) {
  userInteracting = true
  activeIndex.value = idx
  stopTimer()
}

function handleLabelBlur() {
  userInteracting = false
  clearTimeout(resumeTimer)
  resumeTimer = setTimeout(() => {
    if (!userInteracting && !isPaused.value) {
      startTimer()
    }
  }, 2500)
}

function onAdminStateChange(e: any) {
  const detail = e?.detail
  if (detail?.active && detail?.path?.includes('labels')) {
    const match = detail.path.match(/labels\.(\d+)/)
    if (match) {
      const idx = parseInt(match[1], 10)
      if (idx >= 0 && idx < count.value) {
        activeIndex.value = idx
      }
    }
    isPaused.value = true
    stopTimer()
  }
}

function onMotionGlobalToggle(e: any) {
  if (e.detail?.paused) {
    stopTimer()
  } else if (!isPaused.value && !userInteracting) {
    startTimer()
  }
}

onMounted(() => {
  startTimer()
  if (typeof window !== 'undefined') {
    window.addEventListener('najm:admin-editing-state', onAdminStateChange)
    window.addEventListener('admin:motion-global-toggle', onMotionGlobalToggle)
  }
})

onBeforeUnmount(() => {
  stopTimer()
  clearTimeout(resumeTimer)
  if (typeof window !== 'undefined') {
    window.removeEventListener('najm:admin-editing-state', onAdminStateChange)
    window.removeEventListener('admin:motion-global-toggle', onMotionGlobalToggle)
  }
})
</script>

<style scoped>
.label {
  display: inline-block;
  white-space: nowrap !important;
  font-size: clamp(0.95rem, 3.5vw, 1.4rem);
  max-width: 90%;
  text-overflow: ellipsis;
  transform-origin: center center;
  transition: transform 0.5s cubic-bezier(0.25, 1, 0.5, 1),
              opacity 0.5s ease,
              background-color 0.5s ease;
  will-change: transform, opacity;
}
</style>
  