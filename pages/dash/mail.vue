<!-- pages/dash/mail.vue -->
<template>
  <div class="space-y-6 font-d4 text-slate-900">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">ایمیل سازمانی (@chapenajm.com)</h2>
        <p class="text-xs sm:text-sm text-slate-500 mt-1">
          مدیریت صندوق‌های ایمیل روی سرور Stalwart JMAP، ارسال پیام و دسترسی مستقیم به وب‌میل SnappyMail
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <a
          :href="mailConfig.webmailUrl || 'https://webmail.chapenajm.com'"
          target="_blank"
          rel="noopener"
          class="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition"
        >
          <AdminIcon name="link" class="w-3.5 h-3.5 text-emerald-700" />
          <span>باز کردن وب‌میل SnappyMail</span>
        </a>

        <button
          type="button"
          @click="showComposeModal = true"
          class="px-4 py-2 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
        >
          <AdminIcon name="mail" class="w-4 h-4" />
          <span>ارسال ایمیل جدید</span>
        </button>
      </div>
    </div>

    <!-- Mailbox Pills + Refresh -->
    <div class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-slate-200">
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="box in mailConfig.mailboxes"
          :key="box"
          type="button"
          @click="selectMailbox(box)"
          class="px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition cursor-pointer"
          :class="activeMailbox === box ? 'bg-najmgreen text-white shadow-xs' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'"
          dir="ltr"
        >
          {{ box }}
        </button>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="showSettings = !showSettings"
          class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
        >
          {{ showSettings ? 'بستن تنظیمات سرور' : 'تنظیمات اتصال و DNS' }}
        </button>
        <button
          type="button"
          @click="loadInbox"
          :disabled="loadingInbox"
          class="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition cursor-pointer disabled:opacity-50"
        >
          {{ loadingInbox ? 'دریافت...' : 'بروزرسانی صندوق' }}
        </button>
      </div>
    </div>

    <!-- Stalwart Server & DNS Settings Panel -->
    <div v-if="showSettings" class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div class="lg:col-span-6 p-5 rounded-2xl bg-white border border-slate-200 space-y-4 text-xs">
        <h3 class="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">اتصال به سرور ایمیل Stalwart (JMAP)</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="space-y-1">
            <label class="font-bold text-slate-700">JMAP API URL</label>
            <input v-model="mailConfig.jmapUrl" type="url" dir="ltr" class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs" />
          </div>
          <div class="space-y-1">
            <label class="font-bold text-slate-700">SnappyMail Webmail URL</label>
            <input v-model="mailConfig.webmailUrl" type="url" dir="ltr" class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs" />
          </div>
          <div class="space-y-1">
            <label class="font-bold text-slate-700">ایمیل پیش‌فرض</label>
            <input v-model="mailConfig.primaryEmail" type="email" dir="ltr" class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs" />
          </div>
          <div class="space-y-1">
            <label class="font-bold text-slate-700">گذرواژه صندوق (App / Mailbox Password)</label>
            <input v-model="mailConfig.password" type="password" dir="ltr" :placeholder="hasSavedPassword ? '•••••••• (ذخیره‌شده)' : 'گذرواژه را وارد کنید'" class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs" />
          </div>
        </div>
        <button
          type="button"
          @click="saveConfig"
          :disabled="savingConfig"
          class="px-4 py-2 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white font-bold text-xs transition cursor-pointer disabled:opacity-50"
        >
          {{ savingConfig ? 'در حال ذخیره...' : 'ذخیره و تست اتصال' }}
        </button>
      </div>

      <!-- IMAP / SMTP / DNS Reference -->
      <div class="lg:col-span-6 p-5 rounded-2xl bg-white border border-slate-200 space-y-3 text-xs">
        <h3 class="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">مشخصات اتصال Outlook / موبایل و رکوردهای DNS</h3>
        <div class="grid grid-cols-2 gap-2.5 font-mono text-[11px]" dir="ltr">
          <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <div class="text-slate-400">IMAP (SSL/TLS)</div>
            <div class="font-bold text-slate-900">mail.chapenajm.com : 993</div>
          </div>
          <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <div class="text-slate-400">SMTP (SMTPS / STARTTLS)</div>
            <div class="font-bold text-slate-900">mail.chapenajm.com : 465 / 587</div>
          </div>
        </div>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-[11px] font-mono text-slate-700" dir="ltr">
          <div>A: mail.chapenajm.com → 188.212.98.234 (DNS-only)</div>
          <div>MX: chapenajm.com → mail.chapenajm.com (Priority 10)</div>
          <div>TXT (SPF): v=spf1 mx a:mail.chapenajm.com ~all</div>
          <div>TXT (DMARC): _dmarc → v=DMARC1; p=quarantine; rua=mailto:postmaster@chapenajm.com</div>
        </div>
      </div>
    </div>

    <!-- Inbox & Preview Workspace -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <!-- Message List -->
      <div class="lg:col-span-5 rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div class="px-4 py-3 border-b border-slate-100 flex items-center justify-between text-xs font-bold text-slate-700">
          <span>صندوق ورودی ({{ activeMailbox }})</span>
          <span class="font-mono text-slate-400">{{ messages.length }}</span>
        </div>

        <div v-if="inboxError" class="p-6 text-center space-y-2 text-xs text-slate-500">
          <p class="font-bold text-amber-700">{{ inboxError }}</p>
          <p>پس از راه‌اندازی Stalwart Mail Server روی سرور و وارد کردن رمز در «تنظیمات اتصال و DNS»، ایمیل‌ها به‌صورت زنده اینجا نمایش داده می‌شوند.</p>
        </div>

        <div v-else-if="messages.length === 0" class="p-8 text-center text-xs text-slate-400">
          پیامی در صندوق وجود ندارد.
        </div>

        <div v-else class="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
          <button
            v-for="msg in messages"
            :key="msg.id"
            type="button"
            @click="selectedMsg = msg"
            class="w-full p-4 text-right hover:bg-slate-50 transition flex flex-col gap-1 cursor-pointer"
            :class="selectedMsg?.id === msg.id ? 'bg-emerald-50/60' : ''"
          >
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="font-bold text-slate-900 truncate" :class="msg.unread ? 'text-najmgreen' : ''">{{ msg.from }}</span>
              <span class="text-[10px] font-mono text-slate-400 shrink-0">{{ formatDate(msg.receivedAt) }}</span>
            </div>
            <div class="text-xs font-semibold text-slate-800 truncate">{{ msg.subject }}</div>
            <div class="text-[11px] text-slate-500 line-clamp-1">{{ msg.preview }}</div>
          </button>
        </div>
      </div>

      <!-- Message Reader -->
      <div class="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 min-h-[360px] flex flex-col">
        <template v-if="selectedMsg">
          <div class="border-b border-slate-100 pb-4 space-y-2">
            <h3 class="text-base font-bold text-slate-900">{{ selectedMsg.subject }}</h3>
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>از: <strong class="text-slate-800">{{ selectedMsg.from }}</strong> <span class="font-mono" dir="ltr">&lt;{{ selectedMsg.fromEmail }}&gt;</span></span>
              <span class="font-mono text-[11px]">{{ formatDate(selectedMsg.receivedAt) }}</span>
            </div>
          </div>
          <div class="py-5 text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line flex-1">
            {{ selectedMsg.preview }}
          </div>
          <div class="pt-3 border-t border-slate-100 flex items-center gap-2">
            <button
              type="button"
              @click="replyTo(selectedMsg)"
              class="px-4 py-2 rounded-xl bg-najmgreen text-white text-xs font-bold hover:bg-emerald-800 transition cursor-pointer"
            >
              پاسخ به این ایمیل
            </button>
          </div>
        </template>
        <div v-else class="flex-1 flex flex-col items-center justify-center text-center text-xs text-slate-400 space-y-2">
          <AdminIcon name="mail" class="w-8 h-8 text-slate-300" />
          <span>یک ایمیل را از فهرست سمت راست انتخاب کنید</span>
        </div>
      </div>
    </div>

    <!-- Compose Modal -->
    <div v-if="showComposeModal" class="fixed inset-0 bg-slate-900/45 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div class="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl text-xs">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 class="text-sm font-bold text-slate-900">ارسال ایمیل از {{ activeMailbox }}</h3>
          <button type="button" @click="showComposeModal = false" class="text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
        </div>
        <div class="space-y-3">
          <input v-model="compose.to" type="email" dir="ltr" placeholder="گیرنده (مثال: client@example.com)" class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono" />
          <input v-model="compose.subject" type="text" placeholder="موضوع ایمیل" class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200" />
          <textarea v-model="compose.body" rows="6" placeholder="متن پیام..." class="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 leading-relaxed"></textarea>
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" @click="showComposeModal = false" class="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer">انصراف</button>
          <button type="button" @click="sendEmail" :disabled="sendingEmail" class="px-5 py-2 rounded-xl bg-najmgreen text-white font-bold cursor-pointer disabled:opacity-50">
            {{ sendingEmail ? 'در حال ارسال...' : 'ارسال ایمیل' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'

definePageMeta({
  layout: 'dash'
})

const mailConfig = ref({
  jmapUrl: 'https://mail.chapenajm.com/jmap',
  webmailUrl: 'https://webmail.chapenajm.com',
  imapHost: 'mail.chapenajm.com',
  smtpHost: 'mail.chapenajm.com',
  primaryEmail: 'info@chapenajm.com',
  password: '',
  mailboxes: ['info@chapenajm.com', 'sales@chapenajm.com', 'noreply@chapenajm.com', 'postmaster@chapenajm.com']
})

const hasSavedPassword = ref(false)
const activeMailbox = ref('info@chapenajm.com')
const showSettings = ref(false)
const showComposeModal = ref(false)
const loadingInbox = ref(false)
const savingConfig = ref(false)
const sendingEmail = ref(false)
const inboxError = ref('')
const messages = ref<any[]>([])
const selectedMsg = ref<any>(null)
const compose = ref({ to: '', subject: '', body: '' })

onMounted(async () => {
  try {
    const res: any = await $fetch('/api/admin/mail/config')
    if (res?.ok && res.config) {
      mailConfig.value = { ...mailConfig.value, ...res.config }
      hasSavedPassword.value = Boolean(res.config.hasPassword)
      activeMailbox.value = res.config.primaryEmail || 'info@chapenajm.com'
    }
  } catch {}
  await loadInbox()
})

function selectMailbox(box: string) {
  activeMailbox.value = box
  loadInbox()
}

async function loadInbox() {
  loadingInbox.value = true
  inboxError.value = ''
  try {
    const res: any = await $fetch(`/api/admin/mail/inbox?mailbox=${encodeURIComponent(activeMailbox.value)}`)
    if (res?.ok) {
      messages.value = res.messages || []
    } else {
      messages.value = []
      inboxError.value = res?.error || 'عدم اتصال به صندوق ایمیل'
    }
  } catch {
    inboxError.value = 'خطا در دریافت اطلاعات صندوق ایمیل'
  } finally {
    loadingInbox.value = false
  }
}

async function saveConfig() {
  savingConfig.value = true
  try {
    const res: any = await $fetch('/api/admin/mail/config', {
      method: 'POST',
      body: mailConfig.value
    })
    if (res?.ok) {
      hasSavedPassword.value = Boolean(res.config?.hasPassword)
      window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'تنظیمات سرور ایمیل ذخیره شد.' } }))
      await loadInbox()
    }
  } catch {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: 'خطا در ذخیره تنظیمات ایمیل.' } }))
  } finally {
    savingConfig.value = false
  }
}

function replyTo(msg: any) {
  compose.value = {
    to: msg.fromEmail || '',
    subject: msg.subject?.startsWith('Re:') ? msg.subject : `Re: ${msg.subject || ''}`,
    body: ''
  }
  showComposeModal.value = true
}

async function sendEmail() {
  sendingEmail.value = true
  try {
    const res: any = await $fetch('/api/admin/mail/send', {
      method: 'POST',
      body: { ...compose.value, from: activeMailbox.value }
    })
    if (res?.ok) {
      showComposeModal.value = false
      compose.value = { to: '', subject: '', body: '' }
      window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'ایمیل با موفقیت ارسال شد.' } }))
    } else {
      window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: res?.error || 'ارسال ایمیل ناموفق بود.' } }))
    }
  } catch {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: 'خطا در ارسال ایمیل.' } }))
  } finally {
    sendingEmail.value = false
  }
}

function formatDate(iso?: string) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('fa-IR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return iso
  }
}
</script>
