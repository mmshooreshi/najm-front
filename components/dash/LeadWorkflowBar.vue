<template>
  <div class="p-3 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3.5 sm:space-y-4 text-xs font-d4 overflow-hidden">
    <!-- Top Visual 4-Phase Stepper -->
    <div class="flex items-center gap-1 sm:gap-2">
      <div
        v-for="(grp, idx) in WORKFLOW_GROUPS"
        :key="grp.id"
        class="flex-1 flex flex-col gap-1"
      >
        <div
          class="h-1.5 rounded-full transition-colors"
          :class="idx < activeGroupIdx ? 'bg-najmgreen' : (idx === activeGroupIdx ? grp.dot : 'bg-slate-200')"
        ></div>
        <span
          class="text-[9px] sm:text-[10px] truncate"
          :class="idx === activeGroupIdx ? 'font-extrabold text-slate-900' : (idx < activeGroupIdx ? 'text-emerald-700 font-semibold' : 'text-slate-400')"
        >
          {{ grp.shortLabel }}
        </span>
      </div>
    </div>

    <!-- 1-Click Smart Next Step & Quick Actions -->
    <div class="flex flex-wrap items-center gap-2 pt-1">
      <button
        v-if="nextStep"
        type="button"
        class="h-9 px-3.5 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white font-bold text-[11px] flex items-center gap-1.5 shadow-xs transition cursor-pointer"
        @click="onStageChange(nextStep.stage)"
      >
        <span>رفتن به: {{ nextStep.shortLabel }}</span>
        <span v-if="nextStep.assigneeHint" class="px-1.5 py-0.5 rounded-md bg-white/15 text-[10px] font-medium">
          ← {{ nextStep.assigneeHint }}
        </span>
      </button>

      <button
        v-if="req.status !== 'mockup_in_progress' && req.status !== 'delivered' && req.status !== 'cancelled'"
        type="button"
        class="h-9 px-3 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 text-[11px] font-bold transition cursor-pointer"
        @click="onStageChange('mockup_in_progress')"
      >
        ارسال ماکت ← برهمندپور
      </button>

      <button
        v-if="req.status !== 'called_no_answer' && req.status !== 'delivered' && req.status !== 'cancelled'"
        type="button"
        class="h-9 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold transition cursor-pointer"
        @click="onStageChange('called_no_answer')"
      >
        بی‌پاسخ
      </button>

      <button
        v-if="req.status !== 'cancelled' && req.status !== 'delivered'"
        type="button"
        class="h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold transition cursor-pointer sm:mr-auto"
        @click="onStageChange('cancelled')"
      >
        انصراف
      </button>
    </div>

    <!-- Custom Controls Grid (Zero Native <select>) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
      <div>
        <label class="block text-[10px] font-bold text-slate-500 mb-1.5">مرحله اصلی سفارش</label>
        <DashStageCombobox
          :model-value="req.status"
          :job-type="req.jobType"
          :order-taker-id="req.orderTakerId"
          :actor-id="actorId"
          :is-super-admin="isSuperAdmin"
          @select="onStageChange"
        />
      </div>

      <div>
        <label class="block text-[10px] font-bold text-slate-500 mb-1.5">نوع کار</label>
        <div class="h-10 p-1 rounded-xl bg-slate-100 border border-slate-200/80 grid grid-cols-2 gap-1">
          <button
            type="button"
            class="rounded-lg text-[11px] font-bold transition cursor-pointer"
            :class="req.jobType === 'print_only' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'"
            @click="$emit('patch', { jobType: 'print_only' })"
          >
            فقط چاپ
          </button>
          <button
            type="button"
            class="rounded-lg text-[11px] font-bold transition cursor-pointer"
            :class="req.jobType === 'print_and_postpress' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'"
            @click="$emit('patch', { jobType: 'print_and_postpress' })"
          >
            چاپ + پساچاپ
          </button>
        </div>
      </div>

      <div>
        <label class="block text-[10px] font-bold text-slate-500 mb-1.5">سفارش‌گیرنده</label>
        <DashStaffCombobox
          :model-value="req.orderTakerId"
          placeholder="انتخاب سفارش‌گیرنده"
          allow-clear
          @update:model-value="(val) => $emit('patch', { orderTakerId: val })"
        />
      </div>

      <div>
        <label class="flex items-center justify-between text-[10px] font-bold mb-1.5" :class="overdue ? 'text-rose-600' : 'text-slate-500'">
          <span>تاریخ پیگیری بعدی</span>
          <span v-if="overdue" class="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[9px]">گذشته!</span>
        </label>
        <input
          type="date"
          :value="req.followUpDate || ''"
          class="w-full min-w-0 max-w-full h-10 px-3 rounded-xl bg-white border text-base sm:text-xs font-mono transition appearance-none"
          :class="overdue ? 'border-rose-400 bg-rose-50/70 text-rose-700' : 'border-slate-200 hover:border-slate-300'"
          @change="$emit('patch', { followUpDate: ($event.target as HTMLInputElement).value || null })"
        />
        <div class="flex flex-wrap gap-1 mt-1.5">
          <button
            v-for="q in quickDates"
            :key="q.label"
            type="button"
            class="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-[9px] font-semibold text-slate-600 transition cursor-pointer"
            @click="$emit('patch', { followUpDate: q.iso })"
          >
            {{ q.label }}
          </button>
          <button
            v-if="req.followUpDate"
            type="button"
            class="px-2 py-0.5 rounded-md text-[9px] text-rose-600 hover:bg-rose-50 cursor-pointer"
            @click="$emit('patch', { followUpDate: null })"
          >
            حذف
          </button>
        </div>
      </div>
    </div>

    <!-- Manual Delivery Assignee Override -->
    <div v-if="req.status === 'ready_for_delivery' || req.deliveryAssigneeId" class="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
      <span class="text-[11px] font-bold text-teal-800">مسئول تحویل (قابل تغییر دستی):</span>
      <div class="w-56">
        <DashStaffCombobox
          :model-value="req.deliveryAssigneeId"
          placeholder="انتخاب مسئول تحویل"
          allow-clear
          @update:model-value="(val) => $emit('patch', { deliveryAssigneeId: val })"
        />
      </div>
    </div>

    <!-- Collapsible Audit Timeline -->
    <div v-if="Array.isArray(req.auditLog) && req.auditLog.length" class="pt-2 border-t border-slate-100">
      <button
        type="button"
        class="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
        @click="showAudit = !showAudit"
      >
        <span>تاریخچه تغییرات ({{ toPersianNum(req.auditLog.length) }})</span>
        <span class="text-[9px]">{{ showAudit ? '▲' : '▼' }}</span>
      </button>
      <div v-if="showAudit" class="mt-2 max-h-36 overflow-y-auto space-y-1">
        <div
          v-for="entry in req.auditLog.slice(0, 10)"
          :key="entry.id"
          class="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100"
        >
          <span class="font-bold text-slate-800">{{ entry.actorName }}</span>
          <span class="text-slate-400">•</span>
          <span>{{ entry.from || '—' }} ← <b class="text-slate-900">{{ entry.to }}</b></span>
          <span v-if="entry.note" class="text-slate-500">({{ entry.note }})</span>
          <span class="mr-auto font-mono text-slate-400">{{ entry.timeLabel }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  WORKFLOW_GROUPS,
  MAIN_STAGE_MAP,
  getNextWorkflowStep,
  isLeadFollowUpOverdue
} from '~/utils/crmWorkflow'

