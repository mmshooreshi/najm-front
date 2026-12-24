<!-- pages/dash/messaging.vue -->
<template>
  <div class="space-y-5 font-d4 text-slate-900">
    <!-- Header + Mode Switcher -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-xl font-bold text-slate-900">مرکز ربات‌های بله، تلگرام و پیام‌رسان</h2>
        <p class="text-xs text-slate-500 mt-0.5">شناسایی خودکار چت‌ها با getUpdates، مدیریت چند گیرنده و کنترل دقیق رویدادهای ارسالی</p>
      </div>

      <div class="flex items-center gap-2">
        <div class="flex items-center p-1 rounded-xl bg-white border border-slate-200 text-xs">
          <button
            type="button"
            @click="activeSection = 'bots'"
            class="px-3 py-1.5 rounded-lg font-bold transition cursor-pointer"
            :class="activeSection === 'bots' ? 'bg-najmgreen text-white' : 'text-slate-600 hover:text-slate-900'"
          >
            تنظیم ربات و رویدادها
          </button>
          <button
            type="button"
            @click="activeSection = 'whatsapp'"
            class="px-3 py-1.5 rounded-lg font-bold transition cursor-pointer"
            :class="activeSection === 'whatsapp' ? 'bg-najmgreen text-white' : 'text-slate-600 hover:text-slate-900'"
          >
            ارسال سریع به مشتری
          </button>
        </div>

        <button
          v-if="activeSection === 'bots'"
          type="button"
          @click="saveBotSettings"
          :disabled="isSavingBot"
          class="px-4 py-2 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
        >
          {{ isSavingBot ? 'ذخیره...' : 'ذخیره تغییرات' }}
        </button>
      </div>
    </div>

    <!-- SECTION 1: BOT SETUP STUDIO -->
    <template v-if="activeSection === 'bots'">
      <!-- Platform Connection & Auto-Discovery -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        <!-- Bale Card -->
        <div class="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <div class="flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full" :class="botConfig.bale.enabled ? 'bg-emerald-500' : 'bg-slate-300'" />
              <h3 class="text-sm font-bold text-slate-900">ربات بله (Bale)</h3>
              <span v-if="discovered.bale.botInfo?.username" class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-mono text-[11px]" dir="ltr">
                @{{ discovered.bale.botInfo.username }}
              </span>
            </div>
            <label class="inline-flex items-center gap-1.5 cursor-pointer font-bold text-slate-700">
              <input v-model="botConfig.bale.enabled" type="checkbox" class="accent-emerald-600 w-4 h-4" />
              <span>فعال</span>
            </label>
          </div>

          <div class="space-y-2">
            <label class="font-bold text-slate-700">Bot Token</label>
            <div class="flex gap-2">
              <input
                v-model="botConfig.bale.botToken"
                type="text"
                dir="ltr"
                placeholder="توکن ربات بله را وارد کنید..."
                class="flex-1 h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs"
              />
              <button
                type="button"
                @click="runDiscover('bale')"
                :disabled="discovered.bale.loading || !botConfig.bale.botToken"
                class="px-3 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] whitespace-nowrap cursor-pointer disabled:opacity-40"
              >
                {{ discovered.bale.loading ? 'در حال بررسی...' : 'getUpdates و یافتن چت' }}
              </button>
            </div>
          </div>

          <!-- Discovered Chats for Bale -->
          <div v-if="discovered.bale.error" class="p-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-[11px]">
            {{ discovered.bale.error }}
          </div>
          <div v-if="discovered.bale.chats.length > 0" class="space-y-1.5">
            <div class="text-[11px] font-bold text-slate-500">چت‌های یافت‌شده (کلیک برای افزودن به گیرنده‌ها):</div>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="chat in discovered.bale.chats"
                :key="chat.chatId"
                type="button"
                @click="addTargetFromDiscovery('bale', chat)"
                class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                <span>+ {{ chat.title }}</span>
                <span class="font-mono text-[10px] opacity-70" dir="ltr">({{ chat.chatId }})</span>
              </button>
            </div>
          </div>
          <div v-else-if="discovered.bale.webhookWarning" class="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
            {{ discovered.bale.webhookWarning }}
          </div>

          <div class="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              @click="registerWebhook('bale')"
              class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] cursor-pointer"
            >
              ثبت خودکار وب‌هوک
            </button>
            <span class="text-[11px] text-slate-400 font-mono" dir="ltr">/api/bot/webhook</span>
          </div>
        </div>

        <!-- Telegram Card -->
        <div class="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <div class="flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full" :class="botConfig.telegram.enabled ? 'bg-sky-500' : 'bg-slate-300'" />
              <h3 class="text-sm font-bold text-slate-900">ربات تلگرام (Telegram)</h3>
              <span v-if="discovered.telegram.botInfo?.username" class="px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 font-mono text-[11px]" dir="ltr">
                @{{ discovered.telegram.botInfo.username }}
              </span>
            </div>
            <label class="inline-flex items-center gap-1.5 cursor-pointer font-bold text-slate-700">
              <input v-model="botConfig.telegram.enabled" type="checkbox" class="accent-sky-600 w-4 h-4" />
              <span>فعال</span>
            </label>
          </div>

          <div class="space-y-2">
            <label class="font-bold text-slate-700">Bot Token</label>
            <div class="flex gap-2">
              <input
                v-model="botConfig.telegram.botToken"
                type="text"
                dir="ltr"
                placeholder="123456:ABC..."
                class="flex-1 h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs"
              />
              <button
                type="button"
                @click="runDiscover('telegram')"
                :disabled="discovered.telegram.loading || !botConfig.telegram.botToken"
                class="px-3 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] whitespace-nowrap cursor-pointer disabled:opacity-40"
              >
                {{ discovered.telegram.loading ? 'در حال بررسی...' : 'getUpdates و یافتن چت' }}
              </button>
            </div>
          </div>

          <!-- Discovered Chats for Telegram -->
          <div v-if="discovered.telegram.error" class="p-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-[11px]">
            {{ discovered.telegram.error }}
          </div>
          <div v-if="discovered.telegram.chats.length > 0" class="space-y-1.5">
            <div class="text-[11px] font-bold text-slate-500">چت‌های یافت‌شده (کلیک برای افزودن به گیرنده‌ها):</div>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="chat in discovered.telegram.chats"
                :key="chat.chatId"
                type="button"
                @click="addTargetFromDiscovery('telegram', chat)"
                class="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                <span>+ {{ chat.title }}</span>
                <span class="font-mono text-[10px] opacity-70" dir="ltr">({{ chat.chatId }})</span>
              </button>
            </div>
          </div>
          <div v-else-if="discovered.telegram.webhookWarning" class="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
            {{ discovered.telegram.webhookWarning }}
          </div>

          <div class="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              @click="registerWebhook('telegram')"
              class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] cursor-pointer"
            >
              ثبت خودکار وب‌هوک
            </button>
            <span class="text-[11px] text-slate-400 font-mono" dir="ltr">/api/bot/webhook</span>
          </div>
        </div>
      </div>

      <!-- Multi-Target Recipients & Manual Add -->
      <div class="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 text-xs">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 class="text-sm font-bold text-slate-900">فهرست گیرنده‌ها (گروه‌ها، کانال‌ها و مدیران)</h3>
            <p class="text-[11px] text-slate-500">می‌توانید چند گروه یا شخص را هم‌زمان اضافه کنید تا اعلان‌ها برای همه ارسال شود</p>
          </div>
          <button
            type="button"
            @click="sendTestBotPing"
            :disabled="isTestingBot"
            class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
          >
            {{ isTestingBot ? 'ارسال تست...' : 'ارسال تست به همه گیرنده‌ها' }}
          </button>
        </div>

        <!-- Existing Targets List -->
        <div v-if="botConfig.targets.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          <div
            v-for="(t, idx) in botConfig.targets"
            :key="t.id"
            class="p-3 rounded-xl border flex items-center justify-between gap-2"
            :class="t.enabled ? 'bg-slate-50 border-slate-200' : 'bg-slate-50/40 border-slate-100 opacity-60'"
          >
            <div class="min-w-0 space-y-0.5">
              <div class="flex items-center gap-1.5">
                <span
                  class="px-1.5 py-0.5 rounded text-[10px] font-bold"
                  :class="t.platform === 'bale' ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'"
                >
                  {{ t.platform === 'bale' ? 'بله' : 'تلگرام' }}
                </span>
                <span class="font-bold text-slate-900 truncate">{{ t.label }}</span>
              </div>
              <div class="font-mono text-[11px] text-slate-500 truncate" dir="ltr">{{ t.chatId }}</div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <input v-model="t.enabled" type="checkbox" class="accent-emerald-600 cursor-pointer" title="فعال/غیرفعال" />
              <button
                type="button"
                @click="removeTarget(idx)"
                class="w-6 h-6 rounded-lg hover:bg-rose-100 text-slate-400 hover:text-rose-700 flex items-center justify-center cursor-pointer"
                title="حذف"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
        <div v-else class="text-[11px] text-slate-400 py-2">
          هنوز گیرنده‌ای اضافه نشده است — از دکمهٔ «getUpdates و یافتن چت» در بالا استفاده کنید یا دستی اضافه کنید.
        </div>

        <!-- Manual Quick Add Target -->
        <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <select v-model="newTarget.platform" class="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold">
            <option value="bale">بله</option>
            <option value="telegram">تلگرام</option>
          </select>
          <input v-model="newTarget.label" type="text" placeholder="عنوان (مثلاً: گروه فروش)" class="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex-1 min-w-[140px]" />
          <input v-model="newTarget.chatId" type="text" dir="ltr" placeholder="Chat ID (مثلاً -100123456)" class="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs flex-1 min-w-[160px]" />
          <button
            type="button"
            @click="addManualTarget"
            class="h-9 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs cursor-pointer"
          >
            + افزودن گیرنده
          </button>
        </div>
      </div>

      <!-- Granular Event Logging Matrix + WhatsApp Webhook + Recent Dispatch Logs -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
        <!-- Event Matrix -->
        <div class="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
          <h3 class="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2.5">تنظیم دقیق رویدادهای ارسالی به ربات</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label
              v-for="ev in eventDefinitions"
              :key="ev.key"
              class="p-3 rounded-xl border border-slate-200 hover:border-najmgreen/50 bg-slate-50/70 flex items-start gap-2.5 cursor-pointer"
            >
              <input v-model="botConfig.events[ev.key]" type="checkbox" class="mt-0.5 accent-emerald-600 w-4 h-4 shrink-0" />
              <div>
                <div class="font-bold text-slate-900">{{ ev.title }}</div>
                <div class="text-[11px] text-slate-500">{{ ev.desc }}</div>
              </div>
            </label>
          </div>
        </div>

        <!-- WhatsApp Webhook + Recent Logs -->
        <div class="lg:col-span-5 space-y-4">
          <div class="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="font-bold text-slate-900">وب‌هوک واتس‌اپ (اختیاری)</span>
              <label class="inline-flex items-center gap-1.5 cursor-pointer">
                <input v-model="botConfig.whatsapp.enabled" type="checkbox" class="accent-emerald-600" />
                <span class="text-[11px]">فعال</span>
              </label>
            </div>
            <input v-model="botConfig.whatsapp.webhookUrl" type="url" dir="ltr" placeholder="https://..." class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs" />
          </div>

          <div class="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="font-bold text-slate-900">آخرین لاگ ارسال ربات‌ها</span>
              <span class="text-[11px] font-mono text-slate-400">{{ botLogs.length }}</span>
            </div>
            <div v-if="botLogs.length === 0" class="text-[11px] text-slate-400 py-3 text-center">
              هنوز ارسالی ثبت نشده است.
            </div>
            <div v-else class="space-y-1.5 max-h-48 overflow-y-auto">
              <div
                v-for="(log, idx) in botLogs"
                :key="idx"
                class="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between text-[11px]"
              >
                <span class="truncate">
                  <strong :class="log.ok ? 'text-emerald-700' : 'text-rose-700'">{{ log.ok ? '✓' : '✕' }}</strong>
                  {{ log.targetLabel }} — {{ log.eventKey }}
                </span>
                <span class="font-mono text-[10px] text-slate-400 shrink-0">{{ log.detail }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- SECTION 2: QUICK CUSTOMER WHATSAPP SENDER -->
    <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div class="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
        <span class="text-xs font-bold text-slate-500">انتخاب متن آماده:</span>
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
              <span>{{ tpl.title }}</span>
              <span class="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-900/10">{{ tpl.tag }}</span>
            </div>
            <p class="text-[11px] opacity-80 line-clamp-2 leading-relaxed font-normal">{{ tpl.text }}</p>
          </button>
        </div>
      </div>

      <div class="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 space-y-4 text-xs">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="space-y-1">
            <label class="font-bold text-slate-700">نام مشتری:</label>
            <input v-model="customerName" type="text" class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200" />
          </div>
          <div class="space-y-1">
            <label class="font-bold text-slate-700">شماره موبایل:</label>
            <input v-model="customerPhone" type="text" dir="ltr" class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono" />
          </div>
        </div>
        <textarea v-model="messageBody" rows="6" class="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 leading-relaxed"></textarea>
        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="openWhatsApp"
            :disabled="!cleanPhone"
            class="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <span>ارسال در واتس‌اپ</span>
          </button>
          <button
            type="button"
            @click="copyMessage"
            class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
          >
            کپی
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'

definePageMeta({
  layout: 'dash'
})

const activeSection = ref<'bots' | 'whatsapp'>('bots')

const eventDefinitions = [
  { key: 'new_lead', title: 'ثبت استعلام و فرم جدید', desc: 'ارسال مشخصات مشتری با دکمه‌های شیشه‌ای پیگیری' },
  { key: 'status_change', title: 'تغییر وضعیت در CRM', desc: 'اطلاع‌رسانی وقتی هماهنگ‌کننده وضعیت سفارش را عوض می‌کند' },
  { key: 'sales_handoff', title: 'کلیک تماس یا واتساپ', desc: 'وقتی کاربر روی شماره تماس یا واتساپ کلیک می‌کند' },
  { key: 'dieline_download', title: 'دانلود قالب تیغ', desc: 'لاگ دانلود فایل‌های دی‌لاین از مرکز منابع' },
  { key: 'spec_configured', title: 'محاسبه‌گر ابعاد سه‌بعدی', desc: 'استفاده کاربر از محاسبه‌گر ابعاد جعبه' },
  { key: 'daily_digest', title: 'خلاصه روزانه آمار', desc: 'ارسال گزارش ترافیک ۲۴ ساعته (/stats)' },
  { key: 'ui_error', title: 'خطاهای فنی سایت', desc: 'گزارش فوری خطاهای غیرمنتظره' }
] as const

const botConfig = ref<any>({
  bale: { enabled: false, botToken: '', chatId: '' },
  telegram: { enabled: false, botToken: '', chatId: '' },
  whatsapp: { enabled: false, webhookUrl: '', defaultPhone: '09333204203' },
  targets: [],
  events: {
    new_lead: true,
    status_change: true,
    sales_handoff: false,
    dieline_download: false,
    spec_configured: false,
    daily_digest: false,
    ui_error: false
  }
})

const botLogs = ref<any[]>([])
const isSavingBot = ref(false)
const isTestingBot = ref(false)

const discovered = reactive<Record<'bale' | 'telegram', { loading: boolean; error: string; webhookWarning: string; botInfo: any; chats: any[] }>>({
  bale: { loading: false, error: '', webhookWarning: '', botInfo: null, chats: [] },
  telegram: { loading: false, error: '', webhookWarning: '', botInfo: null, chats: [] }
})

const newTarget = ref<{ platform: 'bale' | 'telegram'; label: string; chatId: string }>({
  platform: 'bale',
  label: '',
  chatId: ''
})

async function loadBotConfig() {
  try {
    const res: any = await $fetch('/api/admin/bot/config')
    if (res?.ok && res.config) {
      botConfig.value = res.config
    }
    if (Array.isArray(res?.logs)) {
      botLogs.value = res.logs
    }
  } catch {}
}

onMounted(loadBotConfig)

async function runDiscover(platform: 'bale' | 'telegram') {
  const state = discovered[platform]
  state.loading = true
  state.error = ''
  state.webhookWarning = ''
  try {
    const token = botConfig.value[platform].botToken
    const res: any = await $fetch('/api/admin/bot/discover', {
      method: 'POST',
      body: { platform, botToken: token }
    })
    if (res?.ok) {
      state.botInfo = res.botInfo
      state.chats = res.chats || []
      state.webhookWarning = res.webhookWarning || ''
      if (state.chats.length === 0 && !state.webhookWarning) {
        state.webhookWarning = 'چت تازه‌ای در getUpdates نبود؛ یک پیام به ربات یا گروه بفرستید و دوباره بزنید.'
      }
    } else {
      state.error = res?.error || 'بررسی توکن ناموفق بود.'
    }
  } catch {
    state.error = 'خطا در ارتباط با سرور پیام‌رسان.'
  } finally {
    state.loading = false
  }
}

function addTargetFromDiscovery(platform: 'bale' | 'telegram', chat: { chatId: string; title: string }) {
  const exists = botConfig.value.targets.some((t: any) => t.platform === platform && t.chatId === chat.chatId)
  if (exists) return
  botConfig.value.targets.push({
    id: `${platform}-${Date.now()}`,
    platform,
    label: chat.title,
    chatId: chat.chatId,
    enabled: true
  })
  botConfig.value[platform].enabled = true
  if (!botConfig.value[platform].chatId) {
    botConfig.value[platform].chatId = chat.chatId
  }
  window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: `«${chat.title}» به گیرنده‌ها اضافه شد. ذخیره تغییرات را بزنید.` } }))
}

