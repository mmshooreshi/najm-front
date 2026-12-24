<!-- pages/dash/messaging.vue -->
<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-lg sm:text-xl font-bold text-slate-900 font-d4">ارسال پیام و پیش‌فاکتور در واتس‌اپ</h2>
        <p class="text-xs text-slate-500">قالب‌های آماده برای ارسال سریع پیش‌فاکتور، تایید ماکت ۳D و اعلام تحویل سفارش به مشتریان</p>
      </div>
    </div>

    <!-- Workspace -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Left (5 Cols): Templates -->
      <div class="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
        <span class="text-xs font-bold text-slate-500 font-d4">انتخاب متن آماده:</span>

        <div class="space-y-2">
          <button
            v-for="tpl in templates"
            :key="tpl.id"
            type="button"
            @click="selectTemplate(tpl)"
            class="w-full p-3 rounded-xl text-right transition-all cursor-pointer space-y-1 border"
            :class="selectedTemplateId === tpl.id
              ? 'bg-najmgreen text-white border-emerald-300 font-bold shadow-xs'
              : 'bg-slate-50 border-slate-200/80 text-slate-700 hover:text-slate-900'"
          >
            <div class="flex items-center justify-between text-xs">
              <span class="font-d4">{{ tpl.title }}</span>
              <span class="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-900/10">{{ tpl.tag }}</span>
            </div>
            <p class="text-[11px] opacity-80 line-clamp-2 leading-relaxed font-normal">
              {{ tpl.text }}
            </p>
          </button>
        </div>
      </div>

      <!-- Right (7 Cols): Sender -->
      <div class="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <h3 class="text-sm font-bold text-slate-900 font-d4 flex items-center gap-2 border-b border-slate-200 pb-3">
          <AdminIcon name="chat" class="w-4 h-4 text-emerald-700" />
          <span>تنظیم پیام و ارسال</span>
        </h3>

        <div class="space-y-3 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="font-bold text-slate-700">نام مشتری:</label>
              <input
                v-model="customerName"
                type="text"
                placeholder="مثال: آقای مهندس حسینی"
                class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-slate-700">شماره موبایل:</label>
              <input
                v-model="customerPhone"
                type="text"
                placeholder="09123456789"
                class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 font-mono focus:border-emerald-500 focus:outline-none"
                dir="ltr"
              />
            </div>
          </div>

          <div class="space-y-1">
            <label class="font-bold text-slate-700">متن پیام:</label>
            <textarea
              v-model="messageBody"
              rows="6"
              class="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 leading-relaxed focus:border-emerald-500 focus:outline-none"
            ></textarea>
          </div>

          <div class="pt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              @click="openWhatsApp"
              :disabled="!cleanPhone"
              class="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer font-d4 disabled:opacity-40"
            >
              <AdminIcon name="chat" class="w-4 h-4" />
              <span>ارسال در واتس‌اپ</span>
            </button>

            <button
              type="button"
              @click="copyMessage"
              class="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <AdminIcon name="copy" class="w-3.5 h-3.5" />
              <span>کپی</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Bot Gateway Configuration (Bale / Telegram / WhatsApp) -->
    <div class="rounded-2xl bg-white border border-slate-200 p-5 space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h3 class="text-sm sm:text-base font-bold text-slate-900 font-d4">اتصال خودکار داشبورد به ربات بله، تلگرام و واتس‌اپ</h3>
          <p class="text-xs text-slate-500">ارسال آنی استعلام‌های جدید به گروه/مدیر مربوطه با دکمهٔ تغییر وضعیت مستقیم در داشبورد</p>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="sendTestBotPing"
            :disabled="isTestingBot"
            class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-200 transition cursor-pointer disabled:opacity-50"
          >
            {{ isTestingBot ? 'در حال ارسال تست...' : 'ارسال پیام آزمایشی' }}
          </button>
          <button
            type="button"
            @click="saveBotSettings"
            :disabled="isSavingBot"
            class="px-4 py-2 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50 font-d4"
          >
            {{ isSavingBot ? 'در حال ذخیره...' : 'ذخیره تنظیمات ربات' }}
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <!-- Bale -->
        <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div class="flex items-center justify-between">
            <span class="font-bold text-slate-900">ربات بله (Bale)</span>
            <label class="inline-flex items-center gap-1.5 cursor-pointer">
              <input v-model="botConfig.bale.enabled" type="checkbox" class="rounded accent-emerald-600" />
              <span class="text-[11px] text-slate-600">فعال</span>
            </label>
          </div>
          <div class="space-y-1">
            <label class="text-[11px] font-semibold text-slate-600">Bot Token</label>
            <input v-model="botConfig.bale.botToken" type="password" dir="ltr" placeholder="توکن بازوی بله" class="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 text-xs font-mono" />
          </div>
          <div class="space-y-1">
            <label class="text-[11px] font-semibold text-slate-600">Chat / Group ID</label>
            <input v-model="botConfig.bale.chatId" type="text" dir="ltr" placeholder="شناسه گروه یا کانال" class="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 text-xs font-mono" />
          </div>
          <button
            type="button"
            @click="registerWebhook('bale')"
            class="w-full py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-[11px] border border-emerald-200 transition cursor-pointer"
          >
            ثبت خودکار وب‌هوک بله
          </button>
        </div>

        <!-- Telegram -->
        <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div class="flex items-center justify-between">
            <span class="font-bold text-slate-900">ربات تلگرام (Telegram)</span>
            <label class="inline-flex items-center gap-1.5 cursor-pointer">
              <input v-model="botConfig.telegram.enabled" type="checkbox" class="rounded accent-emerald-600" />
              <span class="text-[11px] text-slate-600">فعال</span>
            </label>
          </div>
          <div class="space-y-1">
            <label class="text-[11px] font-semibold text-slate-600">Bot Token</label>
            <input v-model="botConfig.telegram.botToken" type="password" dir="ltr" placeholder="123456:ABC..." class="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 text-xs font-mono" />
          </div>
          <div class="space-y-1">
            <label class="text-[11px] font-semibold text-slate-600">Chat / Group ID</label>
            <input v-model="botConfig.telegram.chatId" type="text" dir="ltr" placeholder="-100..." class="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 text-xs font-mono" />
          </div>
          <button
            type="button"
            @click="registerWebhook('telegram')"
            class="w-full py-2 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 font-bold text-[11px] border border-sky-200 transition cursor-pointer"
          >
            ثبت خودکار وب‌هوک تلگرام
          </button>
        </div>

        <!-- WhatsApp Webhook -->
        <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div class="flex items-center justify-between">
            <span class="font-bold text-slate-900">وب‌هوک واتس‌اپ (WhatsApp)</span>
            <label class="inline-flex items-center gap-1.5 cursor-pointer">
              <input v-model="botConfig.whatsapp.enabled" type="checkbox" class="rounded accent-emerald-600" />
              <span class="text-[11px] text-slate-600">فعال</span>
            </label>
          </div>
          <div class="space-y-1">
            <label class="text-[11px] font-semibold text-slate-600">Webhook URL</label>
            <input v-model="botConfig.whatsapp.webhookUrl" type="url" dir="ltr" placeholder="https://..." class="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 text-xs font-mono" />
          </div>
          <div class="space-y-1">
            <label class="text-[11px] font-semibold text-slate-600">آدرس وب‌هوک بازگشتی داشبورد</label>
            <div class="h-9 px-3 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-mono flex items-center text-slate-600 select-all" dir="ltr">
              /api/bot/webhook
            </div>
          </div>
        </div>
      </div>
      <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
        <span>دستورهای قابل استفاده داخل ربات بله و تلگرام:</span>
        <div class="flex flex-wrap items-center gap-2 font-mono text-slate-800" dir="ltr">
          <span class="px-2 py-0.5 rounded bg-white border border-slate-200">/stats</span>
          <span class="px-2 py-0.5 rounded bg-white border border-slate-200">/leads</span>
          <span class="px-2 py-0.5 rounded bg-white border border-slate-200">/help</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'

