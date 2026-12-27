<!-- components/ImagesFloating.vue -->
<template>
<!-- <button @click="showSettings = !showSettings"
            class="absolute top-4 right-4 z-[1000] bg-blue-500 text-white/100 px-3 py-1 rounded focus:bg-red">
      Settings
    </button>
 -->
  <div ref="slider" class="slider-container relative w-full h-[220px] sm:h-[250px] md:h-[280px] select-none cursor-grab active:cursor-grabbing touch-pan-y overflow-visible" dir="ltr"
       @mouseenter="handleMouseEnter" @mouseleave="handleMouseLeave"
       @mousemove="handleMouseMove" @mousedown="handleMouseDown"
       @touchstart.passive="handleTouchStart"
       @touchmove.passive="handleTouchMove" @touchend.passive="handleTouchEnd"
       @dragstart.prevent>
    <!-- Settings Button -->

    <div class="slider-inner absolute flex" dir="ltr"> 
      <div v-for="(image, index) in images" :key="index"
           :ref="el => setItemRef(el, index)"
           class="image-item absolute select-none"
           :data-index="index"
           :style="getInitialStyle(image, index)"
           @dragstart.prevent>
        <div
          :ref="el => setHoverLayerRef(el, index)"
          class="w-full h-full"
          :style="getInitialHoverLayerStyle(image)"
        >
          <InlineSvgMask
            v-memotion-pop-pop="{ delay: (index + 5) % 5 * 0.1, duration: 0.4, disabled: index < 5 }"
            :height="image.height"
            :width="image.width"
            :priority="index === 1"
            :eager="index < 4"
            :alt="image.name ? `نمونه بسته‌بندی ${image.name}` : 'نمونه جعبه و بسته‌بندی مقوایی'"
            :class="index < 5 ? 'opacity-100' : 'float-pop-initial'"
            :src="`/images/${image.src}`"
            @hover="() => handleElementHover(image)"
            @leave="() => resetElement(image)"
          />
        </div>

        </div>
    </div>
  </div>


    <!-- Settings Modal -->
    <div v-if="showSettings" class="fixed inset-0 flex items-center justify-center z-100 max-h-[80%] overflow-auto">
        <div class="bg-white p-4 rounded-lg w-80 space-y-3  h-full top-4  shadow-md ">
            <h2 class="text-xl font-bold mb-4">Settings</h2>
            <div class="space-y-2">
                <label class="block">
                    Base Speed:
                    <input type="number" v-model.number="baseSpeed" step="0.1" class="w-full border rounded p-1" />
                </label>
                <label class="block">
                    Accelerated Speed:
                    <input type="number" v-model.number="acceleratedSpeed" step="0.1"
                        class="w-full border rounded p-1" />
                </label>
                <label class="block">
                    Vertical Amplitude:
                    <input type="number" v-model.number="verticalAmplitude" step="1"
                        class="w-full border rounded p-1" />
                </label>
                <label class="block">
                    Vertical Speed Factor:
                    <input type="number" v-model.number="verticalSpeedFactor" step="1"
                        class="w-full border rounded p-1" />
                </label>
                <label class="block">
                    Scale Amplitude:
                    <input type="number" v-model.number="scaleAmplitude" step="0.1" class="w-full border rounded p-1" />
                </label>
                <label class="block">
                    Scale Speed Factor:
                    <input type="number" v-model.number="scaleSpeedFactor" step="1" class="w-full border rounded p-1" />
                </label>
                <label class="block">
                    Repulsion Strength:
                    <input type="number" v-model.number="repulsionStrength" step="10"
                        class="w-full border rounded p-1" />
                </label>
                <label class="block">
                    Damping:
                    <input type="number" v-model.number="damping" step="0.05" min="0" max="1"
                        class="w-full border rounded p-1" />
                </label>
                <label class="block">
                    Inertia Friction:
                    <input type="number" v-model.number="inertiaFriction" step="0.001"
                        class="w-full border rounded p-1" />
                </label>
                <label class="block">
                    Inertia Threshold:
                    <input type="number" v-model.number="inertiaThreshold" step="0.01"
                        class="w-full border rounded p-1" />
                </label>

                <!-- New hover effect settings -->
                <label class="block">
                    Hover Transition Duration (s):
                    <input type="number" v-model.number="hoverTransitionDuration" step="0.1"
                        class="w-full border rounded p-1" />
                </label>
                <label class="block">
                    Hover Z-Index Offset:
                    <input type="number" v-model.number="hoverZIndexOffset" step="1"
                        class="w-full border rounded p-1" />
                </label>
                <label class="block">
                    Hover Z-Index Delay (ms):
                    <input type="number" v-model.number="hoverZIndexDelay" step="50"
                        class="w-full border rounded p-1" />
                </label>
                <label class="block">
                    Non-Hovered Blur Amount (px):
                    <input type="number" v-model.number="nonHoveredBlur" step="1" class="w-full border rounded p-1" />
                </label>
                <label class="block">
                    Non-Hovered Opacity:
                    <input type="number" v-model.number="nonHoveredOpacity" step="0.1" min="0" max="1"
                        class="w-full border rounded p-1" />
                </label>
                <!-- New Parallax setting -->
                <label class="block">
                    Parallax Multiplier:
                    <input type="number" v-model.number="parallaxMultiplier" step="0.1"
                        class="w-full border rounded p-1" />
                </label>
            </div>
            <button @click="showSettings = false" class="mt-4 bg-blue-500 text-white/100 rounded px-4 py-2">
                Close
            </button>
        </div>
    </div>
