<!-- components/dash/admins/AdminWeeklyAnalytics.vue -->
<template>
  <div class="space-y-6">
    <!-- Top Row: 7-day bar chart + Top Sections -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <!-- Weekday Activity Bar Chart (Lightweight CSS) -->
      <div class="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-3.5 sm:p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-bold text-slate-900">روند ورود و استفاده در روزهای هفته</h3>
            <p class="text-xs text-slate-500">تعداد ورود و بازدید بخش‌های پنل به تفکیک شنبه تا جمعه</p>
          </div>
          <div class="flex items-center gap-3 text-[11px] font-semibold">
            <span class="inline-flex items-center gap-1.5 text-slate-700">
              <span class="w-2.5 h-2.5 rounded-sm bg-najmgreen inline-block"></span>
              ورود
            </span>
            <span class="inline-flex items-center gap-1.5 text-slate-700">
              <span class="w-2.5 h-2.5 rounded-sm bg-sky-500 inline-block"></span>
              بازدید بخش‌ها
            </span>
          </div>
        </div>

        <div class="grid grid-cols-7 gap-1 sm:gap-3 pt-2 items-end h-48">
          <div
            v-for="day in weekdayTotals"
            :key="day.dayKey"
            class="flex flex-col items-center justify-end h-full gap-1.5"
          >
            <div class="text-[10px] font-bold text-slate-500">
              {{ fa(day.logins + day.sectionVisits) }}
            </div>
            <div class="w-full max-w-[38px] flex-1 bg-slate-100 rounded-xl p-1 flex items-end justify-center gap-1 overflow-hidden">
              <div
                class="w-1/2 rounded-md bg-najmgreen transition-all duration-300"
                :style="{ height: barPct(day.logins, maxDayVal) }"
                :title="`ورود: ${fa(day.logins)}`"
              ></div>
              <div
                class="w-1/2 rounded-md bg-sky-500 transition-all duration-300"
                :style="{ height: barPct(day.sectionVisits, maxDayVal) }"
                :title="`بازدید بخش: ${fa(day.sectionVisits)}`"
              ></div>
            </div>
            <div class="text-[11px] font-bold text-slate-700 truncate max-w-full">
              {{ day.label }}
            </div>
          </div>
        </div>
      </div>

      <!-- Most Used Dashboard Sections -->
      <div class="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
        <div>
          <h3 class="text-sm font-bold text-slate-900">پراستفاده‌ترین بخش‌های پنل</h3>
          <p class="text-xs text-slate-500">بخش‌هایی که ادمین‌ها بیشترین تعامل را با آن‌ها داشته‌اند</p>
        </div>

        <div v-if="!topSections.length" class="py-10 text-center text-xs text-slate-400">
          هنوز بازدید ثبت‌شده‌ای در این بازه وجود ندارد.
        </div>

        <div v-else class="space-y-3">
          <div v-for="sec in topSections" :key="sec.route" class="space-y-1">
            <div class="flex items-center justify-between text-xs">
              <span class="font-bold text-slate-800 truncate">{{ sec.label }}</span>
              <span class="font-bold text-slate-600 shrink-0">{{ fa(sec.count) }} بار</span>
            </div>
            <div class="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                class="h-full rounded-full bg-gradient-to-l from-najmgreen to-emerald-400 transition-all duration-300"
                :style="{ width: barPct(sec.count, maxSectionCount) }"
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Per-Admin Weekday Matrix -->
    <div class="bg-white rounded-3xl border border-slate-200 overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-sm font-bold text-slate-900">ماتریس فعالیت هفتگی به تفکیک هر ادمین</h3>
          <p class="text-xs text-slate-500">در هر روز هفته کدام ادمین چند بار وارد شده و از چه بخش‌هایی استفاده کرده است</p>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-right border-collapse min-w-[780px]">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
              <th class="py-3 px-4">ادمین</th>
              <th v-for="wd in WEEKDAYS_FA" :key="wd.key" class="py-3 px-2 text-center">
                {{ wd.label }}
              </th>
              <th class="py-3 px-4">بخش‌های پرتکرار</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs">
            <tr v-for="row in perAdmin" :key="row.adminId" class="hover:bg-slate-50/70 transition">
              <td class="py-3 px-4">
                <div class="font-bold text-slate-900">{{ row.adminName }}</div>
                <div class="text-[11px] text-slate-500" dir="ltr">{{ row.adminEmail }}</div>
              </td>
              <td v-for="wd in WEEKDAYS_FA" :key="wd.key" class="py-2.5 px-2 text-center">
                <div
                  class="inline-flex flex-col items-center justify-center min-w-[44px] py-1 px-1.5 rounded-xl border text-[11px]"
                  :class="cellTone(row.weekdays?.[wd.key])"
                  :title="`ورود: ${fa(row.weekdays?.[wd.key]?.logins || 0)} | بازدید: ${fa(row.weekdays?.[wd.key]?.visits || 0)}`"
                >
                  <span class="font-bold">
                    {{ fa((row.weekdays?.[wd.key]?.logins || 0) + (row.weekdays?.[wd.key]?.visits || 0)) }}
                  </span>
                  <span class="text-[9px] opacity-75">
                    {{ fa(row.weekdays?.[wd.key]?.logins || 0) }} / {{ fa(row.weekdays?.[wd.key]?.visits || 0) }}
                  </span>
                </div>
              </td>
              <td class="py-3 px-4">
                <div v-if="row.topSections?.length" class="flex flex-wrap gap-1">
                  <span
                    v-for="s in row.topSections.slice(0, 3)"
                    :key="s.route"
                    class="px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700"
                  >
                    {{ s.label }} ({{ fa(s.count) }})
                  </span>
                </div>
                <span v-else class="text-[11px] text-slate-400">بدون فعالیت ثبت‌شده</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { WEEKDAYS_FA, toPersianDigits } from '~/utils/adminPermissions'

const props = defineProps<{
  weekdayTotals: Array<{ dayKey: number; label: string; short: string; logins: number; sectionVisits: number }>
  topSections: Array<{ route: string; label: string; count: number }>
  perAdmin: Array<{
    adminId: string
    adminName: string
    adminEmail: string
    logins: number
    sectionVisits: number
    weekdays: Record<number, { logins: number; visits: number }>
    topSections: Array<{ route: string; label: string; count: number }>
  }>
}>()

const fa = (v: string | number) => toPersianDigits(v)

const maxDayVal = computed(() => {
  let max = 1
  for (const d of props.weekdayTotals) {
    if (d.logins > max) max = d.logins
    if (d.sectionVisits > max) max = d.sectionVisits
  }
  return max
})

const maxSectionCount = computed(() => {
  let max = 1
  for (const s of props.topSections) {
    if (s.count > max) max = s.count
  }
  return max
})

function barPct(val: number, max: number): string {
  if (!val || max <= 0) return '4%'
  const pct = Math.max(8, Math.min(100, Math.round((val / max) * 100)))
  return `${pct}%`
}

function cellTone(entry?: { logins: number; visits: number }): string {
  const total = (entry?.logins || 0) + (entry?.visits || 0)
  if (total === 0) return 'bg-slate-50 border-slate-200/70 text-slate-400'
  if (total >= 10) return 'bg-emerald-100 border-emerald-300 text-emerald-900'
  if (total >= 3) return 'bg-emerald-50 border-emerald-200 text-emerald-800'
  return 'bg-sky-50 border-sky-200 text-sky-800'
}
</script>
