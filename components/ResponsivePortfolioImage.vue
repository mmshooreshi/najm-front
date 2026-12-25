<!-- components/ResponsivePortfolioImage.vue -->
<template>
  <picture class="block w-full h-full">
    <source
      type="image/avif"
      :srcset="avifSrcset"
      :sizes="sizes"
    />
    <source
      type="image/webp"
      :srcset="webpSrcset"
      :sizes="sizes"
    />
    <img
      :src="fallbackSrc"
      :alt="alt"
      :width="width"
      :height="height"
      :loading="eager ? 'eager' : 'lazy'"
      decoding="async"
      :class="imgClass"
    />
  </picture>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  folder: string
  prefix: string
  frame?: string
  alt: string
  sizes?: string
  width?: number
  height?: number
  eager?: boolean
  imgClass?: string
}>(), {
  frame: '01',
  sizes: '(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 600px',
  width: 800,
  height: 800,
  eager: false,
  imgClass: 'w-full h-full object-contain'
})

const base = computed(() => `/images/portfolio/${props.folder}/${props.prefix}-${props.frame}`)
const avifSrcset = computed(() =>
  `${base.value}-400w.avif 400w, ${base.value}-800w.avif 800w, ${base.value}-1200w.avif 1200w, ${base.value}-1600w.avif 1600w`
)
const webpSrcset = computed(() =>
  `${base.value}-400w.webp 400w, ${base.value}-800w.webp 800w, ${base.value}-1200w.webp 1200w, ${base.value}-1600w.webp 1600w`
)
const fallbackSrc = computed(() => `${base.value}-800w.webp`)
</script>
