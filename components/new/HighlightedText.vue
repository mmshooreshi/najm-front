<!-- components/new/HighlightedText.vue -->
<template>
  <div class="min-h-[120px] sm:min-h-[144px] flex items-center justify-center w-full px-4">
    <h1 class="sr-only">یه راهکار خلاقانه برای چاپ و بسته‌بندی مورد نیاز شما | مجتمع چاپ و بسته‌بندی نجم</h1>
    <ClientOnly>
      <HighlightedMotion
        :key="language"
        :initialDelay="0.15"
        :speed="2"
        start="top top"
        :markers="false"
        :highlights="highlights"
        :bounce-scale="1.1"
        :bounce-duration="0.2"
        :type-speed="20"
        animation-type="split"
        :scrub="false"
      />
      <template #fallback>
        <div
          :dir="isRTL ? 'rtl' : 'ltr'"
          class="text-center font-d4 font-extrabold text-2xl sm:text-4xl md:text-5xl leading-[1.8] text-zinc-900 select-none"
        >
          <template v-for="(item, idx) in visibleItems" :key="idx">
            <br v-if="item.label === 'break'" />
            <template v-else-if="item.label !== 'end'">
              <span v-if="item.sentence" class="inline">{{ item.sentence }}</span>
              <span
                v-if="item.label"
                class="inline-block px-3 py-0.5 mx-1 rounded-xl font-extrabold shadow-2xs"
                :style="{
                  backgroundColor: item.bgColor || 'transparent',
                  color: item.textColor || '#111827',
                  transform: item.rotation ? `rotate(${item.rotation})` : undefined
                }"
              >
                {{ item.label }}
              </span>
            </template>
          </template>
        </div>
      </template>
    </ClientOnly>
  </div>
</template>

<script lang="ts" setup>
import { inject, computed } from 'vue'
import HighlightedMotion from '@/components/Main/HighlightedMotion.vue'
import { useLocale } from '@/composables/useLocale'

const { language, isRTL } = useLocale()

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
