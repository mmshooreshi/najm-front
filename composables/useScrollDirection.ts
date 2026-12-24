import { onMounted, onUnmounted } from 'vue'
import { scrollDirection } from '~/composables/useScrollStore'

let subscriberCount = 0
let lastY = 0
let accDelta = 0
let ticking = false

const DOWN_HIDE_THRESHOLD = 18
const UP_SHOW_THRESHOLD = 28
const TOP_PIN_OFFSET = 64

const update = () => {
  ticking = false
  if (typeof window === 'undefined') return

  const rawY = window.scrollY || window.pageYOffset || 0
  const currentY = Math.max(0, rawY)

  // Always show header near the top of the page
  if (currentY <= TOP_PIN_OFFSET) {
    scrollDirection.value = 'up'
    lastY = currentY
    accDelta = 0
    return
  }

  const docEl = document.documentElement
  const maxScroll = Math.max(0, (docEl?.scrollHeight || 0) - window.innerHeight)

  // Ignore bottom rubber-band overscroll on iOS/Android mobile browsers
  if (maxScroll > 140 && rawY >= maxScroll) {
    lastY = currentY
    accDelta = 0
    return
  }

  const delta = currentY - lastY
  lastY = currentY

  if (Math.abs(delta) < 1) return

  // Ignore minor downward bounce near the very bottom
  if (maxScroll > 140 && currentY >= maxScroll - 24 && delta > 0 && scrollDirection.value === 'down') {
    accDelta = 0
    return
  }

  // Reset directional accumulator on direction reversal so tiny touch wobbles don't flicker
  if ((delta > 0 && accDelta < 0) || (delta < 0 && accDelta > 0)) {
    accDelta = 0
  }
  accDelta += delta

  if (accDelta >= DOWN_HIDE_THRESHOLD && currentY > 72) {
    if (scrollDirection.value !== 'down') {
      scrollDirection.value = 'down'
    }
    accDelta = 0
  } else if (accDelta <= -UP_SHOW_THRESHOLD) {
    if (scrollDirection.value !== 'up') {
      scrollDirection.value = 'up'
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
      lastY = Math.max(0, window.scrollY || window.pageYOffset || 0)
      accDelta = 0
      if (lastY <= TOP_PIN_OFFSET) {
        scrollDirection.value = 'up'
      }
      window.addEventListener('scroll', onScroll, { passive: true })
    }
    subscriberCount++
  })

  onUnmounted(() => {
    if (typeof window === 'undefined') return
    subscriberCount--
    if (subscriberCount <= 0) {
      subscriberCount = 0
      window.removeEventListener('scroll', onScroll)
      ticking = false
      accDelta = 0
    }
  })

  return { direction: scrollDirection }
}
