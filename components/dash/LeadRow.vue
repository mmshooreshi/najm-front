<!-- Dense, scannable lead row (Linear-style). Click row to expand. -->
<template>
  <div
    class="relative grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1.5fr)_auto_auto] items-center gap-x-4 gap-y-2 pr-4 pl-2 py-2 cursor-pointer"
    @click="(e: MouseEvent) => $emit('open', e)"
  >
    <span class="absolute right-0 top-2 bottom-2 w-[3px] rounded-l-full" :class="stageMeta.dot" />

    <!-- Identity -->
    <div class="min-w-0">
      <div class="flex items-center gap-1.5 min-w-0">
        <span v-if="mine" class="w-1.5 h-1.5 rounded-full bg-najmgreen shrink-0" title="ارجاع به شما" />
        <span class="text-[13px] font-bold text-slate-900 truncate">{{ req.name || 'کاربر سایت' }}</span>
        <span v-if="req.company" class="text-[11px] text-slate-400 truncate">{{ req.company }}</span>
        <span v-if="isInPerson" class="tag bg-teal-50 text-teal-700">حضوری</span>
        <span v-if="req.mockupRequested" class="tag bg-violet-50 text-violet-700">ماکت</span>
      </div>
      <div class="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
        <a :href="`tel:${req.phone}`" dir="ltr" class="font-mono text-slate-700 hover:text-najmgreen hover:underline" @click.stop>{{ req.phone }}</a>
        <span class="text-slate-300">·</span>
        <span class="truncate">{{ relTime }}</span>
        <span v-if="req.status === 'called_no_answer' && req.callAttempts" class="text-rose-600 font-semibold" :title="`${fa(req.callAttempts)} تلاش تماس بی‌پاسخ`">{{ fa(req.callAttempts) }}× بی‌پاسخ</span>
      </div>
    </div>

    <!-- Order -->
    <div class="min-w-0 hidden sm:block">
      <div class="text-xs text-slate-800 truncate">{{ categoryLabel }}</div>
      <div class="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 min-w-0">
        <span class="truncate">{{ req.quantity || 'تیراژ نامشخص' }}</span>
        <span v-if="req.followUpDate" class="shrink-0 font-semibold" :class="overdue ? 'text-rose-600' : 'text-slate-500'">
          {{ overdue ? '⚠ پیگیری گذشته' : 'پیگیری' }} {{ jalali(req.followUpDate) }}
        </span>
      </div>
    </div>

    <!-- Workflow: stage + explicit next step + parallel tracks -->
    <div class="min-w-0 flex flex-wrap items-center gap-1" @click.stop>
      <div class="w-[7.5rem] shrink-0 relative">
        <DashStageCombobox
          :model-value="req.status"
          compact
          allow-parallel
          :active-tracks="trackStages"
          :job-type="req.jobType"
          :order-taker-id="req.orderTakerId"
          :actor-id="actorId"
          :is-super-admin="isSuperAdmin"
          @select="(v: string) => $emit('stage', v)"
          @parallel="(v: string) => $emit('parallel', v)"
        />
        <span v-if="saving" class="absolute -left-1 -top-1 w-3 h-3 rounded-full border-2 border-najmgreen border-t-transparent animate-spin bg-white" />
      </div>
      <button
        v-if="next"
        type="button"
        class="h-7 max-w-[11rem] px-2 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-600 flex items-center gap-1 hover:border-najmgreen/40 hover:bg-emerald-50 hover:text-najmgreen transition-colors cursor-pointer"
        :title="next.assigneeHint ? `انتقال به «${next.shortLabel}» — ارجاع به ${next.assigneeHint}` : `انتقال به «${next.shortLabel}»`"
        @click="$emit('stage', next.stage)"
      >
        <span class="text-slate-400">بعدی:</span>
        <span class="font-bold truncate">{{ next.shortLabel }}</span>
        <AdminIcon name="arrow-left" class="w-3 h-3 shrink-0" />
      </button>
      <span
        v-for="t in req.tracks || []"
        :key="t.id"
        class="h-7 pr-2 pl-0.5 rounded-lg border border-violet-200 bg-violet-50/60 text-[11px] text-violet-900 flex items-center gap-1"
        :title="`همزمان: ${MAIN_STAGE_MAP[t.stage]?.label} — ${(t.assigneeIds || []).map(staffBareName).join('، ')}`"
      >
        <span class="w-1.5 h-1.5 rounded-full" :class="MAIN_STAGE_MAP[t.stage]?.dot" />
        <span class="font-semibold">{{ MAIN_STAGE_MAP[t.stage]?.shortLabel || t.stage }}</span>
        <span class="text-violet-500 truncate max-w-[5rem]">{{ (t.assigneeIds || []).map(staffBareName).join('، ') }}</span>
        <button type="button" class="bg-transparent border-0 w-6 h-6 rounded-md text-violet-500 hover:bg-violet-600 hover:text-white flex items-center justify-center cursor-pointer" title="این مرحله همزمان انجام شد" @click="$emit('complete-track', t.id)">
          <AdminIcon name="check" class="w-3 h-3" />
        </button>
      </span>
    </div>

    <!-- Assignees (multi) -->
    <div class="hidden lg:flex" @click.stop>
      <DashAssigneePicker :model-value="assignees" confirm title="مسئولین — چند نفر همزمان" @apply="(ids: string[]) => $emit('assignees', ids)" />
    </div>

    <!-- Actions -->
    <div class="flex items-center gap-1 justify-between lg:justify-end">
      <div class="lg:hidden" @click.stop>
        <DashAssigneePicker :model-value="assignees" confirm @apply="(ids: string[]) => $emit('assignees', ids)" />
      </div>
      <div class="flex items-center gap-1">
        <slot name="actions" />
        <button
          type="button"
          class="w-7 h-7 rounded-lg border-0 bg-transparent flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
          :title="expanded ? 'بستن نمایش سریع' : 'نمایش سریع بدون خروج از فهرست'"
          @click.stop="$emit('toggle')"
        >
          <AdminIcon name="chevron-down" class="w-3.5 h-3.5 transition-transform duration-150" :class="expanded ? 'rotate-180 text-slate-700' : ''" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import DashStageCombobox from '~/components/dash/DashStageCombobox.vue'
