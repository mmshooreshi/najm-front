<!-- Custom Jalali (Shamsi) date picker with shortcuts. Value = ISO 'YYYY-MM-DD' | null. -->
<template>
  <div class="font-d4 min-w-0">
    <button
      ref="anchorRef"
      type="button"
      class="w-full h-9 px-2.5 rounded-lg border bg-white text-right flex items-center gap-1.5 text-xs cursor-pointer transition-[box-shadow] outline-none focus-visible:ring-2 focus-visible:ring-najmgreen/25"
      :class="[danger ? 'border-rose-300 text-rose-700' : 'border-slate-200 hover:border-slate-300 text-slate-800', open ? 'ring-2 ring-najmgreen/20' : '']"
      @click.stop="toggle"
    >
      <AdminIcon name="calendar" class="w-3.5 h-3.5 shrink-0" :class="danger ? 'text-rose-400' : 'text-slate-400'" />
      <span v-if="modelValue" class="font-semibold truncate">{{ formatJalali(modelValue, { weekday: true }) }}</span>
      <span v-else class="text-slate-400 truncate">{{ placeholder || 'انتخاب تاریخ' }}</span>
      <span v-if="modelValue" class="mr-auto shrink-0 px-1.5 py-px rounded text-[10px] font-bold" :class="relClass">{{ relLabel }}</span>
    </button>

    <DashPopover v-model:open="open" :anchor="anchorRef" :width="308" :max-height="460">
      <div ref="panelRef" tabindex="-1" class="outline-none flex flex-col min-h-0 overflow-y-auto" @keydown="onKey">
        <div class="p-2 flex flex-wrap gap-1 border-b border-slate-100">
          <button v-for="s in shortcuts" :key="s.l" type="button" class="sc" :class="modelValue === s.iso ? 'sc-on' : ''" @click="pick(s.iso)">{{ s.l }}</button>
        </div>

        <div class="px-2 pt-2 flex items-center gap-1">
          <button type="button" class="nav" title="ماه قبل" @click="shift(-1)"><AdminIcon name="chevron-right" class="w-4 h-4" /></button>
          <div class="flex-1 text-center text-sm font-bold text-slate-900">{{ JALALI_MONTHS[view.jm - 1] }} {{ faNum(view.jy) }}</div>
          <button type="button" class="nav" title="ماه بعد" @click="shift(1)"><AdminIcon name="chevron-left" class="w-4 h-4" /></button>
        </div>

        <div class="px-2 pt-1 grid grid-cols-7 text-center text-[10px] font-bold">
          <span v-for="(w, i) in JALALI_WEEKDAYS_SHORT" :key="w" class="py-1" :class="i === 6 ? 'text-rose-400' : 'text-slate-400'">{{ w }}</span>
        </div>
        <div class="px-2 pb-2 grid grid-cols-7 gap-0.5">
          <span v-for="n in lead" :key="`b${n}`" />
          <button
            v-for="d in days"
            :key="d.iso"
            type="button"
            class="h-10 sm:h-9 rounded-lg text-[13px] tabular-nums border-0 cursor-pointer transition-colors"
            :class="cellClass(d)"
            @click="pick(d.iso)"
          >{{ faNum(d.jd) }}</button>
        </div>

        <div class="px-2 py-2 border-t border-slate-100 flex items-center gap-2 text-[11px]">
          <span class="text-slate-500 truncate">{{ modelValue ? formatJalali(modelValue, { weekday: true, year: true }) : 'تاریخی انتخاب نشده' }}</span>
          <button v-if="view.jy !== todayJ.jy || view.jm !== todayJ.jm" type="button" class="mr-auto sc" @click="goToday">برو به امروز</button>
          <button v-if="modelValue" type="button" class="sc !text-rose-600" :class="view.jy !== todayJ.jy || view.jm !== todayJ.jm ? '' : 'mr-auto'" @click="pick(null)">حذف تاریخ</button>
        </div>
      </div>
    </DashPopover>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import DashPopover from '~/components/dash/DashPopover.vue'
import {
  JALALI_MONTHS, JALALI_WEEKDAYS_SHORT, faNum, isoToJ, jToIso, jalaaliMonthLength,
  todayIsoTehran, addDaysIso, weekdayIndexSat, formatJalali, daysFromToday
} from '~/utils/jalali'

