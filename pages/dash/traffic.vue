<!-- pages/dash/traffic.vue -->
<template>
  <div class="relative space-y-4 select-none font-d4 text-slate-900">
    <!-- Sleek Live Progress Bar (shows non-blocking background fetches) -->
    <div
      class="sticky top-0 z-30 -mb-4 h-0.5 w-full overflow-hidden rounded-full transition-opacity duration-200 pointer-events-none"
      :class="(loading || visitorsLoading || liveLoading) ? 'opacity-100' : 'opacity-0'"
    >
      <div class="h-full w-1/3 rounded-full bg-gradient-to-r from-emerald-400 via-najmgreen to-emerald-400 traffic-progress-bar"></div>
    </div>

    <!-- Top Unified Command Bar -->
    <div class="flex flex-wrap items-center justify-between gap-2.5">
      <!-- Live Status Cluster -->
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="switchTab('live')"
          class="h-8 px-2.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5 cursor-pointer hover:bg-emerald-100 transition whitespace-nowrap"
          title="مشاهده کاربران آنلاین"
        >
          <span class="relative flex h-2 w-2 shrink-0">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span>{{ formatFaNumber(uniqueOnlineCount) }} آنلاین</span>
        </button>

        <NuxtLink
          to="/dash/backups"
          class="h-8 px-2.5 rounded-xl text-[11px] font-bold border flex items-center gap-1.5 transition whitespace-nowrap"
          :class="(syncHealth?.pendingRetryCount || 0) === 0
            ? 'bg-white text-emerald-700 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50'
            : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'"
          title="وضعیت همگام‌سازی و پشتیبان‌گیری ابری"
        >
          <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="(syncHealth?.pendingRetryCount || 0) === 0 ? 'bg-emerald-500' : 'bg-amber-500'"></span>
          <span>{{ (syncHealth?.pendingRetryCount || 0) === 0 ? 'ذخیره ابری' : `${formatFaNumber(syncHealth?.pendingRetryCount || 0)} در صف` }}</span>
        </NuxtLink>

        <span
          class="hidden sm:inline-flex items-center gap-1 h-8 px-2 text-[11px] font-medium text-slate-400 whitespace-nowrap"
          :title="`آخرین بروزرسانی: ${lastUpdatedLabel}`"
        >
          <AdminIcon name="clock" class="w-3.5 h-3.5 shrink-0 opacity-70" />
          <span>{{ lastUpdatedLabel }}</span>
        </span>
      </div>

      <!-- Primary Controls -->
      <div class="flex flex-wrap items-center gap-2">
        <!-- Compact time range picker (click / drag-to-scrub / arrow keys) -->
        <DashTelemetryTimeRangePicker
          :model-value="selectedTimeRange"
          :options="timeRangeOptions"
          :loading="loading || visitorsLoading"
          :stats="timeRangeStats"
          @change="(v: any) => changeTimeRange(v)"
        />

        <!-- Export CSV Button -->
        <button
          type="button"
          @click="exportStatsCsv"
          class="h-8 px-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs whitespace-nowrap"
          title="دانلود گزارش آماری CSV"
        >
          <AdminIcon name="download" class="w-3.5 h-3.5 shrink-0" />
          <span class="hidden sm:inline">CSV</span>
        </button>

        <!-- Telemetry Settings Toggle -->
        <button
          type="button"
          @click="showTelemetrySettings = !showTelemetrySettings"
          class="h-8 px-2.5 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs whitespace-nowrap"
          :class="showTelemetrySettings
            ? 'bg-slate-900 border-slate-900 text-white'
            : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'"
          title="تنظیمات رصد و دستگاه‌های مستثنا"
        >
          <AdminIcon name="cog" class="w-3.5 h-3.5 shrink-0" />
          <span class="hidden sm:inline">تنظیمات رصد</span>
        </button>

        <!-- Refresh Button -->
        <button
          type="button"
          @click="forceRefreshAll"
          class="h-8 min-w-[96px] justify-center px-3 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-xs whitespace-nowrap"
          :disabled="loading && visitorsLoading"
        >
          <AdminIcon name="refresh" class="w-3.5 h-3.5 shrink-0" :class="{ 'animate-spin': loading || visitorsLoading }" />
          <span>{{ (loading || visitorsLoading) ? 'بروزرسانی...' : 'بروزرسانی' }}</span>
        </button>
      </div>
    </div>

    <!-- Collapsible Speed & Telemetry Mode Control Bar -->
    <div v-if="showTelemetrySettings" class="p-4 rounded-2xl bg-white border border-slate-200 space-y-3 text-xs">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-4">
          <label class="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              v-model="telemetryCfg.basicAnalytics"
              @change="saveTelemetryConfig"
              :disabled="savingTelemetryCfg"
              class="w-4 h-4 accent-emerald-500 cursor-pointer"
            />
            <span class="font-bold text-slate-800">آمار پایه‌ی بازدید</span>
          </label>

          <label class="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              v-model="telemetryCfg.exoticTelemetry"
              @change="saveTelemetryConfig"
              :disabled="savingTelemetryCfg"
              class="w-4 h-4 accent-amber-500 cursor-pointer"
            />
            <span class="font-bold text-slate-800">رصد پیشرفته (هیت‌مپ، اسکرول و نشست زنده)</span>
          </label>
        </div>

        <span class="text-[11px] text-slate-500">
          {{ telemetryCfg.exoticTelemetry ? 'حالت رصد کامل فعال است' : 'برای بیشترین امتیاز سرعت (PageSpeed) خاموش است' }}
        </span>
      </div>

      <!-- Persistent Owner Identity & Auto-Exclusion Settings -->
      <div class="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2.5">
          <span class="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
            🛡️ {{ ownerStatus.is_recognized ? 'دستگاه شما شناسایی و مستثنا شد' : 'در حال ثبت هویت ادمین' }}
          </span>
          <label class="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              v-model="ownerRegistry.autoExcludeOwnerIp"
              @change="toggleAutoExcludeIp"
              class="w-4 h-4 accent-emerald-600 cursor-pointer"
            />
            <span class="font-semibold text-slate-700">حذف کل ترافیک هم‌IP با من (مناسب Wi-Fi دفتر و حالت ناشناس)</span>
          </label>
        </div>
        <button
          type="button"
          @click="excludedModalOpen = true; fetchOwnerStatus()"
          class="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-[11px] text-slate-600 transition cursor-pointer"
          title="مشاهده، نام‌گذاری و مدیریت دستگاه‌ها و شبکه‌های مستثنی‌شده"
        >
          <span class="font-mono text-slate-500" dir="ltr">
            fp: {{ ownerStatus.fingerprint || '-' }} • ip: {{ ownerStatus.ip_hash || '-' }}
          </span>
          <span class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold border border-emerald-200/70">
            مدیریت مستثنی‌ها ({{ formatFaNumber(ownerRegistry.fingerprints.length) }} دستگاه / {{ formatFaNumber(ownerRegistry.ipHashes.length) }} شبکه)
          </span>
        </button>
      </div>
    </div>

    <!-- Unified Navigation Tabs & Global Filters -->
    <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-2 p-1.5 rounded-2xl bg-white border border-slate-200 shadow-xs text-xs">
      <div class="flex items-center gap-1 overflow-x-auto no-scrollbar">
        <button
          type="button"
          @click="switchTab('overview')"
          class="px-3 py-2 rounded-xl font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
          :class="activeTab === 'overview' ? 'bg-najmgreen text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'"
        >
          <AdminIcon name="chart-pie" class="w-4 h-4" />
          <span>نمای کلی</span>
        </button>

        <button
          type="button"
          @click="switchTab('heatmaps')"
          class="px-3 py-2 rounded-xl font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
          :class="activeTab === 'heatmaps' ? 'bg-najmgreen text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'"
        >
          <AdminIcon name="eye" class="w-4 h-4" />
          <span>صفحات و کلیک‌ها</span>
        </button>

        <button
          type="button"
          @click="switchTab('journeys')"
          class="px-3 py-2 rounded-xl font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
          :class="activeTab === 'journeys' ? 'bg-najmgreen text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'"
        >
          <AdminIcon name="clock" class="w-4 h-4" />
          <span>مسیر کاربران</span>
        </button>

        <button
          type="button"
          @click="switchTab('live')"
          class="px-3 py-2 rounded-xl font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap relative"
          :class="activeTab === 'live' ? 'bg-najmgreen text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'"
        >
          <span class="relative flex h-2 w-2">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span>آنلاین</span>
        </button>

        <button
          type="button"
          @click="switchTab('visitors')"
          class="px-3 py-2 rounded-xl font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
          :class="activeTab === 'visitors' ? 'bg-najmgreen text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'"
        >
          <AdminIcon name="users" class="w-4 h-4" />
          <span>اشخاص</span>
        </button>

        <button
          type="button"
          @click="switchTab('funnel')"
          class="px-3 py-2 rounded-xl font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
          :class="activeTab === 'funnel' ? 'bg-najmgreen text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'"
        >
          <AdminIcon name="sparkles" class="w-4 h-4" />
          <span>قیف و سرعت</span>
        </button>

        <button
          type="button"
          @click="switchTab('seo')"
          class="px-3 py-2 rounded-xl font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
          :class="activeTab === 'seo' ? 'bg-najmgreen text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'"
        >
          <AdminIcon name="link" class="w-4 h-4" />
          <span>سلامت سئو</span>
        </button>
      </div>

      <!-- Global Data Filters (single source of truth across all tabs) -->
      <div class="flex flex-wrap items-center gap-1.5 shrink-0 xl:border-r xl:border-slate-200 xl:pr-2 pt-1.5 xl:pt-0 border-t xl:border-t-0 border-slate-100">
        <label
          class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-100 transition whitespace-nowrap"
          title="حذف بازدید صفحات پنل ادمین از آمار"
        >
          <input
            type="checkbox"
            v-model="excludeAdmin"
            @change="fetchData"
            class="rounded border-slate-300 bg-white text-emerald-600 focus:ring-0 cursor-pointer"
          />
          <span>حذف ادمین</span>
        </label>

        <button
          type="button"
          @click="toggleShowExcludedVisitors"
          class="px-2.5 py-1.5 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          :class="showExcludedVisitors
            ? 'bg-amber-50 border-amber-300 text-amber-900'
            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'"
          title="نمایش موقت ترافیک خودمان و دستگاه‌های مستثنی‌شده در کل داشبورد (بدون حذف از لیست استثنا)"
        >
          <AdminIcon name="eye" class="w-3.5 h-3.5 shrink-0" />
          <span>{{ showExcludedVisitors ? 'مستثنی‌ها: فعال' : 'نمایش مستثنی‌ها' }}</span>
        </button>
      </div>
    </div>

    <!-- Zero-Data Auto-Fallback Banner (if any) -->
    <div
      v-if="autoSwitchedNotice"
      class="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-between text-xs"
    >
      <div class="flex items-center gap-2">
        <span>💡</span>
        <span>{{ autoSwitchedNotice }}</span>
      </div>
      <button @click="autoSwitchedNotice = ''" class="text-amber-700 hover:text-slate-900 cursor-pointer mr-2">✕</button>
    </div>

    <!-- TAB 1: OVERVIEW & ACQUISITION -->
    <template v-if="activeTab === 'overview'">
      <!-- Executive KPI Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <!-- 1. Total Sessions -->
        <div class="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-slate-600">کل نشست‌ها</span>
            <AdminIcon name="users" class="w-4 h-4 text-emerald-700" />
          </div>
          <div class="flex items-baseline gap-1.5 mt-2">
            <span class="text-2xl font-bold font-mono text-emerald-700">
              {{ formatFaNumber(stats.total_sessions) }}
            </span>
            <span class="text-xs text-slate-500">نشست</span>
          </div>
          <p class="text-[11px] text-slate-500 mt-1">بازدیدهای واقعی ثبت‌شده در این بازه</p>
        </div>

        <!-- 2. Pageviews -->
        <div class="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-slate-600">بازدید صفحات</span>
            <AdminIcon name="eye" class="w-4 h-4 text-sky-700" />
          </div>
          <div class="flex items-baseline gap-1.5 mt-2">
            <span class="text-2xl font-bold font-mono text-sky-700">
              {{ formatFaNumber(stats.total_pageviews) }}
            </span>
            <span class="text-xs text-slate-500">صفحه</span>
          </div>
          <p class="text-[11px] text-slate-500 mt-1">
            میانگین {{ stats.total_sessions ? formatFaNumber(Math.round((stats.total_pageviews / stats.total_sessions) * 10) / 10) : '۰' }} صفحه/کاربر
          </p>
        </div>

        <!-- 3. Bounce Rate -->
        <div class="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-slate-600">نرخ پرش</span>
            <AdminIcon name="chart-pie" class="w-4 h-4 text-amber-700" />
          </div>
          <div class="flex items-baseline gap-1.5 mt-2">
            <span class="text-2xl font-bold font-mono text-amber-700">
              {{ formatFaNumber(stats.bounce_rate_pct) }}٪
            </span>
          </div>
          <p class="text-[11px] text-slate-500 mt-1">زیر ۱۰ ثانیه و بدون تعامل بعدی</p>
        </div>

        <!-- 4. Avg Duration -->
        <div class="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs text-slate-500">میانگین ماندگاری</span>
            <AdminIcon name="clock" class="w-4 h-4 text-purple-700" />
          </div>
          <div class="flex items-baseline gap-1.5 mt-2">
            <span class="text-2xl font-bold font-mono text-purple-700">
              {{ formatDurationFa(stats.avg_duration_sec) }}
            </span>
          </div>
          <p class="text-[11px] text-slate-500 mt-1">زمان سپری‌شده در وب‌سایت</p>
        </div>

        <!-- 5. Conversion & Returning Pulse -->
        <div class="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between shadow-xs col-span-2 lg:col-span-1">
          <div class="flex items-center justify-between">
            <span class="text-xs text-slate-500">تبدیل و بازگشت</span>
            <AdminIcon name="sparkles" class="w-4 h-4 text-teal-700" />
          </div>
          <div class="flex items-baseline gap-1.5 mt-2">
            <span class="text-2xl font-bold font-mono text-teal-700">
              {{ formatFaNumber(stats.conversion_funnel?.[3]?.percentage ?? 0) }}٪
            </span>
            <span class="text-xs text-slate-500">نرخ تبدیل</span>
          </div>
          <p class="text-[11px] text-slate-500 mt-1">
            {{ formatFaNumber(stats.unique_visitors ?? stats.total_sessions) }} شخص · {{ formatFaNumber(stats.returning_rate_pct ?? 0) }}٪ بازگشتی
          </p>
        </div>
      </div>

      <!-- Traffic Channels & Devices -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Traffic Sources Breakdown -->
        <div class="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <AdminIcon name="globe" class="w-4 h-4 text-emerald-700" />
              <h3 class="text-sm font-bold text-slate-900">منابع و کانال‌های ورودی</h3>
            </div>
            <span class="text-xs text-slate-500 font-mono">{{ formatFaNumber(stats.source_breakdown?.length || 0) }} کانال</span>
          </div>

          <div v-if="!stats.source_breakdown || stats.source_breakdown.length === 0" class="py-8 text-center text-xs text-slate-500">
            هنوز داده‌ای برای کانال‌های ورودی در این بازه ثبت نشده است.
          </div>
          <div v-else class="space-y-3">
            <div
              v-for="src in stats.source_breakdown"
              :key="src.type"
              class="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
            >
              <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-slate-800">{{ src.label }}</span>
                <div class="flex items-center gap-2 font-mono">
                  <span class="text-emerald-700 font-bold">{{ formatFaNumber(src.count) }} ورود</span>
                  <span class="text-slate-500">({{ formatFaNumber(src.percentage) }}٪)</span>
                </div>
              </div>
              <div class="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  class="h-full rounded-full transition-all duration-500"
                  :class="getSourceColor(src.type)"
                  :style="{ width: src.percentage + '%' }"
                ></div>
              </div>
            </div>

            <!-- Exact UTM / Referrer Sources -->
            <div v-if="stats.utm_sources && stats.utm_sources.length > 0" class="pt-3 border-t border-slate-100 space-y-2">
              <div class="text-xs font-bold text-slate-600">منابع دقیق ثبت‌شده (UTM / Referrer):</div>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="u in stats.utm_sources"
                  :key="u.name"
                  type="button"
                  @click="onFilterUtm(u.name); switchTab('journeys')"
                  class="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-najmgreen text-xs font-bold text-slate-800 flex items-center gap-2 cursor-pointer transition"
                >
                  <span class="font-mono" dir="ltr">{{ u.name }}</span>
                  <span class="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px]">{{ formatFaNumber(u.count) }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Devices & Browsers Breakdown -->
        <div class="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <AdminIcon name="desktop" class="w-4 h-4 text-sky-700" />
              <h3 class="text-sm font-bold text-slate-900">دستگاه‌ها و مرورگرهای بازدیدکنندگان</h3>
            </div>
            <span class="text-xs text-slate-500 font-mono">{{ formatFaNumber(stats.device_breakdown?.length || 0) }} دستگاه</span>
          </div>

          <div v-if="!stats.device_breakdown || stats.device_breakdown.length === 0" class="py-8 text-center text-xs text-slate-500">
            داده‌ای برای دستگاه‌ها ثبت نشده است.
          </div>
          <div v-else class="space-y-3">
            <div
              v-for="dev in stats.device_breakdown"
              :key="dev.device"
              class="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
            >
              <div class="flex items-center justify-between text-xs">
                <div class="flex items-center gap-2 font-bold text-slate-800">
                  <AdminIcon :name="dev.icon || 'desktop'" class="w-4 h-4 text-emerald-700" />
                  <span>{{ dev.device }}</span>
                </div>
                <div class="flex items-center gap-2 font-mono">
                  <span class="text-emerald-700 font-bold">{{ formatFaNumber(dev.count) }} نشست</span>
                  <span class="text-slate-500">({{ formatFaNumber(dev.percentage) }}٪)</span>
                </div>
              </div>
              <div class="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div class="h-full rounded-full bg-emerald-500 transition-all duration-500" :style="{ width: dev.percentage + '%' }"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Executive Actionable Insights -->
        <div class="lg:col-span-2 p-5 rounded-2xl bg-gradient-to-l from-emerald-50/80 via-white to-sky-50/60 border border-emerald-200/80 shadow-xs space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 pb-3">
            <div class="flex items-center gap-2">
              <AdminIcon name="sparkles" class="w-4 h-4 text-najmgreen" />
              <h3 class="text-sm font-bold text-slate-900">خلاصه تحلیل و نکات کلیدی</h3>
            </div>
            <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-800">
              تحلیل خودکار رفتار بازدیدکنندگان
            </span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div class="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-1.5">
              <div class="text-[11px] font-bold text-amber-700">بازدیدکنندگان علاقه‌مند بدون ثبت فرم</div>
              <div class="text-lg font-extrabold text-slate-900">{{ formatFaNumber(executiveInsights.highIntentNotConverted) }} نشست</div>
              <p class="text-[11px] text-slate-500 leading-relaxed">
                کاربرانی با مطالعه عمیق صفحات محصول/مشاوره (۴۵+ ثانیه) بدون تکمیل استعلام
              </p>
              <button
                type="button"
                @click="switchTab('visitors')"
                class="text-[11px] font-bold text-najmgreen hover:underline cursor-pointer"
              >
                مشاهده پروفایل بازدیدکنندگان ←
              </button>
            </div>

            <div class="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-1.5">
              <div class="text-[11px] font-bold text-emerald-700">ساعت اوج بازدید و پربازدیدترین صفحه ورودی</div>
              <div class="text-sm font-extrabold text-slate-900 truncate" dir="ltr">
                {{ executiveInsights.topLandingUrl || '/' }}
              </div>
              <p class="text-[11px] text-slate-500 leading-relaxed">
                اوج بازدید (ساعت تهران): <strong class="text-slate-800">{{ executiveInsights.peakHourLabel }}</strong> ·
                نرخ بازگشت: <strong class="text-slate-800">{{ formatFaNumber(stats.returning_rate_pct || 0) }}٪</strong>
              </p>
            </div>

            <div class="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-1.5">
              <div class="text-[11px] font-bold text-sky-700">سرعت و کیفیت تجربه کاربری (Web Vitals)</div>
              <div class="text-sm font-extrabold text-slate-900">
                LCP: {{ stats.web_vitals?.avg_lcp_ms ? `${formatFaNumber(stats.web_vitals.avg_lcp_ms)} ms` : 'در انتظار داده' }}
              </div>
              <p class="text-[11px] text-slate-500 leading-relaxed">
                INP: <strong class="text-slate-800">{{ stats.web_vitals?.avg_inp_ms ? `${formatFaNumber(stats.web_vitals.avg_inp_ms)} ms` : '—' }}</strong> ·
                CLS: <strong class="text-slate-800">{{ stats.web_vitals?.avg_cls !== null && stats.web_vitals?.avg_cls !== undefined ? stats.web_vitals.avg_cls : '—' }}</strong>
              </p>
            </div>
          </div>
        </div>

        <!-- Geographic Intelligence (Country & City) -->
        <div class="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <AdminIcon name="globe" class="w-4 h-4 text-emerald-700" />
              <h3 class="text-sm font-bold text-slate-900">موقعیت جغرافیایی (کشور و شهر)</h3>
            </div>
            <span class="text-xs text-slate-500 font-mono">{{ formatFaNumber(stats.region_breakdown?.length || 0) }} منطقه</span>
          </div>

          <div v-if="!stats.region_breakdown || stats.region_breakdown.length === 0" class="py-8 text-center text-xs text-slate-500">
            اطلاعات جغرافیایی در این بازه ثبت نشده است.
          </div>
          <div v-else class="space-y-2.5 max-h-64 overflow-y-auto custom-scrollbar pr-1">
            <div
              v-for="reg in stats.region_breakdown"
              :key="reg.region"
              class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1.5"
            >
              <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-slate-800">{{ reg.region }}</span>
                <span class="font-mono text-emerald-700 font-bold">{{ formatFaNumber(reg.count) }} ({{ formatFaNumber(reg.percentage) }}٪)</span>
              </div>
              <div class="w-full h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                <div class="h-full rounded-full bg-najmgreen transition-all duration-500" :style="{ width: reg.percentage + '%' }"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Search Terms, AI Referrers & Campaigns -->
        <div class="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <AdminIcon name="search" class="w-4 h-4 text-indigo-700" />
              <h3 class="text-sm font-bold text-slate-900">عبارات جستجو و کمپین‌ها</h3>
            </div>
            <span class="text-xs text-slate-500 font-mono">{{ formatFaNumber((stats.google_queries?.length || 0) + (stats.utm_campaigns?.length || 0)) }} مورد</span>
          </div>

          <div class="space-y-3">
            <div v-if="stats.google_queries && stats.google_queries.length > 0" class="space-y-1.5">
              <div class="text-[11px] font-bold text-slate-500">عبارات جستجوشده (Search Terms / UTM Term):</div>
              <div class="flex flex-wrap gap-1.5">
                <span
                  v-for="q in stats.google_queries.slice(0, 12)"
                  :key="q.query"
                  class="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold flex items-center gap-1.5"
                >
                  <span>«{{ q.query }}»</span>
                  <span class="text-[10px] font-mono bg-white px-1.5 rounded">{{ formatFaNumber(q.count) }}</span>
                </span>
              </div>
            </div>
            <div v-else class="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-500">
              هنوز عبارت جستجوی مستقیم (`q` یا `utm_term`) ثبت نشده است؛ ارجاعات ارگانیک گوگل و دستیارهای هوش مصنوعی در بخش کانال‌های ورودی نمایش داده می‌شوند.
            </div>

            <div v-if="stats.utm_campaigns && stats.utm_campaigns.length > 0" class="space-y-1.5 pt-2 border-t border-slate-100">
              <div class="text-[11px] font-bold text-slate-500">کمپین‌های فعال (UTM Campaigns):</div>
              <div class="flex flex-wrap gap-1.5">
                <span
                  v-for="camp in stats.utm_campaigns.slice(0, 8)"
                  :key="camp.campaign"
                  class="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono"
                >
                  {{ camp.campaign }} ({{ formatFaNumber(camp.sessions) }})
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Top Landing Pages & Peak Hours -->
        <div class="lg:col-span-2 p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 class="text-sm font-bold text-slate-900">پربازدیدترین صفحات ورودی</h3>
            <span class="text-xs text-slate-500">{{ formatFaNumber(stats.top_landing_pages?.length || 0) }} صفحه</span>
          </div>
          <div v-if="!stats.top_landing_pages || stats.top_landing_pages.length === 0" class="py-6 text-center text-xs text-slate-400">
            هنوز صفحه‌ای به‌عنوان ورودی ثبت نشده است.
          </div>
          <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <div
              v-for="(lp, lpIdx) in stats.top_landing_pages.slice(0, 8)"
              :key="lp.path || lp.url || lpIdx"
              class="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3 text-xs"
            >
              <span class="font-mono text-slate-800 truncate" dir="ltr">{{ lp.path || lp.url || '/' }}</span>
              <span class="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-bold text-emerald-700 shrink-0">
                {{ formatFaNumber(lp.count) }} ورود
              </span>
            </div>
          </div>
        </div>

        <!-- Error & Mobile Diagnostics -->
        <div class="lg:col-span-2 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 class="text-sm font-bold text-slate-900">رصد خطاهای فنی و مشکلات نمایش موبایل</h3>
              <p class="text-xs text-slate-500">خطاهای جاوااسکریپت و مشکلات چیدمان/زوم گزارش‌شده توسط مرورگر کاربران واقعی</p>
            </div>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold" :class="(stats.error_diagnostics?.length || 0) === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'">
              {{ (stats.error_diagnostics?.length || 0) === 0 ? 'بدون خطا ✓' : `${formatFaNumber(stats.error_diagnostics?.length || 0)} مورد` }}
            </span>
          </div>

          <div v-if="!stats.error_diagnostics || stats.error_diagnostics.length === 0" class="py-6 text-center text-xs text-slate-400">
            هیچ خطای فنی یا مشکل نمایشی در این بازه زمانی ثبت نشده است.
          </div>

          <div v-else class="divide-y divide-slate-100">
            <div
              v-for="(err, idx) in stats.error_diagnostics"
              :key="idx"
              class="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div class="min-w-0 space-y-0.5">
                <div class="flex items-center gap-2">
                  <span
                    class="px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0"
                    :class="err.type === 'ui_error' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-amber-50 text-amber-700 border border-amber-200'"
                  >
                    {{ err.type === 'ui_error' ? 'خطای JS' : 'مشکل موبایل' }}
                  </span>
                  <span class="font-mono text-slate-800 truncate" dir="ltr">{{ err.message }}</span>
                </div>
                <div class="text-[11px] font-mono text-slate-400" dir="ltr">{{ err.url }}</div>
              </div>
              <span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold shrink-0">
                {{ formatFaNumber(err.count) }} بار
              </span>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- TAB 2: HEATMAPS & IN-SITU LENS -->
    <template v-else-if="activeTab === 'heatmaps'">
      <DashTelemetryHeatmap
        :page-interactions="stats.page_interactions"
        :top-clicked-targets="stats.top_clicked_targets"
        :debounce-stats="stats.debounce_stats"
      />
    </template>

    <!-- TAB 3: USER JOURNEYS (DAG) -->
    <template v-else-if="activeTab === 'journeys'">
      <DashTelemetryJourneys
        :sessions="sessions"
        :active-user-filter="activeUserFilter"
        :active-utm-filter="activeUtmFilter"
        @filter-user="onFilterUser"
        @filter-utm="onFilterUtm"
        @exclude-fp="onExcludeFp"
        @exclude-page="onExcludePage"
        @open-alias-modal="openAliasModal"
        @open-session="openSessionDrawer"
        @clear-user-filter="activeUserFilter = ''; fetchData()"
        @clear-utm-filter="activeUtmFilter = ''; fetchData()"
      />
    </template>

    <!-- TAB 4: LIVE FLIGHT RECORDER -->
    <template v-else-if="activeTab === 'live'">
      <DashTelemetryLive
        :live-stats="liveStats"
        :loading="liveLoading"
        :refresh-interval="liveRefreshInterval"
        @change-interval="onChangeLiveInterval"
        @open-session="openSessionDrawer"
      />
    </template>

    <!-- TAB 5: SEO & TRILINGUAL OBSERVABILITY -->
    <template v-else-if="activeTab === 'seo'">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="p-4 rounded-2xl bg-white border border-slate-200 space-y-1">
          <div class="text-xs text-slate-500">آدرس‌های نقشه‌ی سایت</div>
          <div class="text-2xl font-bold font-mono text-emerald-700">{{ formatFaNumber(seoAudit.summary.sitemapUrls) }}</div>
          <div class="text-[11px] text-slate-500">در ۳ زبان (FA / EN / AR)</div>
        </div>

        <div class="p-4 rounded-2xl bg-white border border-slate-200 space-y-1">
          <div class="text-xs text-slate-500">تنظیم متا و عنوان سئو</div>
          <div class="text-2xl font-bold font-mono text-sky-700">
            {{ formatFaNumber(seoAudit.summary.seoReadyCount) }} / {{ formatFaNumber(seoAudit.summary.totalPages) }}
          </div>
          <div class="text-[11px] text-slate-500">صفحه‌ی دارای عنوان/توضیح اختصاصی</div>
        </div>

        <div class="p-4 rounded-2xl bg-white border border-slate-200 space-y-1">
          <div class="text-xs text-slate-500">ترجمه‌ی کامل سه‌زبانه</div>
          <div class="text-2xl font-bold font-mono text-amber-700">
            {{ formatFaNumber(seoAudit.summary.trilingualCount) }} / {{ formatFaNumber(seoAudit.summary.totalPages) }}
          </div>
          <div class="text-[11px] text-slate-500">صفحه‌ی ترجمه‌شده به انگلیسی و عربی</div>
        </div>

        <div class="p-4 rounded-2xl bg-white border border-slate-200 space-y-1">
          <div class="text-xs text-slate-500">اسکیماهای فعال گوگل</div>
          <div class="text-2xl font-bold font-mono text-purple-700">{{ formatFaNumber(seoAudit.summary.schemaTypes.length) }}</div>
          <div class="text-[11px] text-slate-500 truncate">{{ seoAudit.summary.schemaTypes.join(' · ') }}</div>
        </div>
      </div>

      <div class="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <h3 class="text-sm font-bold text-slate-900">وضعیت سئو و ترجمه‌ی تک‌تک صفحات</h3>
          <div class="flex flex-wrap items-center gap-2">
            <a
              href="/sitemap.xml"
              target="_blank"
              class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
            >
              مشاهده sitemap.xml
            </a>
            <button
              type="button"
              @click="fetchSeoAudit"
              class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
            >
              بروزرسانی پایش
            </button>
          </div>
        </div>

        <div v-if="seoLoading" class="p-8 text-center text-xs text-slate-500">
          در حال بررسی صفحات...
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full min-w-[680px] text-xs text-right">
            <thead>
              <tr class="text-slate-500 border-b border-slate-200">
                <th class="py-2.5 px-3">صفحه</th>
                <th class="py-2.5 px-3">فارسی</th>
                <th class="py-2.5 px-3">انگلیسی</th>
                <th class="py-2.5 px-3">عربی</th>
                <th class="py-2.5 px-3">عنوان سئو</th>
                <th class="py-2.5 px-3">توضیح متا</th>
                <th class="py-2.5 px-3 text-left">اقدام</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="p in seoAudit.pages" :key="p.slug" class="hover:bg-slate-50">
                <td class="py-2.5 px-3">
                  <div class="font-bold text-slate-900">{{ p.title }}</div>
                  <div class="text-[11px] text-slate-500 font-mono" dir="ltr">/{{ p.slug === 'home' ? '' : p.slug }}</div>
                </td>
                <td class="py-2.5 px-3">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-bold" :class="p.hasFa ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'">
                    {{ p.hasFa ? 'دارد' : 'خالی' }}
                  </span>
                </td>
                <td class="py-2.5 px-3">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-bold" :class="p.hasEn ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'">
                    {{ p.hasEn ? 'ترجمه‌شده' : 'نیاز به ترجمه' }}
                  </span>
                </td>
                <td class="py-2.5 px-3">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-bold" :class="p.hasAr ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'">
                    {{ p.hasAr ? 'ترجمه‌شده' : 'نیاز به ترجمه' }}
                  </span>
                </td>
                <td class="py-2.5 px-3">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-bold" :class="p.hasSeoTitle ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'">
                    {{ p.hasSeoTitle ? 'اختصاصی' : 'پیش‌فرض' }}
                  </span>
                </td>
                <td class="py-2.5 px-3">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-bold" :class="p.hasSeoDesc ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'">
                    {{ p.hasSeoDesc ? 'اختصاصی' : 'پیش‌فرض' }}
                  </span>
                </td>
                <td class="py-2.5 px-3 text-left">
                  <NuxtLink
                    :to="`/dash/content?slug=${encodeURIComponent(p.slug)}`"
                    class="px-2.5 py-1 rounded-lg bg-najmgreen/20 hover:bg-najmgreen/30 text-emerald-700 text-[11px] font-bold inline-block"
                  >
                    ویرایش سئو و متن
                  </NuxtLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <!-- Error & Mobile Diagnostics -->
        <div class="lg:col-span-2 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 class="text-sm font-bold text-slate-900">رصد خطاهای فنی و مشکلات نمایش موبایل</h3>
              <p class="text-xs text-slate-500">خطاهای جاوااسکریپت و مشکلات چیدمان/زوم گزارش‌شده توسط مرورگر کاربران واقعی</p>
            </div>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold" :class="(stats.error_diagnostics?.length || 0) === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'">
              {{ (stats.error_diagnostics?.length || 0) === 0 ? 'بدون خطا ✓' : `${formatFaNumber(stats.error_diagnostics?.length || 0)} مورد` }}
            </span>
          </div>

          <div v-if="!stats.error_diagnostics || stats.error_diagnostics.length === 0" class="py-6 text-center text-xs text-slate-400">
            هیچ خطای فنی یا مشکل نمایشی در این بازه زمانی ثبت نشده است.
          </div>

          <div v-else class="divide-y divide-slate-100">
            <div
              v-for="(err, idx) in stats.error_diagnostics"
              :key="idx"
              class="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div class="min-w-0 space-y-0.5">
                <div class="flex items-center gap-2">
                  <span
                    class="px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0"
                    :class="err.type === 'ui_error' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-amber-50 text-amber-700 border border-amber-200'"
                  >
                    {{ err.type === 'ui_error' ? 'خطای JS' : 'مشکل موبایل' }}
                  </span>
                  <span class="font-mono text-slate-800 truncate" dir="ltr">{{ err.message }}</span>
                </div>
                <div class="text-[11px] font-mono text-slate-400" dir="ltr">{{ err.url }}</div>
              </div>
              <span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold shrink-0">
                {{ formatFaNumber(err.count) }} بار
              </span>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- TAB 4.2: PERSONS & PROFILES (PostHog Persons Parity) -->
    <template v-if="activeTab === 'visitors'">
      <DashTelemetryVisitors
        :visitors="visitorsList"
        :loading="visitorsLoading && visitorsList.length === 0"
        :auth-headers="getAuthHeaders()"
        :show-excluded="showExcludedVisitors"
        :current-fingerprint="ownerStatus.fingerprint || ''"
        :focus-key="visitorFocusKey"
        :focus-trigger="visitorFocusTrigger"
        @refresh="fetchVisitors"
        @open-session="openSessionDrawer"
        @open-alias-modal="openAliasModal"
        @toggle-show-excluded="toggleShowExcludedVisitors"
        @toggle-exclude="onToggleExcludeDevice"
      />
    </template>

    <!-- TAB 4.5: FUNNEL, RETENTION & WEB VITALS (PostHog Parity) -->
    <template v-if="activeTab === 'funnel'">
      <div class="space-y-6">
        <!-- Retention & Real-User Web Vitals KPIs -->
        <div class="grid grid-cols-2 lg:grid-cols-6 gap-3">
          <div class="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
            <span class="text-xs text-slate-500">کاربران یکتا (Unique Visitors)</span>
            <div class="text-2xl font-bold font-mono text-emerald-700">{{ formatFaNumber(stats.unique_visitors ?? stats.total_sessions) }}</div>
            <p class="text-[11px] text-slate-400">اثرانگشت دستگاه‌های متمایز</p>
          </div>
          <div class="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
            <span class="text-xs text-slate-500">کاربران بازگشتی (Retention)</span>
            <div class="text-2xl font-bold font-mono text-sky-700">
              {{ formatFaNumber(stats.returning_visitors ?? 0) }}
              <span class="text-xs font-normal text-slate-500">({{ formatFaNumber(stats.returning_rate_pct ?? 0) }}٪)</span>
            </div>
            <p class="text-[11px] text-slate-400">بیش از یک نشست در سایت</p>
          </div>
          <div class="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
            <span class="text-xs text-slate-500">سرعت بارگذاری (LCP)</span>
            <div class="text-xl font-bold font-mono" :class="(stats.web_vitals?.avg_lcp_ms ?? 0) <= 2500 ? 'text-emerald-700' : (stats.web_vitals?.avg_lcp_ms ?? 0) <= 4000 ? 'text-amber-700' : 'text-rose-700'">
              {{ stats.web_vitals?.avg_lcp_ms != null ? `${formatFaNumber(stats.web_vitals.avg_lcp_ms)} ms` : 'در حال جمع‌آوری' }}
            </div>
            <p class="text-[11px] text-slate-400">استاندارد سبز: زیر ۲٫۵ ثانیه</p>
          </div>
          <div class="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
            <span class="text-xs text-slate-500">پاسخگویی تعامل (INP)</span>
            <div class="text-xl font-bold font-mono" :class="(stats.web_vitals?.avg_inp_ms ?? 0) <= 200 ? 'text-emerald-700' : (stats.web_vitals?.avg_inp_ms ?? 0) <= 500 ? 'text-amber-700' : 'text-rose-700'">
              {{ stats.web_vitals?.avg_inp_ms != null ? `${formatFaNumber(stats.web_vitals.avg_inp_ms)} ms` : 'در حال جمع‌آوری' }}
            </div>
            <p class="text-[11px] text-slate-400">استاندارد سبز: زیر ۲۰۰ میلی‌ثانیه</p>
          </div>
          <div class="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
            <span class="text-xs text-slate-500">پایداری چیدمان (CLS)</span>
            <div class="text-xl font-bold font-mono" :class="(stats.web_vitals?.avg_cls ?? 0) <= 0.1 ? 'text-emerald-700' : 'text-amber-700'">
              {{ stats.web_vitals?.avg_cls != null ? formatFaNumber(stats.web_vitals.avg_cls) : 'در حال جمع‌آوری' }}
            </div>
            <p class="text-[11px] text-slate-400">استاندارد سبز: زیر ۰٫۱</p>
          </div>
          <div class="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
            <span class="text-xs text-slate-500">پاسخ سرور (TTFB)</span>
            <div class="text-xl font-bold font-mono" :class="(stats.web_vitals?.avg_ttfb_ms ?? 0) <= 800 ? 'text-emerald-700' : 'text-amber-700'">
              {{ stats.web_vitals?.avg_ttfb_ms != null ? `${formatFaNumber(stats.web_vitals.avg_ttfb_ms)} ms` : 'در حال جمع‌آوری' }}
            </div>
            <p class="text-[11px] text-slate-400">استاندارد سبز: زیر ۸۰۰ میلی‌ثانیه</p>
          </div>
        </div>

        <!-- 4-Stage Conversion Funnel -->
        <div class="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 class="text-sm font-bold text-slate-900">مسیر تبدیل بازدیدکننده به مشتری</h3>
              <p class="text-xs text-slate-500">نرخ عبور کاربران از ورود تا بررسی محصول، تعامل و ثبت استعلام/تماس</p>
            </div>
          </div>

          <div class="space-y-3">
            <div
              v-for="(stage, sIdx) in (stats.conversion_funnel || [])"
              :key="stage.step"
              class="space-y-1.5"
            >
              <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-slate-800">{{ formatFaNumber(sIdx + 1) }}. {{ stage.label }}</span>
                <span class="font-mono font-bold text-emerald-700">
                  {{ formatFaNumber(stage.count) }} نشست ({{ formatFaNumber(stage.percentage) }}٪)
                </span>
              </div>
              <div class="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                <div
                  class="h-full rounded-full bg-gradient-to-l from-najmgreen to-emerald-400 transition-all duration-500"
                  :style="{ width: `${Math.max(stage.percentage, stage.count > 0 ? 4 : 0)}%` }"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Locale Breakdown -->
        <div class="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
          <h3 class="text-sm font-bold text-slate-900">زبان بازدیدکنندگان (فارسی / انگلیسی / عربی)</h3>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div
              v-for="loc in (stats.locale_breakdown || [])"
              :key="loc.locale"
              class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
            >
              <span class="text-xs font-bold text-slate-800">{{ loc.locale === 'FA' ? 'فارسی (FA)' : loc.locale === 'AR' ? 'عربی (AR)' : 'انگلیسی (EN)' }}</span>
              <span class="text-xs font-mono font-bold text-emerald-700">{{ formatFaNumber(loc.count) }} ({{ formatFaNumber(loc.percentage) }}٪)</span>
            </div>
          </div>
        </div>
        <!-- Error & Mobile Diagnostics -->
        <div class="lg:col-span-2 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 class="text-sm font-bold text-slate-900">رصد خطاهای فنی و مشکلات نمایش موبایل</h3>
              <p class="text-xs text-slate-500">خطاهای جاوااسکریپت و مشکلات چیدمان/زوم گزارش‌شده توسط مرورگر کاربران واقعی</p>
            </div>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold" :class="(stats.error_diagnostics?.length || 0) === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'">
              {{ (stats.error_diagnostics?.length || 0) === 0 ? 'بدون خطا ✓' : `${formatFaNumber(stats.error_diagnostics?.length || 0)} مورد` }}
            </span>
          </div>

          <div v-if="!stats.error_diagnostics || stats.error_diagnostics.length === 0" class="py-6 text-center text-xs text-slate-400">
            هیچ خطای فنی یا مشکل نمایشی در این بازه زمانی ثبت نشده است.
          </div>

          <div v-else class="divide-y divide-slate-100">
            <div
              v-for="(err, idx) in stats.error_diagnostics"
              :key="idx"
              class="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div class="min-w-0 space-y-0.5">
                <div class="flex items-center gap-2">
                  <span
                    class="px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0"
                    :class="err.type === 'ui_error' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-amber-50 text-amber-700 border border-amber-200'"
                  >
                    {{ err.type === 'ui_error' ? 'خطای JS' : 'مشکل موبایل' }}
                  </span>
                  <span class="font-mono text-slate-800 truncate" dir="ltr">{{ err.message }}</span>
                </div>
                <div class="text-[11px] font-mono text-slate-400" dir="ltr">{{ err.url }}</div>
              </div>
              <span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold shrink-0">
                {{ formatFaNumber(err.count) }} بار
              </span>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Alias Editing Modal -->
    <div
      v-if="isAliasModalOpen"
      @click.self="isAliasModalOpen = false"
      class="fixed inset-0 bg-slate-900/45 backdrop-blur-sm z-[1000001] flex items-center justify-center p-4"
    >
      <div class="w-full max-w-sm max-h-[90dvh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xl">
        <div class="space-y-1">
          <h4 class="text-sm font-bold text-slate-900 flex items-center gap-2">
            <AdminIcon name="pencil" class="w-4 h-4 text-emerald-700" />
            نام‌گذاری و لیبل دستگاه / شبکه
          </h4>
          <p class="text-[11px] text-slate-500 font-mono break-all" dir="ltr">{{ targetFpToAlias }}</p>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="preset in dynamicAliasPresets"
            :key="preset"
            type="button"
            @click="aliasInputText = preset"
            class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200 text-[11px] font-bold text-slate-600 transition cursor-pointer"
          >
            {{ preset }}
          </button>
        </div>
        <input
          v-model="aliasInputText"
          type="text"
          placeholder="مثال: لپ‌تاپ خودم، گوشی خودم، دفتر..."
          class="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
          @keyup.enter="saveAlias"
        />
        <div class="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            @click="isAliasModalOpen = false"
            class="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold transition hover:bg-slate-200 cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="button"
            @click="saveAlias"
            class="px-4 py-1.5 rounded-xl bg-najmgreen text-white text-xs font-bold transition hover:bg-emerald-700 cursor-pointer"
          >
            ذخیره لیبل
          </button>
        </div>
      </div>
    </div>

    <!-- Excluded Devices & IP Networks Manager Modal -->
    <div
      v-if="excludedModalOpen"
      @click.self="excludedModalOpen = false"
      class="fixed inset-0 bg-slate-900/45 backdrop-blur-sm z-[1000000] flex items-center justify-center p-4"
    >
      <div class="w-full max-w-2xl max-h-[88dvh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div>
            <h4 class="text-sm font-black text-slate-900">مدیریت دستگاه‌ها و شبکه‌های مستثنی‌شده</h4>
            <p class="text-[11px] text-slate-500 mt-0.5">
              {{ formatFaNumber(ownerRegistry.fingerprints.length) }} دستگاه و {{ formatFaNumber(ownerRegistry.ipHashes.length) }} شبکه در لیست مستثنی‌ها ثبت شده‌اند.
            </p>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="openSelfInVisitors"
              class="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold transition cursor-pointer whitespace-nowrap"
            >
              نمایش خودم در تب اشخاص ←
            </button>
            <button
              type="button"
              @click="excludedModalOpen = false"
              class="p-1.5 rounded-lg bg-white hover:bg-slate-200 border border-slate-200 text-slate-500 cursor-pointer"
              aria-label="بستن"
            >
              <AdminIcon name="x" class="w-4 h-4" />
            </button>
          </div>
        </div>

        <div class="p-5 overflow-y-auto space-y-5 custom-scrollbar">
          <!-- Devices / Fingerprints -->
          <section class="space-y-2.5">
            <div class="flex items-center justify-between">
              <h5 class="text-xs font-black text-slate-800">
                دستگاه‌های مستثنی‌شده ({{ formatFaNumber(ownerRegistry.fingerprints.length) }})
              </h5>
            </div>
            <div v-if="ownerRegistry.fingerprints.length === 0" class="text-[11px] text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-xl p-4 text-center">
              هنوز هیچ دستگاهی در لیست مستثنی‌ها نیست.
            </div>
            <div v-else class="space-y-2">
              <div
                v-for="fp in ownerRegistry.fingerprints"
                :key="fp"
                class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border transition"
                :class="fp === ownerStatus.fingerprint ? 'bg-emerald-50/70 border-emerald-300' : 'bg-slate-50 border-slate-200'"
              >
                <div class="min-w-0 space-y-1">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="text-xs font-black text-slate-900">
                      {{ getAliasFor(fp) || 'بدون نام (لیبل بذارید)' }}
                    </span>
                    <span
                      v-if="fp === ownerStatus.fingerprint"
                      class="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold"
                    >
                      این دستگاه (خودم)
                    </span>
                  </div>
                  <div class="text-[11px] font-mono text-slate-500 break-all" dir="ltr">{{ fp }}</div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    @click="focusExcludedInVisitors(fp)"
                    class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-bold text-emerald-800 cursor-pointer"
                    title="مشاهده موقت این دستگاه در تب اشخاص بدون حذف استثنا"
                  >
                    👁 مشاهده
                  </button>
                  <button
                    type="button"
                    @click="openAliasModal(fp)"
                    class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-[11px] font-bold text-slate-700 cursor-pointer"
                  >
                    ✏️ نام / لیبل
                  </button>
                  <button
                    type="button"
                    @click="onToggleExcludeDevice({ fingerprint: fp, action: 'include' })"
                    class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[11px] font-bold text-rose-700 cursor-pointer"
                  >
                    حذف استثنا
                  </button>
                </div>
              </div>
            </div>
          </section>

          <!-- IP Networks -->
          <section class="space-y-2.5">
            <div class="flex items-center justify-between">
              <h5 class="text-xs font-black text-slate-800">
                شبکه‌ها و IPهای مستثنی‌شده ({{ formatFaNumber(ownerRegistry.ipHashes.length) }})
              </h5>
            </div>
            <div v-if="ownerRegistry.ipHashes.length === 0" class="text-[11px] text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-xl p-4 text-center">
              هنوز هیچ شبکه‌ای در لیست مستثنی‌ها نیست.
            </div>
            <div v-else class="space-y-2">
              <div
                v-for="ipHash in ownerRegistry.ipHashes"
                :key="ipHash"
                class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border transition"
                :class="ipHash === ownerStatus.ip_hash ? 'bg-emerald-50/70 border-emerald-300' : 'bg-slate-50 border-slate-200'"
              >
                <div class="min-w-0 space-y-1">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="text-xs font-black text-slate-900">
                      {{ ownerRegistry.ipMeta?.[ipHash]?.label || getAliasFor(ipHash) || 'بدون نام (شبکه)' }}
                    </span>
                    <span
                      v-if="ipHash === ownerStatus.ip_hash"
                      class="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold"
                    >
                      شبکه فعلی من
                    </span>
                    <span
                      v-if="ownerRegistry.ipMeta?.[ipHash]?.auto"
                      class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold"
                    >
                      خودکار
                    </span>
                  </div>
                  <div class="text-[11px] font-mono text-slate-500 break-all" dir="ltr">ip_hash: {{ ipHash }}</div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    @click="focusExcludedInVisitors(ipHash)"
                    class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-bold text-emerald-800 cursor-pointer"
                    title="مشاهده موقت این شبکه در تب اشخاص بدون حذف استثنا"
                  >
                    👁 مشاهده
                  </button>
                  <button
                    type="button"
                    @click="openAliasModal(ipHash)"
                    class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-[11px] font-bold text-slate-700 cursor-pointer"
                  >
                    ✏️ نام / لیبل
                  </button>
                  <button
                    type="button"
                    @click="onToggleExcludeDevice({ ip_hash: ipHash, action: 'include' })"
                    class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[11px] font-bold text-rose-700 cursor-pointer"
                  >
                    حذف استثنا
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
    <!-- Session Step-by-Step Timeline Drawer -->
    <DashSessionDrawer v-model="sessionDrawerOpen" :session-id="selectedSessionId" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, defineAsyncComponent, onMounted, onBeforeUnmount } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import type { TrafficStatsOverview, SessionSummary, LiveRealTimeStats, UniqueVisitorSummary } from '~/types/telemetry'

