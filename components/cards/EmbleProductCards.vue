<!-- components/cards/EmbleProductCards.vue -->
<!-- EmbleProductCards.vue -->
<template>
    <div :dir="isRTL ? 'rtl' : 'ltr'" class="relative overflow-x-visible py-0">
      <div class="overflow-visible w-full touch-pan-y" ref="viewportRef">
        <div class="flex w-full gap-3 sm:gap-4">
        <div
            v-for="(product, idx) in products"
            :key="product.id"
            class="relative flex-none w-[166px] sm:w-[184px] md:w-[196px] flex-shrink-0 tak2"
          >
            <div class="w-full h-[136px] sm:h-[150px] rounded-2xl bg-white/75 border border-najmborder/30 p-3 flex items-center justify-center overflow-hidden">
              <NuxtImg
                :src="product.image"
                :alt="product.name"
                width="180"
                height="150"
                sizes="xs:150px sm:170px md:180px"
                fit="contain"
                format="webp"
                quality="80"
                loading="lazy"
                decoding="async"
                class="object-contain max-w-full max-h-full"
              />
            </div>
            <div class="px-1 mt-2.5 flex flex-col gap-1">
              <div class="font-bold text-d4 text-xs sm:text-[13px] text-zinc-900 leading-snug line-clamp-1" v-editable="`sceneProducts.items.${idx}.name`">{{ product.name }}</div>
              <div class="text-d4 text-[11px] text-zinc-500 font-medium" v-editable="`sceneProducts.items.${idx}.subtitle`">{{ product.subtitle }}</div>
              <div class="mt-0.5 flex items-center justify-between">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-najmgreen/8 text-najmgreen border border-najmgreen/15 font-d4">
                  {{ getLocalizedType(product.type) }}
                </span>
              </div>
            </div>
          </div>
        </div>

      </div >
  
      <!-- controls -->
      <div class="flex items-center mt-6 px-2" :class="wrapperClass">
        <div v-if="showArrows" class="flex gap-2">
          <button
            class="bg-white/60 active:scale-105 hover:bg-white rounded-xl p-3 disabled:opacity-30"
            :disabled="!canScrollPrev"
            @click="scrollPrev"
            aria-label="Prev Slide"
          >
            <!-- prev icon -->
          </button>
          <button
            class="bg-white/60 active:scale-105 hover:bg-white rounded-xl p-3 disabled:opacity-30"
            :disabled="!canScrollNext"
            @click="scrollNext"
            aria-label="Next Slide"
          >
            <!-- next icon -->
          </button>
        </div>
  
        <div v-if="showDots" class="flex mx-auto gap-1 items-center">
          <button
            v-for="(product, idx) in products"
            :key="product.id"
            type="button"
            @click="scrollTo(idx)"
            class="min-w-[36px] min-h-[36px] p-2 inline-flex items-center justify-center border-none bg-transparent cursor-pointer group focus:outline-none"
            :aria-label="`Go to slide ${idx + 1}`"
          >
            <span
              :class="[
                'h-1.5 rounded-full transition-[width,background-color,opacity] duration-300 ease-out group-hover:bg-najmgreen block',
                selectedIndex === idx ? 'bg-najmgreen w-5' : 'bg-gray-300/60 w-1.5'
              ]"
            />
          </button>

        </div>
      </div>
    </div>
  </template>
  
  <script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import EmblaCarousel from 'embla-carousel'
import { useLocale } from '@/composables/useLocale'

interface Product {
  id: number
  image: string
  name: string
  subtitle: string
  price: string
  buttonText: string
  group: string
  type: string
}

const { language, isRTL } = useLocale()

function getLocalizedType(type: string): string {
  const lang = (language.value || 'FA').toLowerCase()
  if (type === 'printing') {
    if (lang === 'en') return 'Offset Printing'
    if (lang === 'ar') return 'طباعة أوفست'
    return 'خدمات چاپ افست'
  }
  if (lang === 'en') return 'Custom Packaging'
  if (lang === 'ar') return 'تغليف مخصص'
  return 'بسته‌بندی اختصاصی'
}

const props = defineProps<{
  products: Product[]
  controls?: 'all' | 'arrows' | 'dots' | 'none'
  position?: 'default' | 'reverse' | 'center'
  selectedType?: string
}>()
  
  const showArrows = computed(
    () => props.controls === 'all' || props.controls === 'arrows'
  )
  const showDots = computed(
    () => props.controls === 'all' || props.controls === 'dots'
  )
  const wrapperClass = computed(() => {
  if (props.position === 'center')      return 'justify-center flex-row'
  if (props.position === 'reverse')     return 'justify-between flex-row-reverse'
  /* default */                          return 'justify-between flex-row'
})

  
  const viewportRef = ref<HTMLElement | null>(null)
  const embla = ref<ReturnType<typeof EmblaCarousel> | null>(null)
  const selectedIndex = ref(0)
  const canScrollPrev = ref(false)
  const canScrollNext = ref(false)
  


function scrollToIndex(index) {
  embla.value && embla.value.scrollTo(index)
}
defineExpose({
  scrollToIndex,
  // optionally expose shortcuts:
  scrollToStart: () => scrollToIndex(0),
  scrollToEnd: () => scrollToIndex(props.products.length - 1)
})


  const scrollPrev = () => embla.value?.scrollPrev()
  const scrollNext = () => embla.value?.scrollNext()
  const scrollTo = (i: number) => embla.value?.scrollTo(i)
  
  const onSelect = () => {
    if (!embla.value) return
    selectedIndex.value = embla.value.selectedScrollSnap()
    canScrollPrev.value = embla.value.canScrollPrev()
    canScrollNext.value = embla.value.canScrollNext()
  }
  
  onMounted(() => {
    if (!viewportRef.value) return
    embla.value = EmblaCarousel(viewportRef.value, {
      containScroll: 'trimSnaps',
      draggable: true,
      dragFree: true,
      loop: false,
      align: 'start',
      direction: isRTL.value ? 'rtl' : 'ltr'
    })
    embla.value.on('init', onSelect)
    embla.value.on('select', onSelect)
  })

  watch(isRTL, async () => {
    await nextTick()
    if (!viewportRef.value) return
    embla.value?.destroy()
    embla.value = EmblaCarousel(viewportRef.value, {
      containScroll: 'trimSnaps',
      draggable: true,
      dragFree: true,
      loop: false,
      align: 'start',
      direction: isRTL.value ? 'rtl' : 'ltr'
    })
    embla.value.on('init', onSelect)
    embla.value.on('select', onSelect)
    onSelect()
  })



  
// NEW: re-init when products change
watch(() => props.products, async () => {
  await nextTick()
  embla.value?.scrollTo(0, false)
  embla.value?.reInit()
  onSelect()
})
  </script>
  



<style scoped>
.tak2 {
  cursor: pointer;
  transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.4s ease;
  will-change: transform;
}

@media (hover: hover) and (pointer: fine) {
  .tak2:hover {
    transform: translateY(-6px);
  }
}
</style>