</template>



<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useThrottleFn } from '@vueuse/core'
import InlineSvgMask from '~/components/InlineSvgMask.vue'

const slider = ref(null)
const isVisible = ref(true)
let sliderIo = null
const itemEls = []
const hoverLayerEls = []
const setItemRef = (el, index) => {
  itemEls[index] = el || null
}
const setHoverLayerRef = (el, index) => {
  hoverLayerEls[index] = el || null
}

let images = [
    { name: "Open Paper Box", src: "main/4.png", width: 145, height: 152, left: -52, top: 91, rotate: -20, zIndex: 1 },
    { name: "Kraft Paper Mailing Box", src: "main/2.png", width: 239, height: 210, left: 74, top: -4, rotate: 12, zIndex: 2 },
    { name: "Free Coffee Branding", src: "main/7.png", width: 167, height: 167, left: 180, top: 106, rotate: -8, zIndex: 3 },
    { name: "Free Coffee Cup Paper Holder", src: "main/1.png", width: 158, height: 189, left: 264, top: 66, rotate: 5, zIndex: 4 },
    { name: "Free Lunch Kraft Paper Bag", src: "main/9.png", width: 122, height: 216, left: 429, top: 42, rotate: 10, zIndex: 5 },
    { name: "Free Facial Tissue Box", src: "main/6.png", width: 181, height: 153, left: 460, top: 140, rotate: 7, zIndex: 6 },
    { name: "Free Coffee Cup Paper Holder (purple)", src: "free-kraft-paper-shopping-bag-mockup-1.png", width: 153, height: 220, left: 588, top: 37, rotate: -6, zIndex: 7 },
    { name: "Floating Square Gift Box", src: "main/3.png", width: 156, height: 152, left: 720, top: 132, rotate: -10, zIndex: 8 },
    { name: "Cardboard Paper Box with Handle", src: "main/10.png", width: 178, height: 168, left: 768, top: 42, rotate: 5, zIndex: 9 },
    { name: "Free Floating Hardcover Book", src: "main/5.png", width: 140, height: 194, left: 916, top: 100, rotate: 20, zIndex: 10 },
    { name: "Open Paper Box", src: "main/4.png", width: 144, height: 151, left: 1002, top: 175, rotate: -20, zIndex: 11 },
    { name: "Free Coffee Cup Paper Holder (purple)", src: "free-kraft-paper-shopping-bag-mockup-1.png", width: 141, height: 221, left: 1120, top: 18, rotate: 2, zIndex: 12 },
    { name: "Free Coffee Branding", src: "main/7.png", width: 168, height: 167, left: 1269, top: 117, rotate: -6, zIndex: 13 },
    { name: "Floating Square Gift Box", src: "main/3.png", width: 156, height: 152, left: 1331, top: 20, rotate: -12, zIndex: 14 },
    { name: "Kraft Paper Mailing Box", src: "main/2.png", width: 216, height: 190, left: 1406, top: 49, rotate: 8, zIndex: 15 },
    { name: "Free Lunch Kraft Paper Bag", src: "main/9.png", width: 138, height: 218, left: 1577, top: 25, rotate: -4, zIndex: 16 },
    { name: "Free Facial Tissue Box", src: "main/6.png", width: 181, height: 153, left: 1591, top: 184, rotate: 7, zIndex: 17 },
    { name: "Free Coffee Cup Paper Holder", src: "main/1.png", width: 158, height: 189, left: 1717, top: 77, rotate: 5, zIndex: 18 },
    { name: "Free Floating Hardcover Book", src: "main/5.png", width: 140, height: 194, left: 1862, top: 111, rotate: 20, zIndex: 19 },
    { name: "Cardboard Paper Box with Handle", src: "main/10.png", width: 181, height: 168, left: 1946, top: 116, rotate: 6, zIndex: 20 },

    // { name: "Open Paper Box", src: "open-paper-box-mockup-half-side-view-2-8943.png", width: 145, height: 152, left: -52, top: 91, rotate: -12, zIndex: 1 },
    // { name: "Kraft Paper Mailing Box", src: "kraft-paper-open-mailing-box-mockup-2-6737.png", width: 239, height: 210, left: 74, top: -4, rotate: 8, zIndex: 2 },
    // { name: "Free Coffee Branding", src: "Free-Coffee-Branding-PSD-Mockup-1.png", width: 167, height: 167, left: 180, top: 106, rotate: -8, zIndex: 3 },
    // { name: "Free Coffee Cup Paper Holder", src: "Free-Coffee-Cup-Paper-Holder-Mockup-1.png", width: 158, height: 189, left: 264, top: 66, rotate: 15, zIndex: 4 },
    // { name: "Free Lunch Kraft Paper Bag", src: "Free-Lunch-Kraft-Paper-Bag-Mockup-1.png", width: 122, height: 216, left: 429, top: 42, rotate: 10, zIndex: 5 },
    // { name: "Free Facial Tissue Box", src: "Free-Facial-Tissue-Box-Mockup-1.png", width: 181, height: 153, left: 460, top: 140, rotate: 7, zIndex: 6 },
    // { name: "Kraft Paper Shopping Bag", src: "free-kraft-paper-shopping-bag-mockup-1.png", width: 153, height: 220, left: 588, top: 37, rotate: -6, zIndex: 7 },
    // { name: "Floating Square Gift Box", src: "floating-square-gIft-box-zmockup-2-6828.png", width: 156, height: 152, left: 720, top: 132, rotate: -10, zIndex: 8 },
    // { name: "Cardboard Paper Box with Handle", src: "cardboard-paper-box-with-handle-mockup-2-10296.png", width: 178, height: 168, left: 768, top: 42, rotate: 5, zIndex: 9 },
    // { name: "Free Floating Hardcover Book", src: "Free-Floating-Hardcover-Book-Mockup-1.png", width: 140, height: 194, left: 916, top: 100, rotate: -5, zIndex: 10 },
    // { name: "Open Paper Box", src: "open-paper-box-mockup-half-side-view-2-8943.png", width: 144, height: 151, left: 1002, top: 175, rotate: -8, zIndex: 11 },
    // { name: "Kraft Paper Shopping Bag", src: "free-kraft-paper-shopping-bag-mockup-1.png", width: 141, height: 221, left: 1120, top: 18, rotate: 2, zIndex: 12 },
    // { name: "Free Coffee Branding", src: "Free-Coffee-Branding-PSD-Mockup-1.png", width: 168, height: 167, left: 1269, top: 117, rotate: -6, zIndex: 13 },
    // { name: "Floating Square Gift Box", src: "floating-square-gIft-box-mockup-2-6828.png", width: 156, height: 152, left: 1331, top: 20, rotate: -12, zIndex: 14 },
    // { name: "Kraft Paper Mailing Box", src: "kraft-paper-open-mailing-box-mockup-2-6737.png", width: 216, height: 190, left: 1406, top: 49, rotate: 5, zIndex: 15 },
    // { name: "Free Lunch Kraft Paper Bag", src: "Free-Lunch-Kraft-Paper-Bag-Mockup-1-1.png", width: 138, height: 218, left: 1577, top: 25, rotate: -4, zIndex: 16 },
    // { name: "Free Facial Tissue Box", src: "Free-Facial-Tissue-Box-Mockup-1.png", width: 181, height: 153, left: 1591, top: 184, rotate: 7, zIndex: 17 },
    // { name: "Free Coffee Cup Paper Holder", src: "Free-Coffee-Cup-Paper-Holder-Mockup-1.png", width: 158, height: 189, left: 1717, top: 77, rotate: 15, zIndex: 18 },
    // { name: "Free Floating Hardcover Book", src: "Free-Floating-Hardcover-Book-Mockup-1.png", width: 140, height: 194, left: 1862, top: 111, rotate: -5, zIndex: 19 },
    // { name: "Cardboard Paper Box with Handle", src: "cardboard-paper-box-with-handle-mockup-2-10296.png", width: 181, height: 168, left: 1946, top: 116, rotate: 6, zIndex: 20 }

];