import DashAssigneePicker from '~/components/dash/DashAssigneePicker.vue'
import { MAIN_STAGE_MAP, getNextWorkflowStep, isLeadFollowUpOverdue, staffBareName } from '~/utils/crmWorkflow'

const props = defineProps<{
  req: any
  actorId?: string
  isSuperAdmin?: boolean
  expanded?: boolean
  saving?: boolean
  mine?: boolean
  relTime: string
  categoryLabel: string
}>()
defineEmits<{
  (e: 'toggle'): void
  (e: 'open', ev: MouseEvent): void
  (e: 'stage' | 'parallel' | 'complete-track', v: string): void
  (e: 'assignees', v: string[]): void
}>()

const stageMeta = computed(() => MAIN_STAGE_MAP[props.req.status] || MAIN_STAGE_MAP.new)
const next = computed(() => getNextWorkflowStep(props.req.status, props.req.jobType, props.req.orderTakerId))
const trackStages = computed(() => (props.req.tracks || []).map((t: any) => t.stage))
const assignees = computed<string[]>(() => {
  const ids = Array.isArray(props.req.assignedToIds) && props.req.assignedToIds.length ? props.req.assignedToIds : [props.req.assignedTo]
  return ids.filter(Boolean)
})
const overdue = computed(() => isLeadFollowUpOverdue(props.req.followUpDate, props.req.archived))
const isInPerson = computed(() => props.req.source === 'in_person' || props.req.referer === 'مراجعه حضوری')
const fa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
function jalali(iso: string) {
  try { return new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' }).format(new Date(`${iso}T12:00:00`)) } catch { return iso }
}
</script>

<style scoped>
.tag { @apply shrink-0 px-1.5 py-px rounded text-[10px] font-bold; }
</style>