function addManualTarget() {
  if (!newTarget.value.chatId.trim()) return
  botConfig.value.targets.push({
    id: `${newTarget.value.platform}-${Date.now()}`,
    platform: newTarget.value.platform,
    label: newTarget.value.label.trim() || newTarget.value.chatId.trim(),
    chatId: newTarget.value.chatId.trim(),
    enabled: true
  })
  newTarget.value.label = ''
  newTarget.value.chatId = ''
}

function removeTarget(idx: number) {
  botConfig.value.targets.splice(idx, 1)
}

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
    await saveBotSettings()
    await $fetch('/api/admin/bot/test', { method: 'POST' })
    await loadBotConfig()
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'تست ارسال انجام شد. وضعیت را در لاگ پایین ببینید.' } }))
  } catch {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: 'ارسال تست ناموفق بود.' } }))
  } finally {
    isTestingBot.value = false
  }
}

async function registerWebhook(platform: 'bale' | 'telegram') {
  await saveBotSettings()
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://chapenajm.com'
  const webhookUrl = `${origin}/api/bot/webhook`
  try {
    const res: any = await $fetch('/api/admin/bot/register-webhook', {
      method: 'POST',
      body: { platform, webhookUrl }
    })
    if (res?.ok) {
      window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: `وب‌هوک ${platform === 'bale' ? 'بله' : 'تلگرام'} ثبت شد.` } }))
    } else {
      window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: res?.error || 'ثبت وب‌هوک ناموفق بود.' } }))
    }
  } catch {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: 'خطا در ارتباط با سرور ربات.' } }))
  }
}

