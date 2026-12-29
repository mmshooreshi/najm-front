<!-- components/new/HighlightedText.vue -->
<template>
  <div class="min-h-[120px] sm:min-h-[144px] flex items-center justify-center w-full px-4">
    <h1 class="sr-only">{{ localizedH1 }}</h1>
    <HighlightedMotion
      :key="language"
      :initialDelay="0.06"
      :speed="1.3"
      start="top top"
      :markers="false"
      :highlights="highlights"
      :bounce-scale="1.12"
      :bounce-duration="0.45"
      :type-speed="20"
      animation-type="split"
      :scrub="false"
    />
  </div>
</template>

<script lang="ts" setup>
import { inject, computed } from 'vue'
import HighlightedMotion from '@/components/Main/HighlightedMotion.vue'
import { useLocale } from '@/composables/useLocale'

const { language, isRTL, tr } = useLocale()

const localizedH1 = computed(() =>
  tr(
    'یه راهکار خلاقانه برای چاپ و بسته‌بندی مورد نیاز شما | مجتمع چاپ و بسته‌بندی نجم',
    'Creative Industrial Offset Printing & Custom Packaging Solutions | Najm Printing Complex',
    'حلول إبداعية للطباعة الأوفست الصناعية والتغليف المخصص | مجمع نجم للطباعة والتغليف'
  )
)

const defaultHighlights = [
  { label: '', sentence: 'یه راهکار خلاقانه برای ' },
  { label: 'چاپ', bgColor: '#F4FFD0', textColor: 'black', rotation: '-3.2deg' },
  { label: '', sentence: ' و ' },
  { label: 'break' },
  { label: 'بسته‌بندی', bgColor: '#B9ADFF', textColor: 'black', rotation: '3.36deg' },
  { label: '', sentence: ' مورد نیاز شما' }
]

const homeUI = inject<any>('homeUI') ?? {}
const highlights = computed(() => {
  const val = homeUI.value?.highlightedText
  if (Array.isArray(val) && val.length > 0) return val
  return defaultHighlights
})

const visibleItems = computed(() =>
  highlights.value.filter((h: any) => h && h.label !== 'end')
)
</script>
