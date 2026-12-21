<!-- pages/dash/index.vue -->
<template>
  <div class="space-y-6">
    <!-- Top Summary Banner -->
    <div class="rounded-2xl bg-gradient-to-l from-emerald-950/60 via-zinc-900/90 to-zinc-900 p-5 sm:p-6 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="space-y-1">
        <h2 class="text-lg sm:text-xl font-bold text-white font-d4">
          پیشخوان مدیریت چاپ و بسته‌بندی نجم
        </h2>
        <p class="text-xs text-zinc-400">
          بررسی درخواست‌های جدید مشتریان، ثبت نمونه‌کارهای هاردباکس و کارتن، و ویرایش محتوای سایت
        </p>
      </div>

      <div class="flex items-center gap-2">
        <NuxtLink
          to="/dash/requests"
          class="px-4 py-2 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all font-d4 flex items-center gap-1.5"
        >
          <AdminIcon name="mail" class="w-4 h-4" />
          <span>استعلام‌های جدید ({{ pendingCount }})</span>
        </NuxtLink>
      </div>
    </div>

    <!-- 4 Real KPI Metric Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <DashStatCard
        title="استعلام‌های جدید"
        :value="requestsList.length"
        unit="درخواست"
        subtitle="فرم‌های ثبت شده در سایت"
        icon="mail"
        variant="emerald"
      />
      <DashStatCard
        title="نمونه‌کارها و محصولات"
        :value="productsCount"
        unit="محصول"
        subtitle="هاردباکس، کارتن و لیبل"
        icon="crop"
        variant="amber"
      />
      <DashStatCard
        title="مقالات منتشر شده"
        :value="postsCount"
        unit="مقاله"
        subtitle="مطالب وبلاگ و اخبار"
        icon="file"
        variant="purple"
      />
      <DashStatCard
        title="فایل‌ها و تصاویر"
        :value="mediaCount"
        unit="فایل"
        subtitle="تصاویر محصولات و کاتالوگ"
        icon="photo"
        variant="cyan"
      />
    </div>

    <!-- System & SEO Observability Strip -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
      <NuxtLink to="/dash/backups" class="p-3.5 rounded-2xl bg-zinc-900/80 border border-white/10 hover:border-emerald-500/30 transition-colors flex items-center justify-between">
        <div>
          <div class="text-zinc-400">وضعیت دیتابیس</div>
          <div class="font-bold text-white mt-0.5">{{ systemStatus.dbOk ? 'متصل و پایدار' : 'در حال بررسی' }}</div>
        </div>
        <span class="w-2.5 h-2.5 rounded-full" :class="systemStatus.dbOk ? 'bg-emerald-400' : 'bg-amber-400'"></span>
      </NuxtLink>

      <NuxtLink to="/dash/backups" class="p-3.5 rounded-2xl bg-zinc-900/80 border border-white/10 hover:border-emerald-500/30 transition-colors flex items-center justify-between">
        <div>
          <div class="text-zinc-400">بکاپ کامل و زمان‌بندی</div>
          <div class="font-bold text-white mt-0.5">{{ formatFa(systemStatus.backupsCount) }} نسخه ({{ systemStatus.scheduleEnabled ? 'خودکار فعال' : 'دستی' }})</div>
        </div>
        <AdminIcon name="history" class="w-4 h-4 text-emerald-400" />
      </NuxtLink>

      <NuxtLink to="/dash/traffic" class="p-3.5 rounded-2xl bg-zinc-900/80 border border-white/10 hover:border-emerald-500/30 transition-colors flex items-center justify-between">
        <div>
          <div class="text-zinc-400">سئو و نقشه‌ی سایت</div>
          <div class="font-bold text-white mt-0.5">{{ formatFa(systemStatus.seoReady) }} / {{ formatFa(systemStatus.totalPages) }} صفحه · ۱۴۱ نشانی</div>
        </div>
        <AdminIcon name="link" class="w-4 h-4 text-cyan-400" />
      </NuxtLink>

      <NuxtLink to="/dash/traffic" class="p-3.5 rounded-2xl bg-zinc-900/80 border border-white/10 hover:border-emerald-500/30 transition-colors flex items-center justify-between">
        <div>
          <div class="text-zinc-400">رصد پیشرفته و سرعت</div>
          <div class="font-bold text-white mt-0.5">{{ systemStatus.exoticTelemetry ? 'رصد کامل فعال' : 'حالت حداکثر سرعت' }}</div>
        </div>
        <AdminIcon name="chart-pie" class="w-4 h-4 text-amber-400" />
      </NuxtLink>
    </div>

    <!-- Live Editability & System Verification Panel -->
    <div class="rounded-2xl bg-zinc-900/80 border border-white/10 p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <h3 class="text-sm font-bold text-white font-d4 flex items-center gap-2">
            <AdminIcon name="check" class="w-4 h-4 text-emerald-400" />
            <span>تست زنده‌ی ویرایش‌پذیری و ذخیره‌سازی همه‌ی بخش‌ها</span>
          </h3>
          <p class="text-[11px] text-zinc-400 mt-0.5">
            بررسی واقعی نوشتن، خواندن و حذف آزمایشی روی صفحات سه‌زبانه، مقالات، محصولات، تنظیمات و بکاپ بدون تغییر در داده‌های اصلی
          </p>
        </div>

        <div class="flex items-center gap-2">
          <span
            v-if="diagResult"
            class="px-2.5 py-1 rounded-lg text-[11px] font-bold"
            :class="diagResult.ok ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'"
          >
            {{ diagResult.ok ? `همه پاس شدند (${formatFa(diagResult.passedCount)} از ${formatFa(diagResult.totalCount)})` : `خطا در ${formatFa(diagResult.totalCount - diagResult.passedCount)} مورد` }}
          </span>
          <button
            type="button"
            @click="runEditabilityDiagnostics"
            :disabled="diagRunning"
            class="px-3.5 py-2 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <AdminIcon name="refresh" class="w-3.5 h-3.5" :class="{ 'animate-spin': diagRunning }" />
            <span>{{ diagRunning ? 'در حال اجرای تست...' : 'اجرای تست زنده' }}</span>
          </button>
        </div>
      </div>

      <div v-if="diagRunning && !diagResult" class="p-6 text-center text-xs text-zinc-400">
        در حال اجرای تست‌های زنده‌ی ویرایش‌پذیری روی سرور...
      </div>

      <div v-else-if="diagResult" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <div
          v-for="chk in diagResult.checks"
          :key="chk.id"
          class="p-3.5 rounded-xl bg-zinc-950/70 border space-y-1.5"
          :class="chk.passed ? 'border-emerald-500/25' : 'border-rose-500/40'"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-zinc-100 font-d4">{{ chk.title }}</span>
            <span
              class="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono shrink-0"
              :class="chk.passed ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'"
            >
              {{ chk.passed ? 'PASS' : 'FAIL' }} · {{ formatFa(chk.durationMs) }}ms
            </span>
          </div>
          <p class="text-[11px] text-zinc-400 leading-relaxed">{{ chk.detail }}</p>
        </div>
      </div>
    </div>

    <!-- Main Workspace Layout -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Left (2 Cols): Real Incoming Inquiries Feed -->
      <div class="lg:col-span-2 rounded-2xl bg-zinc-900/80 border border-white/10 p-5 space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold text-white font-d4 flex items-center gap-2">
            <AdminIcon name="mail" class="w-4 h-4 text-emerald-400" />
            <span>آخرین درخواست‌های استعلام قیمت</span>
          </h3>

          <NuxtLink to="/dash/requests" class="text-xs text-emerald-400 hover:underline font-semibold font-d4">
            مشاهده همه ←
          </NuxtLink>
        </div>

        <div v-if="loading" class="p-8 text-center text-zinc-500 text-xs">
          در حال دریافت اطلاعات...
        </div>

        <div v-else-if="requestsList.length === 0" class="p-8 text-center text-zinc-500 text-xs">
          هنوز درخواستی ثبت نشده است.
        </div>

        <div v-else class="space-y-2.5">
          <div
            v-for="req in requestsList.slice(0, 4)"
            :key="req.id"
            class="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl bg-zinc-950/60 border border-white/5 hover:border-emerald-500/30 transition-all gap-3"
          >
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 font-bold text-xs flex items-center justify-center shrink-0">
                {{ req.name.charAt(0) }}
              </div>
              <div class="space-y-0.5">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold text-zinc-100 font-d4">{{ req.name }}</span>
                  <span v-if="req.company" class="text-[10px] px-1.5 py-0.5 rounded-md bg-white/5 text-zinc-400">
                    {{ req.company }}
                  </span>
                </div>
                <div class="text-[11px] text-zinc-400">
                  <span>نوع: <strong class="text-zinc-200">{{ req.category }}</strong></span>
                  <span v-if="req.quantity" class="mr-2">تیراژ: <strong class="text-zinc-200">{{ req.quantity }}</strong></span>
                </div>
              </div>
            </div>

            <!-- Fast Call / WhatsApp -->
            <div class="flex items-center gap-2 self-end sm:self-center shrink-0">
              <a
                v-if="req.phone"
                :href="`https://wa.me/${req.phone.replace(/^0/, '98')}?text=${encodeURIComponent('سلام وقت بخیر، از مجتمع چاپ و بسته‌بندی نجم در خصوص سفارش شما پیام می‌دهیم.')}`"
                target="_blank"
                class="px-2.5 py-1 rounded-lg bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30 text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                <AdminIcon name="chat" class="w-3 h-3" />
                <span>واتس‌اپ</span>
              </a>

              <a
                v-if="req.phone"
                :href="`tel:${req.phone}`"
                class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                <AdminIcon name="phone" class="w-3 h-3" />
                <span>تماس</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <!-- Right (1 Col): Quick Site Sections Map -->
      <div class="rounded-2xl bg-zinc-900/80 border border-white/10 p-5 space-y-3">
        <h3 class="text-sm font-bold text-white font-d4 flex items-center gap-2">
          <AdminIcon name="layout" class="w-4 h-4 text-amber-400" />
          <span>بخش‌های سایت برای ویرایش</span>
        </h3>

        <div class="space-y-2 pt-1 text-xs">
          <NuxtLink
            to="/dash/products"
            class="flex items-center justify-between p-3 rounded-xl bg-zinc-950/60 border border-white/5 hover:border-emerald-500/30 text-zinc-200 transition-all"
          >
            <div class="flex items-center gap-2">
              <AdminIcon name="crop" class="w-4 h-4 text-emerald-400" />
              <span class="font-d4">نمونه‌کارهای چاپی</span>
            </div>
            <span class="text-emerald-400 text-[11px] font-semibold font-d4">مدیریت ←</span>
          </NuxtLink>

          <NuxtLink
            to="/dash/content"
            class="flex items-center justify-between p-3 rounded-xl bg-zinc-950/60 border border-white/5 hover:border-emerald-500/30 text-zinc-200 transition-all"
          >
            <div class="flex items-center gap-2">
              <AdminIcon name="edit" class="w-4 h-4 text-cyan-400" />
              <span class="font-d4">متن‌ها، تلفن‌ها و بنرها</span>
            </div>
            <span class="text-cyan-400 text-[11px] font-semibold font-d4">ویرایش ←</span>
          </NuxtLink>

          <NuxtLink
            to="/dash/media"
            class="flex items-center justify-between p-3 rounded-xl bg-zinc-950/60 border border-white/5 hover:border-emerald-500/30 text-zinc-200 transition-all"
          >
            <div class="flex items-center gap-2">
              <AdminIcon name="photo" class="w-4 h-4 text-purple-400" />
              <span class="font-d4">آپلود عکس و کاتالوگ</span>
            </div>
            <span class="text-purple-400 text-[11px] font-semibold font-d4">آپلود ←</span>
          </NuxtLink>

          <NuxtLink
            to="/dash/blog"
            class="flex items-center justify-between p-3 rounded-xl bg-zinc-950/60 border border-white/5 hover:border-emerald-500/30 text-zinc-200 transition-all"
          >
            <div class="flex items-center gap-2">
              <AdminIcon name="file" class="w-4 h-4 text-amber-400" />
              <span class="font-d4">نوشته‌ها و مقالات سایت</span>
            </div>
            <span class="text-amber-400 text-[11px] font-semibold font-d4">انتشار ←</span>
          </NuxtLink>

          <NuxtLink
            to="/dash/backups"
            class="flex items-center justify-between p-3 rounded-xl bg-zinc-950/60 border border-white/5 hover:border-emerald-500/30 text-zinc-200 transition-all"
          >
            <div class="flex items-center gap-2">
              <AdminIcon name="history" class="w-4 h-4 text-emerald-400" />
              <span class="font-d4">پشتیبان‌گیری و بازیابی</span>
            </div>
            <span class="text-emerald-400 text-[11px] font-semibold font-d4">مدیریت ←</span>
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import DashStatCard from '~/components/dash/DashStatCard.vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'

