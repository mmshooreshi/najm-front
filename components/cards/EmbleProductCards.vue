<!-- components/cards/EmbleProductCards.vue -->
<!-- EmbleProductCards.vue -->
<template>
    <div dir="rtl" class="relative overflow-x-visible py-0">
      <div class="overflow-visible w-full touch-pan-y" ref="viewportRef">
        <div  class="flex w-full"  >
        <div
            v-for="(product, idx) in products"
            :key="product.id"
         
            class="relative flex-none w-4/5 mr-4 max-h-[430px] max-w-[267px]  flex-shrink-0 tak2"
          >
            <NuxtImg
              :src="product.image"
              :alt="product.name"
              width="267"
              height="267"
              sizes="xs:220px sm:267px md:267px"
              fit="contain"
              format="webp"
              quality="80"
              loading="lazy"
              decoding="async"
              v-motion
              :initial="{ scale: 0.8 }"
              :visible="{ scale: 1 }"
              :duration="150"
              class="object-contain w-full h-[267px] rounded-[1.5rem]"
            />
            <div class="m-1 mt-4 flex flex-col gap-1.5">
              <div class="font-bold text-d4 text-sm text-zinc-900 leading-snug" v-editable="`sceneProducts.items.${idx}.name`">{{ product.name }}</div>
              <div class="text-d4 text-xs text-zinc-500 font-medium" v-editable="`sceneProducts.items.${idx}.subtitle`">{{ product.subtitle }}</div>
              <div class="mt-1 flex items-center justify-between">
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-najmgreen/10 text-najmgreen border border-najmgreen/20 font-d4">
                  {{ getLocalizedType(product.type) }}
                </span>
              </div>
            </div>
          </div>
        </div>

      </div >
  
      <!-- controls -->
      <div class="flex items-center mt-10 px-2" :class="wrapperClass">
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
  
        <div v-if="showDots" class="flex mx-auto gap-2">
                  <!-- @pointerin="scrollTo(idx)"
        @mouseenter="scrollTo(idx)" 
          @touchstart.prevent="scrollTo(idx)"
          -->

          <button
            v-for="(product, idx) in products"
            :key="product.id"
            @click="scrollTo(idx)"
            class="p-3 -m-2 inline-flex items-center justify-center border-none bg-transparent cursor-pointer group focus:outline-none min-w-[48px] min-h-[48px]"
            :aria-label="`Go to slide ${idx + 1}`"
          >
            <span
              :class="[
                'h-2 rounded-2xl transition-[background-color,opacity] duration-300 ease-out group-hover:bg-najmgreen block',
                selectedIndex === idx ? 'bg-najmgreen w-6' : 'bg-gray-300/40 w-2'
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

const { language } = useLocale()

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
      containScroll: 'keepSnaps',
      draggable: true,
      dragFree: true,
      loop: false,
      align: 'start',
      direction: 'rtl'
    })
    embla.value.on('init', onSelect)
    embla.value.on('select', onSelect)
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