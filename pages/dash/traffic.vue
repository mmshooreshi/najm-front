<!-- pages/dash/traffic.vue -->
<template>
  <div class="space-y-6 select-none font-d4 text-white">
    <!-- Top Header & Live Beacon -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <div class="flex items-center gap-2 flex-wrap">
          <h2 class="text-xl sm:text-2xl font-bold text-white">آمار بازدید، جست‌وجوی گوگل و رفتار کاربران</h2>
          <button
            type="button"
            @click="activeTab = 'live'"
            class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5 cursor-pointer hover:bg-emerald-500/20 transition"
          >
            <span class="relative flex h-2 w-2">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>{{ formatFaNumber(liveStats.active_visitors) }} آنلاین</span>
          </button>
        </div>
        <p class="text-xs sm:text-sm text-zinc-400 mt-1">
          مشاهده‌ی آمار بازدید صفحات، ورودی‌های گوگل، میزان اسکرول و کلیک‌های کاربران به‌صورت یکپارچه.
        </p>
      </div>

      <!-- Controls & Filter Toolbar -->
      <div class="flex flex-wrap items-center gap-2">
        <!-- Time Range Selector -->
        <div class="flex items-center p-0.5 rounded-xl bg-zinc-950 border border-white/10 text-xs">
          <button
            v-for="opt in timeRangeOptions"
            :key="opt.value"
            type="button"
            @click="changeTimeRange(opt.value)"
            class="px-2.5 py-1 rounded-lg font-bold transition cursor-pointer"
            :class="selectedTimeRange === opt.value
              ? 'bg-emerald-500 text-zinc-950 shadow-sm font-black'
              : 'text-zinc-400 hover:text-white'"
          >
            {{ opt.label }}
          </button>
        </div>

        <!-- Exclude Admin Routes Toggle -->
        <label class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-950 border border-white/10 text-xs font-semibold text-zinc-300 cursor-pointer hover:bg-zinc-800 transition">
          <input
            type="checkbox"
            v-model="excludeAdmin"
            @change="fetchData"
            class="rounded border-zinc-700 bg-zinc-800 text-emerald-500 focus:ring-0 cursor-pointer"
          />
          <span>حذف صفحات ادمین</span>
        </label>

        <!-- Refresh Button -->
        <button
          type="button"
          @click="fetchData"
          class="px-3.5 py-1.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-md"
          :disabled="loading"
        >
          <AdminIcon name="refresh" class="w-3.5 h-3.5" :class="{ 'animate-spin': loading }" />
          <span>{{ loading ? 'دریافت...' : 'بروزرسانی' }}</span>
        </button>
      </div>
    </div>

    <!-- Compact Speed & Telemetry Mode Control Bar -->
    <div class="p-3.5 rounded-2xl bg-zinc-900/80 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
      <div class="flex flex-wrap items-center gap-4">
        <label class="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            v-model="telemetryCfg.basicAnalytics"
            @change="saveTelemetryConfig"
            :disabled="savingTelemetryCfg"
            class="w-4 h-4 accent-emerald-500 cursor-pointer"
          />
          <span class="font-bold text-zinc-200">آمار پایه‌ی بازدید</span>
        </label>

        <label class="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            v-model="telemetryCfg.exoticTelemetry"
            @change="saveTelemetryConfig"
            :disabled="savingTelemetryCfg"
            class="w-4 h-4 accent-amber-500 cursor-pointer"
          />
          <span class="font-bold text-zinc-200">رصد پیشرفته (هیت‌مپ، اسکرول و نشست زنده)</span>
        </label>
      </div>

      <span class="text-[11px] text-zinc-400">
        {{ telemetryCfg.exoticTelemetry ? 'حالت رصد کامل فعال است' : 'برای بیشترین امتیاز سرعت (PageSpeed) خاموش است' }}
      </span>
    </div>

    <!-- Unified Hub Navigation Tabs -->
    <div class="flex items-center p-1.5 rounded-2xl bg-zinc-900/90 border border-white/10 shadow-lg text-xs overflow-x-auto custom-scrollbar">
      <button
        type="button"
        @click="switchTab('overview')"
        class="px-4 py-2.5 rounded-xl font-bold transition cursor-pointer flex items-center gap-2 whitespace-nowrap"
        :class="activeTab === 'overview' ? 'bg-emerald-500 text-zinc-950 shadow-md font-black' : 'text-zinc-400 hover:text-white'"
      >
        <AdminIcon name="chart-pie" class="w-4 h-4" />
        <span>نمای کلی و منابع ورودی</span>
      </button>

      <button
        type="button"
        @click="switchTab('heatmaps')"
        class="px-4 py-2.5 rounded-xl font-bold transition cursor-pointer flex items-center gap-2 whitespace-nowrap"
        :class="activeTab === 'heatmaps' ? 'bg-emerald-500 text-zinc-950 shadow-md font-black' : 'text-zinc-400 hover:text-white'"
      >
        <AdminIcon name="eye" class="w-4 h-4" />
        <span>صفحات پربازدید و کلیک‌ها</span>
      </button>

      <button
        type="button"
        @click="switchTab('journeys')"
        class="px-4 py-2.5 rounded-xl font-bold transition cursor-pointer flex items-center gap-2 whitespace-nowrap"
        :class="activeTab === 'journeys' ? 'bg-emerald-500 text-zinc-950 shadow-md font-black' : 'text-zinc-400 hover:text-white'"
      >
        <AdminIcon name="clock" class="w-4 h-4" />
        <span>مسیر حرکت کاربران</span>
      </button>

      <button
        type="button"
        @click="switchTab('live')"
        class="px-4 py-2.5 rounded-xl font-bold transition cursor-pointer flex items-center gap-2 whitespace-nowrap relative"
        :class="activeTab === 'live' ? 'bg-emerald-500 text-zinc-950 shadow-md font-black' : 'text-zinc-400 hover:text-white'"
      >
        <span class="relative flex h-2 w-2">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <span>بازدیدکنندگان آنلاین</span>
      </button>

      <button
        type="button"
        @click="switchTab('seo')"
        class="px-4 py-2.5 rounded-xl font-bold transition cursor-pointer flex items-center gap-2 whitespace-nowrap"
        :class="activeTab === 'seo' ? 'bg-emerald-500 text-zinc-950 shadow-md font-black' : 'text-zinc-400 hover:text-white'"
      >
        <AdminIcon name="link" class="w-4 h-4" />
        <span>وضعیت سئو و صفحات</span>
      </button>
    </div>

    <!-- Zero-Data Auto-Fallback Banner (if any) -->
    <div
      v-if="autoSwitchedNotice"
      class="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-center justify-between text-xs"
    >
      <div class="flex items-center gap-2">
        <span>💡</span>
        <span>{{ autoSwitchedNotice }}</span>
      </div>
      <button @click="autoSwitchedNotice = ''" class="text-amber-400 hover:text-white cursor-pointer mr-2">✕</button>
    </div>

    <!-- TAB 1: OVERVIEW & ACQUISITION -->
    <template v-if="activeTab === 'overview'">
      <!-- Executive KPI Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <!-- 1. Total Sessions -->
        <div class="p-4 rounded-2xl bg-zinc-900/90 border border-white/10 flex flex-col justify-between shadow-lg">
          <div class="flex items-center justify-between">
            <span class="text-xs text-zinc-400">کل نشست‌ها (Sessions)</span>
            <AdminIcon name="users" class="w-4 h-4 text-emerald-400" />
          </div>
          <div class="flex items-baseline gap-1.5 mt-2">
            <span class="text-2xl font-bold font-mono text-emerald-400">
              {{ formatFaNumber(stats.total_sessions) }}
            </span>
            <span class="text-xs text-zinc-400">نشست</span>
          </div>
          <p class="text-[11px] text-zinc-500 mt-1">بازدیدهای ثبت‌شده در این بازه</p>
        </div>

        <!-- 2. Pageviews -->
        <div class="p-4 rounded-2xl bg-zinc-900/90 border border-white/10 flex flex-col justify-between shadow-lg">
          <div class="flex items-center justify-between">
            <span class="text-xs text-zinc-400">بازدید صفحات (Pageviews)</span>
            <AdminIcon name="eye" class="w-4 h-4 text-sky-400" />
          </div>
          <div class="flex items-baseline gap-1.5 mt-2">
            <span class="text-2xl font-bold font-mono text-sky-400">
              {{ formatFaNumber(stats.total_pageviews) }}
            </span>
            <span class="text-xs text-zinc-400">صفحه</span>
          </div>
          <p class="text-[11px] text-zinc-500 mt-1">
            میانگین {{ stats.total_sessions ? formatFaNumber(Math.round((stats.total_pageviews / stats.total_sessions) * 10) / 10) : '۰' }} صفحه/کاربر
          </p>
        </div>

        <!-- 3. Bounce Rate -->
        <div class="p-4 rounded-2xl bg-zinc-900/90 border border-white/10 flex flex-col justify-between shadow-lg">
          <div class="flex items-center justify-between">
            <span class="text-xs text-zinc-400">نرخ پرش (Bounce Rate)</span>
            <AdminIcon name="chart-pie" class="w-4 h-4 text-amber-400" />
          </div>
          <div class="flex items-baseline gap-1.5 mt-2">
            <span class="text-2xl font-bold font-mono text-amber-400">
              {{ formatFaNumber(stats.bounce_rate_pct) }}٪
            </span>
          </div>
          <p class="text-[11px] text-zinc-500 mt-1">زیر ۱۰ ثانیه و بدون تعامل بعدی</p>
        </div>

        <!-- 4. Avg Duration -->
        <div class="p-4 rounded-2xl bg-zinc-900/90 border border-white/10 flex flex-col justify-between shadow-lg">
          <div class="flex items-center justify-between">
            <span class="text-xs text-zinc-400">میانگین ماندگاری</span>
            <AdminIcon name="clock" class="w-4 h-4 text-purple-400" />
          </div>
          <div class="flex items-baseline gap-1.5 mt-2">
            <span class="text-2xl font-bold font-mono text-purple-400">
              {{ formatDurationFa(stats.avg_duration_sec) }}
            </span>
          </div>
          <p class="text-[11px] text-zinc-500 mt-1">زمان سپری‌شده در وب‌سایت</p>
        </div>

        <!-- 5. Total Events -->
        <div class="p-4 rounded-2xl bg-zinc-900/90 border border-white/10 flex flex-col justify-between shadow-lg col-span-2 lg:col-span-1">
          <div class="flex items-center justify-between">
            <span class="text-xs text-zinc-400">رویدادهای ثبت‌شده</span>
            <AdminIcon name="adjustments" class="w-4 h-4 text-teal-400" />
          </div>
          <div class="flex items-baseline gap-1.5 mt-2">
            <span class="text-2xl font-bold font-mono text-teal-400">
              {{ formatFaNumber(stats.total_events) }}
            </span>
            <span class="text-xs text-zinc-400">رویداد</span>
          </div>
          <p class="text-[11px] text-zinc-500 mt-1">تپ، اسکرول، بازدید و فرم</p>
        </div>
      </div>

      <!-- Traffic Channels & Devices -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Traffic Sources Breakdown -->
        <div class="p-5 rounded-2xl bg-zinc-900/90 border border-white/10 shadow-xl space-y-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <AdminIcon name="globe" class="w-4 h-4 text-emerald-400" />
              <h3 class="text-sm font-bold text-white">ترکیب کانال‌های ورودی (Source Channels)</h3>
            </div>
            <span class="text-xs text-zinc-400 font-mono">{{ formatFaNumber(stats.source_breakdown?.length || 0) }} کانال</span>
          </div>

          <div v-if="!stats.source_breakdown || stats.source_breakdown.length === 0" class="py-8 text-center text-xs text-zinc-500">
            هنوز داده‌ای برای کانال‌های ورودی در این بازه ثبت نشده است.
          </div>
          <div v-else class="space-y-3">
            <div
              v-for="src in stats.source_breakdown"
              :key="src.type"
              class="p-3 rounded-xl bg-zinc-950/60 border border-white/5 space-y-2"
            >
              <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-zinc-200">{{ src.label }}</span>
                <div class="flex items-center gap-2 font-mono">
                  <span class="text-emerald-400 font-bold">{{ formatFaNumber(src.count) }} ورود</span>
                  <span class="text-zinc-500">({{ formatFaNumber(src.percentage) }}٪)</span>
                </div>
              </div>
              <div class="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  class="h-full rounded-full transition-all duration-500"
                  :class="getSourceColor(src.type)"
                  :style="{ width: src.percentage + '%' }"
                ></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Devices & Browsers Breakdown -->
        <div class="p-5 rounded-2xl bg-zinc-900/90 border border-white/10 shadow-xl space-y-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <AdminIcon name="desktop" class="w-4 h-4 text-sky-400" />
              <h3 class="text-sm font-bold text-white">تفکیک دیوایس‌ها و مرورگرها</h3>
            </div>
            <span class="text-xs text-zinc-400 font-mono">{{ formatFaNumber(stats.device_breakdown?.length || 0) }} دستگاه</span>
          </div>

          <div v-if="!stats.device_breakdown || stats.device_breakdown.length === 0" class="py-8 text-center text-xs text-zinc-500">
            داده‌ای برای دستگاه‌ها ثبت نشده است.
          </div>
          <div v-else class="space-y-3">
            <div
              v-for="dev in stats.device_breakdown"
              :key="dev.device"
              class="p-3 rounded-xl bg-zinc-950/60 border border-white/5 space-y-2"
            >
              <div class="flex items-center justify-between text-xs">
                <div class="flex items-center gap-2 font-bold text-zinc-200">
                  <AdminIcon :name="dev.icon || 'desktop'" class="w-4 h-4 text-emerald-400" />
                  <span>{{ dev.device }}</span>
                </div>
                <div class="flex items-center gap-2 font-mono">
                  <span class="text-emerald-400 font-bold">{{ formatFaNumber(dev.count) }} نشست</span>
                  <span class="text-zinc-500">({{ formatFaNumber(dev.percentage) }}٪)</span>
                </div>
              </div>
              <div class="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                <div class="h-full rounded-full bg-emerald-500 transition-all duration-500" :style="{ width: dev.percentage + '%' }"></div>
              </div>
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
      />
    </template>

    <!-- TAB 5: SEO & TRILINGUAL OBSERVABILITY -->
    <template v-else-if="activeTab === 'seo'">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="p-4 rounded-2xl bg-zinc-900/90 border border-white/10 space-y-1">
          <div class="text-xs text-zinc-400">آدرس‌های نقشه‌ی سایت</div>
          <div class="text-2xl font-bold font-mono text-emerald-400">{{ formatFaNumber(seoAudit.summary.sitemapUrls) }}</div>
          <div class="text-[11px] text-zinc-500">در ۳ زبان (FA / EN / AR)</div>
        </div>

        <div class="p-4 rounded-2xl bg-zinc-900/90 border border-white/10 space-y-1">
          <div class="text-xs text-zinc-400">تنظیم متا و عنوان سئو</div>
          <div class="text-2xl font-bold font-mono text-sky-400">
            {{ formatFaNumber(seoAudit.summary.seoReadyCount) }} / {{ formatFaNumber(seoAudit.summary.totalPages) }}
          </div>
          <div class="text-[11px] text-zinc-500">صفحه‌ی دارای عنوان/توضیح اختصاصی</div>
        </div>

        <div class="p-4 rounded-2xl bg-zinc-900/90 border border-white/10 space-y-1">
          <div class="text-xs text-zinc-400">ترجمه‌ی کامل سه‌زبانه</div>
          <div class="text-2xl font-bold font-mono text-amber-400">
            {{ formatFaNumber(seoAudit.summary.trilingualCount) }} / {{ formatFaNumber(seoAudit.summary.totalPages) }}
          </div>
          <div class="text-[11px] text-zinc-500">صفحه‌ی ترجمه‌شده به انگلیسی و عربی</div>
        </div>

        <div class="p-4 rounded-2xl bg-zinc-900/90 border border-white/10 space-y-1">
          <div class="text-xs text-zinc-400">اسکیماهای فعال گوگل</div>
          <div class="text-2xl font-bold font-mono text-purple-400">{{ formatFaNumber(seoAudit.summary.schemaTypes.length) }}</div>
          <div class="text-[11px] text-zinc-500 truncate">{{ seoAudit.summary.schemaTypes.join(' · ') }}</div>
        </div>
      </div>

      <div class="rounded-2xl bg-zinc-900/90 border border-white/10 p-5 space-y-4">
        <div class="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 class="text-sm font-bold text-white">وضعیت سئو و ترجمه‌ی تک‌تک صفحات</h3>
          <div class="flex items-center gap-2">
            <a
              href="/sitemap.xml"
              target="_blank"
              class="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold"
            >
              مشاهده sitemap.xml
            </a>
            <button
              type="button"
              @click="fetchSeoAudit"
              class="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold cursor-pointer"
            >
              بروزرسانی پایش
            </button>
          </div>
        </div>

        <div v-if="seoLoading" class="p-8 text-center text-xs text-zinc-400">
          در حال بررسی صفحات...
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full text-xs text-right">
            <thead>
              <tr class="text-zinc-400 border-b border-white/10">
                <th class="py-2.5 px-3">صفحه</th>
                <th class="py-2.5 px-3">فارسی</th>
                <th class="py-2.5 px-3">انگلیسی</th>
                <th class="py-2.5 px-3">عربی</th>
                <th class="py-2.5 px-3">عنوان سئو</th>
                <th class="py-2.5 px-3">توضیح متا</th>
                <th class="py-2.5 px-3 text-left">اقدام</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/5">
              <tr v-for="p in seoAudit.pages" :key="p.slug" class="hover:bg-white/[0.02]">
                <td class="py-2.5 px-3">
                  <div class="font-bold text-zinc-100">{{ p.title }}</div>
                  <div class="text-[11px] text-zinc-500 font-mono" dir="ltr">/{{ p.slug === 'home' ? '' : p.slug }}</div>
                </td>
                <td class="py-2.5 px-3">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-bold" :class="p.hasFa ? 'bg-emerald-500/15 text-emerald-300' : 'bg-zinc-800 text-zinc-500'">
                    {{ p.hasFa ? 'دارد' : 'خالی' }}
                  </span>
                </td>
                <td class="py-2.5 px-3">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-bold" :class="p.hasEn ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'">
                    {{ p.hasEn ? 'ترجمه‌شده' : 'نیاز به ترجمه' }}
                  </span>
                </td>
                <td class="py-2.5 px-3">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-bold" :class="p.hasAr ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'">
                    {{ p.hasAr ? 'ترجمه‌شده' : 'نیاز به ترجمه' }}
                  </span>
                </td>
                <td class="py-2.5 px-3">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-bold" :class="p.hasSeoTitle ? 'bg-emerald-500/15 text-emerald-300' : 'bg-zinc-800 text-zinc-400'">
                    {{ p.hasSeoTitle ? 'اختصاصی' : 'پیش‌فرض' }}
                  </span>
                </td>
                <td class="py-2.5 px-3">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-bold" :class="p.hasSeoDesc ? 'bg-emerald-500/15 text-emerald-300' : 'bg-zinc-800 text-zinc-400'">
                    {{ p.hasSeoDesc ? 'اختصاصی' : 'پیش‌فرض' }}
                  </span>
                </td>
                <td class="py-2.5 px-3 text-left">
                  <NuxtLink
                    :to="`/dash/content?slug=${encodeURIComponent(p.slug)}`"
                    class="px-2.5 py-1 rounded-lg bg-najmgreen/20 hover:bg-najmgreen/30 text-emerald-300 text-[11px] font-bold inline-block"
                  >
                    ویرایش سئو و متن
                  </NuxtLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- Alias Editing Modal -->
    <div
      v-if="isAliasModalOpen"
      class="fixed inset-0 bg-black/70 backdrop-blur-sm z-[999999] flex items-center justify-center p-4"
    >
      <div class="w-full max-w-sm rounded-2xl bg-zinc-900 border border-white/10 p-5 space-y-4 shadow-2xl">
        <h4 class="text-sm font-bold text-white flex items-center gap-2">
          <AdminIcon name="pencil" class="w-4 h-4 text-emerald-400" />
          تغییر نام مستعار کاربر / دستگاه
        </h4>
        <input
          v-model="aliasInputText"
          type="text"
          placeholder="نام مستعار را وارد کنید..."
          class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
          @keyup.enter="saveAlias"
        />
        <div class="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            @click="isAliasModalOpen = false"
            class="px-3 py-1.5 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-bold transition hover:bg-zinc-700 cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="button"
            @click="saveAlias"
            class="px-4 py-1.5 rounded-xl bg-najmgreen text-white text-xs font-bold transition hover:bg-emerald-700 cursor-pointer"
          >
            ذخیره
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import DashTelemetryHeatmap from '~/components/dash/telemetry/DashTelemetryHeatmap.vue'
import DashTelemetryJourneys from '~/components/dash/telemetry/DashTelemetryJourneys.vue'
import DashTelemetryLive from '~/components/dash/telemetry/DashTelemetryLive.vue'
import type { TrafficStatsOverview, SessionSummary, LiveRealTimeStats } from '~/types/telemetry'
import {
  saveFingerprintAlias,
  getStoredAliases
} from '~/composables/useFriendlyFingerprint'