definePageMeta({
  layout: 'dash'
})

const loading = ref(true)
const diagRunning = ref(false)
const diagResult = ref<{
  ok: boolean
  ranAt: string
  totalDurationMs: number
  passedCount: number
  totalCount: number
  checks: Array<{ id: string; title: string; passed: boolean; durationMs: number; detail: string }>
} | null>(null)
const requestsList = ref<any[]>([])
const productsCount = ref(0)
const postsCount = ref(0)
const mediaCount = ref(0)
const systemStatus = ref({
  dbOk: false,
  backupsCount: 0,
  scheduleEnabled: false,
  seoReady: 0,
  totalPages: 0,
  exoticTelemetry: false
})

function formatFa(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

const pendingCount = computed(() => {
  return requestsList.value.filter(r => r.status === 'new').length
})

async function loadData() {
  loading.value = true
  try {
    const [reqRes, prodRes, postRes, mediaRes, backupRes, seoRes, telRes]: any = await Promise.all([
      $fetch('/api/admin/requests').catch(() => ({ items: [] })),
      $fetch('/api/products').catch(() => ({ items: [] })),
      $fetch('/api/posts').catch(() => ({ items: [] })),
      $fetch('/api/admin/media').catch(() => ({ totalItems: 0, items: [] })),
      $fetch('/api/admin/backups').catch(() => null),
      $fetch('/api/admin/seo-audit').catch(() => null),
      $fetch('/api/analytics/config').catch(() => null)
    ])

    requestsList.value = reqRes?.items || []
    productsCount.value = prodRes?.items?.length || 0
    postsCount.value = postRes?.items?.length || 0
    mediaCount.value = mediaRes?.totalItems ?? mediaRes?.items?.length ?? 0

    systemStatus.value = {
      dbOk: Boolean(backupRes?.health?.ok),
      backupsCount: backupRes?.backups?.length || 0,
      scheduleEnabled: Boolean(backupRes?.schedule?.enabled),
      seoReady: seoRes?.summary?.seoReadyCount || 0,
      totalPages: seoRes?.summary?.totalPages || 0,
      exoticTelemetry: Boolean(telRes?.exoticTelemetry)
    }
  } catch (err) {
  } finally {
    loading.value = false
  }
}

async function runEditabilityDiagnostics() {
  diagRunning.value = true
  try {
    const res = await $fetch<any>('/api/admin/diagnostics/editability-test', {
      method: 'POST'
    })
    diagResult.value = res
    window.dispatchEvent(new CustomEvent('toast', {
      detail: {
        type: res?.ok ? 'success' : 'error',
        text: res?.ok ? `تمام ${formatFa(res.totalCount)} آزمون ویرایش‌پذیری با موفقیت پاس شدند.` : 'برخی آزمون‌ها با خطا مواجه شدند.'
      }
    }))
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'error', text: err?.data?.statusMessage || 'اجرای آزمون زنده ناموفق بود.' }
    }))
  } finally {
    diagRunning.value = false
  }
}

onMounted(() => {
  loadData()
  runEditabilityDiagnostics()
})
</script>
