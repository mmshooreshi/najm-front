<!-- Unified composer (note / handoff to one or many) + merged activity timeline. -->
<template>
  <div class="space-y-2.5 min-w-0 text-xs">
    <div class="rounded-lg border border-slate-200 bg-white focus-within:border-najmgreen/50 focus-within:ring-2 focus-within:ring-najmgreen/15 transition-shadow">
      <textarea
        v-model="text"
        rows="2"
        placeholder="یادداشت داخلی یا توضیح ارجاع… (Ctrl+Enter)"
        class="block w-full resize-none bg-transparent px-2.5 pt-2 text-base sm:text-xs leading-5 placeholder-slate-400 focus:outline-none"
        @keydown.enter.ctrl.prevent="submit"
        @keydown.enter.meta.prevent="submit"
      />
      <div class="flex items-center gap-1.5 px-1.5 pb-1.5">
        <span class="text-[10px] text-slate-400 pr-1">ارجاع به</span>
        <DashAssigneePicker v-model="targets" title="ارجاع به یک یا چند نفر" />
        <span class="mr-auto" />
        <button
          type="button"
          :disabled="busy || (!text.trim() && !targets.length)"
          class="border-0 h-7 px-3 rounded-md text-[11px] font-bold text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          :class="targets.length ? 'bg-[#014439] hover:bg-[#03604f]' : 'bg-slate-800 hover:bg-slate-700'"
          @click="submit"
        >
          {{ targets.length ? `ارجاع به ${targets.length > 1 ? fa(targets.length) + ' نفر' : names}` : 'ثبت یادداشت' }}
        </button>
      </div>
    </div>

    <div v-if="!hideTimeline && items.length" class="relative pr-3">
      <span class="absolute right-[3px] top-1 bottom-1 w-px bg-slate-200" aria-hidden="true" />
      <ol class="space-y-2">
      <li v-for="it in shown" :key="it.id" class="relative">
        <span class="absolute -right-3 top-1.5 w-[7px] h-[7px] rounded-full ring-2 ring-white" :class="it.dot" />
        <div class="flex items-baseline gap-1.5 min-w-0">
          <span class="font-bold text-slate-800 shrink-0">{{ it.who }}</span>
          <span class="text-slate-600 truncate">{{ it.what }}</span>
          <span class="mr-auto shrink-0 text-[10px] text-slate-400">{{ it.when }}</span>
        </div>
        <p v-if="it.note" class="mt-0.5 text-slate-500 leading-5 whitespace-pre-line">{{ it.note }}</p>
      </li>
      </ol>
    </div>
    <button v-if="!hideTimeline && items.length > LIMIT" type="button" class="bg-transparent border-0 text-[11px] font-semibold text-slate-500 hover:text-slate-900 cursor-pointer" @click="all = !all">
      {{ all ? 'نمایش کمتر' : `نمایش همه (${fa(items.length)})` }}
    </button>
    <p v-if="!hideTimeline && !items.length" class="text-[11px] text-slate-400">هنوز فعالیتی ثبت نشده است.</p>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import DashAssigneePicker from '~/components/dash/DashAssigneePicker.vue'
import { staffBareName } from '~/utils/crmWorkflow'

const props = defineProps<{ req: any; busy?: boolean; hideTimeline?: boolean }>()
const emit = defineEmits<{ (e: 'note', text: string): void; (e: 'forward', ids: string[], note: string): void }>()

const LIMIT = 6
const text = ref('')
const targets = ref<string[]>([])
const all = ref(false)
const fa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
const names = computed(() => targets.value.map(staffBareName).join('، '))
const short = (s: string) => String(s || '').replace(/^(آقای|خانم|مهندس)\s+/, '')
function jalali(d: string) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(d)) return d
  try { return new Intl.DateTimeFormat('fa-IR', { month: 'long', day: 'numeric' }).format(new Date(`${d.slice(0, 10)}T12:00:00`)) } catch { return d }
}

function submit() {
  const t = text.value.trim()
  if (targets.value.length) emit('forward', [...targets.value], t)
  else if (t) emit('note', t)
  else return
  text.value = ''
  targets.value = []
}

const items = computed(() => {
  const r = props.req
  const out: Array<{ id: string; ts: string; who: string; what: string; note?: string; when: string; dot: string }> = []
  for (const h of r.handoffHistory || []) {
    out.push({ id: h.id || h.ts, ts: h.ts || '', who: h.fromName === 'سیستم' ? 'سیستم' : short(h.fromName), what: `ارجاع ← ${short(h.toName)}`, note: h.note, when: h.timeLabel || '', dot: 'bg-najmgreen' })
  }
  for (const a of r.auditLog || []) {
    if (a.field === 'assignedTo') continue
    let what = `${a.from || '—'} ← ${a.to}`
    let dot = 'bg-slate-400'
    if (a.field === 'notes') { what = 'یادداشت'; dot = 'bg-amber-400' }
    else if (a.field === 'track') { what = a.to === 'انجام شد' ? `${a.from} ✓ انجام شد` : `شروع ${a.to}`; dot = 'bg-violet-500' }
    else if (a.field === 'status') { what = `مرحله: ${a.to}`; dot = 'bg-sky-500' }
    else if (a.field === 'assignees') { what = `مسئولین: ${a.to}`; dot = 'bg-najmgreen' }
    else if (a.field === 'followUpDate') { what = a.to ? `پیگیری: ${jalali(a.to)}` : 'حذف تاریخ پیگیری' }
    out.push({ id: a.id, ts: a.ts || '', who: short(a.actorName), what, note: a.note, when: a.timeLabel || '', dot })
  }
  return out.sort((x, y) => (y.ts > x.ts ? 1 : y.ts < x.ts ? -1 : 0))
})
const shown = computed(() => (all.value ? items.value : items.value.slice(0, LIMIT)))
</script>