let images2 = [
    { name: "Open Paper Box", src: "open-paper-box-mockup-half-side-view-2-8943.png", width: 145, height: 152, left: -52, top: 91, rotate: -12, zIndex: 1 },
    { name: "Kraft Paper Mailing Box", src: "kraft-paper-open-mailing-box-mockup-2-6737.png", width: 239, height: 210, left: 74, top: -4, rotate: 8, zIndex: 2 },
    { name: "Free Coffee Branding", src: "Free-Coffee-Branding-PSD-Mockup-1.png", width: 167, height: 167, left: 180, top: 106, rotate: -8, zIndex: 3 },
    { name: "Free Coffee Cup Paper Holder", src: "Free-Coffee-Cup-Paper-Holder-Mockup-1.png", width: 158, height: 189, left: 264, top: 66, rotate: 15, zIndex: 4 },
    { name: "Free Lunch Kraft Paper Bag", src: "Free-Lunch-Kraft-Paper-Bag-Mockup-1.png", width: 122, height: 216, left: 429, top: 42, rotate: 10, zIndex: 5 },
    { name: "Free Facial Tissue Box", src: "Free-Facial-Tissue-Box-Mockup-1.png", width: 181, height: 153, left: 460, top: 140, rotate: 7, zIndex: 6 },
    { name: "Kraft Paper Shopping Bag", src: "free-kraft-paper-shopping-bag-mockup-1.png", width: 153, height: 220, left: 588, top: 37, rotate: -6, zIndex: 7 },
    { name: "Floating Square Gift Box", src: "floating-square-gIft-box-mockup-2-6828.png", width: 156, height: 152, left: 720, top: 132, rotate: -10, zIndex: 8 },
    { name: "Cardboard Paper Box with Handle", src: "cardboard-paper-box-with-handle-mockup-2-10296.png", width: 178, height: 168, left: 768, top: 42, rotate: 5, zIndex: 9 },
    { name: "Free Floating Hardcover Book", src: "Free-Floating-Hardcover-Book-Mockup-1.png", width: 140, height: 194, left: 916, top: 100, rotate: -5, zIndex: 10 },
    { name: "Open Paper Box", src: "open-paper-box-mockup-half-side-view-2-8943.png", width: 144, height: 151, left: 1002, top: 175, rotate: -8, zIndex: 11 },
    { name: "Kraft Paper Shopping Bag", src: "free-kraft-paper-shopping-bag-mockup-1.png", width: 141, height: 221, left: 1120, top: 18, rotate: 2, zIndex: 12 },
    { name: "Free Coffee Branding", src: "Free-Coffee-Branding-PSD-Mockup-1.png", width: 168, height: 167, left: 1269, top: 117, rotate: -6, zIndex: 13 },
    { name: "Floating Square Gift Box", src: "floating-square-gIft-box-mockup-2-6828.png", width: 156, height: 152, left: 1331, top: 20, rotate: -12, zIndex: 14 },
    { name: "Kraft Paper Mailing Box", src: "kraft-paper-open-mailing-box-mockup-2-6737.png", width: 216, height: 190, left: 1406, top: 49, rotate: 5, zIndex: 15 },
    { name: "Free Lunch Kraft Paper Bag", src: "Free-Lunch-Kraft-Paper-Bag-Mockup-1-1.png", width: 138, height: 218, left: 1577, top: 25, rotate: -4, zIndex: 16 },
    { name: "Free Facial Tissue Box", src: "Free-Facial-Tissue-Box-Mockup-1.png", width: 181, height: 153, left: 1591, top: 184, rotate: 7, zIndex: 17 },
    { name: "Free Coffee Cup Paper Holder", src: "Free-Coffee-Cup-Paper-Holder-Mockup-1.png", width: 158, height: 189, left: 1717, top: 77, rotate: 15, zIndex: 18 },
    { name: "Free Floating Hardcover Book", src: "Free-Floating-Hardcover-Book-Mockup-1.png", width: 140, height: 194, left: 1862, top: 111, rotate: -5, zIndex: 19 },
    { name: "Cardboard Paper Box with Handle", src: "cardboard-paper-box-with-handle-mockup-2-10296.png", width: 181, height: 168, left: 1946, top: 116, rotate: 6, zIndex: 20 }
]



