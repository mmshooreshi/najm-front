<!-- Compact workflow control: stage, explicit next step, parallel tracks, owners, follow-up. -->
<template>
  <div class="space-y-3 text-xs min-w-0">
    <!-- Phase rail -->
    <ol class="flex items-center gap-1 text-[10px]">
      <li v-for="(g, i) in WORKFLOW_GROUPS" :key="g.id" class="flex-1 min-w-0">
        <div class="h-1 rounded-full" :class="i < phase ? 'bg-najmgreen' : i === phase ? g.dot : 'bg-slate-200'" />
        <div class="mt-1 truncate" :class="i === phase ? 'font-bold text-slate-900' : i < phase ? 'text-slate-500' : 'text-slate-300'">{{ g.shortLabel }}</div>
      </li>
    </ol>

    <!-- Primary next action -->
    <div class="flex flex-wrap items-center gap-1.5">
      <button v-if="next" type="button" class="h-8 px-3 rounded-lg bg-[#014439] hover:bg-[#03604f] text-white font-bold flex items-center gap-1.5 cursor-pointer transition-colors" @click="setStage(next.stage)">
        <span>انتقال به «{{ next.shortLabel }}»</span>
        <span v-if="next.assigneeHint" class="font-normal text-white/70">· {{ next.assigneeHint }}</span>
        <AdminIcon name="arrow-left" class="w-3.5 h-3.5" />
      </button>
      <button v-if="!closed" type="button" class="bg-transparent border-0 h-8 px-2.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer mr-auto" @click="setStage('cancelled')">انصراف مشتری</button>
    </div>

    <div class="grid grid-cols-2 gap-x-2.5 gap-y-2">
      <div class="fld col-span-2">
        <span>مرحله فعلی</span>
        <DashStageCombobox :model-value="req.status" allow-parallel :active-tracks="trackStages" :job-type="req.jobType" :order-taker-id="req.orderTakerId" :actor-id="actorId" :is-super-admin="isSuperAdmin" @select="setStage" @parallel="(s: string) => emit('patch', { addTrack: { stage: s } })" />
      </div>
      <div class="fld col-span-2">
        <span>نوع کار <span class="font-normal text-slate-400">— کلیک دوباره برای برداشتن</span></span>
        <div class="h-9 p-0.5 rounded-lg bg-slate-100 grid grid-cols-3 gap-0.5">
          <button
            v-for="o in JOB_TYPES"
            :key="o.v"
            type="button"
            :title="o.t"
            :aria-pressed="req.jobType === o.v"
            class="border-0 rounded-md text-[11px] font-bold cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-najmgreen/30"
            :class="req.jobType === o.v ? 'bg-white text-slate-900 shadow-sm' : 'bg-transparent text-slate-500 hover:text-slate-800'"
            @click="emit('patch', { jobType: req.jobType === o.v ? null : o.v })"
          >{{ o.l }}</button>
        </div>
      </div>
      <div class="fld col-span-2">
        <span>مسئولین (همزمان)</span>
        <DashAssigneePicker :model-value="owners" variant="field" confirm @apply="(ids: string[]) => emit('patch', { assignees: ids })" />
      </div>
    </div>

    <!-- Parallel tracks -->
    <div v-if="req.tracks?.length" class="rounded-lg border border-violet-200 bg-violet-50/40 divide-y divide-violet-100">
      <div class="px-2.5 py-1.5 text-[10px] font-bold text-violet-700">مراحل همزمان در جریان</div>
      <div v-for="t in req.tracks" :key="t.id" class="px-2.5 py-1.5 flex items-center gap-2">
        <span class="w-1.5 h-1.5 rounded-full" :class="MAIN_STAGE_MAP[t.stage]?.dot" />
        <span class="font-semibold text-slate-800 truncate">{{ MAIN_STAGE_MAP[t.stage]?.shortLabel || t.stage }}</span>
        <span class="text-[10px] text-slate-400 truncate">{{ t.timeLabel }}</span>
        <span class="mr-auto" />
        <DashAssigneePicker :model-value="t.assigneeIds || []" confirm align="end" @apply="(ids: string[]) => emit('patch', { updateTrack: { id: t.id, assigneeIds: ids } })" />
        <button type="button" class="h-7 px-2 rounded-md bg-white border border-violet-200 text-violet-700 font-bold hover:bg-violet-600 hover:text-white hover:border-violet-600 cursor-pointer transition-colors" @click="emit('patch', { completeTrack: t.id })">انجام شد</button>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-x-2.5 gap-y-2">
      <div class="fld">
        <span>سفارش‌گیرنده</span>
        <DashStaffCombobox :model-value="req.orderTakerId" placeholder="انتخاب…" allow-clear @update:model-value="(v) => emit('patch', { orderTakerId: v })" />
      </div>
      <div class="fld">
        <span :class="overdue ? '!text-rose-600' : ''">پیگیری بعدی{{ overdue ? ' — گذشته!' : '' }}</span>
        <DashJalaliDatePicker :model-value="req.followUpDate" :danger="overdue" placeholder="تعیین نشده" @update:model-value="(v) => emit('patch', { followUpDate: v })" />
      </div>
      <div v-if="req.status === 'ready_for_delivery' || req.deliveryAssigneeId" class="fld col-span-2">
        <span>مسئول تحویل</span>
        <DashStaffCombobox :model-value="req.deliveryAssigneeId" placeholder="انتخاب…" allow-clear @update:model-value="(v) => emit('patch', { deliveryAssigneeId: v })" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import DashStageCombobox from '~/components/dash/DashStageCombobox.vue'
