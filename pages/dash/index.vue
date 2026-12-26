<!-- pages/dash/index.vue -->
<template>
  <div class="space-y-6 font-d4">
    <!-- Top Executive Header -->
    <div class="rounded-3xl bg-gradient-to-l from-emerald-50 via-white to-white p-6 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="space-y-1">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h2 class="text-xl font-bold text-slate-900">پیشخوان مدیریت چاپ و بسته‌بندی نجم</h2>
          <NuxtLink
            v-if="canTraffic"
            to="/dash/traffic"
            class="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100/80 text-emerald-800 border border-emerald-200 flex items-center gap-1.5 hover:bg-emerald-200/70 transition"
          >
            <span class="relative flex h-2 w-2">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
              <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
            </span>
            <span>{{ formatFa(liveOnline) }} کاربر آنلاین</span>
          </NuxtLink>
        </div>
        <p class="text-sm text-slate-500">
          نمای یکپارچه استعلام‌های فروش، آمار بازدید و وضعیت سیستم
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <NuxtLink
          v-if="canTraffic"
          to="/dash/traffic"
          class="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold transition flex items-center gap-2"
        >
          <AdminIcon name="chart-pie" class="w-4 h-4 text-najmgreen" />
          <span>تحلیل کامل ترافیک</span>
        </NuxtLink>
        <NuxtLink
          v-if="canRequests"
          to="/dash/requests"
          class="px-4 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-sm font-bold shadow-xs transition flex items-center gap-2"
        >
          <AdminIcon name="mail" class="w-4 h-4" />
          <span>استعلام‌های جدید ({{ formatFa(pendingCount) }})</span>
        </NuxtLink>
      </div>
    </div>

    <!-- Clickable KPI Cards (Filtered strictly by admin permissions) -->
    <div v-if="kpiCards.length" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div
        v-for="card in kpiCards"
        :key="card.key"
        class="relative group rounded-2xl transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md cursor-pointer"
        @click="navigateTo(card.to)"
      >
        <DashStatCard
          :title="card.title"
          :value="formatFa(card.count)"
          :unit="card.unit"
          :subtitle="card.subtitle"
          :icon="card.icon"
          :variant="card.variant"
          action-label="خلاصه ▾"
          @action="openKpiPreview(card.key)"
        />
      </div>
    </div>

    <!-- Key Analytics Overview Panel (Traffic-permitted admins only) -->
    <div v-if="canTraffic" class="rounded-3xl bg-white border border-slate-200 p-6 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div class="flex flex-wrap items-center gap-2.5">
          <AdminIcon name="chart-pie" class="w-5 h-5 text-najmgreen" />
          <h3 class="text-base font-bold text-slate-900">خلاصه آمار بازدید و رفتار کاربران (۷ روز اخیر)</h3>
        </div>
        <NuxtLink to="/dash/traffic" class="text-xs font-bold text-najmgreen hover:underline">
          مشاهده مسیر کاربران و جزئیات ←
        </NuxtLink>
      </div>

      <div class="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <NuxtLink to="/dash/traffic" class="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 hover:border-najmgreen transition space-y-1">
          <div class="text-xs text-slate-500">کاربران آنلاین</div>
          <div class="text-2xl font-bold text-emerald-700">{{ formatFa(liveOnline) }}</div>
        </NuxtLink>
        <NuxtLink to="/dash/traffic" class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition space-y-1">
          <div class="text-xs text-slate-500">نشست‌ها (۷ روز)</div>
          <div class="text-2xl font-bold text-slate-900">{{ formatFa(trafficStats.total_sessions || 0) }}</div>
        </NuxtLink>
        <NuxtLink to="/dash/traffic" class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition space-y-1">
          <div class="text-xs text-slate-500">بازدید صفحات</div>
          <div class="text-2xl font-bold text-sky-700">{{ formatFa(trafficStats.total_pageviews || 0) }}</div>
        </NuxtLink>
        <NuxtLink to="/dash/traffic" class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition space-y-1">
          <div class="text-xs text-slate-500">میانگین ماندگاری</div>
          <div class="text-2xl font-bold text-purple-700">{{ formatDurationFa(trafficStats.avg_duration_sec || 0) }}</div>
        </NuxtLink>
        <NuxtLink to="/dash/traffic" class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition space-y-1 col-span-2 lg:col-span-1">
          <div class="text-xs text-slate-500">نرخ پرش</div>
          <div class="text-2xl font-bold text-amber-700">{{ formatFa(trafficStats.bounce_rate_pct ?? trafficStats.bounce_rate ?? 0) }}٪</div>
        </NuxtLink>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-1">
        <!-- Top Pages -->
        <div class="rounded-2xl bg-slate-50/70 border border-slate-200/80 p-4 space-y-3">
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold text-slate-800">صفحات پربازدید هفته</span>
            <span class="text-slate-400">کلیک برای مشاهده تحلیل</span>
          </div>
          <div v-if="!topPagesList.length" class="py-4 text-center text-xs text-slate-400">
            هنوز بازدیدی در این بازه ثبت نشده است.
          </div>
          <div v-else class="space-y-2">
            <NuxtLink
              v-for="pg in topPagesList.slice(0, 4)"
              :key="pg.url"
              to="/dash/traffic"
              class="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white border border-slate-200/70 hover:border-najmgreen transition text-xs"
            >
              <span class="font-mono text-slate-700 truncate" dir="ltr">{{ pg.url || '/' }}</span>
              <span class="font-bold text-najmgreen shrink-0">{{ formatFa(pg.count) }} بازدید</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Top Sources -->
        <div class="rounded-2xl bg-slate-50/70 border border-slate-200/80 p-4 space-y-3">
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold text-slate-800">کانال‌های ورودی کاربران</span>
            <span class="text-slate-400">کلیک برای جزئیات</span>
          </div>
          <div v-if="!trafficStats.source_breakdown?.length" class="py-4 text-center text-xs text-slate-400">
            هنوز منبع ورودی ثبت نشده است.
          </div>
          <div v-else class="space-y-2">
            <NuxtLink
              v-for="src in trafficStats.source_breakdown.slice(0, 4)"
              :key="src.type"
              to="/dash/traffic"
              class="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white border border-slate-200/70 hover:border-najmgreen transition text-xs"
            >
              <span class="font-bold text-slate-800">{{ src.label }}</span>
              <span class="font-bold text-slate-600 shrink-0">{{ formatFa(src.count) }} ورود ({{ formatFa(src.percentage) }}٪)</span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <!-- System Health Strip (Filtered by admin permissions) -->
    <div v-if="canBackups || canMail || canTraffic" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
      <NuxtLink v-if="canBackups" to="/dash/backups" class="p-4 rounded-2xl bg-white border border-slate-200 hover:border-najmgreen transition-colors flex items-center justify-between">
        <div>
          <div class="text-slate-500">وضعیت دیتابیس</div>
          <div class="font-bold text-slate-900 mt-1">{{ systemStatus.dbOk ? 'متصل و پایدار' : 'در انتظار بررسی' }}</div>
        </div>
        <span class="w-2.5 h-2.5 rounded-full" :class="systemStatus.dbOk ? 'bg-emerald-500' : 'bg-amber-400'"></span>
      </NuxtLink>

      <NuxtLink v-if="canBackups" to="/dash/backups" class="p-4 rounded-2xl bg-white border border-slate-200 hover:border-najmgreen transition-colors flex items-center justify-between">
        <div>
          <div class="text-slate-500">بکاپ کامل و زمان‌بندی</div>
          <div class="font-bold text-slate-900 mt-1">{{ formatFa(systemStatus.backupsCount) }} نسخه ({{ systemStatus.scheduleEnabled ? 'خودکار فعال' : 'دستی' }})</div>
        </div>
        <AdminIcon name="history" class="w-4 h-4 text-emerald-700" />
      </NuxtLink>

      <NuxtLink v-if="canMail" to="/dash/mail" class="p-4 rounded-2xl bg-white border border-slate-200 hover:border-najmgreen transition-colors flex items-center justify-between">
        <div>
          <div class="text-slate-500">ایمیل سازمانی</div>
          <div class="font-bold text-slate-900 mt-1">{{ systemStatus.mailOk ? 'متصل و آماده' : 'نیازمند تنظیم DNS/رمز' }}</div>
        </div>
        <span class="w-2.5 h-2.5 rounded-full" :class="systemStatus.mailOk ? 'bg-emerald-500' : 'bg-amber-400'"></span>
      </NuxtLink>

      <NuxtLink v-if="canTraffic" to="/dash/traffic" class="p-4 rounded-2xl bg-white border border-slate-200 hover:border-najmgreen transition-colors flex items-center justify-between">
        <div>
          <div class="text-slate-500">سئو و نقشه‌ی سایت</div>
          <div class="font-bold text-slate-900 mt-1">{{ formatFa(systemStatus.seoReady) }} / {{ formatFa(systemStatus.totalPages) }} صفحه</div>
        </div>
        <AdminIcon name="link" class="w-4 h-4 text-cyan-700" />
      </NuxtLink>
    </div>

    <!-- Main Workspace Layout -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Left (2 Cols): Real Incoming Inquiries Feed -->
      <div v-if="canRequests" class="lg:col-span-2 rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-base font-bold text-slate-900 flex items-center gap-2">
            <AdminIcon name="mail" class="w-4 h-4 text-emerald-700" />
            <span>آخرین درخواست‌های استعلام قیمت</span>
          </h3>

          <NuxtLink to="/dash/requests" class="text-xs text-najmgreen hover:underline font-bold">
            مدیریت کامل استعلام‌ها ←
          </NuxtLink>
        </div>

        <div v-if="loading" class="p-8 text-center text-slate-500 text-sm">
          در حال دریافت اطلاعات...
        </div>

        <div v-else-if="requestsList.length === 0" class="p-8 text-center text-slate-500 text-sm">
          هنوز درخواستی ثبت نشده است.
        </div>

        <div v-else class="space-y-2.5">
          <NuxtLink
            v-for="req in requestsList.slice(0, 5)"
            :key="req.id"
            to="/dash/requests"
            class="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-najmgreen hover:bg-emerald-50/20 transition-all gap-3"
          >
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-sm flex items-center justify-center shrink-0 border border-emerald-200/60">
                {{ (req.name || 'م').charAt(0) }}
              </div>
              <div class="space-y-0.5">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-bold text-slate-900">{{ req.name }}</span>
                  <span v-if="req.company" class="text-xs px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-500">
                    {{ req.company }}
                  </span>
                </div>
                <div class="text-xs text-slate-500">
                  <span>نوع: <strong class="text-slate-800">{{ req.category }}</strong></span>
                  <span v-if="req.quantity" class="mr-3">تیراژ: <strong class="text-slate-800">{{ req.quantity }}</strong></span>
                </div>
              </div>
            </div>
            <div class="text-xs font-mono text-slate-500 shrink-0" dir="ltr">
              {{ req.phone }}
            </div>
          </NuxtLink>
        </div>
      </div>

      <!-- Right (1 Col): Quick Actions -->
      <div v-if="quickLinks.length" :class="canRequests ? '' : 'lg:col-span-3'" class="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
        <h3 class="text-base font-bold text-slate-900">دسترسی سریع به بخش‌ها</h3>
        <div class="space-y-2.5 text-sm">
          <NuxtLink
            v-for="link in quickLinks"
            :key="link.to"
            :to="link.to"
            class="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-najmgreen hover:bg-emerald-50/20 text-slate-800 transition-all"
          >
            <div class="flex items-center gap-2.5 font-bold">
              <AdminIcon :name="link.icon" class="w-4 h-4 text-najmgreen" />
              <span>{{ link.label }}</span>
            </div>
            <span class="text-xs font-bold text-najmgreen">{{ link.action }} ←</span>
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Quick Summary Modal for KPI Cards -->
    <div
      v-if="kpiPreviewKey"
      class="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      @click.self="kpiPreviewKey = null"
    >
      <div class="w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden rounded-3xl bg-white border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 class="text-base font-bold text-slate-900">{{ activeKpiMeta?.title }}</h3>
          <button type="button" @click="kpiPreviewKey = null" class="px-3 py-1 rounded-lg bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
            بستن
          </button>
        </div>

        <div class="space-y-2 max-h-72 overflow-y-auto text-sm">
          <template v-if="kpiPreviewKey === 'requests'">
            <div v-for="r in requestsList.slice(0, 6)" :key="r.id" class="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2">
              <div>
                <div class="font-bold text-slate-900">{{ r.name }}</div>
                <div class="text-xs text-slate-500">{{ r.category }} · {{ r.quantity || '-' }}</div>
              </div>
              <span class="font-mono text-xs text-najmgreen font-bold" dir="ltr">{{ r.phone }}</span>
            </div>
          </template>

          <template v-else-if="kpiPreviewKey === 'products'">
            <div v-for="p in productsList.slice(0, 6)" :key="p.id || p.slug" class="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2">
              <span class="font-bold text-slate-900">{{ p.title }}</span>
              <span class="text-xs text-slate-500">{{ p.categoryLabel || p.category }}</span>
            </div>
          </template>

          <template v-else-if="kpiPreviewKey === 'posts'">
            <div v-if="postsList.length === 0" class="py-6 text-center text-slate-400">هنوز مقاله‌ای منتشر نشده است.</div>
            <div v-for="post in postsList.slice(0, 6)" :key="post.id || post.slug" class="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2">
              <span class="font-bold text-slate-900">{{ post.title }}</span>
              <span class="text-xs text-slate-400">{{ post.category || 'وبلاگ' }}</span>
            </div>
          </template>

          <template v-else-if="kpiPreviewKey === 'media'">
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2 text-xs text-slate-600">
              <div>تعداد کل فایل‌ها و تصاویر سرور: <strong class="text-slate-900">{{ formatFa(mediaCount) }} فایل</strong></div>
              <div>شامل تصاویر محصولات، فایل‌های کاتالوگ و قالب‌های تیغ</div>
            </div>
          </template>
        </div>

        <div class="flex justify-end pt-2 border-t border-slate-100">
          <NuxtLink
            v-if="activeKpiMeta"
            :to="activeKpiMeta.to"
            class="px-4 py-2 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-sm font-bold"
          >
            ورود به بخش {{ activeKpiMeta.title }} ←
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import DashStatCard from '~/components/dash/DashStatCard.vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import { useDashboardState, useDashboardHydrated } from '~/composables/useDashboardCache'
import { useDashRole } from '~/composables/useDashRole'