// Initialize each image’s baseZIndex (if not already set)
images.forEach(img => {
  if (img.baseZIndex === undefined) {
    img.baseZIndex = img.zIndex
  }
})

// Global translation and time variables (non-reactive for zero-churn 60fps GPU updates)
let translateXVal = 0
let globalTimeVal = 0
const minLeft = Math.min(...images.map(img => img.left))
const maxRight = Math.max(...images.map(img => img.left + img.width))
const trackWidth = maxRight - minLeft
const MARGIN = -300

// Settings
const baseSpeed = ref(-0.5)
const acceleratedSpeed = ref(-0.7)
const verticalAmplitude = ref(70)
const verticalSpeedFactor = ref(1.5)
const scaleAmplitude = ref(0)
const scaleSpeedFactor = ref(5)
const repulsionStrength = ref(200)
const damping = ref(0.9)
const inertiaFriction = ref(0.795)
const inertiaThreshold = ref(0.02)

// Hover & parallax settings
const hoverTransitionDuration = ref(0.3)
const hoverZIndexOffset = ref(50)
const hoverZIndexDelay = ref(0)
const nonHoveredBlur = ref(3)
const nonHoveredOpacity = ref(0.6)
const parallaxMultiplier = ref(1)

const showSettings = ref(false)
let isHoveredVal = false
let isSwipingVal = false
let hoveredImage = null
let touchSelectedImage = null
let mouseEffectX = 0
let mouseEffectY = 0
let targetMouseEffectX = 0
let targetMouseEffectY = 0
let currentSpeedVal = baseSpeed.value
let cachedSliderRect = null

