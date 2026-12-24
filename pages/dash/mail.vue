<template>
  <div class="space-y-6 font-d4" dir="rtl">
    <!-- Top Header -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <h1 class="text-xl sm:text-2xl font-bold text-slate-900">ایمیل سازمانی</h1>
        <span
          v-if="mailStatus"
          class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border"
          :class="mailStatus.complete
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : 'bg-amber-50 text-amber-700 border-amber-200'"
        >
          <span class="w-2 h-2 rounded-full" :class="mailStatus.complete ? 'bg-emerald-500' : 'bg-amber-500'" />
          {{ mailStatus.complete ? 'متصل و آماده' : 'نیازمند تکمیل راه‌اندازی' }}
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          @click="showSettings = !showSettings"
          class="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-bold flex items-center gap-2 transition-colors"
        >
          <AdminIcon name="cog" class="w-4 h-4" />
          <span>{{ showSettings ? 'بستن تنظیمات' : 'تنظیمات اتصال' }}</span>
        </button>

        <a
          :href="config.webmailUrl || 'https://webmail.chapenajm.com'"
          target="_blank"
          rel="noopener"
          class="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-bold flex items-center gap-2 transition-colors"
        >
          <AdminIcon name="external-link" class="w-4 h-4" />
          <span>وب‌میل</span>
        </a>

        <button
          @click="openCompose()"
          class="px-4 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-2 shadow-sm transition-colors"
        >
          <AdminIcon name="mail" class="w-4 h-4" />
          <span>ارسال ایمیل</span>
        </button>
      </div>
    </div>

    <!-- Step-by-Step Setup Wizard (Auto-collapses when all 3 steps pass) -->
    <div v-if="showWizard" class="rounded-3xl bg-white border border-slate-200 p-6 space-y-6">
      <div class="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <h2 class="text-base font-bold text-slate-900">مراحل راه‌اندازی ایمیل</h2>
        <button
          @click="refreshStatus"
          :disabled="statusLoading"
          class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
        >
          {{ statusLoading ? 'در حال بررسی...' : 'بررسی مجدد وضعیت' }}
        </button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <!-- Step 1: DNS -->
        <div class="rounded-2xl border p-5 space-y-4" :class="mailStatus?.steps?.dns?.ok ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200 bg-slate-50/60'">
          <div class="flex items-center justify-between">
            <span class="text-sm font-bold text-slate-900">۱. رکوردهای DNS</span>
            <span
              class="px-2.5 py-1 rounded-full text-xs font-bold"
              :class="mailStatus?.steps?.dns?.ok ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'"
            >
              {{ mailStatus?.steps?.dns?.ok ? 'تکمیل' : 'در انتظار' }}
            </span>
          </div>
          <div class="space-y-2 text-xs font-mono text-slate-700" dir="ltr">
            <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200/80">
              <span class="truncate">A: mail → 188.212.98.234</span>
              <span :class="mailStatus?.steps?.dns?.checks?.aRecord ? 'text-emerald-600' : 'text-rose-500'">{{ mailStatus?.steps?.dns?.checks?.aRecord ? '✓' : '✗' }}</span>
            </div>
            <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200/80">
              <span class="truncate">MX: @ → mail.chapenajm.com</span>
              <span :class="mailStatus?.steps?.dns?.checks?.mxRecord ? 'text-emerald-600' : 'text-rose-500'">{{ mailStatus?.steps?.dns?.checks?.mxRecord ? '✓' : '✗' }}</span>
            </div>
            <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200/80">
              <span class="truncate">TXT (SPF): v=spf1 mx a:mail.chapenajm.com ~all</span>
              <span :class="mailStatus?.steps?.dns?.checks?.spfRecord ? 'text-emerald-600' : 'text-rose-500'">{{ mailStatus?.steps?.dns?.checks?.spfRecord ? '✓' : '✗' }}</span>
            </div>
            <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200/80">
              <span class="truncate">TXT (_dmarc): v=DMARC1; p=quarantine</span>
              <span :class="mailStatus?.steps?.dns?.checks?.dmarcRecord ? 'text-emerald-600' : 'text-rose-500'">{{ mailStatus?.steps?.dns?.checks?.dmarcRecord ? '✓' : '✗' }}</span>
            </div>
          </div>
        </div>

        <!-- Step 2: Server Endpoints -->
        <div class="rounded-2xl border p-5 space-y-4" :class="mailStatus?.steps?.server?.ok ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200 bg-slate-50/60'">
          <div class="flex items-center justify-between">
            <span class="text-sm font-bold text-slate-900">۲. اتصال سرور Stalwart</span>
            <span
              class="px-2.5 py-1 rounded-full text-xs font-bold"
              :class="mailStatus?.steps?.server?.ok ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'"
            >
              {{ mailStatus?.steps?.server?.ok ? 'آنلاین' : 'دسترس‌ناپذیر' }}
            </span>
          </div>
          <div class="space-y-3">
            <div class="space-y-1">
              <label class="text-xs font-bold text-slate-700">JMAP API URL</label>
              <input v-model="config.jmapUrl" type="text" dir="ltr" class="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono focus:border-najmgreen focus:outline-none" />
            </div>
            <div class="space-y-1">
              <label class="text-xs font-bold text-slate-700">Webmail URL</label>
              <input v-model="config.webmailUrl" type="text" dir="ltr" class="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono focus:border-najmgreen focus:outline-none" />
            </div>
          </div>
        </div>

        <!-- Step 3: Mailbox Auth -->
        <div class="rounded-2xl border p-5 space-y-4" :class="mailStatus?.steps?.auth?.ok ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200 bg-slate-50/60'">
          <div class="flex items-center justify-between">
            <span class="text-sm font-bold text-slate-900">۳. ورود به صندوق</span>
            <span
              class="px-2.5 py-1 rounded-full text-xs font-bold"
              :class="mailStatus?.steps?.auth?.ok ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'"
            >
              {{ mailStatus?.steps?.auth?.ok ? 'متصل' : 'نیازمند رمز' }}
            </span>
          </div>
          <div class="space-y-3">
            <div class="space-y-1">
              <label class="text-xs font-bold text-slate-700">ایمیل اصلی</label>
              <input v-model="config.primaryEmail" type="email" dir="ltr" class="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono focus:border-najmgreen focus:outline-none" />
            </div>
            <div class="space-y-1">
              <label class="text-xs font-bold text-slate-700">گذرواژه صندوق</label>
              <input
                v-model="config.password"
                type="password"
                dir="ltr"
                :placeholder="config.hasPassword ? '•••••••• (ذخیره شده)' : 'گذرواژه را وارد کنید'"
                class="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono focus:border-najmgreen focus:outline-none"
              />
            </div>
            <button
              @click="saveConfig"
              :disabled="savingConfig"
              class="w-full h-10 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-sm font-bold transition-colors disabled:opacity-50"
            >
              {{ savingConfig ? 'در حال ذخیره...' : 'ذخیره و تست اتصال' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Client IMAP/SMTP Quick Info -->
      <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs text-slate-600" dir="ltr">
        <span>IMAP: <strong class="text-slate-900">mail.chapenajm.com:993</strong> (SSL/TLS)</span>
        <span>SMTP: <strong class="text-slate-900">mail.chapenajm.com:465 / 587</strong></span>
        <span class="text-emerald-700 font-bold" v-if="statusMsg" dir="rtl">{{ statusMsg }}</span>
      </div>
    </div>

    <!-- Mailbox Selector Bar -->
    <div class="rounded-2xl bg-white border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2">
        <button
          v-for="mb in mailboxes"
          :key="mb"
          @click="selectMailbox(mb)"
          class="px-3.5 py-2 rounded-xl text-sm font-mono font-bold transition-all"
          :class="activeMailbox === mb ? 'bg-najmgreen text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'"
          dir="ltr"
        >
          {{ mb }}
        </button>
      </div>
      <button
        @click="loadInbox"
        :disabled="loadingInbox"
        class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold transition-colors"
      >
        {{ loadingInbox ? 'در حال دریافت...' : 'بروزرسانی صندوق' }}
      </button>
    </div>

    <!-- Inbox + Reader Split -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <!-- Message List -->
      <div class="lg:col-span-5 rounded-3xl bg-white border border-slate-200 overflow-hidden flex flex-col min-h-[500px]">
        <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <span class="text-sm font-bold text-slate-800" dir="ltr">{{ activeMailbox }}</span>
          <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">{{ messages.length }}</span>
        </div>

        <div v-if="inboxError" class="p-8 text-center my-auto space-y-2">
          <p class="text-sm font-bold text-amber-700">{{ inboxError }}</p>
        </div>

        <div v-else-if="!loadingInbox && messages.length === 0" class="p-10 text-center my-auto text-sm text-slate-400">
          صندوق ورودی خالی است.
        </div>

        <div v-else class="divide-y divide-slate-100 overflow-y-auto max-h-[560px]">
          <button
            v-for="msg in messages"
            :key="msg.id"
            @click="selectedMessage = msg"
            class="w-full text-right p-4 hover:bg-slate-50 transition-colors space-y-1.5"
            :class="selectedMessage?.id === msg.id ? 'bg-emerald-50/60' : ''"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-sm font-bold text-slate-900 truncate">{{ msg.from }}</span>
              <span class="text-xs text-slate-400 shrink-0" dir="ltr">{{ formatMailDate(msg.receivedAt) }}</span>
            </div>
            <div class="text-sm font-bold truncate" :class="msg.unread ? 'text-najmgreen' : 'text-slate-700'">
              {{ msg.subject }}
            </div>
            <p class="text-xs text-slate-500 line-clamp-1">{{ msg.preview }}</p>
          </button>
        </div>
      </div>

      <!-- Reader Pane -->
      <div class="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-6 min-h-[500px] flex flex-col">
        <template v-if="selectedMessage">
          <div class="border-b border-slate-100 pb-4 space-y-2">
            <h2 class="text-lg font-bold text-slate-900">{{ selectedMessage.subject }}</h2>
            <div class="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
              <span>از: <strong class="text-slate-800" dir="ltr">{{ selectedMessage.fromEmail || selectedMessage.from }}</strong></span>
              <span dir="ltr">{{ formatMailDate(selectedMessage.receivedAt) }}</span>
            </div>
          </div>
          <div class="py-5 text-base text-slate-700 leading-relaxed whitespace-pre-wrap flex-1">
            {{ selectedMessage.preview }}
          </div>
          <div class="pt-4 border-t border-slate-100 flex justify-end">
            <button
              @click="openCompose(selectedMessage.fromEmail, `Re: ${selectedMessage.subject}`)"
              class="px-5 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-sm font-bold transition-colors"
            >
              پاسخ به این ایمیل
            </button>
          </div>
        </template>
        <div v-else class="m-auto text-center space-y-2 text-slate-400">
          <AdminIcon name="mail" class="w-10 h-10 mx-auto opacity-30" />
          <p class="text-sm">یک ایمیل را از فهرست انتخاب کنید</p>
        </div>
      </div>
    </div>

    <!-- Compose Modal -->
    <div v-if="composeOpen" class="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div class="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 class="text-base font-bold text-slate-900">ارسال ایمیل جدید</h3>
          <button @click="composeOpen = false" class="text-slate-400 hover:text-slate-700 text-sm font-bold">بستن</button>
        </div>
        <div class="space-y-3">
          <div class="space-y-1">
            <label class="text-xs font-bold text-slate-700">فرستنده</label>
            <DashSelect v-model="compose.from" dir="ltr" :options="mailboxes" />
          </div>
          <div class="space-y-1">
            <label class="text-xs font-bold text-slate-700">گیرنده</label>
            <input v-model="compose.to" type="email" dir="ltr" placeholder="client@example.com" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono" />
          </div>
          <div class="space-y-1">
            <label class="text-xs font-bold text-slate-700">موضوع</label>
            <input v-model="compose.subject" type="text" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm" />
          </div>
          <div class="space-y-1">
            <label class="text-xs font-bold text-slate-700">متن پیام</label>
            <textarea v-model="compose.body" rows="5" class="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm leading-relaxed" />
          </div>
        </div>
        <div class="flex items-center justify-between pt-2">
          <span class="text-xs font-bold text-emerald-700">{{ sendFeedback }}</span>
          <button
            @click="sendMail"
            :disabled="sending"
            class="px-5 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-sm font-bold transition-colors disabled:opacity-50"
          >
            {{ sending ? 'در حال ارسال...' : 'ارسال ایمیل' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import DashSelect from '~/components/dash/DashSelect.vue'

definePageMeta({ layout: 'dash' })

const showSettings = ref(false)
const savingConfig = ref(false)
const statusLoading = ref(false)
const statusMsg = ref('')
const loadingInbox = ref(false)
const inboxError = ref('')
const messages = ref<any[]>([])
const selectedMessage = ref<any>(null)
const mailStatus = ref<any>(null)

const config = reactive({
  jmapUrl: 'https://mail.chapenajm.com/jmap',
  webmailUrl: 'https://webmail.chapenajm.com',
  primaryEmail: 'info@chapenajm.com',
  password: '',
  hasPassword: false,
  mailboxes: ['info@chapenajm.com', 'sales@chapenajm.com', 'noreply@chapenajm.com', 'postmaster@chapenajm.com']
})

const activeMailbox = ref('info@chapenajm.com')
const mailboxes = computed(() => config.mailboxes)
const showWizard = computed(() => showSettings.value || (mailStatus.value && !mailStatus.value.complete))

const composeOpen = ref(false)
const sending = ref(false)
const sendFeedback = ref('')
const compose = reactive({
  from: 'info@chapenajm.com',
  to: '',
  subject: '',
  body: ''
})

function formatMailDate(iso?: string) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString('fa-IR', { dateStyle: 'short', timeStyle: 'short' })
  } catch {
    return iso
  }
}

async function refreshStatus() {
  statusLoading.value = true
  try {
    const res: any = await $fetch('/api/admin/mail/status')
    if (res?.ok) mailStatus.value = res
  } catch {}
  statusLoading.value = false
}

async function loadConfig() {
  try {
    const res: any = await $fetch('/api/admin/mail/config')
    if (res?.ok && res.config) {
      Object.assign(config, res.config)
      activeMailbox.value = res.config.primaryEmail || 'info@chapenajm.com'
    }
  } catch {}
}

async function saveConfig() {
  savingConfig.value = true
  statusMsg.value = ''
  try {
    const res: any = await $fetch('/api/admin/mail/config', {
      method: 'POST',
      body: {
        jmapUrl: config.jmapUrl,
        webmailUrl: config.webmailUrl,
        primaryEmail: config.primaryEmail,
        password: config.password || undefined
      }
    })
    if (res?.ok) {
      config.hasPassword = res.config?.hasPassword
      config.password = ''
      await refreshStatus()
      await loadInbox()
      statusMsg.value = mailStatus.value?.complete ? 'اتصال با موفقیت برقرار شد.' : 'ذخیره شد؛ مراحل باقی‌مانده را بررسی کنید.'
    }
  } catch {
    statusMsg.value = 'خطا در ذخیره تنظیمات.'
  } finally {
    savingConfig.value = false
  }
}

async function loadInbox() {
  loadingInbox.value = true
  inboxError.value = ''
  try {
    const res: any = await $fetch('/api/admin/mail/inbox', {
      query: { mailbox: activeMailbox.value }
    })
    if (res?.ok) {
      messages.value = res.messages || []
      if (messages.value.length > 0 && !selectedMessage.value) {
        selectedMessage.value = messages.value[0]
      }
    } else {
      messages.value = []
      inboxError.value = res?.error || 'دریافت ایمیل ناموفق بود.'
    }
  } catch {
    inboxError.value = 'خطا در ارتباط با سرور ایمیل.'
  } finally {
    loadingInbox.value = false
  }
}

function selectMailbox(mb: string) {
  activeMailbox.value = mb
  selectedMessage.value = null
  loadInbox()
}

function openCompose(to = '', subject = '') {
  compose.from = activeMailbox.value
  compose.to = to
  compose.subject = subject
  compose.body = ''
  sendFeedback.value = ''
  composeOpen.value = true
}

async function sendMail() {
  if (!compose.to || !compose.subject) return
  sending.value = true
  sendFeedback.value = ''
  try {
    const res: any = await $fetch('/api/admin/mail/send', {
      method: 'POST',
      body: compose
    })
    if (res?.ok) {
      sendFeedback.value = 'ایمیل ارسال شد.'
      setTimeout(() => { composeOpen.value = false }, 800)
    } else {
      sendFeedback.value = res?.error || 'ارسال ناموفق بود.'
    }
  } catch {
    sendFeedback.value = 'خطا در ارسال ایمیل.'
  } finally {
    sending.value = false
  }
}

function onKeyDownEsc(e: KeyboardEvent) {
  if (e.key === 'Escape' && composeOpen.value) {
    composeOpen.value = false
  }
}

onMounted(async () => {
  window.addEventListener('keydown', onKeyDownEsc)
  await loadConfig()
  await Promise.all([refreshStatus(), loadInbox()])
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDownEsc)
})
</script>