import DashStaffCombobox from '~/components/dash/DashStaffCombobox.vue'
import DashAssigneePicker from '~/components/dash/DashAssigneePicker.vue'
import DashJalaliDatePicker from '~/components/dash/DashJalaliDatePicker.vue'
import { WORKFLOW_GROUPS, MAIN_STAGE_MAP, getNextWorkflowStep, isLeadFollowUpOverdue } from '~/utils/crmWorkflow'

const props = defineProps<{ req: any; actorId?: string; isSuperAdmin?: boolean }>()
const emit = defineEmits<{ (e: 'patch', payload: any): void }>()

const JOB_TYPES = [
  { v: 'no_print', l: 'بدون چاپ', t: 'فقط ساخت جعبه / پساچاپ — مرحله چاپ حذف می‌شود' },
  { v: 'print_only', l: 'فقط چاپ', t: 'بدون پساچاپ — از چاپ مستقیم به تحویل' },
  { v: 'print_and_postpress', l: 'چاپ + پساچاپ', t: 'چاپ و ساخت جعبه' }
]

const phase = computed(() => WORKFLOW_GROUPS.findIndex((g) => g.id === (MAIN_STAGE_MAP[props.req.status]?.group || 'lead')))
const next = computed(() => getNextWorkflowStep(props.req.status, props.req.jobType, props.req.orderTakerId))
const closed = computed(() => props.req.status === 'cancelled' || props.req.status === 'delivered')
const trackStages = computed(() => (props.req.tracks || []).map((t: any) => t.stage))
const owners = computed<string[]>(() => (props.req.assignedToIds?.length ? props.req.assignedToIds : [props.req.assignedTo]).filter(Boolean))
const overdue = computed(() => isLeadFollowUpOverdue(props.req.followUpDate, props.req.archived))

function setStage(next: string) {
  if (next === 'cancelled') {
    const reason = window.prompt('دلیل انصراف را وارد کنید:')
    if (!reason?.trim()) return
    emit('patch', { status: 'cancelled', cancelReason: reason.trim() })
    return
  }
  emit('patch', { status: next })
}
</script>

<style scoped>
.fld { @apply flex flex-col gap-1 min-w-0; }
.fld > span:first-child { @apply text-[10px] font-semibold text-slate-500; }
.chip { @apply border-0 h-6 px-2 rounded-md bg-slate-100 text-[10px] font-semibold text-slate-600 hover:bg-slate-200 hover:text-slate-900 cursor-pointer transition-colors; }
</style>