const getCurrentSpeed = () =>
  isHoveredVal ? acceleratedSpeed.value : baseSpeed.value

///////////////////////////////////////////
// Helper Functions for Position & Style
///////////////////////////////////////////

const getEffectiveX = (imageLeft, factor) => {
  let x = imageLeft + translateXVal * factor
  while (x < minLeft - MARGIN) {
    x += trackWidth
  }
  while (x > minLeft + trackWidth + MARGIN) {
    x -= trackWidth
  }
  return x
}

const isInViewport = (image) => {
  const effectiveX = getEffectiveX(image.left, 1)
  return effectiveX + image.width + 50 > 0
}

// Deterministic SSR/initial layout + live fallback (if parent ever re-renders, uses current live coords, never resets to 0!)
const getInitialStyle = (image, index) => {
  const effectiveX = getEffectiveX(image.left, 1)
  const verticalOffset = Math.sin(globalTimeVal * verticalSpeedFactor.value + index) * verticalAmplitude.value
  const x = (effectiveX + mouseEffectX * parallaxMultiplier.value).toFixed(2)
  const y = (image.top + verticalOffset + mouseEffectY * parallaxMultiplier.value).toFixed(2)
  return {
    width: `${image.width}px`,
    height: `${image.height}px`,
    left: '0px',
    top: '0px',
    right: 'auto',
    position: 'absolute',
    zIndex: image.hovered ? image.baseZIndex + hoverZIndexOffset.value : image.baseZIndex,
    transform: `translate3d(${x}px, ${y}px, 0)`,
    transition: `opacity ${hoverTransitionDuration.value}s ease-out`
  }
}

const getInitialHoverLayerStyle = (image) => {
  return {
    transform: `rotate(${image.rotate}deg) scale(1)`,
    transition: `transform ${hoverTransitionDuration.value}s ease-out, opacity ${hoverTransitionDuration.value}s ease-out, filter ${hoverTransitionDuration.value}s ease-out`,
    transformOrigin: 'center center',
    opacity: 1,
    filter: 'none'
  }
}

// Direct DOM hover/focus styles: ZERO Vue template re-renders, so live item transforms are NEVER overwritten!
const applyHoverStyles = () => {
  const activeHover = hoveredImage
  const zOff = hoverZIndexOffset.value
  const blurVal = nonHoveredBlur.value
  const dimOpacity = String(nonHoveredOpacity.value)

  for (let i = 0; i < images.length; i++) {
    const img = images[i]
    const layerEl = hoverLayerEls[i]
    const itemEl = itemEls[i]
    const isThisHovered = activeHover === img

    if (layerEl) {
      const rot = isThisHovered && img.hoverRotate !== undefined ? img.hoverRotate : img.rotate
      const scale = isThisHovered ? (img.scale || 1.35) : 1
      layerEl.style.transform = `rotate(${rot}deg) scale(${scale})`
      if (activeHover && !isThisHovered) {
        layerEl.style.filter = `blur(${blurVal}px)`
        layerEl.style.opacity = dimOpacity
      } else {
        layerEl.style.filter = 'none'
        layerEl.style.opacity = '1'
      }
    }

    if (itemEl) {
      const targetZ = String(isThisHovered ? img.baseZIndex + zOff : img.baseZIndex)
      if (itemEl.style.zIndex !== targetZ) {
        itemEl.style.zIndex = targetZ
      }
    }
  }
}

const applyFrameTransforms = () => {
  const vAmp = verticalAmplitude.value
  const vFreq = verticalSpeedFactor.value
  const sAmp = scaleAmplitude.value
  const sFreq = scaleSpeedFactor.value
  const pMult = parallaxMultiplier.value
  const zOff = hoverZIndexOffset.value
  const px = mouseEffectX * pMult
  const py = mouseEffectY * pMult

  for (let i = 0; i < images.length; i++) {
    const el = itemEls[i]
    if (!el) continue
    const image = images[i]
    const effectiveX = getEffectiveX(image.left, 1)
    const visible = effectiveX + image.width + 50 > 0
    if (!visible && image.hovered) {
      resetElement(image)
    }
    const verticalOffset = Math.sin(globalTimeVal * vFreq + i) * vAmp
    const scaleOffset = sAmp !== 0 ? 1 + Math.sin(globalTimeVal * sFreq + i) * sAmp : 1
    const xPos = effectiveX + px
    const yPos = image.top + verticalOffset + py
    el.style.transform = scaleOffset !== 1
      ? `translate3d(${xPos}px, ${yPos}px, 0) scale(${scaleOffset})`
      : `translate3d(${xPos}px, ${yPos}px, 0)`
    const targetZ = String(image.hovered ? image.baseZIndex + zOff : image.baseZIndex)
    if (el.style.zIndex !== targetZ) {
      el.style.zIndex = targetZ
    }
    const targetOpacity = visible ? '1' : '0'
    if (el.style.opacity !== targetOpacity) {
      el.style.opacity = targetOpacity
    }
  }
}