const DashSessionDrawer = defineAsyncComponent(() => import('~/components/dash/telemetry/DashSessionDrawer.vue'))
const DashTelemetryHeatmap = defineAsyncComponent(() => import('~/components/dash/telemetry/DashTelemetryHeatmap.vue'))
const DashTelemetryJourneys = defineAsyncComponent(() => import('~/components/dash/telemetry/DashTelemetryJourneys.vue'))
const DashTelemetryLive = defineAsyncComponent(() => import('~/components/dash/telemetry/DashTelemetryLive.vue'))
const DashTelemetryVisitors = defineAsyncComponent(() => import('~/components/dash/telemetry/DashTelemetryVisitors.vue'))
import {
  saveFingerprintAlias,
  getStoredAliases
} from '~/composables/useFriendlyFingerprint'

definePageMeta({
  layout: 'dash'
})

const activeTab = ref<'overview' | 'heatmaps' | 'journeys' | 'live' | 'visitors' | 'funnel' | 'seo'>('overview')
const visitorsList = ref<UniqueVisitorSummary[]>([])
const visitorsLoading = ref(false)
const syncHealth = ref<{ mode?: string; pendingRetryCount?: number; lastHydrateAt?: number; lastSyncAt?: number } | null>(null)
const selectedTimeRange = ref<'1h' | '2h' | '4h' | '24h' | '7d' | '30d' | 'all'>('all')
const excludeAdmin = ref(true)
const loading = ref(false)
const liveLoading = ref(false)
const seoLoading = ref(false)
const savingTelemetryCfg = ref(false)
const autoSwitchedNotice = ref('')