definePageMeta({
  layout: 'dash'
})

const activeTab = ref<'overview' | 'heatmaps' | 'journeys' | 'live' | 'seo'>('overview')
const selectedTimeRange = ref<'1h' | '24h' | '7d' | '30d' | 'all'>('all')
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

const timeRangeOptions = [
  { label: 'کل تاریخچه', value: 'all' },
  { label: '۳۰ روز اخیر', value: '30d' },
  { label: '۷ روز اخیر', value: '7d' },
  { label: '۲۴ ساعت اخیر', value: '24h' },
  { label: '۱ ساعت اخیر', value: '1h' }
]

const stats = ref<Partial<TrafficStatsOverview>>({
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
})

const sessions = ref<SessionSummary[]>([])

const liveStats = ref<LiveRealTimeStats>({
  active_visitors: 0,
  active_sessions: [],
  live_events: [],
  active_pages: [],
  timestamp: ''
})

function switchTab(tab: 'overview' | 'heatmaps' | 'journeys' | 'live' | 'seo') {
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
  if (tab === 'seo' && seoAudit.value.pages.length === 0) {
    fetchSeoAudit()
  }
}

async function fetchTelemetryConfig() {
  try {
    const cfg = await $fetch<{ basicAnalytics: boolean; exoticTelemetry: boolean }>('/api/analytics/config')
    if (cfg) telemetryCfg.value = cfg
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
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: err?.data?.statusMessage || 'ذخیره تنظیمات ناموفق بود.' } }))
  } finally {
    savingTelemetryCfg.value = false
  }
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

