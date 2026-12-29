<!-- Multi-select staff picker: assign one lead to several people at once. -->
<template>
  <div class="font-d4 min-w-0" :class="variant === 'field' ? 'w-full' : 'inline-flex'">
    <button
      ref="anchorRef"
      type="button"
      :title="title || selectedNames"
      :class="variant === 'field'
        ? 'w-full min-h-9 px-2 py-1 flex items-center gap-1 flex-wrap rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-xs text-right cursor-pointer'
        : 'bg-transparent border-0 h-7 px-1 flex items-center rounded-full hover:bg-slate-100 cursor-pointer'"
      :aria-expanded="open"
      @click.stop="toggle"
    >
      <template v-if="variant === 'avatars'">
        <span
          v-for="(id, i) in modelValue.slice(0, 3)"
          :key="id"
          class="w-6 h-6 rounded-full ring-2 ring-white text-[10px] font-bold flex items-center justify-center"
          :class="[staffAvatarClass(id), i ? '-mr-1.5' : '']"
        >{{ initial(id) }}</span>
        <span v-if="modelValue.length > 3" class="-mr-1.5 w-6 h-6 rounded-full ring-2 ring-white bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center justify-center">+{{ fa(modelValue.length - 3) }}</span>
        <span v-if="!modelValue.length" class="w-6 h-6 rounded-full border border-dashed border-slate-300 text-slate-400 flex items-center justify-center text-sm">+</span>
      </template>
      <template v-else>
        <span v-for="id in modelValue" :key="id" class="h-6 pl-2 pr-0.5 rounded-full bg-slate-100 text-slate-800 text-[11px] font-semibold flex items-center gap-1">
          <span class="w-5 h-5 rounded-full text-[9px] font-bold flex items-center justify-center" :class="staffAvatarClass(id)">{{ initial(id) }}</span>
          {{ nameOf(id) }}
        </span>
        <span v-if="!modelValue.length" class="px-1 text-slate-400">{{ placeholder || 'انتخاب همکار(ها)' }}</span>
      </template>
    </button>

    <DashPopover v-model:open="open" :anchor="anchorRef" :width="264" :max-height="380" :align="align">
      <div class="p-2 border-b border-slate-100 shrink-0">
        <input
          ref="searchRef"
          v-model="search"
          type="text"
          placeholder="جستجوی نام یا سمت…"
          class="w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-base sm:text-xs placeholder-slate-400 focus:bg-white focus:border-najmgreen focus:outline-none"
        />
      </div>
      <div class="overflow-y-auto p-1 min-h-0">
        <button
          v-for="s in filtered"
          :key="s.id"
          type="button"
          class="bg-transparent border-0 w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-right hover:bg-slate-100 cursor-pointer"
          @click="toggleId(s.id)"
        >
          <span
            class="w-4 h-4 rounded border flex items-center justify-center shrink-0"
            :class="draft.includes(s.id) ? 'bg-najmgreen border-najmgreen text-white' : 'border-slate-300 bg-white'"
          >
            <svg v-if="draft.includes(s.id)" class="w-3 h-3" viewBox="0 0 20 20" fill="currentColor"><path d="M16.7 5.3a1 1 0 010 1.4l-8 8a1 1 0 01-1.4 0l-4-4a1 1 0 111.4-1.4L8 12.58l7.3-7.3a1 1 0 011.4 0z" /></svg>
          </span>
          <span class="w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0" :class="staffAvatarClass(s.id)">{{ initial(s.id) }}</span>
          <span class="min-w-0 flex-1">
            <span class="block text-xs font-semibold text-slate-800 truncate">{{ s.name }}</span>
            <span class="block text-[10px] text-slate-400 truncate">{{ s.title }}</span>
          </span>
          <span v-if="draft[0] === s.id && draft.length > 1" class="text-[9px] font-bold text-slate-400">اصلی</span>
        </button>
      </div>
      <div class="p-2 border-t border-slate-100 flex items-center justify-between gap-2 shrink-0">
        <span class="text-[11px] text-slate-500">{{ draft.length ? `${fa(draft.length)} نفر انتخاب شد` : 'هیچ‌کس' }}</span>
        <button type="button" class="h-7 px-3 rounded-lg bg-[#014439] hover:bg-[#03604f] text-white text-[11px] font-bold cursor-pointer disabled:opacity-40" :disabled="confirm && !draft.length" @click="apply">
          {{ confirm ? 'اعمال' : 'تمام' }}
        </button>
      </div>
    </DashPopover>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import DashPopover from '~/components/dash/DashPopover.vue'
import { NAJM_STAFF_DIRECTORY } from '~/utils/dashRoles'
import { staffAvatarClass, getShortStaffName } from '~/utils/crmWorkflow'

const props = withDefaults(defineProps<{
  modelValue: string[]
  variant?: 'avatars' | 'field'
  confirm?: boolean
  placeholder?: string
  title?: string
  align?: 'start' | 'end'
}>(), { variant: 'avatars', align: 'start' })

const emit = defineEmits<{ (e: 'update:modelValue', v: string[]): void; (e: 'apply', v: string[]): void }>()

const anchorRef = ref<HTMLElement | null>(null)
const searchRef = ref<HTMLInputElement | null>(null)
const open = ref(false)
const search = ref('')
const draft = ref<string[]>([])

const staff = NAJM_STAFF_DIRECTORY.filter((s) => !['shooreshi', 'h.safari'].includes(s.id))
const filtered = computed(() => {
  const q = search.value.trim()
  return q ? staff.filter((s) => s.name.includes(q) || s.title.includes(q)) : staff
})
const nameOf = (id: string) => (staff.find((s) => s.id === id)?.name || getShortStaffName(id)).replace(/^(آقای|خانم|مهندس)\s+/, '')
const initial = (id: string) => nameOf(id).charAt(0) || '؟'
const selectedNames = computed(() => props.modelValue.map(nameOf).join('، '))
const fa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

async function toggle() {
  open.value = !open.value
  if (!open.value) return
  draft.value = [...props.modelValue]
  search.value = ''
  await nextTick()
  if (window.innerWidth >= 640) searchRef.value?.focus()
}
function toggleId(id: string) {
  draft.value = draft.value.includes(id) ? draft.value.filter((x) => x !== id) : [...draft.value, id]
  if (!props.confirm) emit('update:modelValue', [...draft.value])
}
function apply() {
  open.value = false
  const same = draft.value.length === props.modelValue.length && draft.value.every((x, i) => x === props.modelValue[i])
  if (props.confirm && !same) emit('apply', [...draft.value])
}
</script>