const telemetryCfg = ref<{ basicAnalytics: boolean; exoticTelemetry: boolean }>({
  basicAnalytics: true,
  exoticTelemetry: false
})

const ownerStatus = ref<{ is_recognized: boolean; visitor_id?: string; fingerprint?: string; ip_hash?: string }>({
  is_recognized: true
})
const ownerRegistry = ref<{
  visitorIds: string[]
  fingerprints: string[]
  ipHashes: string[]
  autoExcludeOwnerIp: boolean
  aliases?: Record<string, string>
  ipMeta?: Record<string, { label?: string; updatedAt?: string; auto?: boolean }>
}>({
  visitorIds: [],
  fingerprints: [],
  ipHashes: [],
  autoExcludeOwnerIp: false,
  aliases: {},
  ipMeta: {}
})
const showExcludedVisitors = ref(false)
const excludedModalOpen = ref(false)
const visitorFocusKey = ref('')
const visitorFocusTrigger = ref(0)
const aliasPresets = ['لپ‌تاپ خودم', 'گوشی خودم', 'آی‌پی دفتر', 'تیم فروش', 'تست ادمین']
const dynamicAliasPresets = computed(() => {
  const names = new Set<string>()
  const key = targetFpToAlias.value
  const visitorMatch = visitorsList.value.find((v) => v.fingerprint === key || v.visitor_id === key || v.ip_hash === key) as any
  if (visitorMatch?.network_label) names.add(String(visitorMatch.network_label))
  Object.values(ownerRegistry.value.ipMeta || {}).forEach((m: any) => {
    if (m?.label && m.label !== 'شبکه ادمین (خودکار)') names.add(String(m.label))
  })
  aliasPresets.forEach((p) => names.add(p))
  return Array.from(names).slice(0, 8)
})

