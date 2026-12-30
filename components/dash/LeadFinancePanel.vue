<template>
  <div v-if="req?._canViewFinance && req?.finance?.active" class="p-3 sm:p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 space-y-3 text-xs font-d4 overflow-hidden">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2 font-bold text-emerald-950">
        <span class="w-2 h-2 rounded-full bg-emerald-600"></span>
        <span>منوی مالی پرونده</span>
        <span v-if="!req._canEditFinance" class="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-semibold">فقط مشاهده</span>
      </div>
      <div class="text-[11px] font-bold" :class="remaining > 0 ? 'text-amber-700' : 'text-emerald-700'">
        مانده حساب: {{ formatToman(remaining) }} تومان
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
      <div>
        <label class="block text-[10px] font-semibold text-slate-600 mb-1">مرحله مالی</label>
        <select
          v-model="draft.status"
          :disabled="!req._canEditFinance"
          class="w-full h-9 px-2.5 rounded-xl bg-white border border-slate-200 text-xs disabled:opacity-60"
        >
          <option v-for="opt in FINANCE_STAGE_OPTIONS" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
        </select>
      </div>
      <div>
        <label class="block text-[10px] font-semibold text-slate-600 mb-1">مبلغ کل فاکتور (تومان)</label>
        <input
          v-model.number="draft.totalAmount"
          type="number"
          min="0"
          :disabled="!req._canEditFinance"
          placeholder="مثال: 15000000"
          class="w-full h-9 px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-mono disabled:opacity-60"
        />
      </div>
      <div>
        <label class="block text-[10px] font-semibold text-slate-600 mb-1">بیعانه دریافتی (اختیاری)</label>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <input
            v-model.number="draft.depositAmount"
            type="number"
            min="0"
            :disabled="!req._canEditFinance"
            placeholder="مبلغ"
            class="w-full min-w-0 h-9 px-2.5 rounded-xl bg-white border border-slate-200 text-base sm:text-xs font-mono disabled:opacity-60"
          />
          <div :class="!req._canEditFinance ? 'pointer-events-none opacity-60' : ''" class="min-w-0">
            <DashJalaliDatePicker
              :model-value="draft.depositDate || null"
              placeholder="تاریخ بیعانه"
              @update:model-value="(v) => { draft.depositDate = v || '' }"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Payments List -->
    <div v-if="draft.payments.length || req._canEditFinance" class="space-y-1.5 pt-2 border-t border-emerald-200/60">
      <div class="text-[10px] font-bold text-slate-600">پرداخت‌های ثبت‌شده</div>
      <div
        v-for="(p, idx) in draft.payments"
        :key="p.id || idx"
        class="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200/70 text-[11px]"
      >
        <span class="font-bold text-emerald-800">{{ formatToman(p.amount) }} تومان</span>
        <span class="text-slate-500">{{ p.date ? formatJalali(p.date, { year: true }) : '—' }}</span>
        <span class="text-slate-600 truncate max-w-[180px]">{{ p.note || '' }}</span>
        <button
          v-if="req._canEditFinance"
          type="button"
          class="text-rose-600 hover:underline text-[10px]"
          @click="removePayment(idx)"
        >حذف</button>
      </div>

      <div v-if="req._canEditFinance" class="grid grid-cols-1 sm:flex sm:flex-wrap gap-1.5 pt-1">
        <input v-model.number="newPayment.amount" type="number" min="0" placeholder="مبلغ پرداختی جدید" class="h-9 sm:h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-base sm:text-[11px] font-mono w-full sm:flex-1 sm:min-w-[110px] min-w-0" />
        <div class="w-full sm:w-44 min-w-0">
          <DashJalaliDatePicker
            :model-value="newPayment.date || null"
            placeholder="تاریخ پرداخت"
            @update:model-value="(v) => { newPayment.date = v || '' }"
          />
        </div>
        <input v-model="newPayment.note" type="text" placeholder="توضیح (مثال: چک / واریز)" class="h-9 sm:h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-base sm:text-[11px] w-full sm:flex-1 sm:min-w-[120px] min-w-0" />
        <button type="button" class="h-9 sm:h-8 px-3 rounded-lg bg-emerald-700 text-white text-xs sm:text-[11px] font-bold hover:bg-emerald-800 w-full sm:w-auto cursor-pointer" @click="addPayment">+ ثبت پرداخت</button>
      </div>
    </div>

    <div v-if="req._canEditFinance" class="flex justify-end pt-1">
      <button
        type="button"
        class="h-8 px-4 rounded-xl bg-najmgreen text-white text-xs font-bold hover:bg-emerald-800 transition"
        @click="saveFinance"
      >
        ذخیره اطلاعات مالی
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, computed, watch } from 'vue'
import { formatJalali } from '~/utils/jalali'
import { FINANCE_STAGE_OPTIONS, computeRemainingBalance } from '~/utils/crmWorkflow'

const props = defineProps<{ req: any }>()
const emit = defineEmits<{ (e: 'save', payload: any): void }>()

const draft = reactive({
  status: 'none',
  totalAmount: 0 as number | null,
  depositAmount: 0 as number | null,
  depositDate: '',
  payments: [] as any[]
})

const newPayment = reactive({ amount: null as number | null, date: '', note: '' })

watch(() => props.req?.finance, (f) => {
  draft.status = f?.status || 'none'
  draft.totalAmount = typeof f?.totalAmount === 'number' ? f.totalAmount : null
  draft.depositAmount = f?.deposit?.amount ?? null
  draft.depositDate = f?.deposit?.date || ''
  draft.payments = Array.isArray(f?.payments) ? f.payments.map((p: any) => ({ ...p })) : []
}, { immediate: true, deep: true })

const remaining = computed(() => computeRemainingBalance({
  active: true,
  status: draft.status as any,
  totalAmount: typeof draft.totalAmount === 'number' ? draft.totalAmount : null,
  deposit: draft.depositAmount ? { amount: draft.depositAmount, date: draft.depositDate } : null,
  payments: draft.payments
}))

function formatToman(val: number): string {
  return new Intl.NumberFormat('fa-IR').format(Math.max(0, Math.round(val || 0)))
}

function addPayment() {
  if (!newPayment.amount || newPayment.amount <= 0) return
  draft.payments.push({
    id: `pay-${Date.now()}`,
    amount: newPayment.amount,
    date: newPayment.date || new Date().toISOString().slice(0, 10),
    note: newPayment.note.trim(),
    recordedById: '',
    recordedByName: ''
  })
  newPayment.amount = null
  newPayment.date = ''
  newPayment.note = ''
}

function removePayment(idx: number) {
  draft.payments.splice(idx, 1)
}

function saveFinance() {
  emit('save', {
    active: true,
    status: draft.status,
    totalAmount: typeof draft.totalAmount === 'number' ? draft.totalAmount : null,
    deposit: draft.depositAmount && draft.depositAmount > 0
      ? { amount: draft.depositAmount, date: draft.depositDate || new Date().toISOString().slice(0, 10) }
      : null,
    payments: draft.payments
  })
}
</script>
