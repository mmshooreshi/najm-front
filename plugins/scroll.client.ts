// plugins/scroll.client.ts
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { scrollDirection } from '~/composables/useScrollStore'

export default defineNuxtPlugin((nuxtApp) => {
  const router = useRouter()

  // On page transition completion, refresh ScrollTrigger
  nuxtApp.hook('page:transition:finish', () => {
    try {
      ScrollTrigger.refresh()
    } catch {}
  })

  // Reset initial scroll position on fresh load only if the user hasn't started scrolling
  if (typeof window !== 'undefined') {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual'
    }
    if (!window.location.hash) {
      let userScrolledBeforeMount = false
      const markScrolled = () => { userScrolledBeforeMount = true }
      window.addEventListener('scroll', markScrolled, { passive: true, once: true })
      window.addEventListener('touchstart', markScrolled, { passive: true, once: true })

      nuxtApp.hook('app:mounted', () => {
        window.removeEventListener('scroll', markScrolled)
        window.removeEventListener('touchstart', markScrolled)
        if (!userScrolledBeforeMount && !window.location.hash && window.scrollY > 0 && window.scrollY < 10) {
          window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
        }
      })
    }
  }

  // Once route resolves, reset horizontal offset to prevent mobile layout shift
  router.afterEach(() => {
    scrollDirection.value = 'up'
    if (typeof window !== 'undefined' && window.scrollX !== 0) {
      window.scrollTo({ left: 0, top: window.scrollY })
    }
  })
})