const seoAudit = ref<{
  summary: {
    totalPages: number
    seoReadyCount: number
    trilingualCount: number
    sitemapUrls: number
    schemaTypes: string[]
  }
  pages: any[]
}>({
  summary: {
    totalPages: 0,
    seoReadyCount: 0,
    trilingualCount: 0,
    sitemapUrls: 141,
    schemaTypes: []
  },
  pages: []
})

const activeUserFilter = ref('')
const activeUtmFilter = ref('')
const excludedFpsList = ref<string[]>([])
const excludedPagesList = ref<string[]>([])

// Live mode timer
const liveRefreshInterval = ref(5)
let liveTimer: any = null

// Alias modal state
const isAliasModalOpen = ref(false)
const targetFpToAlias = ref('')
const aliasInputText = ref('')

const timeRangeOptions: Array<{ label: string; short: string; value: '1h' | '2h' | '4h' | '24h' | '7d' | '30d' | 'all' }> = [
  { label: '۱ ساعت گذشته', short: '۱س', value: '1h' },
  { label: '۲ ساعت گذشته', short: '۲س', value: '2h' },
  { label: '۴ ساعت گذشته', short: '۴س', value: '4h' },
  { label: '۲۴ ساعت گذشته', short: '۲۴س', value: '24h' },
  { label: '۷ روز گذشته', short: '۷ر', value: '7d' },
  { label: '۳۰ روز گذشته', short: '۳۰ر', value: '30d' },
  { label: 'کل تاریخچه', short: 'همه', value: 'all' }
]