const props = defineProps<{ modelValue?: string | null; placeholder?: string; danger?: boolean }>()
const emit = defineEmits<{ (e: 'update:modelValue', v: string | null): void }>()

const anchorRef = ref<HTMLElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)
const open = ref(false)
const view = ref({ jy: 1405, jm: 1 })
const cursor = ref('')
const today = ref(todayIsoTehran())
const todayJ = computed(() => isoToJ(today.value))

const shortcuts = computed(() => {
  const t = today.value
  const toSat = (7 - weekdayIndexSat(t)) % 7 || 7
  return [
    { l: 'امروز', iso: t }, { l: 'فردا', iso: addDaysIso(t, 1) }, { l: 'پس‌فردا', iso: addDaysIso(t, 2) },
    { l: '۳ روز بعد', iso: addDaysIso(t, 3) }, { l: 'شنبه آینده', iso: addDaysIso(t, toSat) },
    { l: 'یک هفته', iso: addDaysIso(t, 7) }, { l: 'دو هفته', iso: addDaysIso(t, 14) }, { l: 'یک ماه', iso: addDaysIso(t, 30) }
  ]
})

const first = computed(() => jToIso(view.value.jy, view.value.jm, 1))
const lead = computed(() => weekdayIndexSat(first.value))
const days = computed(() => {
  const len = jalaaliMonthLength(view.value.jy, view.value.jm)
  return Array.from({ length: len }, (_, i) => ({ jd: i + 1, iso: addDaysIso(first.value, i), fri: (lead.value + i) % 7 === 6 }))
})

const rel = computed(() => (props.modelValue ? daysFromToday(props.modelValue) : 0))
const relLabel = computed(() => {
  const r = rel.value
  if (r === 0) return 'امروز'
  if (r === 1) return 'فردا'
  if (r === -1) return 'دیروز'
  return r > 0 ? `${faNum(r)} روز دیگر` : `${faNum(-r)} روز گذشته`
})
const relClass = computed(() => (rel.value < 0 ? 'bg-rose-50 text-rose-700' : rel.value === 0 ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-600'))

function cellClass(d: { iso: string; fri: boolean }) {
  if (d.iso === props.modelValue) return 'bg-[#014439] text-white font-bold'
  const base = d.iso === cursor.value ? 'bg-slate-100 ' : 'bg-transparent hover:bg-slate-100 '
  if (d.iso === today.value) return `${base}text-najmgreen font-bold ring-1 ring-inset ring-najmgreen/40`
  if (d.iso < today.value) return `${base}text-slate-400`
  return base + (d.fri ? 'text-rose-500' : 'text-slate-800')
}

function setView(iso: string) {
  const j = isoToJ(iso)
  view.value = { jy: j.jy, jm: j.jm }
}
function shift(n: number) {
  let { jy, jm } = view.value
  jm += n
  if (jm < 1) { jm = 12; jy-- } else if (jm > 12) { jm = 1; jy++ }
  view.value = { jy, jm }
}
function goToday() { setView(today.value); cursor.value = today.value }

async function toggle() {
  open.value = !open.value
  if (!open.value) return
  today.value = todayIsoTehran()
  cursor.value = props.modelValue || today.value
  setView(cursor.value)
  await nextTick()
  panelRef.value?.focus({ preventScroll: true })
}
function pick(iso: string | null) {
  open.value = false
  if (iso !== (props.modelValue || null)) emit('update:modelValue', iso)
}
function onKey(e: KeyboardEvent) {
  const step: Record<string, number> = { ArrowLeft: 1, ArrowRight: -1, ArrowDown: 7, ArrowUp: -7 }
  if (step[e.key] !== undefined) {
    e.preventDefault()
    cursor.value = addDaysIso(cursor.value || today.value, step[e.key])
    setView(cursor.value)
  } else if (e.key === 'Enter' && cursor.value) {
    e.preventDefault()
    pick(cursor.value)
  }
}
</script>

<style scoped>
.sc { @apply h-7 px-2 rounded-md border-0 bg-slate-100 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 hover:text-slate-900 cursor-pointer transition-colors; }
.sc-on { @apply !bg-[#014439] !text-white; }
.nav { @apply w-8 h-8 rounded-lg border-0 bg-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center cursor-pointer; }
</style>
