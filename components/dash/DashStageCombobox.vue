<template>
  <div class="font-d4 min-w-0">
    <button
      ref="anchorRef"
      type="button"
      :class="[
        'w-full flex items-center justify-between gap-1.5 rounded-lg border font-bold transition-[box-shadow] cursor-pointer select-none',
        compact ? 'h-7 px-2 text-[11px]' : 'h-9 px-2.5 text-xs',
        currentMeta.pillClass,
        open ? 'ring-2 ring-najmgreen/25' : 'hover:ring-1 hover:ring-slate-300'
      ]"
      :aria-expanded="open"
      @click.stop="toggle"
    >
      <span class="flex items-center gap-1.5 min-w-0">
        <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="currentMeta.dot" />
        <span class="truncate">{{ compact ? currentMeta.shortLabel : currentMeta.label }}</span>
      </span>
      <svg class="w-3 h-3 shrink-0 opacity-50" viewBox="0 0 20 20" fill="currentColor"><path d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" /></svg>
    </button>

    <DashPopover v-model:open="open" :anchor="anchorRef" :width="300" :max-height="380">
      <div class="p-2 border-b border-slate-100 shrink-0">
        <input
          ref="searchRef"
          v-model="search"
          type="text"
          placeholder="جستجوی مرحله یا مسئول…"
          class="w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-base sm:text-xs placeholder-slate-400 focus:bg-white focus:border-najmgreen focus:outline-none"
          @keydown.down.prevent="move(1)"
          @keydown.up.prevent="move(-1)"
          @keydown.enter.prevent="flat[cursor] && pick(flat[cursor])"
        />
        <p v-if="allowParallel" class="mt-1.5 px-0.5 text-[10px] text-slate-400">کلیک = انتقال مرحله · «همزمان» = شروع موازی بدون بستن مرحله فعلی</p>
      </div>
      <div class="overflow-y-auto p-1 min-h-0">
        <template v-for="grp in groups" :key="grp.id">
          <div class="px-2 pt-2 pb-1 text-[10px] font-bold text-slate-400">{{ grp.label }}</div>
          <div
            v-for="opt in grp.items"
            :key="opt.value"
            class="flex items-center gap-1 rounded-lg"
            :class="flat[cursor]?.value === opt.value ? 'bg-slate-100' : ''"
            @mouseenter="cursor = flat.indexOf(opt)"
          >
            <button
              type="button"
              :disabled="isLocked(opt)"
              class="bg-transparent border-0 flex-1 min-w-0 flex items-center gap-2 px-2 py-1.5 text-right text-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              @click="pick(opt)"
            >
              <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="opt.dot" />
              <span class="truncate" :class="opt.value === modelValue ? 'font-bold text-slate-900' : 'text-slate-700'">{{ opt.shortLabel }}</span>
              <span v-if="activeTracks.includes(opt.value)" class="text-[10px] font-bold text-violet-600">در جریان</span>
              <span class="mr-auto text-[10px] text-slate-400 truncate">{{ hint(opt.value) }}</span>
              <span v-if="isLocked(opt)" class="text-[10px]" title="فقط آقای وجدانی و مدیر کل">🔒</span>
              <svg v-else-if="opt.value === modelValue" class="w-3.5 h-3.5 text-najmgreen shrink-0" viewBox="0 0 20 20" fill="currentColor"><path d="M16.7 5.3a1 1 0 010 1.4l-8 8a1 1 0 01-1.4 0l-4-4a1 1 0 111.4-1.4L8 12.58l7.3-7.3a1 1 0 011.4 0z" /></svg>
            </button>
            <button
              v-if="allowParallel && canParallel(opt)"
              type="button"
              class="shrink-0 ml-1 h-6 px-1.5 rounded-md border border-violet-200 bg-white text-violet-700 text-[10px] font-bold hover:bg-violet-50 cursor-pointer focus:opacity-100"
              :class="flat[cursor]?.value === opt.value ? '' : 'sm:opacity-0'"
              title="شروع این مرحله به‌صورت همزمان"
              @click="pickParallel(opt)"
            >+ همزمان</button>
          </div>
        </template>
        <div v-if="!groups.length" class="py-6 text-center text-xs text-slate-400">مرحله‌ای پیدا نشد.</div>
      </div>
    </DashPopover>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, watch } from 'vue'
import DashPopover from '~/components/dash/DashPopover.vue'
import { WORKFLOW_GROUPS, MAIN_STAGE_OPTIONS, MAIN_STAGE_MAP, getStageAssigneeHint, canConfirmOrder, type JobType, type StageOptionMeta } from '~/utils/crmWorkflow'

const props = withDefaults(defineProps<{
  modelValue: string
  jobType?: JobType | null
  orderTakerId?: string | null
  compact?: boolean
  actorId?: string
  isSuperAdmin?: boolean
  allowParallel?: boolean
  activeTracks?: string[]
}>(), { activeTracks: () => [] })

const emit = defineEmits<{ (e: 'select', v: string): void; (e: 'parallel', v: string): void }>()

const anchorRef = ref<HTMLElement | null>(null)
const searchRef = ref<HTMLInputElement | null>(null)
const open = ref(false)
const search = ref('')
const cursor = ref(-1)

const currentMeta = computed(() => MAIN_STAGE_MAP[props.modelValue] || MAIN_STAGE_MAP.new)
const hint = (s: string) => getStageAssigneeHint(s as any, props.jobType, props.orderTakerId)

function isLocked(opt: StageOptionMeta) {
  return Boolean(opt.restrictedToConfirm) && !canConfirmOrder(props.actorId || '', Boolean(props.isSuperAdmin))
}
function canParallel(opt: StageOptionMeta) {
  return opt.value !== props.modelValue && opt.value !== 'cancelled' && !props.activeTracks.includes(opt.value) && !isLocked(opt)
}

const groups = computed(() => {
  const q = search.value.trim().toLowerCase()
  const base = props.jobType === 'print_only' ? MAIN_STAGE_OPTIONS.filter((o) => !o.postPressOnly) : MAIN_STAGE_OPTIONS
  return WORKFLOW_GROUPS.map((g) => ({
    ...g,
    items: base.filter((o) => o.group === g.id && (!q || o.label.includes(q) || hint(o.value).includes(q)))
  })).filter((g) => g.items.length)
})
const flat = computed(() => groups.value.flatMap((g) => g.items))

function move(d: number) {
  const n = flat.value.length
  if (n) cursor.value = (cursor.value + d + n) % n
}
watch(search, () => { cursor.value = flat.value.length ? 0 : -1 })

async function toggle() {
  open.value = !open.value
  if (!open.value) return
  search.value = ''
  cursor.value = flat.value.findIndex((o) => o.value === props.modelValue)
  await nextTick()
  if (window.innerWidth >= 640) searchRef.value?.focus()
}
function pick(opt: StageOptionMeta) {
  if (isLocked(opt)) return
  open.value = false
  if (opt.value !== props.modelValue) emit('select', opt.value)
}
function pickParallel(opt: StageOptionMeta) {
  open.value = false
  emit('parallel', opt.value)
}
</script>
