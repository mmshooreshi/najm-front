<!-- Visual, low-noise journey of a lead: every action, by whom, to whom, when. -->
<template>
  <div class="min-w-0">
    <div class="flex items-center gap-2 mb-3">
      <div class="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 overflow-x-auto text-[11px]">
        <button
          v-for="f in FILTERS"
          :key="f.id"
          type="button"
          class="h-7 px-2.5 rounded-md border-0 font-semibold whitespace-nowrap cursor-pointer transition-colors"
          :class="filter === f.id ? 'bg-white text-slate-900 shadow-sm' : 'bg-transparent text-slate-500 hover:text-slate-900'"
          @click="filter = f.id"
        >{{ f.l }} <span class="tabular-nums text-slate-400">{{ faNum(count(f.id)) }}</span></button>
      </div>
    </div>

    <p v-if="!groups.length" class="py-10 text-center text-xs text-slate-400">رویدادی برای نمایش نیست.</p>

    <section v-for="g in groups" :key="g.key" class="mb-4 last:mb-0">
      <h4 class="sticky top-0 z-[1] -mx-1 px-1 py-1 mb-1 bg-white/95 backdrop-blur-sm text-[11px] font-bold text-slate-500">{{ g.label }}</h4>
      <ol class="relative">
        <li v-for="(e, i) in g.items" :key="e.id" class="relative flex gap-3 pb-3 last:pb-0">
          <span v-if="i < g.items.length - 1" class="absolute right-[13px] top-7 bottom-0 w-px bg-slate-200" aria-hidden="true" />
          <span class="relative z-[1] w-7 h-7 shrink-0 rounded-full flex items-center justify-center ring-4 ring-white" :class="KIND[e.kind].cls">
            <AdminIcon :name="KIND[e.kind].icon" class="w-3.5 h-3.5" />
          </span>
          <div class="min-w-0 flex-1 pt-0.5">
            <div class="flex items-start gap-2">
              <p class="min-w-0 flex-1 text-xs leading-6 text-slate-600">
                <b class="font-bold text-slate-900">{{ e.actor }}</b>
                {{ ' ' + e.title }}
                <template v-if="e.fromStage && e.stage">
                  <span class="pill" :class="e.fromStage.pillClass">{{ e.fromStage.shortLabel }}</span>
                  <span class="mx-0.5 text-slate-300">←</span>
                </template>
                <span v-if="e.stage" class="pill" :class="e.stage.pillClass">{{ e.stage.shortLabel }}</span>
                <span v-for="p in e.people || []" :key="p" class="person">
                  <span class="w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center" :class="staffAvatarClass(p)">{{ personName(p).charAt(0) }}</span>
                  {{ personName(p) }}
                </span>
              </p>
              <time class="shrink-0 pt-1 text-[10px] tabular-nums text-slate-400">{{ timeOf(e.ts) }}</time>
            </div>
            <p v-if="e.note" class="mt-1 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100 text-xs leading-6 text-slate-700 whitespace-pre-line">{{ e.note }}</p>
          </div>
        </li>
      </ol>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import { STAFF_LABEL_MAP, staffAvatarClass, staffBareName } from '~/utils/crmWorkflow'
import { faNum } from '~/utils/jalali'
import { buildLeadEvents, groupByDay, timeOf, FILTER_KINDS, type JourneyFilter, type JourneyKind } from '~/utils/leadJourney'

const props = defineProps<{ lead: any }>()

const FILTERS: Array<{ id: JourneyFilter; l: string }> = [
  { id: 'all', l: 'همه' }, { id: 'flow', l: 'مراحل' }, { id: 'people', l: 'ارجاع‌ها' }, { id: 'notes', l: 'یادداشت‌ها' }, { id: 'contact', l: 'تماس و پیامک' }
]
const KIND: Record<JourneyKind, { icon: string; cls: string }> = {
  created: { icon: 'plus', cls: 'bg-emerald-100 text-emerald-700' },
  stage: { icon: 'arrow-left', cls: 'bg-sky-100 text-sky-700' },
  handoff: { icon: 'users', cls: 'bg-[#014439] text-white' },
  assign: { icon: 'user', cls: 'bg-teal-100 text-teal-700' },
  track: { icon: 'git-compare', cls: 'bg-violet-100 text-violet-700' },
  note: { icon: 'pencil', cls: 'bg-amber-100 text-amber-700' },
  call: { icon: 'phone', cls: 'bg-rose-100 text-rose-700' },
  sms: { icon: 'message', cls: 'bg-purple-100 text-purple-700' },
  followup: { icon: 'calendar', cls: 'bg-slate-100 text-slate-600' },
  finance: { icon: 'chart-pie', cls: 'bg-emerald-100 text-emerald-800' },
  archive: { icon: 'folder', cls: 'bg-slate-200 text-slate-700' },
  other: { icon: 'info', cls: 'bg-slate-100 text-slate-500' }
}

const filter = ref<JourneyFilter>('all')
const events = computed(() => buildLeadEvents(props.lead))
const count = (f: JourneyFilter) => (FILTER_KINDS[f] ? events.value.filter((e) => FILTER_KINDS[f]!.includes(e.kind)).length : events.value.length)
const groups = computed(() => {
  const kinds = FILTER_KINDS[filter.value]
  return groupByDay(kinds ? events.value.filter((e) => kinds.includes(e.kind)) : events.value)
})
const personName = (p: string) => (STAFF_LABEL_MAP[p] ? staffBareName(p) : p.replace(/^(آقای|خانم|مهندس)\s+/, ''))
</script>

<style scoped>
.pill { @apply inline-flex items-center mx-0.5 px-1.5 py-px rounded-md border text-[11px] font-semibold align-middle; }
.person { @apply inline-flex items-center gap-1 mx-0.5 pl-1.5 pr-0.5 py-px rounded-full bg-slate-100 text-[11px] font-semibold text-slate-800 align-middle; }
</style>