// Client-side stale-while-revalidate cache (memory + sessionStorage)
const TRAFFIC_CACHE_TTL_MS = 3 * 60 * 1000
const trafficMemCache = new Map<string, { stats: Partial<TrafficStatsOverview>; sessions: SessionSummary[]; syncHealth?: any; ts: number }>()
const visitorsMemCache = new Map<string, { visitors: UniqueVisitorSummary[]; ts: number }>()
const cachedRangeKeys = ref<Record<string, boolean>>({})
const visitorsCacheVersion = ref(0)
let sliderDebounceTimer: ReturnType<typeof setTimeout> | null = null

const RANGE_WINDOW_MS: Record<string, number> = {
  '1h': 1 * 3600 * 1000,
  '2h': 2 * 3600 * 1000,
  '4h': 4 * 3600 * 1000,
  '24h': 24 * 3600 * 1000,
  '7d': 7 * 86400 * 1000,
  '30d': 30 * 86400 * 1000
}

// Per-range unique visitor count & total active duration (zero extra requests:
// derived from cached 'all' baseline when available, else exact per-range cache entries)
const timeRangeStats = computed<Record<string, { visitors: number; durationSec: number }>>(() => {
  void visitorsCacheVersion.value
  const out: Record<string, { visitors: number; durationSec: number }> = {}
  const now = Date.now()
  const allKey = getVisitorsCacheKey('all')
  const allCached = visitorsMemCache.get(allKey)?.visitors
  const baseline = allCached && allCached.length > 0 ? allCached : (selectedTimeRange.value === 'all' ? visitorsList.value : null)

  for (const opt of timeRangeOptions) {
    const r = opt.value
    const exactCached = visitorsMemCache.get(getVisitorsCacheKey(r))?.visitors
    if (exactCached) {
      let dur = 0
      for (const v of exactCached) dur += Math.max(0, Number(v.total_duration_sec || 0))
      out[r] = { visitors: exactCached.length, durationSec: dur }
      continue
    }
    if (baseline) {
      const win = RANGE_WINDOW_MS[r]
      const list = win
        ? baseline.filter((v) => {
            const t = new Date(v.last_seen || v.first_seen || 0).getTime()
            return Number.isFinite(t) && now - t <= win
          })
        : baseline
      let dur = 0
      for (const v of list) dur += Math.max(0, Number(v.total_duration_sec || 0))
      out[r] = { visitors: list.length, durationSec: dur }
    } else if (r === selectedTimeRange.value && visitorsList.value.length > 0) {
      let dur = 0
      for (const v of visitorsList.value) dur += Math.max(0, Number(v.total_duration_sec || 0))
      out[r] = { visitors: visitorsList.value.length, durationSec: dur }
    }
  }
  return out
})

