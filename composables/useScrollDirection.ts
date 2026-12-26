import { onMounted, onUnmounted } from 'vue'
import { scrollDirection } from '~/composables/useScrollStore'

let subscriberCount = 0
let lastY = 0
let accDelta = 0
let ticking = false
let lastToggleAt = 0
let viewportResizeLockUntil = 0
let lastRootBg: '#f7fafa' | '#014439' | '' = ''
let cachedMaxScroll = 0
let maxScrollUpdatedAt = 0

const DOWN_HIDE_THRESHOLD = 32
const UP_SHOW_THRESHOLD = 20
const TOP_PIN_OFFSET = 76
const TOGGLE_COOLDOWN_MS = 240

const syncRootOverscrollColor = (currentY: number, maxScroll: number) => {
  if (typeof document === 'undefined') return
  // Keep light background near top so native pull-to-refresh looks clean;
  // switch html & body background to Najm green near bottom so iOS bottom bounce/toolbar gap seamlessly blends with footer.
  const target: '#f7fafa' | '#014439' =
    maxScroll > 300 && currentY > maxScroll - Math.max(window.innerHeight, 600)
      ? '#014439'
      : '#f7fafa'
  if (target !== lastRootBg) {
    lastRootBg = target
    document.documentElement.style.backgroundColor = target
    if (document.body) {
      document.body.style.backgroundColor = target
    }
  }
}

const onViewportResize = () => {
  // Ignore synthetic scrollY jumps caused by iOS Safari / Chrome bottom toolbar show/hide (~350-450ms animation)
  viewportResizeLockUntil = performance.now() + 450
  maxScrollUpdatedAt = 0
  if (typeof window !== 'undefined') {
    lastY = Math.max(0, window.scrollY || window.pageYOffset || 0)
    accDelta = 0
  }
}

const getMaxScroll = (now: number) => {
  if (now - maxScrollUpdatedAt > 500) {
    const docEl = document.documentElement
    cachedMaxScroll = Math.max(0, (docEl?.scrollHeight || 0) - window.innerHeight)
    maxScrollUpdatedAt = now
  }
  return cachedMaxScroll
}

const update = () => {
  ticking = false
  if (typeof window === 'undefined' || typeof document === 'undefined') return

  const now = performance.now()
  const rawY = window.scrollY || window.pageYOffset || 0
  const currentY = Math.max(0, rawY)

  // Always allow native pull-to-refresh at top & keep header visible without querying scrollHeight
  if (currentY <= TOP_PIN_OFFSET) {
    syncRootOverscrollColor(0, 1000)
    if (scrollDirection.value !== 'up') {
      scrollDirection.value = 'up'
      lastToggleAt = now
    }
    lastY = currentY
    accDelta = 0
    return
  }

  const maxScroll = getMaxScroll(now)
  syncRootOverscrollColor(currentY, maxScroll)

  // Ignore synthetic scroll deltas during mobile browser bar resize
  if (now < viewportResizeLockUntil) {
    lastY = currentY
    accDelta = 0
    return
  }

  // Lock bottom overscroll state (ignore rubber-band bounce at page bottom so header never flickers)
  if (maxScroll > 140 && rawY >= maxScroll - 6) {
    lastY = currentY
    accDelta = 0
    return
  }

  const delta = currentY - lastY
  lastY = currentY

  if (Math.abs(delta) < 1.5) return

  // Ignore minor bounce near the very bottom
  if (maxScroll > 140 && currentY >= maxScroll - 32 && delta > 0 && scrollDirection.value === 'down') {
    accDelta = 0
    return
  }

  // Reset directional accumulator on direction reversal so tiny touch wobbles don't flicker
  if ((delta > 0 && accDelta < 0) || (delta < 0 && accDelta > 0)) {
    accDelta = 0
  }
  accDelta += delta

  if (now - lastToggleAt < TOGGLE_COOLDOWN_MS) return

  if (accDelta >= DOWN_HIDE_THRESHOLD && currentY > 96) {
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
      lastY = Math.max(0, window.scrollY || window.pageYOffset || 0)
      accDelta = 0
      if (lastY <= TOP_PIN_OFFSET) {
        scrollDirection.value = 'up'
      }
      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('resize', onViewportResize, { passive: true })
      window.addEventListener('orientationchange', onViewportResize, { passive: true })
      window.visualViewport?.addEventListener('resize', onViewportResize, { passive: true })
    }
    subscriberCount++
  })

  onUnmounted(() => {
    if (typeof window === 'undefined') return
    subscriberCount--
    if (subscriberCount <= 0) {
      subscriberCount = 0
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onViewportResize)
      window.removeEventListener('orientationchange', onViewportResize)
      window.visualViewport?.removeEventListener('resize', onViewportResize)
      ticking = false
      accDelta = 0
    }
  })

  return { direction: scrollDirection }
}
