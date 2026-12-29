<template>
  <div class="font-d4 min-w-0">
    <button
      ref="anchorRef"
      type="button"
      class="w-full h-9 px-2.5 flex items-center justify-between gap-2 rounded-lg bg-white border text-xs transition-[box-shadow] cursor-pointer"
      :class="open ? 'border-najmgreen/50 ring-2 ring-najmgreen/20' : 'border-slate-200 hover:border-slate-300'"
      @click.stop="toggle"
    >
      <span class="flex items-center gap-2 min-w-0">
        <span v-if="selected" class="w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0" :class="staffAvatarClass(selected.id)">{{ bare(selected.name).charAt(0) }}</span>
        <span class="truncate" :class="selected ? 'font-semibold text-slate-800' : 'text-slate-400'">{{ selected ? selected.name : (placeholder || 'انتخاب همکار') }}</span>
      </span>
      <svg class="w-3 h-3 shrink-0 text-slate-400" viewBox="0 0 20 20" fill="currentColor"><path d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" /></svg>
    </button>

    <DashPopover v-model:open="open" :anchor="anchorRef" :width="256" :max-height="340">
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
        <button v-if="allowClear && modelValue" type="button" class="bg-transparent border-0 w-full px-2 py-1.5 rounded-lg text-right text-[11px] text-slate-500 hover:bg-slate-100 cursor-pointer" @click="choose('')">
          حذف انتخاب
        </button>
        <button
          v-for="s in filtered"
          :key="s.id"
          type="button"
          class="bg-transparent border-0 w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-right hover:bg-slate-100 cursor-pointer"
          @click="choose(s.id)"
        >
          <span class="w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0" :class="staffAvatarClass(s.id)">{{ bare(s.name).charAt(0) }}</span>
          <span class="min-w-0 flex-1">
            <span class="block text-xs font-semibold text-slate-800 truncate">{{ s.name }}</span>
            <span class="block text-[10px] text-slate-400 truncate">{{ s.title }}</span>
          </span>
          <svg v-if="s.id === modelValue" class="w-3.5 h-3.5 text-najmgreen shrink-0" viewBox="0 0 20 20" fill="currentColor"><path d="M16.7 5.3a1 1 0 010 1.4l-8 8a1 1 0 01-1.4 0l-4-4a1 1 0 111.4-1.4L8 12.58l7.3-7.3a1 1 0 011.4 0z" /></svg>
        </button>
      </div>
    </DashPopover>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import DashPopover from '~/components/dash/DashPopover.vue'
import { NAJM_STAFF_DIRECTORY } from '~/utils/dashRoles'
import { staffAvatarClass } from '~/utils/crmWorkflow'

const props = defineProps<{ modelValue?: string | null; placeholder?: string; allowClear?: boolean }>()
const emit = defineEmits<{ (e: 'update:modelValue', value: string | null): void }>()

const anchorRef = ref<HTMLElement | null>(null)
const searchRef = ref<HTMLInputElement | null>(null)
const open = ref(false)
const search = ref('')

const staff = NAJM_STAFF_DIRECTORY.filter((s) => !['shooreshi', 'h.safari'].includes(s.id))
const selected = computed(() => staff.find((s) => s.id === props.modelValue) || null)
const filtered = computed(() => {
  const q = search.value.trim()
  return q ? staff.filter((s) => s.name.includes(q) || s.title.includes(q)) : staff
})
const bare = (n: string) => n.replace(/^(آقای|خانم|مهندس)\s+/, '')

async function toggle() {
  open.value = !open.value
  if (!open.value) return
  search.value = ''
  await nextTick()
  if (window.innerWidth >= 640) searchRef.value?.focus()
}
function choose(id: string) {
  open.value = false
  emit('update:modelValue', id || null)
}
</script>
