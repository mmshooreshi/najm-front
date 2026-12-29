<!-- components/dash/bot/BotChatsManager.vue -->
<template>
  <div class="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
      <div>
        <div class="flex items-center gap-2">
          <h3 class="text-base sm:text-lg font-bold text-slate-900">کاربران، گروه‌ها و کنترل دسترسی ربات</h3>
          <span
            v-if="stats.pendingCount > 0"
            class="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold animate-pulse"
          >
            {{ toFa(stats.pendingCount) }} در انتظار تأیید
          </span>
        </div>
        <p class="text-xs text-slate-500 mt-1">
          هر کاربر یا گروهی که به ربات پیام بدهد اینجا به‌صورت خودکار ثبت می‌شود و تا قبل از تأیید شما هیچ دسترسی به آمار یا اطلاعات ندارد.
        </p>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button
          type="button"
          @click="showActivity = !showActivity"
          class="px-3.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer"
          :class="showActivity ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'"
        >
          {{ showActivity ? 'نمایش کاربران' : `لاگ پیام‌ها (${toFa(events.length)})` }}
        </button>
        <button
          type="button"
          @click="loadChats"
          :disabled="loading"
          class="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition cursor-pointer disabled:opacity-50"
        >
          {{ loading ? 'در حال دریافت...' : '↻ بروزرسانی' }}
        </button>
      </div>
    </div>

    <!-- Compact Stats Bar -->
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
      <div class="p-3 rounded-2xl bg-slate-50 border border-slate-100">
        <div class="text-[11px] text-slate-500">کل چت‌ها</div>
        <div class="text-lg font-bold text-slate-900 mt-0.5">{{ toFa(stats.totalChats) }}</div>
      </div>
      <div class="p-3 rounded-2xl border" :class="stats.pendingCount > 0 ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-100'">
        <div class="text-[11px]" :class="stats.pendingCount > 0 ? 'text-amber-800 font-bold' : 'text-slate-500'">در انتظار تأیید</div>
        <div class="text-lg font-bold mt-0.5" :class="stats.pendingCount > 0 ? 'text-amber-900' : 'text-slate-900'">{{ toFa(stats.pendingCount) }}</div>
      </div>
      <div class="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-100">
        <div class="text-[11px] text-emerald-700">تأیید‌شده / مجاز</div>
        <div class="text-lg font-bold text-emerald-900 mt-0.5">{{ toFa(stats.approvedCount) }}</div>
      </div>
      <div class="p-3 rounded-2xl bg-sky-50/70 border border-sky-100">
        <div class="text-[11px] text-sky-700">متصل به ایمیل ادمین</div>
        <div class="text-lg font-bold text-sky-900 mt-0.5">{{ toFa(stats.linkedAdminsCount) }}</div>
      </div>
      <div class="p-3 rounded-2xl bg-slate-50 border border-slate-100">
        <div class="text-[11px] text-slate-500">پیام‌های امروز</div>
        <div class="text-lg font-bold text-slate-900 mt-0.5">{{ toFa(stats.todayMessages) }}</div>
      </div>
      <div class="p-3 rounded-2xl bg-slate-50 border border-slate-100">
        <div class="text-[11px] text-slate-500">کل پیام‌ها</div>
        <div class="text-lg font-bold text-slate-900 mt-0.5">{{ toFa(stats.totalMessages) }}</div>
      </div>
    </div>

    <!-- Activity Log View -->
    <template v-if="showActivity">
      <div v-if="events.length === 0" class="py-10 text-center text-xs text-slate-400">
        هنوز تعاملی با ربات ثبت نشده است.
      </div>
      <div v-else class="space-y-1.5 max-h-96 overflow-y-auto pl-1">
        <div
          v-for="(ev, idx) in events"
          :key="idx"
          class="p-2.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2"
          :class="ev.allowed ? 'bg-slate-50 border-slate-100' : 'bg-amber-50/60 border-amber-200/70'"
        >
          <div class="flex flex-wrap items-center gap-2 min-w-0">
            <span
              class="px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0"
              :class="ev.allowed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-200 text-amber-900'"
            >
              {{ ev.allowed ? 'مجاز' : 'مسدود/در انتظار' }}
            </span>
            <span class="font-bold text-slate-900">{{ ev.displayName }}</span>
            <span v-if="ev.username" class="font-mono text-[10px] text-slate-500" dir="ltr">@{{ ev.username }}</span>
            <span class="text-slate-600 truncate max-w-[260px]">«{{ ev.text }}»</span>
          </div>
          <div class="flex items-center gap-2 text-[10px] text-slate-400 shrink-0">
            <span>{{ ev.platform === 'bale' ? 'بله' : 'تلگرام' }}</span>
            <span>{{ formatDateFa(ev.ts) }}</span>
          </div>
        </div>
      </div>
    </template>

    <!-- Users & Chats View -->
    <template v-else>
      <!-- Filters + Search -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            v-for="f in filterOptions"
            :key="f.value"
            type="button"
            @click="activeFilter = f.value"
            class="px-3 py-1.5 rounded-xl font-bold transition cursor-pointer"
            :class="activeFilter === f.value ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
          >
            {{ f.label }}
            <span v-if="f.count !== undefined" class="opacity-75 mr-1">({{ toFa(f.count) }})</span>
          </button>
        </div>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="جستجو نام، یوزرنیم، Chat ID یا ایمیل..."
          class="h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs w-full md:w-72 focus:border-najmgreen focus:outline-none"
        />
      </div>

      <!-- Loading / Empty -->
      <div v-if="loading && chats.length === 0" class="py-10 text-center text-xs text-slate-400">
        در حال بارگذاری لیست کاربران ربات...
      </div>
      <div v-else-if="filteredChats.length === 0" class="py-10 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 space-y-2">
        <div class="text-sm font-bold text-slate-700">هنوز کاربری در این فیلتر یافت نشد</div>
        <p class="text-xs text-slate-500">
          کافی است کاربر در تلگرام یا بله دکمهٔ «Start» ربات را بزند تا بلافاصله اینجا ظاهر شود.
        </p>
      </div>

      <!-- Chat Cards -->
      <div v-else class="space-y-3">
        <div
          v-for="chat in filteredChats"
          :key="chat.key"
          class="rounded-2xl border p-4 space-y-3 transition"
          :class="cardClass(chat)"
        >
          <!-- Row 1: Identity + Status + Main Actions -->
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div class="flex items-start gap-3 min-w-0">
              <div
                class="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0"
                :class="chat.access === 'approved' ? 'bg-emerald-100 text-emerald-800' : chat.access === 'blocked' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'"
              >
                {{ (chat.title || '?').slice(0, 1) }}
              </div>
              <div class="min-w-0 space-y-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="font-bold text-sm text-slate-900">{{ chat.title }}</span>
                  <span
                    class="px-2 py-0.5 rounded-md text-[10px] font-bold"
                    :class="chat.platform === 'bale' ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'"
                  >
                    {{ chat.platform === 'bale' ? 'بله' : 'تلگرام' }}
                  </span>
                  <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                    {{ typeLabel(chat.type) }}
                  </span>
                  <span
                    class="px-2 py-0.5 rounded-md text-[10px] font-bold"
                    :class="statusBadgeClass(chat.access)"
                  >
                    {{ statusLabel(chat.access) }}
                  </span>
                  <span v-if="chat.isPrimary" class="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                    مالک اصلی
                  </span>
                </div>
                <div class="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <span v-if="chat.username" class="font-mono" dir="ltr">@{{ chat.username }}</span>
                  <button
                    type="button"
                    @click="copyId(chat.chatId)"
                    class="font-mono px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                    dir="ltr"
                    title="کپی شناسه"
                  >
                    {{ chat.chatId }}
                  </button>
                  <span v-if="chat.linkedAdminEmail" class="text-sky-700 font-bold" dir="ltr">
                    🔗 {{ chat.linkedAdminEmail }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                v-if="chat.access !== 'approved'"
                type="button"
                :disabled="savingKey === chat.key"
                @click="updateChat(chat, { access: 'approved', notifyUser: true })"
                class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                ✓ تأیید و مجاز کردن
              </button>
              <button
                v-if="chat.access !== 'blocked' && !chat.isPrimary"
                type="button"
                :disabled="savingKey === chat.key"
                @click="updateChat(chat, { access: 'blocked' })"
                class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                مسدود کردن
              </button>
              <button
                v-if="chat.access !== 'pending' && !chat.isPrimary"
                type="button"
                :disabled="savingKey === chat.key"
                @click="updateChat(chat, { access: 'pending' })"
                class="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                در انتظار
              </button>
              <button
                type="button"
                :disabled="sendingKey === chat.key"
                @click="sendPingToChat(chat)"
                class="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {{ sendingKey === chat.key ? 'ارسال...' : 'پیام تست' }}
              </button>
              <button
                v-if="!chat.isPrimary"
                type="button"
                @click="deleteChat(chat)"
                class="w-8 h-8 rounded-xl hover:bg-rose-100 text-slate-400 hover:text-rose-700 flex items-center justify-center cursor-pointer"
                title="حذف از لیست"
              >
                ✕
              </button>
            </div>
          </div>

          <!-- Row 2: Message Stats + Last Message -->
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 bg-white/70 rounded-xl px-3 py-2 border border-slate-100">
            <span>کل پیام‌ها: <strong class="text-slate-900">{{ toFa(chat.messageCount || 0) }}</strong></span>
            <span>امروز: <strong class="text-slate-900">{{ toFa(chat.todayCount || 0) }}</strong></span>
            <span>دستورات: <strong class="text-slate-900">{{ toFa(chat.commandCount || 0) }}</strong></span>
            <span>کلیک دکمه: <strong class="text-slate-900">{{ toFa(chat.callbackCount || 0) }}</strong></span>
            <span v-if="chat.lastSeenAt">آخرین فعالیت: <strong class="text-slate-800">{{ formatDateFa(chat.lastSeenAt) }}</strong></span>
            <span v-if="chat.lastText" class="text-slate-500 truncate max-w-[260px]">آخرین پیام: «{{ chat.lastText }}»</span>
          </div>

          <!-- Row 3: Admin Email Link + Permissions -->
          <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-1">
            <!-- Admin Link -->
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class="font-bold text-slate-700 whitespace-nowrap">اتصال به ادمین / ایمیل:</span>
              <select
                :value="chat.linkedAdminId || ''"
                :disabled="savingKey === chat.key"
                @change="onAdminLinkChange(chat, ($event.target as HTMLSelectElement).value)"
                class="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs focus:border-najmgreen focus:outline-none min-w-[220px]"
              >
                <option value="">— بدون اتصال به ادمین —</option>
                <option v-for="admin in admins" :key="admin.id" :value="admin.id">
                  {{ admin.name }} ({{ admin.email }})
                </option>
              </select>
            </div>

            <!-- Granular Permission Toggles -->
            <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
              <button
                v-for="p in permDefs"
                :key="p.key"
                type="button"
                :disabled="savingKey === chat.key"
                @click="togglePerm(chat, p.key)"
                class="px-2.5 py-1 rounded-lg border font-bold transition cursor-pointer disabled:opacity-50"
                :class="chat.permissions?.[p.key] ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'"
              >
                {{ chat.permissions?.[p.key] ? '✓' : '○' }} {{ p.label }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

const emit = defineEmits<{
  (e: 'changed'): void
  (e: 'webhooksLoaded', webhooks: any): void
  (e: 'toast', message: string, isError?: boolean): void
}>()

const loading = ref(false)
const savingKey = ref('')
const sendingKey = ref('')
const showActivity = ref(false)
const activeFilter = ref<'all' | 'pending' | 'approved' | 'blocked' | 'groups'>('all')
const searchQuery = ref('')

const chats = ref<any[]>([])
const events = ref<any[]>([])
const admins = ref<any[]>([])
const stats = ref({
  totalChats: 0,
  pendingCount: 0,
  approvedCount: 0,
  blockedCount: 0,
  totalMessages: 0,
  todayMessages: 0,
  linkedAdminsCount: 0
})

const permDefs = [
  { key: 'stats', label: 'آمار سایت' },
  { key: 'leads', label: 'مشاهده استعلام‌ها' },
  { key: 'leadActions', label: 'تغییر وضعیت استعلام' },
  { key: 'users', label: 'بازدیدکنندگان' },
  { key: 'mail', label: 'صندوق ایمیل' },
  { key: 'notify', label: 'دریافت اعلان خودکار' }
] as const

const filterOptions = computed(() => [
  { value: 'all', label: 'همه', count: stats.value.totalChats },
  { value: 'pending', label: 'در انتظار تأیید', count: stats.value.pendingCount },
  { value: 'approved', label: 'مجاز', count: stats.value.approvedCount },
  { value: 'blocked', label: 'مسدود', count: stats.value.blockedCount },
  { value: 'groups', label: 'گروه‌ها و کانال‌ها', count: chats.value.filter((c) => c.type !== 'private').length }
])

const filteredChats = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return chats.value.filter((c) => {
    if (activeFilter.value === 'pending' && c.access !== 'pending') return false
    if (activeFilter.value === 'approved' && c.access !== 'approved') return false
    if (activeFilter.value === 'blocked' && c.access !== 'blocked') return false
    if (activeFilter.value === 'groups' && c.type === 'private') return false
    if (!q) return true
    return [c.title, c.username, c.chatId, c.linkedAdminEmail, c.linkedAdminName]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q))
  })
})

