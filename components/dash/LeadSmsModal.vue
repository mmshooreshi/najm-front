<!-- SMS follow-up sheet: templates, editable text, native SMS / copy / system send. -->
<template>
  <Teleport v-if="open && lead" to="body">
    <div class="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/40" dir="rtl" @click.self="close">
      <div class="w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white shadow-xl font-d4 text-slate-900 text-xs">
        <div class="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
          <div class="min-w-0">
            <h3 class="text-sm font-bold truncate">پیامک به {{ lead.name || 'مشتری' }}</h3>
            <p class="text-[11px] text-slate-500 font-mono" dir="ltr">{{ lead.phone }}</p>
          </div>
          <button type="button" class="mr-auto w-8 h-8 rounded-lg border-0 bg-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center cursor-pointer" @click="close">
            <AdminIcon name="x" class="w-4 h-4" />
          </button>
        </div>
        <div class="p-4 space-y-3">
          <div class="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-slate-100">
            <button
              v-for="t in SMS_TEMPLATES"
              :key="t.id"
              type="button"
              class="h-8 rounded-md border-0 text-[11px] font-semibold cursor-pointer truncate px-1"
              :class="tpl === t.id ? 'bg-white text-slate-900 shadow-sm' : 'bg-transparent text-slate-500 hover:text-slate-900'"
              @click="applyTemplate(t.id)"
            >{{ t.title }}</button>
          </div>
          <div>
            <textarea v-model="text" rows="6" class="w-full p-3 rounded-lg bg-slate-50 border border-slate-200 text-base sm:text-xs leading-6 focus:bg-white focus:border-najmgreen/50 focus:outline-none resize-none" />
            <div class="mt-1 text-[10px] text-slate-400 text-left tabular-nums">{{ faNum(text.length) }} کاراکتر</div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
            <a :href="nativeHref" class="h-9 rounded-lg bg-[#014439] hover:bg-[#03604f] text-white font-bold flex items-center justify-center gap-1.5 transition-colors" @click="recordNative">
              <AdminIcon name="message" class="w-3.5 h-3.5" /> پیامک گوشی
            </a>
            <button type="button" class="h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold flex items-center justify-center gap-1.5 cursor-pointer" @click="copy">
              <AdminIcon name="copy" class="w-3.5 h-3.5" /> کپی متن
            </button>
            <button type="button" :disabled="sending" class="h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50" @click="sendSystem">
              <AdminIcon name="mail" class="w-3.5 h-3.5" /> {{ sending ? 'در حال ارسال…' : 'ارسال سیستمی' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import { faNum } from '~/utils/jalali'

const props = defineProps<{ open: boolean; lead: any | null; template?: string }>()
const emit = defineEmits<{ (e: 'update:open', v: boolean): void; (e: 'sent'): void }>()

const SMS_TEMPLATES = [
  { id: 'missed_call', title: 'عدم پاسخ' },
  { id: 'quote_ready', title: 'پیش‌فاکتور' },
  { id: 'mockup_ready', title: 'ماکت آماده' }
]
const tpl = ref('missed_call')
const text = ref('')
const sending = ref(false)

function applyTemplate(id: string) {
  tpl.value = id
  const name = props.lead?.name || 'مشتری گرامی'
  if (id === 'missed_call') {
    text.value = 'سلام وقت بخیر\nاز مجتمع چاپ و بسته‌بندی نجم تماس گرفتم خدمتتون جهت پیگیری سفارشتون. هر زمان تمایل داشتید تماس بگیرید در خدمتتون هستیم.\nبا تشکر\n📞 ۰۲۱۶۶۷۹۷۹۱۱\n📱 ۰۹۹۰۳۴۰۰۰۷۴'
  } else if (id === 'quote_ready') {
    text.value = `${name} عزیز، پیش‌فاکتور استعلام سفارش شما در مجتمع چاپ و بسته‌بندی نجم صادر گردید. جهت دریافت فایل یا هماهنگی نهایی با شماره ۰۲۱۶۶۷۹۷۹۱۱ یا واتس‌اپ ۰۹۹۰۳۴۰۰۰۷۴ در تماس باشید.`
  } else {
    text.value = `${name} عزیز، ماکت سه‌بعدی و فایل قالب تیغ بسته‌بندی شما آماده بررسی است. کارشناسان ما آماده پاسخگویی و اعمال تغییرات هستند. مجتمع چاپ نجم ۰۲۱۶۶۷۹۷۹۱۱`
  }
}
watch(() => props.open, (v) => { if (v) applyTemplate(props.template || 'missed_call') }, { immediate: true })

const close = () => emit('update:open', false)
const toast = (type: string, t: string) => window.dispatchEvent(new CustomEvent('toast', { detail: { type, text: t } }))
const nativeHref = computed(() => `sms:${String(props.lead?.phone || '').replace(/\s+/g, '')}?body=${encodeURIComponent(text.value)}`)

async function recordNative() {
  const lead = props.lead
  if (!lead) return
  lead.smsSentCount = (lead.smsSentCount || 0) + 1
  await $fetch(`/api/admin/requests/${lead.id}`, { method: 'PATCH', body: { smsSentCount: lead.smsSentCount } }).catch(() => null)
  toast('success', 'پیامک در اپلیکیشن باز شد و در سیستم ثبت گردید.')
  emit('sent')
}
function copy() {
  navigator.clipboard?.writeText(text.value).then(() => toast('success', 'متن پیامک کپی شد.')).catch(() => {})
}
async function sendSystem() {
  const lead = props.lead
  if (!lead) return
  sending.value = true
  try {
    const res: any = await $fetch('/api/admin/requests/sms', {
      method: 'POST',
      body: { leadId: lead.id, phone: lead.phone, name: lead.name, message: text.value, templateTitle: SMS_TEMPLATES.find((t) => t.id === tpl.value)?.title }
    })
    lead.smsSentCount = (lead.smsSentCount || 0) + 1
    toast('success', res?.message || 'پیامک در سامانه ثبت گردید.')
    emit('sent')
    close()
  } catch (err: any) {
    toast('error', err?.data?.error || 'خطا در ارسال پیامک')
  } finally {
    sending.value = false
  }
}
</script>
