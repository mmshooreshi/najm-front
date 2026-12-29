<!-- Compact key/value facts for a lead. -->
<template>
  <div class="space-y-2.5 min-w-0">
    <p v-if="req.description" class="text-xs leading-6 text-slate-700 bg-amber-50/60 border border-amber-100 rounded-lg px-2.5 py-1.5">
      {{ req.description }}
    </p>
    <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-xs">
      <template v-for="row in rows" :key="row.k">
        <dt class="text-slate-400 whitespace-nowrap">{{ row.k }}</dt>
        <dd class="text-slate-800 font-medium truncate" :dir="row.ltr ? 'ltr' : undefined" :class="row.ltr ? 'text-right' : ''" :title="row.v">{{ row.v }}</dd>
      </template>
    </dl>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ req: any; categoryLabel: string }>()
const fa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

const rows = computed(() => {
  const r = props.req
  const list: Array<{ k: string; v: string; ltr?: boolean }> = [
    { k: 'محصول', v: props.categoryLabel },
    { k: 'تیراژ', v: r.quantity || '—' }
  ]
  if (r.dimensions) list.push({ k: 'ابعاد', v: r.dimensions })
  list.push({ k: 'ماکت', v: r.mockupRequested ? 'درخواست شده' : 'خیر' })
  if (r.deadline) list.push({ k: 'تحویل مدنظر', v: r.deadline })
  list.push({ k: 'زمان تماس', v: r.timeSlot || '—' })
  list.push({ k: 'ثبت', v: [r.created, r.createdTime].filter(Boolean).join(' · ') || '—' })
  list.push({ k: 'پیگیری', v: `${fa(r.callAttempts || 0)} تماس · ${fa(r.smsLogs?.length || r.smsSentCount || 0)} پیامک` })
  if (r.orderTakerName) list.push({ k: 'سفارش‌گیرنده', v: r.orderTakerName })
  list.push({ k: 'منبع', v: r.referer || 'ورود مستقیم', ltr: Boolean(r.referer && /^[\x00-\x7F]+$/.test(r.referer)) })
  if (r.journey) list.push({ k: 'مسیر', v: `${r.journey}${r.timeOnSite ? ` · ${r.timeOnSite}` : ''}` })
  if (r.device || r.userAgent) list.push({ k: 'دستگاه', v: r.device || r.userAgent, ltr: true })
  if (r.cancelReason) list.push({ k: 'دلیل انصراف', v: r.cancelReason })
  return list
})
</script>