function getTrafficCacheKey(range = selectedTimeRange.value): string {
  return `${range}|${showExcludedVisitors.value ? 'inc' : 'exc'}|${excludeAdmin.value ? '1' : '0'}|${activeUtmFilter.value || ''}`
}

function getVisitorsCacheKey(range = selectedTimeRange.value): string {
  return `${range}|${showExcludedVisitors.value ? 'inc' : 'exc'}|${excludeAdmin.value ? '1' : '0'}`
}

function readTrafficCache(key: string) {
  const mem = trafficMemCache.get(key)
  if (mem) return mem
  if (typeof sessionStorage !== 'undefined') {
    try {
      const raw = sessionStorage.getItem(`najm_tc_${key}`)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed && parsed.stats) {
          trafficMemCache.set(key, parsed)
          return parsed
        }
      }
    } catch {}
  }
  return null
}

function writeTrafficCache(key: string, data: { stats: Partial<TrafficStatsOverview>; sessions: SessionSummary[]; syncHealth?: any; ts: number }) {
  trafficMemCache.set(key, data)
  const rangePart = key.split('|')[0]
  cachedRangeKeys.value = { ...cachedRangeKeys.value, [rangePart]: true }
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem(`najm_tc_${key}`, JSON.stringify(data))
    } catch {}
  }
}

function readVisitorsCache(key: string) {
  const mem = visitorsMemCache.get(key)
  if (mem) return mem
  if (typeof sessionStorage !== 'undefined') {
    try {
      const raw = sessionStorage.getItem(`najm_vc_${key}`)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed && Array.isArray(parsed.visitors)) {
          visitorsMemCache.set(key, parsed)
          return parsed
        }
      }
    } catch {}
  }
  return null
}

function writeVisitorsCache(key: string, visitors: UniqueVisitorSummary[]) {
  const entry = { visitors, ts: Date.now() }
  visitorsMemCache.set(key, entry)
  visitorsCacheVersion.value++
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem(`najm_vc_${key}`, JSON.stringify(entry))
    } catch {}
  }
}

function hasRangeCached(range: string): boolean {
  return Boolean(cachedRangeKeys.value[range])
}

function hydrateFromCacheForRange(range: string): boolean {
  const tKey = getTrafficCacheKey(range)
  const tc = readTrafficCache(tKey)
  if (tc) {
    stats.value = tc.stats
    if (Array.isArray(tc.sessions)) sessions.value = tc.sessions
    if (tc.syncHealth) syncHealth.value = tc.syncHealth
    trafficHydrated.value = true
    cachedRangeKeys.value = { ...cachedRangeKeys.value, [range]: true }
  }
  const vKey = getVisitorsCacheKey(range)
  const vc = readVisitorsCache(vKey)
  if (vc) {
    visitorsList.value = vc.visitors
  }
  return Boolean(tc)
}

function forceRefreshAll() {
  void fetchData(false)
  if (activeTab.value === 'visitors') {
    void fetchVisitors(true)
  } else if (activeTab.value === 'live') {
    void fetchLiveStats(false)
  }
}

import { useDashboardState, useDashboardHydrated } from '~/composables/useDashboardCache'

const trafficHydrated = useDashboardHydrated('dash-traffic')
const stats = useDashboardState<Partial<TrafficStatsOverview>>('dash-traffic-stats', () => ({
  total_sessions: 0,
  total_pageviews: 0,
  total_events: 0,
  avg_duration_sec: 0,
  bounce_rate_pct: 0,
  source_breakdown: [],
  device_breakdown: [],
  browser_breakdown: [],
  page_interactions: [],
  top_clicked_targets: [],
  debounce_stats: {
    total_debounced_scrolls: 0,
    avg_dwell_before_stop: 0,
    hesitations: 0
  }
}))