const props = defineProps<{
  req: any
  actorId?: string
  isSuperAdmin?: boolean
}>()

const emit = defineEmits<{ (e: 'patch', payload: any): void }>()
const showAudit = ref(false)

const overdue = computed(() => isLeadFollowUpOverdue(props.req?.followUpDate, props.req?.archived))
const currentGroup = computed(() => MAIN_STAGE_MAP[props.req?.status]?.group || 'lead')
const activeGroupIdx = computed(() => WORKFLOW_GROUPS.findIndex((g) => g.id === currentGroup.value))
const nextStep = computed(() => getNextWorkflowStep(props.req?.status, props.req?.jobType, props.req?.orderTakerId))

function offsetIso(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' }).format(d)
}

const quickDates = computed(() => [
  { label: 'امروز', iso: offsetIso(0) },
  { label: 'فردا', iso: offsetIso(1) },
  { label: '۳ روز بعد', iso: offsetIso(3) },
  { label: 'هفته بعد', iso: offsetIso(7) }
])

function toPersianNum(n: number): string {
  return String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function onStageChange(next: string) {
  if (next === 'cancelled') {
    const reason = window.prompt('دلیل انصراف را وارد کنید:')
    if (!reason || !reason.trim()) return
    emit('patch', { status: 'cancelled', cancelReason: reason.trim() })
    return
  }
  emit('patch', { status: next })
}
</script>