///////////////////////////////////////////
// Animation Loop & Physics
///////////////////////////////////////////

let animationFrameId
let lastFrameTime = performance.now()
const animate = () => {
  const now = performance.now()
  const dt = now - lastFrameTime
  const dtSec = dt / 1000
  lastFrameTime = now

  if (!isVisible.value) {
    return
  }

  // Check if admin motion is paused globally or on this slider
  const isMotionPaused =
    (slider.value && slider.value.classList.contains('admin-motion-paused')) ||
    (typeof document !== 'undefined' && (
      document.body.classList.contains('admin-all-motions-paused') ||
      document.body.classList.contains('admin-global-motion-paused')
    ))

  if (!isMotionPaused) {
    const clampedDtSec = Math.min(dtSec, 0.05)
    globalTimeVal += clampedDtSec

    // Smoothly interpolate parallax & auto-scroll speed to prevent any jump on mouseenter/mouseleave
    const parallaxEase = 1 - Math.exp(-clampedDtSec * 5.5)
    mouseEffectX += (targetMouseEffectX - mouseEffectX) * parallaxEase
    mouseEffectY += (targetMouseEffectY - mouseEffectY) * parallaxEase
    if (Math.abs(mouseEffectX) < 0.001 && targetMouseEffectX === 0) mouseEffectX = 0
    if (Math.abs(mouseEffectY) < 0.001 && targetMouseEffectY === 0) mouseEffectY = 0

    const speedEase = 1 - Math.exp(-clampedDtSec * 5)
    currentSpeedVal += (getCurrentSpeed() - currentSpeedVal) * speedEase

    // Auto-scroll / swipe inertia logic…
    if (!isSwipingVal) {
      if (swipeInertiaActive.value) {
        translateXVal += swipeVelocity.value * dt
        swipeVelocity.value *= inertiaFriction.value
        if (Math.abs(swipeVelocity.value) < inertiaThreshold.value) {
          swipeInertiaActive.value = false
          swipeVelocity.value = currentSpeedVal
        }
      } else {
        translateXVal += currentSpeedVal * (clampedDtSec * 60)
      }
    }

    // Apply GPU transforms directly to DOM (keep curated positions intact)
    applyFrameTransforms()
  }

  animationFrameId = requestAnimationFrame(animate)
}

///////////////////////////////////////////
// Swipe Inertia Variables & Handlers
///////////////////////////////////////////

const swipeVelocity = ref(0)
const lastTouchX = ref(0)
const lastTouchTime = ref(0)
const swipeInertiaActive = ref(false)
const isRealSwipe = ref(false)
let startTouchX = 0
let startTouchY = 0
let startTranslateX = 0
let isScrollingY = false

let touchStartTargetEl = null

const handleTouchStart = (event) => {
  if (!event.touches || !event.touches[0]) return
  isSwipingVal = true
  swipeInertiaActive.value = false
  startTouchX = event.touches[0].clientX
  startTouchY = event.touches[0].clientY
  touchStartTargetEl = event.target instanceof Element ? event.target.closest('.image-item') : null
  startTranslateX = translateXVal
  lastTouchX.value = event.touches[0].clientX
  lastTouchTime.value = performance.now()
  isRealSwipe.value = false
  isScrollingY = false
}

const handleTouchMove = (event) => {
  if (!isSwipingVal || !event.touches || !event.touches[0] || isScrollingY) return

  const currentX = event.touches[0].clientX
  const currentY = event.touches[0].clientY
  const deltaX = currentX - startTouchX
  const deltaY = currentY - startTouchY

  // If vertical movement dominates, the user is scrolling the page vertically!
  // Release swiping immediately so native compositor scroll continues without stutter.
  if (!isRealSwipe.value && Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 6) {
    isScrollingY = true
    isSwipingVal = false
    return
  }

  const currentTime = performance.now()

  // Only engage horizontal swipe if horizontal movement is dominant
  if (!isRealSwipe.value && Math.abs(deltaX) > 8 && Math.abs(deltaX) > Math.abs(deltaY)) {
    isRealSwipe.value = true
    if (hoveredImage) clearAllHovers()
  }

  if (isRealSwipe.value) {
    translateXVal = startTranslateX + deltaX
    const dt = currentTime - lastTouchTime.value
    if (dt > 0) {
      swipeVelocity.value = (currentX - lastTouchX.value) / dt
    }
    lastTouchX.value = currentX
    lastTouchTime.value = currentTime
  }
}

