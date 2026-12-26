<!-- pages/dash/settings.vue -->
<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-lg sm:text-xl font-bold text-slate-900 font-d4">تنظیمات تماس، آدرس و مشخصات سایت</h2>
        <p class="text-xs text-slate-500">تلفن‌های دفتر فروش، ایمیل، شبکه‌های اجتماعی و نشانی کارخانه متصل به دیتابیس</p>
      </div>

      <button
        type="button"
        @click="saveSettings"
        :disabled="saving"
        class="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all font-d4 cursor-pointer self-start disabled:opacity-50"
      >
        <AdminIcon name="save" class="w-3.5 h-3.5" />
        <span>{{ saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات' }}</span>
      </button>
    </div>

    <div
      v-if="statusMsg.text"
      class="px-4 py-3 rounded-xl border text-xs"
      :class="statusMsg.type === 'error'
        ? 'bg-rose-50 border-rose-200 text-rose-700'
        : 'bg-emerald-50 border-emerald-200 text-emerald-700'"
    >
      {{ statusMsg.text }}
    </div>

    <!-- Workspace -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <h3 class="text-sm font-bold text-slate-900 font-d4 border-b border-slate-200 pb-3">
          اطلاعات تماس و هویت سایت
        </h3>

        <div v-if="loading" class="p-6 text-center text-xs text-slate-500">
          در حال دریافت تنظیمات از سرور...
        </div>

        <div v-else class="space-y-3 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="font-bold text-slate-700">عنوان سایت:</label>
              <input
                v-model="settings.site_title"
                type="text"
                class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900"
              />
            </div>
            <div class="space-y-1">
              <label class="font-bold text-slate-700">تلفن تماس اصلی:</label>
              <input
                v-model="settings.phone_number"
                type="text"
                class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 font-mono"
                dir="ltr"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="font-bold text-slate-700">ایمیل رسمی:</label>
              <input
                v-model="settings.contact_email"
                type="email"
                class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 font-mono"
                dir="ltr"
              />
            </div>
            <div class="space-y-1">
              <label class="font-bold text-slate-700">شناسه اینستاگرام:</label>
              <input
                v-model="settings.instagram"
                type="text"
                class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 font-mono"
                dir="ltr"
              />
            </div>
          </div>

          <div class="space-y-1">
            <label class="font-bold text-slate-700">معرفی کوتاه مجموعه:</label>
            <textarea
              v-model="settings.site_description"
              rows="2"
              class="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 leading-relaxed"
            ></textarea>
          </div>

          <div class="space-y-1">
            <label class="font-bold text-slate-700">نشانی کارخانه:</label>
            <textarea
              v-model="settings.address"
              rows="3"
              class="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 leading-relaxed"
            ></textarea>
          </div>
        </div>
      </div>

      <!-- Right (5 Cols): Full Backup Shortcut & Export -->
      <div class="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <h3 class="text-sm font-bold text-slate-900 font-d4">
          پشتیبان‌گیری و بازیابی کامل
        </h3>
        <p class="text-xs text-slate-500 leading-relaxed">
          از این بخش می‌توانید خروجی کامل تمام صفحات، محصولات، مقالات و استعلام‌های مشتریان را دانلود کنید یا وارد مرکز مدیریت و زمان‌بندی بکاپ‌ها شوید.
        </p>

        <div class="space-y-2.5">
          <NuxtLink
            to="/dash/backups"
            class="w-full py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
          >
            <AdminIcon name="history" class="w-3.5 h-3.5" />
            <span>ورود به مرکز بکاپ، زمان‌بندی و بازیابی</span>
          </NuxtLink>

          <button
            type="button"
            @click="exportFullJson"
            class="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold border border-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <AdminIcon name="download" class="w-3.5 h-3.5" />
            <span>دانلود خروجی کامل دیتابیس (JSON)</span>
          </button>

          <button
            type="button"
            @click="exportLeadsCsv"
            class="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-emerald-700 text-xs font-semibold border border-emerald-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <AdminIcon name="download" class="w-3.5 h-3.5" />
            <span>دانلود اکسل فرم‌های استعلام (CSV)</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import { useDashboardState, useDashboardHydrated } from '~/composables/useDashboardCache'

definePageMeta({
  layout: 'dash'
})

const settingsHydrated = useDashboardHydrated('dash-settings')
const loading = ref(!settingsHydrated.value)
const saving = ref(false)
const recordId = useDashboardState<string>('dash-settings-record-id', () => '')
const statusMsg = reactive<{ type: 'success' | 'error'; text: string }>({ type: 'success', text: '' })

const settings = reactive({
  site_title: 'مجتمع چاپ و بسته‌بندی نجم',
  site_description: '',
  phone_number: '۰۲۱-۶۶۷۹۷۹۱۱ الی ۱۳',
  contact_email: 'contact@chapenajm.com',
  address: 'تهران، بزرگراه فتح، زیر پل شیر پاستوریزه، نبش کوچه تلفن‌خانه، پلاک ۱۶۶',
  instagram: '@chape_najm'
})

async function loadSettings() {
  if (!settingsHydrated.value) loading.value = true
  try {
    const res = await $fetch<any>('/api/admin/pb/collection?name=settings&per=1')
    const item = res?.items?.[0]
    if (item) {
      recordId.value = item.id
      settings.site_title = item.site_title || settings.site_title
      settings.site_description = item.site_description || ''
      settings.phone_number = item.phone_number || settings.phone_number
      settings.contact_email = item.contact_email || settings.contact_email
      settings.address = item.address || settings.address
      settings.instagram = item.social_links?.instagram || settings.instagram
    }
    settingsHydrated.value = true
  } catch (err: any) {
    statusMsg.type = 'error'
    statusMsg.text = err?.data?.statusMessage || 'خطا در دریافت تنظیمات از دیتابیس'
  } finally {
    loading.value = false
  }
}

async function saveSettings() {
  saving.value = true
  try {
    const payload = {
      site_title: settings.site_title,
      site_description: settings.site_description,
      phone_number: settings.phone_number,
      contact_email: settings.contact_email,
      address: settings.address,
      social_links: { instagram: settings.instagram }
    }
    if (recordId.value) {
      await $fetch(`/api/admin/pb/collection?name=settings&id=${encodeURIComponent(recordId.value)}`, {
        method: 'PATCH',
        body: payload
      })
    } else {
      const created = await $fetch<any>('/api/admin/pb/collection?name=settings', {
        method: 'POST',
        body: payload
      })
      if (created?.id) recordId.value = created.id
    }
    statusMsg.type = 'success'
    statusMsg.text = 'تنظیمات با موفقیت در دیتابیس ذخیره شد.'
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: statusMsg.text } }))
  } catch (err: any) {
    statusMsg.type = 'error'
    statusMsg.text = err?.data?.statusMessage || 'ذخیره‌ی تنظیمات ناموفق بود.'
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: statusMsg.text } }))
  } finally {
    saving.value = false
  }
}

function exportFullJson() {
  window.location.href = '/api/admin/backups/inspect?mode=export&format=json'
}

function exportLeadsCsv() {
  window.location.href = '/api/admin/backups/inspect?mode=export&format=leads-csv'
}

onMounted(() => {
  loadSettings()
})
</script>