// WhatsApp quick sender
const customerName = ref('مهندس حسینی')
const customerPhone = ref('09123456789')
const selectedTemplateId = ref('quote')
const messageBody = ref('')
const templates = [
  {
    id: 'quote',
    title: 'ارسال پیش‌فاکتور چاپی',
    tag: 'فروش',
    text: 'سلام [نام] گرامی، وقت بخیر.\nپیش‌فاکتور استعلام قیمت سفارش جعبه/کارتن شما محاسبه و آماده گردید. لطفاً جهت هماهنگی با ما در ارتباط باشید.'
  },
  {
    id: 'mockup',
    title: 'آماده شدن ماکت و قالب',
    tag: 'طراحی',
    text: 'سلام [نام] عزیز.\nماکت ابعادی دقیق جعبه درخواستی شما آماده شد. جهت بررسی خطوط تا و برش با شما هماهنگ می‌شویم.'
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
const cleanPhone = computed(() => (customerPhone.value || '').trim().replace(/^0/, '98'))
function openWhatsApp() {
  if (!cleanPhone.value) return
  window.open(`https://wa.me/${cleanPhone.value}?text=${encodeURIComponent(messageBody.value)}`, '_blank')
}
function copyMessage() {
  navigator.clipboard?.writeText(messageBody.value)
  window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'متن کپی شد.' } }))
}
</script>