const handleTouchEnd = () => {
  const wasTap = !isRealSwipe.value && !isScrollingY
  isSwipingVal = false
  isScrollingY = false
  if (!isRealSwipe.value) {
    swipeVelocity.value = 0
  } else {
    swipeInertiaActive.value = true
  }
  isRealSwipe.value = false

  if (wasTap) {
    const itemEl = touchStartTargetEl || (typeof document !== 'undefined' ? document.elementFromPoint(startTouchX, startTouchY)?.closest('.image-item') : null)
    const idxStr = itemEl?.getAttribute('data-index')
    const idx = idxStr !== null && idxStr !== undefined ? parseInt(idxStr, 10) : -1
    if (idx >= 0 && images[idx]) {
      const targetImg = images[idx]
      if (touchSelectedImage === targetImg) {
        touchSelectedImage = null
        clearAllHovers()
      } else {
        touchSelectedImage = targetImg
        handleElementHover(targetImg)
      }
    } else if (touchSelectedImage) {
      touchSelectedImage = null
      clearAllHovers()
    }
  }
  touchStartTargetEl = null
}

///////////////////////////////////////////
// Mouse and Hover Handlers
///////////////////////////////////////////

let isMouseDown = false

const handleMouseEnter = () => {
  isHoveredVal = true
  if (slider.value) {
    cachedSliderRect = slider.value.getBoundingClientRect()
  }
}

const handleMouseLeave = () => {
  isHoveredVal = false
  targetMouseEffectX = 0
  targetMouseEffectY = 0
  cachedSliderRect = null
  touchSelectedImage = null
  clearAllHovers()
}

const checkHoverAtPoint = (clientX, clientY) => {
  if (typeof document === 'undefined') return
  const el = document.elementFromPoint(clientX, clientY)
  const imageItem = el?.closest('.image-item')
  if (imageItem) {
    const idxStr = imageItem.getAttribute('data-index')
    const idx = idxStr !== null ? parseInt(idxStr, 10) : -1
    if (idx >= 0 && images[idx]) {
      handleElementHover(images[idx])
      return
    }
  }
  clearAllHovers()
}

const handleMouseDown = (event) => {
  if (event.button !== 0) return
  isMouseDown = true
  isSwipingVal = true
  swipeInertiaActive.value = false
  startTouchX = event.clientX
  startTranslateX = translateXVal
  lastTouchX.value = event.clientX
  lastTouchTime.value = performance.now()
  isRealSwipe.value = false

  if (typeof window !== 'undefined') {
    window.addEventListener('mouseup', handleWindowMouseUp)
  }
}

const handleWindowMouseUp = (event) => {
  if (!isMouseDown) return
  isMouseDown = false
  isSwipingVal = false
  if (typeof window !== 'undefined') {
    window.removeEventListener('mouseup', handleWindowMouseUp)
  }
  if (!isRealSwipe.value) {
    swipeVelocity.value = 0
  } else {
    swipeInertiaActive.value = true
  }
  isRealSwipe.value = false

  // Instantly restore hover focus to whatever image the cursor is currently over
  if (event && typeof event.clientX === 'number') {
    checkHoverAtPoint(event.clientX, event.clientY)
  }
}

const calculateParallax = (event) => {
  if (!slider.value) return
  if (!cachedSliderRect) {
    cachedSliderRect = slider.value.getBoundingClientRect()
  }
  const rect = cachedSliderRect
  if (!rect.width || !rect.height) return
  const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) - rect.width / 2) / (rect.width / 2)))
  const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) - rect.height / 2) / (rect.height / 2)))
  // Smooth 2D boundary-zero envelope: 0px across all 4 perimeter edges so entering/exiting grab zone never shifts items
  const envelope = (1 - nx * nx) * (1 - ny * ny)
  targetMouseEffectX = nx * envelope * 14
  targetMouseEffectY = ny * envelope * 14
}

const throttledParallax = useThrottleFn(calculateParallax, 16)

const handleMouseMove = (event) => {
  if (isMouseDown) {
    const currentX = event.clientX
    const deltaX = currentX - startTouchX
    const currentTime = performance.now()

    if (!isRealSwipe.value && Math.abs(deltaX) > 4) {
      isRealSwipe.value = true
      // While actively dragging, un-hover images so they don't block the view
      clearAllHovers()
    }

    if (isRealSwipe.value) {
      translateXVal = startTranslateX + deltaX
      const dt = currentTime - lastTouchTime.value
      if (dt > 0) {
        swipeVelocity.value = (currentX - lastTouchX.value) / dt
      }
      lastTouchX.value = currentX
      lastTouchTime.value = currentTime
    }
  }

  throttledParallax(event)
}