const sessions = useDashboardState<SessionSummary[]>('dash-traffic-sessions', () => [])

const executiveInsights = computed(() => {
  const highIntentNotConverted = sessions.value.filter((s: any) => {
    const hasConversion = Array.isArray(s.journey_steps) && s.journey_steps.some((st: any) => st.type === 'conversion')
    return !hasConversion && (s.duration_sec >= 45 || (s.page_count || 0) >= 3)
  }).length

  const topLandingUrl = stats.value?.top_landing_pages?.[0]?.path || stats.value?.top_landing_pages?.[0]?.url || '/'
  const hours = Array.isArray(stats.value?.hourly_timeline) ? stats.value.hourly_timeline : []
  let peak = { hour: -1, count: 0 }
  for (const h of hours) {
    if ((h.count || 0) > peak.count) peak = { hour: h.hour, count: h.count }
  }
  const peakHourLabel = peak.hour >= 0 ? `${formatFaNumber(peak.hour)}:۰۰` : 'نامشخص'

  return { highIntentNotConverted, topLandingUrl, peakHourLabel }
})

const liveStats = ref<LiveRealTimeStats>({
  active_visitors: 0,
  active_sessions: [],
  live_events: [],
  active_pages: [],
  timestamp: ''
})

function switchTab(tab: 'overview' | 'heatmaps' | 'journeys' | 'live' | 'visitors' | 'funnel' | 'seo') {
  activeTab.value = tab
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('najm_traffic_tab', tab)
  }
  if (tab === 'live') {
    fetchLiveStats()
    startLivePolling()
  } else {
    stopLivePolling()
  }
  if (tab === 'visitors' && visitorsList.value.length === 0) {
    fetchVisitors()
  }
  if (tab === 'seo' && seoAudit.value.pages.length === 0) {
    fetchSeoAudit()
  }
}

async function warmAllVisitorsBaseline() {
  try {
    const allKey = getVisitorsCacheKey('all')
    const cached = readVisitorsCache(allKey)
    if (cached && cached.visitors.length > 0 && Date.now() - cached.ts < TRAFFIC_CACHE_TTL_MS) {
      visitorsCacheVersion.value++
      return
    }
    const params = new URLSearchParams()
    if (showExcludedVisitors.value) {
      params.set('include_excluded', 'true')
      params.set('exclude_admin', 'false')
    } else {
      params.set('exclude_admin', excludeAdmin.value ? 'true' : 'false')
      if (excludedFpsList.value.length > 0) params.set('exclude_fps', excludedFpsList.value.join(','))
    }
    params.set('time_range', 'all')
    params.set('limit', '300')
    if (excludedPagesList.value.length > 0) params.set('exclude_pages', excludedPagesList.value.join(','))
    if (activeUtmFilter.value) params.set('filter_utm', activeUtmFilter.value)
    const res = await $fetch<{ visitors?: UniqueVisitorSummary[] }>(`/api/analytics/visitors?${params.toString()}`, {
      credentials: 'include',
      headers: getAuthHeaders()
    })
    if (Array.isArray(res?.visitors)) {
      writeVisitorsCache(allKey, res.visitors)
    }
  } catch {}
}

async function fetchVisitors(force = false) {
  const cacheKey = getVisitorsCacheKey()
  const cached = readVisitorsCache(cacheKey)
  if (cached && cached.visitors.length > 0 && visitorsList.value.length === 0) {
    visitorsList.value = cached.visitors
  }
  if (!force && cached && Date.now() - cached.ts < TRAFFIC_CACHE_TTL_MS) {
    visitorsList.value = cached.visitors
    return
  }
  visitorsLoading.value = true
  try {
    const params = new URLSearchParams()
    if (showExcludedVisitors.value) {
      params.set('include_excluded', 'true')
      params.set('exclude_admin', 'false')
    } else {
      params.set('exclude_admin', excludeAdmin.value ? 'true' : 'false')
      if (excludedFpsList.value.length > 0) params.set('exclude_fps', excludedFpsList.value.join(','))
    }
    params.set('time_range', selectedTimeRange.value)
    if (excludedPagesList.value.length > 0) params.set('exclude_pages', excludedPagesList.value.join(','))
    if (activeUtmFilter.value) params.set('filter_utm', activeUtmFilter.value)
    const res = await $fetch<{ visitors?: UniqueVisitorSummary[] }>(`/api/analytics/visitors?${params.toString()}`, {
      credentials: 'include',
      headers: getAuthHeaders()
    })
    if (Array.isArray(res?.visitors)) {
      visitorsList.value = res.visitors
      writeVisitorsCache(cacheKey, res.visitors)
    }
  } catch {
  } finally {
    visitorsLoading.value = false
  }
}

function toggleShowExcludedVisitors() {
  showExcludedVisitors.value = !showExcludedVisitors.value
  if (!showExcludedVisitors.value) {
    visitorFocusKey.value = ''
  }
  fetchData(true)
  fetchVisitors()
  fetchLiveStats(true)
}

function focusExcludedInVisitors(key?: string) {
  excludedModalOpen.value = false
  showExcludedVisitors.value = true
  visitorFocusKey.value = key || ''
  visitorFocusTrigger.value++
  activeTab.value = 'visitors'
  fetchVisitors()
}

function openSelfInVisitors() {
  focusExcludedInVisitors(ownerStatus.value.fingerprint || '')
}

function getAliasFor(key?: string): string {
  if (!key) return ''
  const serverAlias = ownerRegistry.value.aliases?.[key]
  if (serverAlias) return serverAlias
  const localAliases = getStoredAliases()
  return localAliases[key] || ''
}

async function fetchTelemetryConfig() {
  try {
    const cfg = await $fetch<{ basicAnalytics: boolean; exoticTelemetry: boolean }>('/api/analytics/config')
    if (cfg) telemetryCfg.value = cfg
  } catch {}
}

async function fetchOwnerStatus() {
  try {
    const res = await $fetch<any>('/api/analytics/owner', {
      credentials: 'include',
      headers: getAuthHeaders()
    })
    if (res?.current_actor) ownerStatus.value = res.current_actor
    if (res?.registry) ownerRegistry.value = res.registry
  } catch {}
}

async function toggleAutoExcludeIp() {
  try {
    const res = await $fetch<any>('/api/analytics/exclude-device', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: { auto_exclude_ip: ownerRegistry.value.autoExcludeOwnerIp }
    })
    if (res?.owner_registry) ownerRegistry.value = res.owner_registry
    fetchData(true)
    fetchLiveStats(true)
  } catch {}
}

async function saveTelemetryConfig() {
  savingTelemetryCfg.value = true
  try {
    const res = await $fetch<{ ok: boolean; config: { basicAnalytics: boolean; exoticTelemetry: boolean } }>('/api/admin/analytics/config', {
      method: 'PATCH',
      body: telemetryCfg.value
    })
    if (res?.config) telemetryCfg.value = res.config
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'تنظیمات رصد و سرعت ذخیره شد.' } }))
  } catch (err: any) {
    await fetchTelemetryConfig()
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: err?.data?.statusMessage || 'ذخیره تنظیمات ناموفق بود.' } }))
  } finally {
    savingTelemetryCfg.value = false
  }
}

