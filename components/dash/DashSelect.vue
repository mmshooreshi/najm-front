<template>
  <div ref="rootRef" class="relative inline-block w-full font-d4" :dir="dir">
    <button
      type="button"
      @click="toggle"
      @keydown.escape="open = false"
      class="w-full flex items-center justify-between gap-2.5 rounded-xl bg-slate-50 hover:bg-white border text-slate-800 font-bold transition-all cursor-pointer select-none focus:outline-none"
      :class="[
        sizeClass,
        open ? 'border-najmgreen ring-2 ring-najmgreen/15 bg-white' : 'border-slate-200 hover:border-slate-300'
      ]"
    >
      <span class="truncate" :class="!selectedOption ? 'text-slate-400 font-normal' : ''">
        {{ selectedOption ? selectedOption.label : placeholder }}
      </span>
      <svg
        class="w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150"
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

    <Transition
      enter-active-class="transition duration-120 ease-out"
      enter-from-class="opacity-0 -translate-y-1 scale-[0.98]"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 -translate-y-1 scale-[0.98]"
    >
      <div
        v-if="open"
        class="absolute z-50 mt-1.5 w-full min-w-[160px] max-h-60 overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xl p-1.5 space-y-0.5"
      >
        <button
          v-for="opt in normalizedOptions"
          :key="opt.value"
          type="button"
          @click="selectOption(opt.value)"
          class="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer text-start"
          :class="String(opt.value) === String(modelValue)
            ? 'bg-emerald-50 text-najmgreen'
            : 'text-slate-700 hover:bg-slate-50'"
        >
          <span class="truncate">{{ opt.label }}</span>
          <span v-if="String(opt.value) === String(modelValue)" class="text-najmgreen text-xs shrink-0">✓</span>
        </button>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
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

const sizeClass = computed(() =>
  props.size === 'sm' ? 'h-9 px-3 text-xs' : 'h-11 px-3.5 text-sm'
)

const normalizedOptions = computed<DashSelectOption[]>(() =>
  props.options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
)

const selectedOption = computed(() =>
  normalizedOptions.value.find((o) => String(o.value) === String(props.modelValue))
)

function toggle() {
  open.value = !open.value
}

function selectOption(val: string) {
  emit('update:modelValue', val)
  emit('change', val)
  open.value = false
}

function handleClickOutside(e: MouseEvent) {
  if (rootRef.value && !rootRef.value.contains(e.target as Node)) {
    open.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>