definePageMeta({
  layout: 'dash'
})

const { isRouteAllowed } = useDashRole()
const canRequests = computed(() => isRouteAllowed('/dash/requests'))
const canTraffic = computed(() => isRouteAllowed('/dash/traffic'))
const canBackups = computed(() => isRouteAllowed('/dash/backups'))
const canMail = computed(() => isRouteAllowed('/dash/mail'))

const dashHydrated = useDashboardHydrated('dash-home')
const loading = ref(!dashHydrated.value)
const requestsList = useDashboardState<any[]>('dash-home-requests', () => [])
const productsList = useDashboardState<any[]>('dash-home-products', () => [])
const postsList = useDashboardState<any[]>('dash-home-posts', () => [])
const mediaCount = useDashboardState<number>('dash-home-media-count', () => 0)
const liveOnline = useDashboardState<number>('dash-home-live-online', () => 0)
const trafficStats = useDashboardState<any>('dash-home-traffic', () => ({
  total_sessions: 0,
  total_pageviews: 0,
  avg_duration_sec: 0,
  bounce_rate: 0,
  top_pages: [],
  source_breakdown: []
}))
const systemStatus = useDashboardState('dash-home-system-status', () => ({
  dbOk: false,
  backupsCount: 0,
  scheduleEnabled: false,
  seoReady: 0,
  totalPages: 0,
  mailOk: false
}))