function exportStatsCsv() {
  if (typeof window === 'undefined') return
  const rows: string[][] = [
    ['Metric', 'Value'],
    ['Total Sessions', String(stats.value.total_sessions || 0)],
    ['Total Pageviews', String(stats.value.total_pageviews || 0)],
    ['Unique Visitors', String(stats.value.unique_visitors ?? stats.value.total_sessions ?? 0)],
    ['Returning Visitors', String(stats.value.returning_visitors ?? 0)],
    ['Bounce Rate %', String(stats.value.bounce_rate_pct || 0)],
    ['Avg Duration (sec)', String(stats.value.avg_duration_sec || 0)]
  ]
  for (const stage of stats.value.conversion_funnel || []) {
    rows.push([`Funnel: ${stage.label}`, `${stage.count} (${stage.percentage}%)`])
  }
  for (const page of stats.value.top_landing_pages || []) {
    rows.push([`Landing Page: ${page.path}`, String(page.count)])
  }
  for (const target of stats.value.top_clicked_targets || []) {
    rows.push([`Click Target: ${target.label || target.target_id}`, String(target.count)])
  }
  const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `najm-analytics-${selectedTimeRange.value}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

async function fetchSeoAudit() {
  seoLoading.value = true
  try {
    const res = await $fetch<any>('/api/admin/seo-audit')
    if (res?.summary) seoAudit.value = res
  } catch {
  } finally {
    seoLoading.value = false
  }
}

function changeTimeRange(val: '1h' | '2h' | '4h' | '24h' | '7d' | '30d' | 'all', debounceMs = 0) {
  selectedTimeRange.value = val
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('najm_traffic_range', val)
  }
  hydrateFromCacheForRange(val)

  if (sliderDebounceTimer) {
    clearTimeout(sliderDebounceTimer)
    sliderDebounceTimer = null
  }
  const run = () => {
    void fetchData(true)
    if (activeTab.value === 'visitors') {
      void fetchVisitors(true)
    }
  }
  if (debounceMs > 0) {
    sliderDebounceTimer = setTimeout(run, debounceMs)
  } else {
    run()
  }
}

function getAuthHeaders(): Record<string, string> {
  const adminCookie = useCookie('pb_admin')
  const headers: Record<string, string> = {}
  if (adminCookie.value) {
    headers['Authorization'] = `Bearer ${adminCookie.value}`
  }
  return headers
}

const showTelemetrySettings = ref(false)
const sessionDrawerOpen = ref(false)
const selectedSessionId = ref('')
const lastUpdatedAt = ref<number>(Date.now())
const lastUpdatedLabel = ref('هم‌اکنون')
let labelTicker: any = null

const uniqueOnlineCount = computed(() => {
  const list = liveStats.value?.active_sessions || []
  if (list.length === 0) return liveStats.value?.active_visitors || 0
  return new Set(list.map((s: any) => s.visitor_id || s.fingerprint || s.ip_hash || s.session_id)).size
})

function openSessionDrawer(sessionId: string) {
  if (!sessionId) return
  selectedSessionId.value = sessionId
  sessionDrawerOpen.value = true
}

function updateLastUpdatedLabel() {
  const diffSec = Math.max(0, Math.floor((Date.now() - lastUpdatedAt.value) / 1000))
  if (diffSec < 4) {
    lastUpdatedLabel.value = 'هم‌اکنون'
  } else if (diffSec < 60) {
    lastUpdatedLabel.value = `${formatFaNumber(diffSec)} ثانیه پیش`
  } else {
    lastUpdatedLabel.value = `${formatFaNumber(Math.floor(diffSec / 60))} دقیقه پیش`
  }
}

async function fetchData(silent?: boolean | Event) {
  const cacheKey = getTrafficCacheKey()
  loading.value = true
  try {
    const headers = getAuthHeaders()
    const params = new URLSearchParams()
    if (showExcludedVisitors.value) {
      params.set('include_excluded', 'true')
      params.set('exclude_admin', 'false')
    } else {
      params.set('exclude_admin', excludeAdmin.value ? 'true' : 'false')
      if (excludedFpsList.value.length > 0) params.set('exclude_fps', excludedFpsList.value.join(','))
    }
    params.set('time_range', selectedTimeRange.value)
    if (excludedPagesList.value.length > 0) params.set('exclude_pages', excludedPagesList.value.join(','))
    if (activeUtmFilter.value) params.set('filter_utm', activeUtmFilter.value)

    const [trafficRes, sessionsRes] = await Promise.all([
      $fetch<{ stats: TrafficStatsOverview; sync_health?: any }>(`/api/analytics/traffic?${params.toString()}`, {
        credentials: 'include',
        headers
      }),
      $fetch<{ sessions: SessionSummary[] }>(`/api/analytics/sessions?limit=100&${params.toString()}`, {
        credentials: 'include',
        headers
      })
    ])

    if (trafficRes?.stats) {
      stats.value = trafficRes.stats
    }
    if (trafficRes?.sync_health) {
      syncHealth.value = trafficRes.sync_health
    }
    if (sessionsRes?.sessions) {
      sessions.value = sessionsRes.sessions
    }
    writeTrafficCache(cacheKey, {
      stats: stats.value,
      sessions: sessions.value,
      syncHealth: syncHealth.value,
      ts: Date.now()
    })
    trafficHydrated.value = true
    lastUpdatedAt.value = Date.now()
    updateLastUpdatedLabel()
  } catch (err) {
    console.error('Failed to fetch telemetry data:', err)
  } finally {
    loading.value = false
  }
}

async function fetchLiveStats(silent = false) {
  if (!silent) liveLoading.value = true
  try {
    const headers = getAuthHeaders()
    const liveParams = new URLSearchParams()
    liveParams.set('minutes', '5')
    if (showExcludedVisitors.value) {
      liveParams.set('include_excluded', 'true')
      liveParams.set('exclude_admin', 'false')
    } else {
      liveParams.set('exclude_admin', excludeAdmin.value ? 'true' : 'false')
    }
    const res = await $fetch<{ live: LiveRealTimeStats }>(`/api/analytics/live?${liveParams.toString()}`, {
      credentials: 'include',
      headers
    })
    if (res?.live) {
      liveStats.value = res.live
      lastUpdatedAt.value = Date.now()
      updateLastUpdatedLabel()
    }
  } catch (err) {
    console.error('Failed to fetch live telemetry:', err)
  } finally {
    if (!silent) liveLoading.value = false
  }
}

function startLivePolling() {
  stopLivePolling()
  const intervalSec = liveRefreshInterval.value > 0 ? liveRefreshInterval.value : 10
  let tick = 0
  liveTimer = setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return
    tick++
    fetchLiveStats(true)
    // Only poll heavy summary stats every 5s when user is actively watching live/journeys;
    // otherwise refresh gently every 30s to avoid UI churn.
    if (activeTab.value === 'live' || activeTab.value === 'journeys' || tick % 3 === 0) {
      fetchData(true)
    }
  }, intervalSec * 1000)
  if (!labelTicker) {
    labelTicker = setInterval(updateLastUpdatedLabel, 2000)
  }
}

function stopLivePolling() {
  if (liveTimer) {
    clearInterval(liveTimer)
    liveTimer = null
  }
}

function onChangeLiveInterval(val: number) {
  liveRefreshInterval.value = val
  if (val > 0) startLivePolling()
  else stopLivePolling()
}

function onFilterUser(fp: string) {
  activeUserFilter.value = activeUserFilter.value === fp ? '' : fp
}

function onFilterUtm(utm: string) {
  activeUtmFilter.value = activeUtmFilter.value === utm ? '' : utm
  fetchData()
}

async function onExcludeFp(fp: string) {
  if (!excludedFpsList.value.includes(fp)) {
    excludedFpsList.value.push(fp)
  }
  try {
    await $fetch('/api/analytics/exclude-device', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: { action: 'exclude', fingerprint: fp }
    })
    fetchOwnerStatus()
  } catch {}
  fetchData()
  fetchLiveStats(true)
}

function onExcludePage(pg: string) {
  if (!excludedPagesList.value.includes(pg)) {
    excludedPagesList.value.push(pg)
    fetchData()
  }
}

async function onToggleExcludeDevice(payload: {
  fingerprint?: string
  visitor_id?: string
  ip_hash?: string
  action: 'exclude' | 'include'
}) {
  try {
    const res = await $fetch<any>('/api/analytics/exclude-device', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: payload
    })
    if (res?.owner_registry) ownerRegistry.value = res.owner_registry
    if (Array.isArray(res?.excluded_fingerprints)) {
      excludedFpsList.value = res.excluded_fingerprints
    }
    visitorsList.value = visitorsList.value.map((v) => {
      const match =
        (payload.fingerprint && v.fingerprint === payload.fingerprint) ||
        (payload.visitor_id && v.visitor_id === payload.visitor_id) ||
        (payload.ip_hash && v.ip_hash === payload.ip_hash)
      return match ? { ...v, is_excluded: payload.action === 'exclude' } : v
    })
    window.dispatchEvent(
      new CustomEvent('toast', {
        detail: {
          type: 'success',
          text: payload.action === 'exclude' ? 'به لیست مستثنی‌ها اضافه شد.' : 'از لیست مستثنی‌ها خارج شد.'
        }
      })
    )
    fetchData(true)
    fetchVisitors()
    fetchLiveStats(true)
  } catch {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: 'به‌روزرسانی لیست مستثنی‌ها ناموفق بود.' } }))
  }
}

function openAliasModal(fp: string) {
  targetFpToAlias.value = fp
  aliasInputText.value = getAliasFor(fp) || ownerRegistry.value.ipMeta?.[fp]?.label || ''
  isAliasModalOpen.value = true
}

async function saveAlias() {
  const key = targetFpToAlias.value
  const label = aliasInputText.value.trim()
  if (key) {
    saveFingerprintAlias(key, label)
    const isIpHash = ownerRegistry.value.ipHashes.includes(key)
    if (!ownerRegistry.value.aliases) ownerRegistry.value.aliases = {}
    if (label) {
      ownerRegistry.value.aliases[key] = label
    } else {
      delete ownerRegistry.value.aliases[key]
    }
    if (isIpHash) {
      if (!ownerRegistry.value.ipMeta) ownerRegistry.value.ipMeta = {}
      const prev = ownerRegistry.value.ipMeta[key]
      ownerRegistry.value.ipMeta[key] = {
        label: label || undefined,
        updatedAt: new Date().toISOString(),
        auto: prev?.auto ?? false
      }
    }
    visitorsList.value = visitorsList.value.map((v) =>
      v.fingerprint === key || v.visitor_id === key || v.ip_hash === key ? { ...v, alias: label || undefined } : v
    )
    try {
      const body = isIpHash ? { ip_hash: key, alias: label } : { fingerprint: key, alias: label }
      const res = await $fetch<any>('/api/analytics/exclude-device', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body
      })
      if (res?.owner_registry) ownerRegistry.value = res.owner_registry
      window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'نام و لیبل ذخیره شد.' } }))
    } catch {
      window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: 'ذخیره لیبل روی سرور ناموفق بود.' } }))
    }
  }
  isAliasModalOpen.value = false
}

function formatFaNumber(num?: number): string {
  if (num == null) return '۰'
  return new Intl.NumberFormat('fa-IR').format(num)
}

function formatDurationFa(sec?: number): string {
  if (!sec || sec < 1) return '۰ ثانیه'
  if (sec < 60) return `${formatFaNumber(sec)} ثانیه`
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${formatFaNumber(m)} د ${formatFaNumber(s)} ث`
}

function getSourceColor(type?: string): string {
  switch (type) {
    case 'chatgpt': return 'bg-emerald-600'
    case 'ai_assistant': return 'bg-indigo-500'
    case 'google_organic': return 'bg-emerald-500'
    case 'google_ads': return 'bg-amber-500'
    case 'direct': return 'bg-sky-500'
    case 'referral': return 'bg-rose-500'
    case 'social': return 'bg-purple-500'
    case 'utm': return 'bg-teal-500'
    default: return 'bg-slate-400'
  }
}

onMounted(() => {
  if (typeof localStorage !== 'undefined') {
    const savedTab = localStorage.getItem('najm_traffic_tab') as any
    if (['overview', 'heatmaps', 'journeys', 'live', 'visitors', 'funnel', 'seo'].includes(savedTab)) {
      activeTab.value = savedTab
    }
    const savedRange = localStorage.getItem('najm_traffic_range') as any
    if (['1h', '2h', '4h', '24h', '7d', '30d', 'all'].includes(savedRange)) {
      selectedTimeRange.value = savedRange
    }
  }

  hydrateFromCacheForRange(selectedTimeRange.value)

  void fetchTelemetryConfig()
  void fetchOwnerStatus()
  void fetchData(true)
  void fetchLiveStats(true)
  if (activeTab.value === 'visitors') {
    void fetchVisitors(true)
  }
  void warmAllVisitorsBaseline()
  if (activeTab.value === 'seo') {
    void fetchSeoAudit()
  }

  labelTicker = setInterval(updateLastUpdatedLabel, 5000)
  startLivePolling()
})

onBeforeUnmount(() => {
  stopLivePolling()
  if (sliderDebounceTimer) {
    clearTimeout(sliderDebounceTimer)
    sliderDebounceTimer = null
  }
  if (labelTicker) {
    clearInterval(labelTicker)
    labelTicker = null
  }
})
</script>

<style scoped>
@keyframes traffic-slide {
  0% { transform: translateX(250%); }
  100% { transform: translateX(-150%); }
}
.traffic-progress-bar {
  animation: traffic-slide 1.15s ease-in-out infinite;
}
</style>
