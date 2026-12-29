<template>
  <div ref="rootRef" class="relative font-d4" @click.stop>
    <button
      type="button"
      :class="[
        'w-full flex items-center justify-between gap-2 rounded-xl border transition cursor-pointer select-none',
        compact ? 'h-9 px-2.5 text-[11px]' : 'h-10 px-3 text-xs',
        currentMeta?.pillClass || 'bg-white text-slate-700 border-slate-200',
        open ? 'ring-2 ring-najmgreen/20 border-najmgreen/50' : 'hover:border-slate-300'
      ]"
      @click="toggle"
    >
      <span class="flex items-center gap-1.5 min-w-0">
        <span class="w-2 h-2 rounded-full shrink-0" :class="currentMeta?.dot || 'bg-slate-400'"></span>
        <span class="font-bold truncate">{{ compact ? (currentMeta?.shortLabel || currentMeta?.label) : (currentMeta?.label || 'انتخاب مرحله') }}</span>
      </span>
      <svg class="w-3.5 h-3.5 shrink-0 opacity-60 transition-transform" :class="{ 'rotate-180': open }" viewBox="0 0 20 20" fill="currentColor">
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
        :class="[
          'fixed inset-x-3 bottom-3 z-50 sm:inset-x-auto sm:bottom-auto sm:absolute sm:w-80 rounded-2xl bg-white border border-slate-200/90 shadow-2xl overflow-hidden',
          alignLeft ? 'sm:left-0' : 'sm:right-0',
          dropUp ? 'sm:bottom-full sm:mb-2' : 'sm:top-full sm:mt-2'
        ]"
      >
        <div class="p-2.5 sm:p-2 border-b border-slate-100 bg-slate-50/70 flex items-center gap-2">
          <input
            ref="searchRef"
            v-model="search"
            type="text"
            placeholder="جستجوی مرحله یا مسئول..."
            class="flex-1 min-w-0 h-9 sm:h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-base sm:text-[11px] text-slate-800 placeholder-slate-400 focus:border-najmgreen focus:outline-none"
          />
          <button
            type="button"
            class="sm:hidden h-9 px-2.5 rounded-lg bg-slate-200/70 text-slate-700 text-xs font-bold shrink-0"
            @click="open = false"
          >
            بستن
          </button>
        </div>

        <div class="max-h-[60dvh] sm:max-h-72 overflow-y-auto p-1.5 space-y-2">
          <div v-for="grp in filteredGroups" :key="grp.id" class="space-y-0.5">
            <div class="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-extrabold text-slate-400">
              <span class="w-1.5 h-1.5 rounded-full" :class="grp.dot"></span>
              <span>{{ grp.label }}</span>
            </div>

            <button
              v-for="opt in grp.items"
              :key="opt.value"
              type="button"
              :disabled="isLocked(opt)"
              :class="[
                'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-right transition text-[11px]',
                opt.value === modelValue ? 'bg-emerald-50/90 text-emerald-950 font-bold' : 'text-slate-700 hover:bg-slate-50',
                isLocked(opt) ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
              ]"
              @click="selectStage(opt)"
            >
              <span class="flex items-center gap-2 min-w-0">
                <span class="w-2 h-2 rounded-full shrink-0" :class="opt.dot"></span>
                <span class="truncate">{{ opt.label }}</span>
              </span>

              <span class="flex items-center gap-1 shrink-0">
                <span
                  v-if="assigneeHint(opt.value)"
                  class="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[9px] font-semibold"
                >
                  {{ assigneeHint(opt.value) }}
                </span>
                <span v-if="isLocked(opt)" class="text-[10px]" title="فقط آقای وجدانی و مدیر کل">🔒</span>
                <span v-else-if="opt.value === modelValue" class="text-emerald-600 font-bold text-xs">✓</span>
              </span>
            </button>
          </div>

          <div v-if="!filteredGroups.length" class="py-4 text-center text-[11px] text-slate-400">
            مرحله‌ای با این عبارت پیدا نشد.
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import {
  WORKFLOW_GROUPS,
  MAIN_STAGE_OPTIONS,
  MAIN_STAGE_MAP,
  getStageAssigneeHint,
  canConfirmOrder,
  type JobType,
  type StageOptionMeta
} from '~/utils/crmWorkflow'

const props = defineProps<{
  modelValue: string
  jobType?: JobType | null
  orderTakerId?: string | null
  compact?: boolean
  alignLeft?: boolean
  actorId?: string
  isSuperAdmin?: boolean
}>()

const emit = defineEmits<{ (e: 'update:modelValue', value: string): void; (e: 'select', value: string): void }>()

const rootRef = ref<HTMLElement | null>(null)
const searchRef = ref<HTMLInputElement | null>(null)
const open = ref(false)
const dropUp = ref(false)
const search = ref('')

const currentMeta = computed(() => MAIN_STAGE_MAP[props.modelValue] || MAIN_STAGE_MAP.new)

function assigneeHint(stage: string): string {
  return getStageAssigneeHint(stage as any, props.jobType, props.orderTakerId)
}

function isLocked(opt: StageOptionMeta): boolean {
  if (!opt.restrictedToConfirm) return false
  if (!props.actorId && props.isSuperAdmin === undefined) return false
  return !canConfirmOrder(props.actorId || '', Boolean(props.isSuperAdmin))
}

const filteredGroups = computed(() => {
  const q = search.value.trim().toLowerCase()
  const baseOptions = props.jobType === 'print_only'
    ? MAIN_STAGE_OPTIONS.filter((o) => !o.postPressOnly)
    : MAIN_STAGE_OPTIONS

  return WORKFLOW_GROUPS.map((g) => ({
    ...g,
    items: baseOptions.filter((o) => {
      if (o.group !== g.id) return false
      if (!q) return true
      const hint = assigneeHint(o.value).toLowerCase()
      return o.label.toLowerCase().includes(q) || o.shortLabel.toLowerCase().includes(q) || hint.includes(q)
    })
  })).filter((g) => g.items.length > 0)
})

async function toggle() {
  open.value = !open.value
  if (open.value) {
    search.value = ''
    const rect = rootRef.value?.getBoundingClientRect()
    dropUp.value = rect ? window.innerHeight - rect.bottom < 320 && rect.top > 300 : false
    await nextTick()
    searchRef.value?.focus()
  }
}

function selectStage(opt: StageOptionMeta) {
  if (isLocked(opt)) return
  open.value = false
  emit('update:modelValue', opt.value)
  emit('select', opt.value)
}

function onDocClick(e: MouseEvent) {
  if (open.value && rootRef.value && !rootRef.value.contains(e.target as Node)) {
    open.value = false
  }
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