definePageMeta({
  layout: 'dash'
})

const customerName = ref('مهندس حسینی')
const customerPhone = ref('09123456789')
const selectedTemplateId = ref('quote')
const messageBody = ref('')

const templates = [
  {
    id: 'quote',
    title: 'ارسال پیش‌فاکتور چاپی',
    tag: 'فروش',
    text: 'سلام [نام] گرامی، وقت بخیر.\nپیش‌فاکتور استعلام قیمت سفارش جعبه/کارتن شما با بهترین شرایط تیراژ محاسبه و آماده گردید. لطفاً جهت هماهنگی با ما در ارتباط باشید.'
  },
  {
    id: 'mockup',
    title: 'آماده شدن ماکت ۳D و قالب',
    tag: 'طراحی',
    text: 'سلام [نام] عزیز.\nماکت ابعادی دقیق جعبه درخواستی شما توسط آتلیه طراحی چاپ نجم آماده شد. جهت بررسی خطوط تا و برش با شما هماهنگ می‌شویم.'
  },
  {
    id: 'ready',
    title: 'آماده شدن سفارش و بارگیری',
    tag: 'تحویل',
    text: 'سلام [نام] عزیز.\nسفارش بسته‌بندی شما تولید و در انبار مجتمع چاپ نجم آماده بارگیری می‌باشد.'
  }
]

