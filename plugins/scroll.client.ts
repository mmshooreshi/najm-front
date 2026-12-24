// plugins/scroll.client.ts
import { ScrollSmoother } from 'gsap/ScrollSmoother'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export default defineNuxtPlugin((nuxtApp) => {
  const router = useRouter()

  // On page transition completion, reset ScrollSmoother internal offset and refresh ScrollTrigger
  nuxtApp.hook('page:transition:finish', () => {
    try {
      const smoother = ScrollSmoother.get()
      if (smoother) {
        smoother.scrollTop(0)
      }
    } catch {}

    try {
      ScrollTrigger.refresh()
    } catch {}
  })

  // Prevent browser from restoring scroll position to where user was down the page
  if (typeof window !== 'undefined') {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual'
    }
    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
      nuxtApp.hook('app:mounted', () => {
        if (!window.location.hash) {
          window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
        }
      })
    }
  }

  // Once route resolves, reset horizontal offset to prevent mobile layout shift
  router.afterEach(() => {
    if (typeof window !== 'undefined' && window.scrollX !== 0) {
      window.scrollTo({ left: 0, top: window.scrollY })
    }
  })
})