const kpiPreviewKey = ref<string | null>(null)
let liveTimer: any = null

function formatFa(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

function formatDurationFa(sec: number) {
  if (!sec || sec < 1) return '۰ ثانیه'
  if (sec < 60) return `${formatFa(Math.round(sec))} ثانیه`
  return `${formatFa(Math.floor(sec / 60))} د`
}

const pendingCount = computed(() =>
  requestsList.value.filter(r => !r.archived && r.status === 'new').length
)

const kpiCards = computed(() =>
  [
    {
      key: 'requests',
      title: 'استعلام‌های جدید',
      count: requestsList.value.filter(r => !r.archived).length,
      unit: 'درخواست',
      subtitle: 'فرم‌های ثبت‌شده در سایت',
      icon: 'mail',
      variant: 'emerald' as const,
      to: '/dash/requests'
    },
    {
      key: 'products',
      title: 'نمونه‌کارها و محصولات',
      count: productsList.value.length,
      unit: 'محصول',
      subtitle: 'هاردباکس، کارتن و لیبل',
      icon: 'crop',
      variant: 'amber' as const,
      to: '/dash/products'
    },
    {
      key: 'posts',
      title: 'مقالات منتشر شده',
      count: postsList.value.length,
      unit: 'مقاله',
      subtitle: 'مطالب وبلاگ و اخبار',
      icon: 'file',
      variant: 'purple' as const,
      to: '/dash/blog'
    },
    {
      key: 'media',
      title: 'فایل‌ها و تصاویر',
      count: mediaCount.value,
      unit: 'فایل',
      subtitle: 'تصاویر محصولات و کاتالوگ',
      icon: 'photo',
      variant: 'cyan' as const,
      to: '/dash/media'
    }
  ].filter(card => isRouteAllowed(card.to))
)

const topPagesList = computed(() => {
  const s = trafficStats.value || {}
  if (Array.isArray(s.top_pages) && s.top_pages.length) return s.top_pages
  if (Array.isArray(s.page_interactions) && s.page_interactions.length) {
    return s.page_interactions.map((pg: any) => ({
      url: pg.url || '/',
      count: pg.views || pg.count || pg.visitors || 0
    }))
  }
  return []
})

const activeKpiMeta = computed(() =>
  kpiCards.value.find(c => c.key === kpiPreviewKey.value) || null
)

function openKpiPreview(key: string) {
  kpiPreviewKey.value = key
}

const allQuickLinks = [
  { to: '/dash/requests', label: 'پیگیری استعلام‌ها (CRM)', action: 'مدیریت', icon: 'mail' },
  { to: '/dash/messaging', label: 'مرکز ربات‌های بله و تلگرام', action: 'تنظیم', icon: 'sparkles' },
  { to: '/dash/mail', label: 'ایمیل سازمانی (@chapenajm.com)', action: 'صندوق', icon: 'mail' },
  { to: '/dash/products', label: 'نمونه‌کارها و کاتالوگ', action: 'ویرایش', icon: 'crop' },
  { to: '/dash/content', label: 'متن‌ها، سئو و تلفن‌ها', action: 'ویرایش', icon: 'edit' },
  { to: '/dash/backups', label: 'پشتیبان‌گیری و بازیابی', action: 'مدیریت', icon: 'history' }
]
const quickLinks = computed(() => allQuickLinks.filter(l => isRouteAllowed(l.to)))

async function refreshAnalyticsSilent() {
  if (!canTraffic.value) return
  if (typeof document !== 'undefined' && document.hidden) return
  try {
    const [liveRes, trRes]: any = await Promise.all([
      $fetch('/api/analytics/live?minutes=15&exclude_admin=true').catch(() => null),
      $fetch('/api/analytics/traffic?time_range=7d&exclude_admin=true').catch(() => null)
    ])
    if (liveRes?.live) liveOnline.value = liveRes.live.active_visitors || 0
    if (trRes?.stats) trafficStats.value = trRes.stats
  } catch {}
}

async function loadData() {
  if (!dashHydrated.value) loading.value = true
  try {
    const tasks: Promise<any>[] = []
    if (canRequests.value) {
      tasks.push(
        $fetch<any>('/api/admin/requests').then((reqRes) => {
          if (reqRes?.items) requestsList.value = reqRes.items
        })
      )
    }
    if (isRouteAllowed('/dash/products')) {
      tasks.push(
        $fetch<any>('/api/products').then((prodRes) => {
          if (prodRes?.items) productsList.value = prodRes.items
        })
      )
    }
    if (isRouteAllowed('/dash/blog')) {
      tasks.push(
        $fetch<any>('/api/posts').then((postRes) => {
          if (postRes?.items) postsList.value = postRes.items
        })
      )
    }
    if (isRouteAllowed('/dash/media')) {
      tasks.push(
        $fetch<any>('/api/admin/media').then((mediaRes) => {
          const count = mediaRes?.totalItems ?? mediaRes?.items?.length
          if (typeof count === 'number') mediaCount.value = count
        })
      )
    }
    if (canBackups.value) {
      tasks.push(
        $fetch<any>('/api/admin/backups').then((backupRes) => {
          if (backupRes && (backupRes.ok || backupRes.health || backupRes.backups)) {
            systemStatus.value.dbOk = Boolean(backupRes.health?.ok ?? backupRes.pbHealth?.connected)
            systemStatus.value.backupsCount = backupRes.backups?.length ?? 0
            systemStatus.value.scheduleEnabled = Boolean(backupRes.schedule?.enabled)
          }
        })
      )
    }
    if (isRouteAllowed('/dash/content')) {
      tasks.push(
        $fetch<any>('/api/admin/seo-audit').then((seoRes) => {
          if (seoRes?.summary) {
            systemStatus.value.seoReady = seoRes.summary.seoReadyCount ?? seoRes.summary.seoReadyPages ?? 0
            systemStatus.value.totalPages = seoRes.summary.totalPages ?? 0
          }
        })
      )
    }
    if (canMail.value) {
      tasks.push(
        $fetch<any>('/api/admin/mail/status').then((mailRes) => {
          if (mailRes?.ok) {
            systemStatus.value.mailOk = Boolean(mailRes.complete)
          }
        })
      )
    }
    await Promise.allSettled(tasks)
    dashHydrated.value = true
  } finally {
    loading.value = false
  }
}

function onKeyDownEsc(e: KeyboardEvent) {
  if (e.key === 'Escape' && kpiPreviewKey.value) {
    kpiPreviewKey.value = null
  }
}

onMounted(async () => {
  window.addEventListener('keydown', onKeyDownEsc)
  await Promise.all([loadData(), refreshAnalyticsSilent()])
  liveTimer = setInterval(refreshAnalyticsSilent, 12000)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDownEsc)
  if (liveTimer) {
    clearInterval(liveTimer)
    liveTimer = null
  }
})
</script>
