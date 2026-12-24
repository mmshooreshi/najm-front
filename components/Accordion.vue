<!-- components/Accordion.vue -->
<template>
  <div ref="accordionRoot" class="w-full h-max max-h-full p-0 md:py-0 accordion flex flex-col gap-1 md:gap-1">
    <AccordionItem
      v-for="(item, index) in items"
      :delay="index * 0.1"
      :key="index"
      :index="index ?? 0"
      :title="item.title"
      :content="item.content"
      :link="getItemLink(item, index)"
      :isOpen="openIndex === index"
      :hasAnyOpen="openIndex != null"
      @toggle="() => handleToggle(index)"
    />
  </div>
</template>

<script setup lang="ts">
import AccordionItem from "./AccordionItem.vue"
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from "vue"
import { useLocale } from "~/composables/useLocale"

const { language } = useLocale()
const homeUI = inject<any>('homeUI') ?? {}
const items = computed(() => homeUI?.value?.accordion ?? [])
const openIndex = ref<number | null>(0)
const accordionRoot = ref<HTMLElement | null>(null)

let scrollRafId: number | null = null
let scrollDelayTimer: ReturnType<typeof setTimeout> | null = null

function cancelGentleScroll() {
  if (scrollDelayTimer) {
    clearTimeout(scrollDelayTimer)
    scrollDelayTimer = null
  }
  if (scrollRafId !== null && typeof cancelAnimationFrame !== 'undefined') {
    cancelAnimationFrame(scrollRafId)
    scrollRafId = null
  }
  if (typeof window !== 'undefined') {
    window.removeEventListener('wheel', cancelGentleScroll)
    window.removeEventListener('touchstart', cancelGentleScroll)
    window.removeEventListener('touchmove', cancelGentleScroll)
    window.removeEventListener('keydown', cancelGentleScroll)
  }
}

function gentleScrollToY(targetY: number, duration = 900) {
  if (typeof window === 'undefined') return
  cancelGentleScroll()

  const startY = window.scrollY || window.pageYOffset || 0
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  const clampedTarget = Math.max(0, Math.min(targetY, maxScroll))
  const delta = clampedTarget - startY
  if (Math.abs(delta) < 12) return

  window.addEventListener('wheel', cancelGentleScroll, { passive: true, once: true })
  window.addEventListener('touchstart', cancelGentleScroll, { passive: true, once: true })
  window.addEventListener('touchmove', cancelGentleScroll, { passive: true, once: true })
  window.addEventListener('keydown', cancelGentleScroll, { passive: true, once: true })

  const startTime = performance.now()
  const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

  const step = (now: number) => {
    const elapsed = now - startTime
    const progress = Math.min(1, elapsed / duration)
    const eased = easeInOutCubic(progress)
    window.scrollTo(0, startY + delta * eased)
    if (progress < 1) {
      scrollRafId = requestAnimationFrame(step)
    } else {
      cancelGentleScroll()
    }
  }

  scrollRafId = requestAnimationFrame(step)
}

onBeforeUnmount(() => {
  cancelGentleScroll()
})

function handleToggle(index: number) {
  const next = openIndex.value === index ? null : index
  openIndex.value = next
  cancelGentleScroll()
  if (next !== null && typeof window !== 'undefined') {
    nextTick(() => {
      scrollDelayTimer = setTimeout(() => {
        const container = accordionRoot.value
        const target = container?.children?.[next] as HTMLElement | undefined
        if (!target) return
        const rect = target.getBoundingClientRect()
        const vh = window.innerHeight || 800
        // Only scroll gently if the item is too close to the top header (<110px) or bottom (<90px)
        const comfortablyVisible = rect.top >= 110 && rect.bottom <= vh - 90
        if (comfortablyVisible) return

        const currentY = window.scrollY || window.pageYOffset || 0
        const desiredTop = currentY + rect.top - Math.max(120, (vh - rect.height) * 0.45)
        gentleScrollToY(desiredTop, 900)
      }, 220)
    })
  }
}

const defaultOrganicLinks: Record<number, { fa: { text: string; url: string }; en: { text: string; url: string }; ar: { text: string; url: string } }> = {
  0: {
    fa: { text: 'درخواست مشاوره مهندسی و نمونه ماکت ۳D', url: '/consultation' },
    en: { text: 'Request Engineering Consultation & 3D Mockup', url: '/consultation' },
    ar: { text: 'طلب استشارة هندسية ونموذج أولي ثلاثي الأبعاد', url: '/consultation' }
  },
  1: {
    fa: { text: 'مشاهده مرکز قالب‌های تیغ و راهنماهای طراحی', url: '/resources' },
    en: { text: 'Explore Die-Cut Templates & Design Guides', url: '/resources' },
    ar: { text: 'استكشف مركز قوالب القطع وأدلة التصميم', url: '/resources' }
  },
  2: {
    fa: { text: 'آشنایی با ماشین‌آلات هایدلبرگ و سالن CTP', url: '/facilities' },
    en: { text: 'Discover Heidelberg Machinery & CTP Facilities', url: '/facilities' },
    ar: { text: 'تعرف على معدات هايدلبرغ وقسم CTP', url: '/facilities' }
  },
  3: {
    fa: { text: 'مشاهده خدمات چاپ افست و جعبه‌سازی', url: '/services/printing-and-packaging' },
    en: { text: 'View 5-Color Offset & Packaging Services', url: '/services/printing-and-packaging' },
    ar: { text: 'عرض خدمات طباعة الأوفست وصناعة العلب', url: '/services/printing-and-packaging' }
  },
  4: {
    fa: { text: 'جزییات خدمات طلاکوب، یووی موضعی و تکمیلی', url: '/services/finishing-services' },
    en: { text: 'Explore Finishing, Hot Foil & Spot UV Services', url: '/services/finishing-services' },
    ar: { text: 'تفاصيل خدمات الختم الحراري والطلاء التكميلي', url: '/services/finishing-services' }
  },
  5: {
    fa: { text: 'درباره تاریخچه و استانداردهای کیفی کارخانه', url: '/about' },
    en: { text: 'Learn About Najm History & Quality Standards', url: '/about' },
    ar: { text: 'عن تاريخ المجمع ومعايير الجودة المعتمدة', url: '/about' }
  },
  6: {
    fa: { text: 'ارتباط مستقیم با کارخانه و پشتیبانی مشتریان', url: '/contact' },
    en: { text: 'Contact Factory Directly & Client Support', url: '/contact' },
    ar: { text: 'تواصل مباشرة مع إدارة المصنع وخدمة العملاء', url: '/contact' }
  }
}

function getItemLink(item: any, index: number) {
  if (item?.link && item.link.url) return item.link
  const langKey = (language.value || 'FA').toLowerCase() as 'fa' | 'en' | 'ar'
  const def = defaultOrganicLinks[index]
  if (!def) return null
  return def[langKey] || def.fa
}

onMounted(() => {
  openIndex.value = 0
})
</script>
  
  <style scoped>
  .accordion {
    margin: auto;
    /* border: 1px solid #ddd; */
    /* border-radius: 8px; */
    overflow: hidden;
  }
  </style>
  