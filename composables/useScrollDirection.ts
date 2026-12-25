import { onMounted, onUnmounted } from 'vue'
import { scrollDirection } from '~/composables/useScrollStore'

let subscriberCount = 0
let lastY = 0
let accDelta = 0
let ticking = false
let lastToggleAt = 0
let cachedMaxScroll = 0

const DOWN_HIDE_THRESHOLD = 28
const UP_SHOW_THRESHOLD = 16
const TOP_PIN_OFFSET = 72
const TOGGLE_COOLDOWN_MS = 180

const refreshMaxScroll = () => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const docEl = document.documentElement
  cachedMaxScroll = Math.max(0, (docEl?.scrollHeight || 0) - window.innerHeight)
}

const update = () => {
  ticking = false
  if (typeof window === 'undefined') return

  const rawY = window.scrollY || window.pageYOffset || 0
  const currentY = Math.max(0, rawY)

  // Always show header smoothly near the top of the page
  if (currentY <= TOP_PIN_OFFSET) {
    if (scrollDirection.value !== 'up') {
      scrollDirection.value = 'up'
      lastToggleAt = performance.now()
    }
    lastY = currentY
    accDelta = 0
    return
  }

  // Ignore bottom rubber-band overscroll on iOS/Android mobile browsers (zero reflow: uses cachedMaxScroll)
  if (cachedMaxScroll > 140 && rawY >= cachedMaxScroll - 4) {
    lastY = currentY
    accDelta = 0
    return
  }

  const delta = currentY - lastY
  lastY = currentY

  if (Math.abs(delta) < 1) return

  // Ignore minor downward bounce near the very bottom
  if (cachedMaxScroll > 140 && currentY >= cachedMaxScroll - 24 && delta > 0 && scrollDirection.value === 'down') {
    accDelta = 0
    return
  }

  // Reset directional accumulator on direction reversal so tiny touch wobbles don't flicker
  if ((delta > 0 && accDelta < 0) || (delta < 0 && accDelta > 0)) {
    accDelta = 0
  }
  accDelta += delta

  const now = performance.now()
  if (now - lastToggleAt < TOGGLE_COOLDOWN_MS) return

  if (accDelta >= DOWN_HIDE_THRESHOLD && currentY > 88) {
    if (scrollDirection.value !== 'down') {
      scrollDirection.value = 'down'
      lastToggleAt = now
    }
    accDelta = 0
  } else if (accDelta <= -UP_SHOW_THRESHOLD) {
    if (scrollDirection.value !== 'up') {
      scrollDirection.value = 'up'
      lastToggleAt = now
    }
    accDelta = 0
  }
}

const onScroll = () => {
  if (!ticking) {
    ticking = true
    window.requestAnimationFrame(update)
  }
}

export function useScrollDirection(_threshold = 18) {
  onMounted(() => {
    if (typeof window === 'undefined') return
    if (subscriberCount === 0) {
      refreshMaxScroll()
      lastY = Math.max(0, window.scrollY || window.pageYOffset || 0)
      accDelta = 0
      if (lastY <= TOP_PIN_OFFSET) {
        scrollDirection.value = 'up'
      }
      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('resize', refreshMaxScroll, { passive: true })
      window.addEventListener('orientationchange', refreshMaxScroll, { passive: true })
    }
    subscriberCount++
  })

  onUnmounted(() => {
    if (typeof window === 'undefined') return
    subscriberCount--
    if (subscriberCount <= 0) {
      subscriberCount = 0
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', refreshMaxScroll)
      window.removeEventListener('orientationchange', refreshMaxScroll)
      ticking = false
      accDelta = 0
    }
  })

  return { direction: scrollDirection }
}
