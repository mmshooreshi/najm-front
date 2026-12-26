<template>
  <div ref="rootRef" class="relative inline-block w-full font-d4" :dir="dir">
    <button
      ref="triggerRef"
      type="button"
      @click="toggle"
      @keydown.escape="open = false"
      class="w-full flex items-center justify-between gap-2 rounded-xl bg-slate-50 hover:bg-white border text-slate-800 font-semibold transition-colors cursor-pointer select-none focus:outline-none"
      :class="[
        sizeClass,
        open ? 'border-najmgreen bg-white ring-1 ring-najmgreen/20' : 'border-slate-200 hover:border-slate-300'
      ]"
    >
      <span class="truncate" :class="!selectedOption ? 'text-slate-400 font-normal' : ''">
        {{ selectedOption ? selectedOption.label : placeholder }}
      </span>
      <svg
        class="w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150"
        :class="open ? 'rotate-180 text-najmgreen' : ''"
        viewBox="0 0 20 20"
        fill="currentColor"
      >
        <path
          fill-rule="evenodd"
          d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
          clip-rule="evenodd"
        />
      </svg>
    </button>

    <Teleport to="body">
      <div
        v-if="open"
        ref="menuRef"
        :dir="dir"
        :style="menuStyle"
        class="fixed z-[9999] max-h-[min(15rem,45dvh)] overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-lg p-1 space-y-0.5 font-d4"
        @click.stop
      >
        <button
          v-for="opt in normalizedOptions"
          :key="opt.value"
          type="button"
          @click="selectOption(opt.value)"
          class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-start"
          :class="String(opt.value) === String(modelValue)
            ? 'bg-emerald-50 text-najmgreen'
            : 'text-slate-700 hover:bg-slate-50'"
        >
          <span class="truncate">{{ opt.label }}</span>
          <span v-if="String(opt.value) === String(modelValue)" class="text-najmgreen text-[11px] shrink-0">✓</span>
        </button>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'

export interface DashSelectOption {
  value: string
  label: string
}

const props = withDefaults(
  defineProps<{
    modelValue: string | number
    options: Array<DashSelectOption | string>
    placeholder?: string
    dir?: 'rtl' | 'ltr'
    size?: 'sm' | 'md'
  }>(),
  {
    placeholder: 'انتخاب کنید...',
    dir: 'rtl',
    size: 'md'
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', val: string): void
  (e: 'change', val: string): void
}>()

const open = ref(false)
const rootRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)
const menuStyle = ref<Record<string, string>>({})

const sizeClass = computed(() =>
  props.size === 'sm' ? 'h-9 px-3 text-xs' : 'h-10 px-3 text-sm'
)

const normalizedOptions = computed<DashSelectOption[]>(() =>
  props.options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
)

const selectedOption = computed(() =>
  normalizedOptions.value.find((o) => String(o.value) === String(props.modelValue))
)

function updatePosition() {
  const el = triggerRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const menuHeight = Math.min(240, normalizedOptions.value.length * 36 + 10)
  const spaceBelow = window.innerHeight - rect.bottom
  const openUp = spaceBelow < menuHeight + 8 && rect.top > menuHeight
  const width = Math.min(Math.max(rect.width, 150), window.innerWidth - 16)
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))

  menuStyle.value = {
    left: `${left}px`,
    width: `${width}px`,
    top: openUp ? `${Math.max(8, rect.top - menuHeight - 4)}px` : `${rect.bottom + 4}px`
  }
}

async function toggle() {
  open.value = !open.value
  if (open.value) {
    await nextTick()
    updatePosition()
  }
}

function selectOption(val: string) {
  emit('update:modelValue', val)
  emit('change', val)
  open.value = false
}

function handleClickOutside(e: MouseEvent) {
  const target = e.target as Node
  if (rootRef.value?.contains(target)) return
  if (menuRef.value?.contains(target)) return
  open.value = false
}

function handleCloseOnViewport() {
  if (open.value) updatePosition()
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
  window.addEventListener('resize', handleCloseOnViewport)
  window.addEventListener('scroll', handleCloseOnViewport, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside)
  window.removeEventListener('resize', handleCloseOnViewport)
  window.removeEventListener('scroll', handleCloseOnViewport, true)
})
</script>