function toFa(val: number | string) {
  return String(val ?? '').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function formatDateFa(iso?: string) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('fa-IR', {
      timeZone: 'Asia/Tehran',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return iso
  }
}

function typeLabel(type: string) {
  if (type === 'group') return 'گروه'
  if (type === 'supergroup') return 'سوپرگروه'
  if (type === 'channel') return 'کانال'
  return 'خصوصی'
}

function statusLabel(access: string) {
  if (access === 'approved') return 'مجاز'
  if (access === 'blocked') return 'مسدود'
  return 'در انتظار تأیید'
}

function statusBadgeClass(access: string) {
  if (access === 'approved') return 'bg-emerald-100 text-emerald-800'
  if (access === 'blocked') return 'bg-rose-100 text-rose-800'
  return 'bg-amber-100 text-amber-900'
}

function cardClass(chat: any) {
  if (chat.access === 'pending') return 'bg-amber-50/40 border-amber-200'
  if (chat.access === 'blocked') return 'bg-rose-50/30 border-rose-200 opacity-80'
  return 'bg-slate-50/50 border-slate-200'
}

async function copyId(id: string) {
  try {
    await navigator.clipboard.writeText(String(id))
    emit('toast', `شناسه ${id} کپی شد`)
  } catch {}
}

async function loadChats() {
  loading.value = true
  try {
    const res: any = await $fetch('/api/admin/bot/chats')
    if (res?.ok) {
      chats.value = res.chats || []
      events.value = res.events || []
      admins.value = res.admins || []
      stats.value = res.stats || stats.value
      if (res.webhooks) emit('webhooksLoaded', res.webhooks)
    }
  } catch (err: any) {
    emit('toast', err?.data?.statusMessage || 'خطا در دریافت لیست کاربران ربات', true)
  } finally {
    loading.value = false
  }
}

async function updateChat(chat: any, payload: any) {
  savingKey.value = chat.key
  try {
    const res: any = await $fetch(`/api/admin/bot/chats/${encodeURIComponent(chat.chatId)}`, {
      method: 'PATCH',
      body: { platform: chat.platform, ...payload }
    })
    if (res?.ok) {
      emit('toast', 'تغییرات دسترسی با موفقیت ذخیره شد')
      await loadChats()
      emit('changed')
    }
  } catch (err: any) {
    emit('toast', err?.data?.statusMessage || 'خطا در ذخیره تغییرات دسترسی', true)
  } finally {
    savingKey.value = ''
  }
}

function togglePerm(chat: any, permKey: string) {
  const next = { ...(chat.permissions || {}), [permKey]: !chat.permissions?.[permKey] }
  updateChat(chat, { permissions: next })
}

function onAdminLinkChange(chat: any, adminId: string) {
  updateChat(chat, { linkedAdminId: adminId, notifyUser: Boolean(adminId) })
}

async function sendPingToChat(chat: any) {
  sendingKey.value = chat.key
  try {
    const res: any = await $fetch('/api/admin/bot/send', {
      method: 'POST',
      body: {
        channel: chat.platform,
        target: chat.chatId,
        text: '✅ پیام آزمایشی از داشبورد مدیریت مجتمع چاپ و بسته‌بندی نجم.'
      }
    })
    if (res?.ok) {
      emit('toast', `پیام تست به ${chat.title} ارسال شد`)
    } else {
      emit('toast', res?.error || 'ارسال ناموفق بود', true)
    }
  } catch (err: any) {
    emit('toast', err?.data?.error || 'خطا در ارسال پیام تست', true)
  } finally {
    sendingKey.value = ''
  }
}

async function deleteChat(chat: any) {
  try {
    await $fetch(`/api/admin/bot/chats/${encodeURIComponent(chat.chatId)}?platform=${chat.platform}`, {
      method: 'DELETE'
    })
    emit('toast', `${chat.title} از لیست حذف شد`)
    await loadChats()
    emit('changed')
  } catch {
    emit('toast', 'خطا در حذف چت', true)
  }
}

defineExpose({ loadChats })

onMounted(() => {
  loadChats()
})
</script>
