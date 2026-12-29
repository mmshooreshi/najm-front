<!-- pages/dash/requests/[id].vue — dedicated lead / order workspace -->
<template>
  <div class="font-d4 text-slate-900 space-y-3 pb-10">
    <NuxtLink to="/dash/requests" class="inline-flex items-center gap-1 h-7 px-2 -mr-2 rounded-md text-xs text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors">
      <AdminIcon name="chevron-right" class="w-3.5 h-3.5" /> همه درخواست‌ها
    </NuxtLink>

    <div v-if="!lead && loading" class="py-16 text-center text-xs text-slate-400">در حال بارگذاری پرونده…</div>
    <div v-else-if="!lead" class="py-16 text-center space-y-2">
      <p class="text-sm font-bold text-slate-700">{{ error || 'پرونده پیدا نشد.' }}</p>
      <NuxtLink to="/dash/requests" class="text-xs text-najmgreen underline">بازگشت به فهرست</NuxtLink>
    </div>

    <template v-else>
      <!-- Header -->
      <header class="rounded-xl bg-white border border-slate-200 p-3 sm:p-4 space-y-3">
        <div class="flex flex-col sm:flex-row sm:items-start gap-3">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h1 class="text-lg font-bold text-slate-900">{{ lead.name || 'کاربر سایت' }}</h1>
              <span v-if="lead.company" class="text-sm text-slate-400">{{ lead.company }}</span>
              <span class="h-6 px-2 rounded-md border text-[11px] font-bold inline-flex items-center gap-1.5" :class="stage.pillClass">
                <span class="w-1.5 h-1.5 rounded-full" :class="stage.dot" />{{ stage.shortLabel }}
              </span>
              <span v-if="lead.archived" class="h-6 px-2 rounded-md bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center">آرشیو</span>
            </div>
            <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <a :href="`tel:${lead.phone}`" dir="ltr" class="font-mono font-semibold text-slate-800 hover:text-najmgreen">{{ lead.phone }}</a>
              <span>{{ categoryLabel }}</span>
              <span v-if="lead.quantity">{{ lead.quantity }}</span>
              <span>ثبت: {{ lead.created }}{{ lead.createdTime ? ` · ${lead.createdTime}` : '' }}</span>
            </div>
          </div>
          <DashLeadRowActions :req="lead" :whatsapp="whatsapp" @missed="onMissed" @sms="smsOpen = true" @archive="actions.toggleArchive(lead)" @delete="onDelete" />
        </div>
        <DashLeadStagePath :lead="lead" />
      </header>

      <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] gap-3 items-start">
        <!-- Side: workflow + facts (first on mobile) -->
        <aside class="lg:order-2 space-y-3 lg:sticky lg:top-3">
          <section class="card">
            <h2 class="card-h">گردش کار</h2>
            <DashLeadWorkflowBar :req="lead" :actor-id="actorId" :is-super-admin="isSuperAdmin" @patch="(p: any) => onPatch(p)" />
          </section>
          <section class="card">
            <h2 class="card-h">مشخصات سفارش</h2>
            <DashLeadInfoList :req="lead" :category-label="categoryLabel" />
          </section>
          <DashLeadFinancePanel v-if="lead._canViewFinance && lead.finance?.active" :req="lead" @save="(fin: any) => actions.patch(lead, { finance: fin })" />
        </aside>

        <!-- Main: composer + full journey -->
        <main class="lg:order-1 space-y-3 min-w-0">
          <section class="card">
            <h2 class="card-h">یادداشت یا ارجاع</h2>
            <DashLeadActivity :req="lead" hide-timeline :busy="actions.busy.value" @note="(t: string) => actions.patch(lead, { notes: t })" @forward="(ids: string[], note: string) => actions.forward(lead, ids, note)" />
          </section>
          <section class="card">
            <h2 class="card-h">گردش کامل پرونده</h2>
            <DashLeadJourney :lead="lead" />
          </section>
        </main>
      </div>

      <DashLeadSmsModal v-model:open="smsOpen" :lead="lead" @sent="refresh" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import { useDashboardState } from '~/composables/useDashboardCache'
import { useDashRole } from '~/composables/useDashRole'
import { useLeadActions } from '~/composables/useLeadActions'
import { MAIN_STAGE_MAP } from '~/utils/crmWorkflow'

definePageMeta({ layout: 'dash' })

const route = useRoute()
const id = computed(() => String(route.params.id || ''))
const { userProfile, isSuperAdmin } = useDashRole()
const actorId = computed(() => userProfile.value?.id || '')
const actions = useLeadActions()

const cache = useDashboardState<any[]>('dash-requests-list', () => [])
const lead = ref<any>(cache.value.find((r) => r.id === id.value) || null)
const loading = ref(!lead.value)
const error = ref('')
const smsOpen = ref(false)

const stage = computed(() => MAIN_STAGE_MAP[lead.value?.status] || MAIN_STAGE_MAP.new)
const CATEGORY: Record<string, string> = {
  'luxury-hardbox': 'هاردباکس لوکس', 'folding-carton': 'جعبه مقوایی و ایندربرد', corrugated: 'کارتن ۳ و ۵ لایه',
  'shopping-bag': 'ساک دستی', commercial: 'چاپ تجاری', 'label-special': 'لیبل و بسته‌بندی خاص', 'hangtag-labels': 'اتیکت و لیبل'
}
const categoryLabel = computed(() => {
  const l = lead.value
  if (!l) return ''
  if (l.machineTitle) return `استعلام ظرفیت: ${l.machineTitle}`
  return CATEGORY[l.category] || l.category || 'بسته‌بندی اختصاصی'
})
const whatsapp = computed(() => {
  const phone = String(lead.value?.phone || '').replace(/^0/, '98').replace(/\s+/g, '')
  return `https://wa.me/${phone}?text=${encodeURIComponent(`سلام ${lead.value?.name || ''} عزیز، از مجتمع چاپ و بسته‌بندی نجم در خدمتتون هستیم.`)}`
})

useHead(() => ({ title: lead.value ? `${lead.value.name || 'پرونده'} | درخواست‌ها` : 'پرونده درخواست' }))

async function refresh() {
  try {
    const res: any = await $fetch(`/api/admin/requests/${id.value}`)
    if (res?.lead) {
      if (lead.value) Object.assign(lead.value, res.lead)
      else lead.value = { ...res.lead, _draftNotes: res.lead.notes || '' }
    }
  } catch (err: any) {
    if (!lead.value) error.value = err?.data?.statusMessage || 'پرونده پیدا نشد.'
  } finally {
    loading.value = false
  }
}

function onPatch(p: any) {
  // LeadWorkflowBar already collects the cancel reason before emitting.
  return actions.patch(lead.value, p)
}
async function onMissed() {
  await actions.missedCall(lead.value)
  smsOpen.value = true
}
async function onDelete() {
  if (await actions.remove(lead.value)) navigateTo('/dash/requests')
}

onMounted(refresh)
</script>

<style scoped>
.card { @apply rounded-xl bg-white border border-slate-200 p-3 sm:p-4; }
.card-h { @apply mb-3 text-[11px] font-bold text-slate-400; }
</style>
