<template>
  <div class="rounded-2xl bg-white border border-slate-200 overflow-hidden font-d4">
    <!-- Calendar Header -->
    <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-100 bg-slate-50/60">
      <div class="flex items-center gap-2">
        <button type="button" class="h-8 px-2.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold cursor-pointer" @click="shiftMonth(-1)">ماه قبل</button>
        <button type="button" class="h-8 px-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 text-xs font-bold cursor-pointer" @click="goToday">امروز</button>
        <button type="button" class="h-8 px-2.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold cursor-pointer" @click="shiftMonth(1)">ماه بعد</button>
      </div>
      <h3 class="text-sm sm:text-base font-extrabold text-slate-900">{{ monthTitle }}</h3>
      <div class="flex items-center gap-2 text-[10px] text-slate-500">
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-rose-500"></span>پیگیری عقب‌افتاده</span>
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-najmgreen"></span>تاریخ پیگیری</span>
      </div>
    </div>

    <!-- Weekday Row -->
    <div class="grid grid-cols-7 border-b border-slate-100 bg-slate-50/40 text-center text-[10px] sm:text-xs font-bold text-slate-500">
      <div v-for="w in weekDays" :key="w" class="py-2">{{ w }}</div>
    </div>

    <!-- Days Grid -->
    <div class="grid grid-cols-7 divide-x divide-x-reverse divide-y divide-slate-100">
      <div
        v-for="cell in cells"
        :key="cell.iso"
        class="min-h-[88px] sm:min-h-[108px] p-1.5 flex flex-col gap-1 transition"
        :class="[
          cell.inMonth ? 'bg-white' : 'bg-slate-50/50 text-slate-400',
          cell.isToday ? 'ring-2 ring-inset ring-najmgreen/40 bg-emerald-50/20' : ''
        ]"
      >
        <div class="flex items-center justify-between px-1">
          <span
            class="text-[11px] font-bold"
            :class="cell.isToday ? 'px-1.5 py-0.5 rounded-md bg-najmgreen text-white' : ''"
          >
            {{ cell.jalaliDay }}
          </span>
          <span v-if="cell.items.length" class="text-[9px] text-slate-400 font-semibold">
            {{ toFa(cell.items.length) }} مورد
          </span>
        </div>

        <button
          v-for="item in cell.items.slice(0, 3)"
          :key="item.lead.id"
          type="button"
          class="w-full px-1.5 py-1 rounded-lg border text-right text-[10px] truncate transition cursor-pointer"
          :class="item.overdue
            ? 'bg-rose-50 border-rose-300 text-rose-800 font-bold hover:bg-rose-100'
            : (item.isFollowUp
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-semibold hover:bg-emerald-100'
              : 'bg-slate-50 border-slate-200/80 text-slate-600 hover:bg-slate-100')"
          :title="`${item.lead.name} — ${stageLabel(item.lead.status)}`"
          @click="$emit('select-lead', item.lead.id)"
        >
          <span class="inline-block w-1.5 h-1.5 rounded-full ml-1" :class="stageDot(item.lead.status)"></span>
          <span>{{ item.lead.name }}</span>
        </button>

        <div v-if="cell.items.length > 3" class="text-[9px] text-slate-400 px-1">
          +{{ toFa(cell.items.length - 3) }} دیگر
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { MAIN_STAGE_MAP, isLeadFollowUpOverdue } from '~/utils/crmWorkflow'

const props = defineProps<{ leads: any[] }>()
defineEmits<{ (e: 'select-lead', id: string): void }>()

const weekDays = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه']
const anchorDate = ref(new Date())

const jalaliFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { month: 'long', year: 'numeric' })
const jalaliDayFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric' })
const isoFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' })
const jalaliPartsFmt = new Intl.DateTimeFormat('en-US-u-ca-persian', { year: 'numeric', month: 'numeric', day: 'numeric' })

function toFa(n: number | string): string {
  return String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function getJalaliParts(d: Date) {
  const parts = jalaliPartsFmt.formatToParts(d)
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0)
  return { y: get('year'), m: get('month'), d: get('day') }
}

const todayIso = isoFmt.format(new Date())
const monthTitle = computed(() => jalaliFmt.format(anchorDate.value))

const leadsByDate = computed(() => {
  const map: Record<string, Array<{ lead: any; isFollowUp: boolean; overdue: boolean }>> = {}
  for (const lead of props.leads || []) {
    if (lead.followUpDate) {
      const key = String(lead.followUpDate).slice(0, 10)
      map[key] = map[key] || []
      map[key].push({ lead, isFollowUp: true, overdue: isLeadFollowUpOverdue(lead.followUpDate, lead.archived) })
    } else if (lead.createdAt) {
      const key = isoFmt.format(new Date(lead.createdAt))
      map[key] = map[key] || []
      map[key].push({ lead, isFollowUp: false, overdue: false })
    }
  }
  return map
})

const cells = computed(() => {
  const target = getJalaliParts(anchorDate.value)
  // Find first day of current Jalali month
  const first = new Date(anchorDate.value)
  first.setDate(first.getDate() - (target.d - 1))
  // Map JS weekday (0=Sun..6=Sat) to Persian week (0=Sat..6=Fri)
  const startOffset = (first.getDay() + 1) % 7
  const gridStart = new Date(first)
  gridStart.setDate(first.getDate() - startOffset)

  const list = []
  for (let i = 0; i < 35; i++) {
    const cur = new Date(gridStart)
    cur.setDate(gridStart.getDate() + i)
    const parts = getJalaliParts(cur)
    const iso = isoFmt.format(cur)
    list.push({
      iso,
      jalaliDay: jalaliDayFmt.format(cur),
      inMonth: parts.m === target.m && parts.y === target.y,
      isToday: iso === todayIso,
      items: leadsByDate.value[iso] || []
    })
  }
  return list
})

function shiftMonth(delta: number) {
  const d = new Date(anchorDate.value)
  d.setDate(d.getDate() + delta * 30)
  anchorDate.value = d
}

function goToday() {
  anchorDate.value = new Date()
}

function stageDot(status: string) {
  return MAIN_STAGE_MAP[status]?.dot || 'bg-slate-400'
}

function stageLabel(status: string) {
  return MAIN_STAGE_MAP[status]?.shortLabel || status
}
</script>