function changeTimeRange(val: any) {
  selectedTimeRange.value = val
  fetchData()
}

function getAuthHeaders(): Record<string, string> {
  const adminCookie = useCookie('pb_admin')
  const headers: Record<string, string> = {}
  if (adminCookie.value) {
    headers['Authorization'] = `Bearer ${adminCookie.value}`
  }
  return headers
}

async function fetchData() {
  loading.value = true
  try {
    const headers = getAuthHeaders()
    const params = new URLSearchParams()
    params.set('exclude_admin', excludeAdmin.value ? 'true' : 'false')
    params.set('time_range', selectedTimeRange.value)
    if (excludedFpsList.value.length > 0) params.set('exclude_fps', excludedFpsList.value.join(','))
    if (excludedPagesList.value.length > 0) params.set('exclude_pages', excludedPagesList.value.join(','))
    if (activeUtmFilter.value) params.set('filter_utm', activeUtmFilter.value)

    const [trafficRes, sessionsRes] = await Promise.all([
      $fetch<{ stats: TrafficStatsOverview }>(`/api/analytics/traffic?${params.toString()}`, {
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
      // Smart Auto-Fallback: If 24h or current range is empty but historical sessions exist, auto-select 'all'
      if (stats.value.total_sessions === 0 && (stats.value.total_historical_sessions || 0) > 0 && selectedTimeRange.value === '24h') {
        selectedTimeRange.value = 'all'
        autoSwitchedNotice.value = `در بازه ۲۴ ساعت نشستی ثبت نشده بود؛ کل تاریخچه دیتابیس (${formatFaNumber(stats.value.total_historical_sessions)} نشست) به صورت خودکار لود شد.`
        fetchData()
        return
      }
    }
    if (sessionsRes?.sessions) {
      sessions.value = sessionsRes.sessions
    }
  } catch (err) {
    console.error('Failed to fetch telemetry data:', err)
  } finally {
    loading.value = false
  }
}

async function fetchLiveStats() {
  liveLoading.value = true
  try {
    const headers = getAuthHeaders()
    const res = await $fetch<{ live: LiveRealTimeStats }>(`/api/analytics/live?minutes=15&exclude_admin=${excludeAdmin.value}`, {
      credentials: 'include',
      headers
    })
    if (res?.live) {
      liveStats.value = res.live
    }
  } catch (err) {
    console.error('Failed to fetch live telemetry:', err)
  } finally {
    liveLoading.value = false
  }
}

function startLivePolling() {
  stopLivePolling()
  if (liveRefreshInterval.value > 0) {
    liveTimer = setInterval(() => {
      if (activeTab.value === 'live') {
        fetchLiveStats()
      }
    }, liveRefreshInterval.value * 1000)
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

function onExcludeFp(fp: string) {
  if (!excludedFpsList.value.includes(fp)) {
    excludedFpsList.value.push(fp)
    fetchData()
  }
}

function onExcludePage(pg: string) {
  if (!excludedPagesList.value.includes(pg)) {
    excludedPagesList.value.push(pg)
    fetchData()
  }
}

function openAliasModal(fp: string) {
  targetFpToAlias.value = fp
  const aliases = getStoredAliases()
  aliasInputText.value = aliases[fp] || ''
  isAliasModalOpen.value = true
}

function saveAlias() {
  if (targetFpToAlias.value) {
    saveFingerprintAlias(targetFpToAlias.value, aliasInputText.value)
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
    case 'google_organic': return 'bg-emerald-500'
    case 'google_ads': return 'bg-amber-500'
    case 'direct': return 'bg-sky-500'
    case 'referral': return 'bg-rose-500'
    case 'social': return 'bg-purple-500'
    case 'utm': return 'bg-teal-500'
    default: return 'bg-zinc-500'
  }
}

onMounted(() => {
  if (typeof localStorage !== 'undefined') {
    const savedTab = localStorage.getItem('najm_traffic_tab') as any
    if (['overview', 'heatmaps', 'journeys', 'live', 'seo'].includes(savedTab)) {
      activeTab.value = savedTab
    }
  }

  fetchTelemetryConfig()
  fetchData()
  fetchLiveStats()
  if (activeTab.value === 'seo') {
    fetchSeoAudit()
  }

  if (activeTab.value === 'live') {
    startLivePolling()
  }
})

onBeforeUnmount(() => {
  stopLivePolling()
})
</script>