///////////////////////////////////////////
// Image Hover Effects
///////////////////////////////////////////

const clearAllHovers = () => {
  for (let i = 0; i < images.length; i++) {
    images[i].hovered = false
    images[i].scale = 1
    images[i].hoverRotate = undefined
  }
  hoveredImage = null
  applyHoverStyles()
}

const handleElementHover = (image) => {
  // Only suppress hover while the mouse button is actively held down and dragging
  if (isMouseDown && isRealSwipe.value) return
  if (hoveredImage === image && image.hovered) return
  for (let i = 0; i < images.length; i++) {
    if (images[i] !== image) {
      images[i].hovered = false
      images[i].scale = 1
      images[i].hoverRotate = undefined
    }
  }
  image.hovered = true
  image.scale = 1.35
  image.hoverRotate = image.rotate + 10
  hoveredImage = image
  applyHoverStyles()
}

const resetElement = (image) => {
  if (touchSelectedImage === image) return
  if (image.hovered || image.scale !== 1 || image.hoverRotate !== undefined) {
    image.hovered = false
    image.scale = 1
    image.hoverRotate = undefined
    if (hoveredImage === image) {
      hoveredImage = null
    }
    applyHoverStyles()
  }
}

const onDocumentPointerDown = (e) => {
  if (!touchSelectedImage || !slider.value) return
  if (!slider.value.contains(e.target)) {
    touchSelectedImage = null
    clearAllHovers()
  }
}

///////////////////////////////////////////
watch(isVisible, (visible) => {
  if (visible) {
    lastFrameTime = performance.now()
    cancelAnimationFrame(animationFrameId)
    animationFrameId = requestAnimationFrame(animate)
  } else {
    cancelAnimationFrame(animationFrameId)
  }
})

const onMotionToggle = (e) => {
  if (!e.detail?.paused && isVisible.value) {
    lastFrameTime = performance.now()
    cancelAnimationFrame(animationFrameId)
    animationFrameId = requestAnimationFrame(animate)
  }
}

const onMotionFreeze = (e) => {
  if (e?.detail?.el && (e.detail.el === slider.value || slider.value?.contains(e.detail.el))) {
    swipeVelocity.value = 0
  }
}

onMounted(() => {
  lastFrameTime = performance.now()
  animationFrameId = requestAnimationFrame(animate)
  if (typeof window !== 'undefined') {
    if (slider.value && 'IntersectionObserver' in window) {
      sliderIo = new IntersectionObserver(
        ([entry]) => {
          isVisible.value = Boolean(entry?.isIntersecting)
        },
        { threshold: 0.01 }
      )
      sliderIo.observe(slider.value)
    }
    window.addEventListener('admin:motion-global-toggle', onMotionToggle)
    window.addEventListener('admin:motion-resume', onMotionToggle)
    window.addEventListener('admin:motion-freeze', onMotionFreeze)
    document.addEventListener('pointerdown', onDocumentPointerDown, { passive: true })
  }
})

onUnmounted(() => {
  cancelAnimationFrame(animationFrameId)
  sliderIo?.disconnect()
  sliderIo = null
  if (typeof window !== 'undefined') {
    window.removeEventListener('mouseup', handleWindowMouseUp)
    window.removeEventListener('admin:motion-global-toggle', onMotionToggle)
    window.removeEventListener('admin:motion-resume', onMotionToggle)
    window.removeEventListener('admin:motion-freeze', onMotionFreeze)
    document.removeEventListener('pointerdown', onDocumentPointerDown)
  }
})
</script>

<style>
.slider-container {
    direction: ltr !important;
    position: relative;
    width: 100vw !important;
    overflow-x: clip;
    overflow-y: visible !important;
    touch-action: pan-y;
    user-select: none !important;
    -webkit-user-select: none !important;
    cursor: grab;
}

.slider-container:active {
    cursor: grabbing;
}

.slider-inner {
    direction: ltr !important;
    position: absolute;
    left: 0 !important;
    right: auto !important;
    top: 0 !important;
    display: flex;
    overflow: visible !important;
}

.image-item {
    direction: ltr !important;
    position: absolute;
    right: auto !important;
    /* Allow rotated children to paint outside bounding box */
    overflow: visible !important;
    transition-property: opacity, filter;
    will-change: transform, opacity;
    user-select: none !important;
    -webkit-user-select: none !important;
    -webkit-user-drag: none !important;
}

.image-item img,
.image-item svg {
    user-select: none !important;
    -webkit-user-select: none !important;
    -webkit-user-drag: none !important;
    pointer-events: auto;
}

/* Match v-memotion-pop-pop initial state in SSR CSS so animated items never flash frozen before hydration */
.float-pop-initial {
    opacity: 0;
    transform: translate3d(0, 16px, 0) scale(0.85);
}
</style>