selectTemplate(templates[0])

function selectTemplate(tpl: any) {
  selectedTemplateId.value = tpl.id
  messageBody.value = tpl.text.replace(/\[نام\]/g, customerName.value || 'مشتری')
}

const cleanPhone = computed(() => {
  const p = (customerPhone.value || '').trim()
  if (!p) return ''
  return p.replace(/^0/, '98')
})

function openWhatsApp() {
  if (!cleanPhone.value) return
  const url = `https://wa.me/${cleanPhone.value}?text=${encodeURIComponent(messageBody.value)}`
  window.open(url, '_blank')
}

function copyMessage() {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(messageBody.value)
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'متن کپی شد.' } }))
  }
}

const botConfig = ref({
  bale: { enabled: false, botToken: '', chatId: '' },
  telegram: { enabled: false, botToken: '', chatId: '' },
  whatsapp: { enabled: false, webhookUrl: '', defaultPhone: '09333204203' }
})
const isSavingBot = ref(false)
const isTestingBot = ref(false)

onMounted(async () => {
  try {
    const res: any = await $fetch('/api/admin/bot/config')
    if (res?.ok && res.config) {
      botConfig.value = res.config
    }
  } catch {}
})

async function saveBotSettings() {
  isSavingBot.value = true
  try {
    const res: any = await $fetch('/api/admin/bot/config', {
      method: 'POST',
      body: botConfig.value
    })
    if (res?.ok) {
      window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'تنظیمات ربات با موفقیت ذخیره شد.' } }))
    }
  } catch {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: 'خطا در ذخیره تنظیمات ربات.' } }))
  } finally {
    isSavingBot.value = false
  }
}

async function sendTestBotPing() {
  isTestingBot.value = true
  try {
    await $fetch('/api/admin/bot/test', { method: 'POST' })
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'درخواست تست به ربات‌های فعال ارسال شد.' } }))
  } catch {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: 'ارسال تست ربات ناموفق بود.' } }))
  } finally {
    isTestingBot.value = false
  }
}

async function registerWebhook(platform: 'bale' | 'telegram') {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://chapenajm.com'
  const webhookUrl = `${origin}/api/bot/webhook`
  try {
    const res: any = await $fetch('/api/admin/bot/register-webhook', {
      method: 'POST',
      body: { platform, webhookUrl }
    })
    if (res?.ok) {
      window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: `وب‌هوک ${platform === 'bale' ? 'بله' : 'تلگرام'} با موفقیت ثبت شد.` } }))
    } else {
      window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: res?.error || 'ثبت وب‌هوک ناموفق بود.' } }))
    }
  } catch {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: 'خطا در ارتباط با سرور ربات.' } }))
  }
}
</script>
