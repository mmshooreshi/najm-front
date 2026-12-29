<template>
  <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3 text-xs font-d4">
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
      <div>
        <label class="block text-[10px] font-semibold text-slate-600 mb-1">مرحله اصلی سفارش</label>
        <select
          :value="req.status"
          class="w-full h-9 px-2.5 rounded-xl bg-white border border-slate-200 text-xs"
          @change="onStageChange(($event.target as HTMLSelectElement).value)"
        >
          <option v-for="opt in visibleStages" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
        </select>
      </div>

      <div>
        <label class="block text-[10px] font-semibold text-slate-600 mb-1">نوع کار</label>
        <select
          :value="req.jobType || ''"
          class="w-full h-9 px-2.5 rounded-xl bg-white border border-slate-200 text-xs"
          @change="$emit('patch', { jobType: ($event.target as HTMLSelectElement).value || null })"
        >
          <option value="">انتخاب نشده</option>
          <option value="print_only">فقط چاپ</option>
          <option value="print_and_postpress">چاپ و پساچاپ</option>
        </select>
      </div>

      <div>
        <label class="block text-[10px] font-semibold text-slate-600 mb-1">سفارش‌گیرنده</label>
        <select
          :value="req.orderTakerId || ''"
          class="w-full h-9 px-2.5 rounded-xl bg-white border border-slate-200 text-xs"
          @change="$emit('patch', { orderTakerId: ($event.target as HTMLSelectElement).value || null })"
        >
          <option value="">انتخاب نشده</option>
          <option v-for="s in staffOptions" :key="s.id" :value="s.id">{{ s.name }}</option>
        </select>
      </div>

      <div>
        <label class="block text-[10px] font-semibold mb-1" :class="overdue ? 'text-rose-600 font-bold' : 'text-slate-600'">
          تاریخ پیگیری بعدی {{ overdue ? '(گذشته!)' : '' }}
        </label>
        <input
          type="date"
          :value="req.followUpDate || ''"
          class="w-full h-9 px-2.5 rounded-xl bg-white border text-xs font-mono"
          :class="overdue ? 'border-rose-400 bg-rose-50 text-rose-700' : 'border-slate-200'"
          @change="$emit('patch', { followUpDate: ($event.target as HTMLInputElement).value || null })"
        />
      </div>
    </div>

    <div v-if="req.status === 'ready_for_delivery' || req.deliveryAssigneeId" class="flex flex-wrap items-center gap-2 pt-1">
      <label class="text-[10px] font-semibold text-slate-600">مسئول تحویل (قابل تغییر دستی):</label>
      <select
        :value="req.deliveryAssigneeId || ''"
        class="h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-[11px]"
        @change="$emit('patch', { deliveryAssigneeId: ($event.target as HTMLSelectElement).value || null })"
      >
        <option value="">انتخاب نشده</option>
        <option v-for="s in staffOptions" :key="s.id" :value="s.id">{{ s.name }}</option>
      </select>
    </div>

    <div v-if="Array.isArray(req.auditLog) && req.auditLog.length" class="pt-2 border-t border-slate-200/70 space-y-1">
      <div class="text-[10px] font-bold text-slate-500">تاریخچه تغییرات (تاریخ، ساعت و تغییردهنده)</div>
      <div class="max-h-28 overflow-y-auto space-y-1">
        <div
          v-for="entry in req.auditLog.slice(0, 8)"
          :key="entry.id"
          class="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-100"
        >
          <span class="font-bold text-slate-800">{{ entry.actorName }}</span>
          <span>•</span>
          <span>{{ entry.from || '—' }} ← <b>{{ entry.to }}</b></span>
          <span v-if="entry.note" class="text-slate-500">({{ entry.note }})</span>
          <span class="mr-auto font-mono text-slate-400">{{ entry.timeLabel }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { MAIN_STAGE_OPTIONS, isLeadFollowUpOverdue } from '~/utils/crmWorkflow'
import { NAJM_STAFF_DIRECTORY } from '~/utils/dashRoles'

const props = defineProps<{ req: any }>()
const emit = defineEmits<{ (e: 'patch', payload: any): void }>()

const staffOptions = NAJM_STAFF_DIRECTORY.filter((s) => !['shooreshi', 'h.safari'].includes(s.id))
const overdue = computed(() => isLeadFollowUpOverdue(props.req?.followUpDate, props.req?.archived))
const visibleStages = computed(() =>
  props.req?.jobType === 'print_only'
    ? MAIN_STAGE_OPTIONS.filter((o) => !o.postPressOnly)
    : MAIN_STAGE_OPTIONS
)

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
