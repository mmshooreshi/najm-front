<!-- Teleported, collision-aware popover. Never clipped or hidden under sibling rows. -->
<template>
  <Teleport v-if="open" to="body">
    <div v-if="isMobile" class="fixed inset-0 z-[90] bg-slate-900/30" @click="close" />
    <div
      ref="panelRef"
      role="dialog"
      class="dash-pop fixed z-[91] flex flex-col bg-white border border-slate-200 overflow-hidden font-d4 text-slate-900 text-right"
      :class="isMobile ? 'inset-x-2 bottom-2 rounded-2xl max-h-[78dvh]' : 'rounded-xl'"
      :style="isMobile ? undefined : posStyle"
      dir="rtl"
      @click.stop
    >
      <slot />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, onBeforeUnmount } from 'vue'

const props = withDefaults(defineProps<{
  open: boolean
  anchor: HTMLElement | null
  width?: number
  maxHeight?: number
  align?: 'start' | 'end'
}>(), { width: 288, maxHeight: 360, align: 'start' })

const emit = defineEmits<{ (e: 'update:open', v: boolean): void }>()

const panelRef = ref<HTMLElement | null>(null)
const posStyle = ref<Record<string, string>>({})
const isMobile = ref(false)
let raf = 0

function close() { emit('update:open', false) }

function place() {
  const a = props.anchor
  if (!a) return
  const r = a.getBoundingClientRect()
  const vw = window.innerWidth
  const vh = window.innerHeight
  const w = Math.min(props.width, vw - 16)
  // RTL: "start" = align right edges, "end" = align left edges
  let left = props.align === 'end' ? r.left : r.right - w
  left = Math.max(8, Math.min(left, vw - w - 8))
  const below = vh - r.bottom - 12
  const above = r.top - 12
  const up = below < Math.min(props.maxHeight, 240) && above > below
  const maxH = Math.max(160, Math.min(props.maxHeight, up ? above : below))
  posStyle.value = {
    left: `${left}px`,
    width: `${w}px`,
    maxHeight: `${maxH}px`,
    ...(up ? { bottom: `${vh - r.top + 6}px` } : { top: `${r.bottom + 6}px` })
  }
}

function schedule() {
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(place)
}

function onPointerDown(e: PointerEvent) {
  const t = e.target as Node
  if (panelRef.value?.contains(t) || props.anchor?.contains(t)) return
  close()
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') close()
}

function bind(on: boolean) {
  const m = on ? 'addEventListener' : 'removeEventListener'
  document[m]('pointerdown', onPointerDown as any, true)
  document[m]('keydown', onKey as any)
  window[m]('scroll', schedule as any, { capture: true, passive: true } as any)
  window[m]('resize', schedule as any, { passive: true } as any)
}

watch(() => props.open, async (v) => {
  if (!import.meta.client) return
  if (v) {
    isMobile.value = window.innerWidth < 640
    place()
    bind(true)
    await nextTick()
    place()
  } else {
    bind(false)
    cancelAnimationFrame(raf)
  }
}, { immediate: true, flush: 'post' })

onBeforeUnmount(() => { if (import.meta.client) bind(false) })
</script>

<style scoped>
.dash-pop {
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06), 0 12px 32px -8px rgba(15, 23, 42, 0.22);
  animation: dash-pop-in 120ms ease-out;
  will-change: transform, opacity;
}
@keyframes dash-pop-in {
  from { opacity: 0; transform: translateY(-4px) scale(0.98); }
  to { opacity: 1; transform: none; }
}
</style>
