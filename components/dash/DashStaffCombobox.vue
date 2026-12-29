<template>
  <div ref="rootRef" class="relative font-d4" @click.stop>
    <button
      type="button"
      class="w-full h-10 px-3 flex items-center justify-between gap-2 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-xs transition cursor-pointer"
      :class="open ? 'ring-2 ring-najmgreen/20 border-najmgreen/50' : ''"
      @click="toggle"
    >
      <span class="flex items-center gap-2 min-w-0">
        <span
          v-if="selected"
          class="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center justify-center shrink-0"
        >
          {{ selected.name.replace(/^(آقای|خانم|مهندس)\s+/, '').slice(0, 1) }}
        </span>
        <span class="truncate" :class="selected ? 'font-bold text-slate-800' : 'text-slate-400'">
          {{ selected ? selected.name : (placeholder || 'انتخاب همکار') }}
        </span>
      </span>
      <svg class="w-3.5 h-3.5 shrink-0 text-slate-400 transition-transform" :class="{ 'rotate-180': open }" viewBox="0 0 20 20" fill="currentColor">
        <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd" />
      </svg>
    </button>

    <!-- Mobile Backdrop -->
    <div
      v-if="open"
      class="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[1px] sm:hidden"
      @click="open = false"
    />

    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 scale-95 -translate-y-1"
      enter-to-class="opacity-100 scale-100 translate-y-0"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div
        v-if="open"
        class="fixed inset-x-3 bottom-3 z-50 sm:inset-x-auto sm:bottom-auto sm:absolute sm:right-0 sm:w-64 rounded-2xl bg-white border border-slate-200/90 shadow-2xl overflow-hidden"
        :class="dropUp ? 'sm:bottom-full sm:mb-2' : 'sm:top-full sm:mt-2'"
      >
        <div class="p-2.5 sm:p-2 border-b border-slate-100 bg-slate-50/70 flex items-center gap-2">
          <input
            ref="searchRef"
            v-model="search"
            type="text"
            placeholder="جستجوی نام یا سمت..."
            class="flex-1 min-w-0 h-9 sm:h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-base sm:text-[11px] focus:border-najmgreen focus:outline-none"
          />
          <button
            type="button"
            class="sm:hidden h-9 px-2.5 rounded-lg bg-slate-200/70 text-slate-700 text-xs font-bold shrink-0"
            @click="open = false"
          >
            بستن
          </button>
        </div>
        <div class="max-h-[55dvh] sm:max-h-60 overflow-y-auto p-1.5 space-y-0.5">
          <button
            v-if="allowClear"
            type="button"
            class="w-full px-2.5 py-1.5 rounded-xl text-right text-[11px] text-slate-400 hover:bg-slate-50 cursor-pointer"
            @click="choose('')"
          >
            بدون انتخاب
          </button>
          <button
            v-for="s in filtered"
            :key="s.id"
            type="button"
            :class="[
              'w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-right transition cursor-pointer',
              s.id === modelValue ? 'bg-emerald-50 text-emerald-950' : 'hover:bg-slate-50 text-slate-700'
            ]"
            @click="choose(s.id)"
          >
            <span class="w-6 h-6 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold flex items-center justify-center shrink-0">
              {{ s.name.replace(/^(آقای|خانم|مهندس)\s+/, '').slice(0, 1) }}
            </span>
            <span class="min-w-0 flex-1">
              <span class="block text-[11px] font-bold truncate">{{ s.name }}</span>
              <span class="block text-[9px] text-slate-400 truncate">{{ s.title }}</span>
            </span>
            <span v-if="s.id === modelValue" class="text-emerald-600 text-xs font-bold">✓</span>
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { NAJM_STAFF_DIRECTORY } from '~/utils/dashRoles'

const props = defineProps<{
  modelValue?: string | null
  placeholder?: string
  allowClear?: boolean
}>()

const emit = defineEmits<{ (e: 'update:modelValue', value: string | null): void }>()

const rootRef = ref<HTMLElement | null>(null)
const searchRef = ref<HTMLInputElement | null>(null)
const open = ref(false)
const dropUp = ref(false)
const search = ref('')

const staff = NAJM_STAFF_DIRECTORY.filter((s) => !['shooreshi', 'h.safari'].includes(s.id))
const selected = computed(() => staff.find((s) => s.id === props.modelValue) || null)

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return staff
  return staff.filter((s) => s.name.toLowerCase().includes(q) || s.title.toLowerCase().includes(q))
})

async function toggle() {
  open.value = !open.value
  if (open.value) {
    search.value = ''
    const rect = rootRef.value?.getBoundingClientRect()
    dropUp.value = rect ? window.innerHeight - rect.bottom < 270 && rect.top > 250 : false
    await nextTick()
    searchRef.value?.focus()
  }
}

function choose(id: string) {
  open.value = false
  emit('update:modelValue', id || null)
}

function onDocClick(e: MouseEvent) {
  if (open.value && rootRef.value && !rootRef.value.contains(e.target as Node)) open.value = false
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') open.value = false
}

onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKey)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKey)
})
</script>
