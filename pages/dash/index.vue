<!-- pages/dash/index.vue -->
<template>
  <div class="space-y-3.5 font-d4">
    <!-- Compact Executive Command Bar -->
    <div class="rounded-2xl bg-gradient-to-l from-emerald-50/90 via-white to-white px-4 py-3 border border-slate-200/90 flex flex-wrap items-center justify-between gap-2.5">
      <div class="flex items-center gap-2.5 flex-wrap min-w-0">
        <h2 class="text-sm sm:text-base font-black text-slate-900 truncate">پیشخوان مدیریت نجم</h2>
        <NuxtLink
          v-if="canTraffic"
          to="/dash/traffic"
          class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100/90 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1.5 hover:bg-emerald-200/70 transition"
        >
          <span class="relative flex h-2 w-2">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
          </span>
          <span class="tabular-nums">{{ formatFa(liveOnline) }} آنلاین</span>
        </NuxtLink>
        <span v-if="canRequests && requestsBreakdown.total > 0" class="hidden md:inline-flex items-center gap-1.5 text-[11px] text-slate-500">
          <span>·</span>
          <span>استعلام فعال: <b class="text-slate-800">{{ formatFa(requestsBreakdown.total) }}</b></span>
          <span v-if="requestsBreakdown.inProgress > 0" class="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 font-bold">
            {{ formatFa(requestsBreakdown.inProgress) }} در پیگیری
          </span>
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <NuxtLink
          v-if="canTraffic"
          to="/dash/traffic"
          class="h-8 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold transition inline-flex items-center gap-1.5"
        >
          <AdminIcon name="chart-pie" class="w-3.5 h-3.5 text-najmgreen" />
          <span>تحلیل ترافیک</span>
        </NuxtLink>
        <NuxtLink
          v-if="canRequests"
          to="/dash/requests"
          class="h-8 px-3 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition inline-flex items-center gap-1.5"
        >
          <AdminIcon name="mail" class="w-3.5 h-3.5" />
          <span>استعلام‌های جدید ({{ formatFa(pendingCount) }})</span>
        </NuxtLink>
      </div>
    </div>

    <!-- Dense 4-Card KPI Strip -->
    <div v-if="kpiCards.length" class="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
      <div
        v-for="card in kpiCards"
        :key="card.key"
        class="relative group rounded-2xl transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm cursor-pointer"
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

    <!-- Compact Inline System Health Pills -->
    <div v-if="canBackups || canMail || canTraffic" class="grid grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
      <NuxtLink v-if="canBackups" to="/dash/backups" class="px-3 py-2 rounded-xl bg-white border border-slate-200/90 hover:border-najmgreen transition-colors flex items-center justify-between gap-2">
        <span class="text-slate-500 truncate">دیتابیس</span>
        <span class="inline-flex items-center gap-1.5 font-bold text-slate-900 shrink-0">
          <span class="w-2 h-2 rounded-full" :class="systemStatus.dbOk ? 'bg-emerald-500' : 'bg-amber-400'" />
          {{ systemStatus.dbOk ? 'متصل و پایدار' : 'در انتظار بررسی' }}
        </span>
      </NuxtLink>

      <NuxtLink v-if="canBackups" to="/dash/backups" class="px-3 py-2 rounded-xl bg-white border border-slate-200/90 hover:border-najmgreen transition-colors flex items-center justify-between gap-2">
        <span class="text-slate-500 truncate">بکاپ</span>
        <span class="inline-flex items-center gap-1 font-bold text-slate-900 shrink-0 tabular-nums">
          <AdminIcon name="history" class="w-3.5 h-3.5 text-emerald-700" />
          {{ formatFa(systemStatus.backupsCount) }} نسخه ({{ systemStatus.scheduleEnabled ? 'خودکار' : 'دستی' }})
        </span>
      </NuxtLink>

      <NuxtLink v-if="canMail" to="/dash/mail" class="px-3 py-2 rounded-xl bg-white border border-slate-200/90 hover:border-najmgreen transition-colors flex items-center justify-between gap-2">
        <span class="text-slate-500 truncate">ایمیل</span>
        <span class="inline-flex items-center gap-1.5 font-bold text-slate-900 shrink-0">
          <span class="w-2 h-2 rounded-full" :class="systemStatus.mailOk ? 'bg-emerald-500' : 'bg-amber-400'" />
          {{ systemStatus.mailOk ? 'متصل و آماده' : 'نیازمند تنظیم' }}
        </span>
      </NuxtLink>

      <NuxtLink v-if="canTraffic" to="/dash/traffic" class="px-3 py-2 rounded-xl bg-white border border-slate-200/90 hover:border-najmgreen transition-colors flex items-center justify-between gap-2">
        <span class="text-slate-500 truncate">سئو صفحات</span>
        <span class="inline-flex items-center gap-1 font-bold text-slate-900 shrink-0 tabular-nums">
          <AdminIcon name="link" class="w-3.5 h-3.5 text-cyan-700" />
          {{ formatFa(systemStatus.seoReady) }} / {{ formatFa(systemStatus.totalPages) }}
        </span>
      </NuxtLink>
    </div>

    <!-- Compact Visual Traffic & Behavior Panel (Traffic-permitted admins only) -->
    <div v-if="canTraffic" class="rounded-2xl bg-white border border-slate-200/90 p-4 space-y-3.5">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div class="flex items-center gap-2">
          <AdminIcon name="chart-pie" class="w-4 h-4 text-najmgreen" />
          <h3 class="text-sm font-black text-slate-900">نبض بازدید و رفتار کاربران</h3>
          <div class="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-[10px] font-bold">
            <button
              v-for="rng in ([{ k: '24h', l: '۲۴س' }, { k: '7d', l: '۷ روز' }, { k: '30d', l: '۳۰ روز' }] as const)"
              :key="rng.k"
              type="button"
              class="px-2 py-0.5 rounded-md transition cursor-pointer"
              :class="trafficRange === rng.k ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'"
              @click="setTrafficRange(rng.k)"
            >
              {{ rng.l }}
            </button>
          </div>
        </div>
        <NuxtLink to="/dash/traffic" class="text-[11px] font-bold text-najmgreen hover:underline">
          تحلیل کامل و مسیر کاربران ←
        </NuxtLink>
      </div>

      <!-- Dense 6-Metric Strip + SVG Trend Sparkline -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <div class="lg:col-span-7 grid grid-cols-3 sm:grid-cols-6 gap-2">
          <NuxtLink to="/dash/traffic" class="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 hover:border-najmgreen transition">
            <div class="text-[10px] text-slate-500">آنلاین</div>
            <div class="text-lg font-black text-emerald-700 tabular-nums">{{ formatFa(liveOnline) }}</div>
          </NuxtLink>
          <NuxtLink to="/dash/traffic" class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition">
            <div class="text-[10px] text-slate-500">نشست‌ها</div>
            <div class="text-lg font-black text-slate-900 tabular-nums">{{ formatFa(trafficStats.total_sessions || 0) }}</div>
          </NuxtLink>
          <NuxtLink to="/dash/traffic" class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition">
            <div class="text-[10px] text-slate-500">بازدید صفحه</div>
            <div class="text-lg font-black text-sky-700 tabular-nums">{{ formatFa(trafficStats.total_pageviews || 0) }}</div>
          </NuxtLink>
          <NuxtLink to="/dash/traffic" class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition">
            <div class="text-[10px] text-slate-500">صفحه/نشست</div>
            <div class="text-lg font-black text-indigo-700 tabular-nums">{{ pagesPerSession }}</div>
          </NuxtLink>
          <NuxtLink to="/dash/traffic" class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition">
            <div class="text-[10px] text-slate-500">ماندگاری</div>
            <div class="text-sm sm:text-base font-black text-purple-700 tabular-nums leading-6">{{ formatDurationFa(trafficStats.avg_duration_sec || 0) }}</div>
          </NuxtLink>
          <NuxtLink to="/dash/traffic" class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition">
            <div class="text-[10px] text-slate-500">نرخ پرش</div>
            <div class="text-lg font-black text-amber-700 tabular-nums">{{ formatFa(trafficStats.bounce_rate_pct ?? trafficStats.bounce_rate ?? 0) }}٪</div>
          </NuxtLink>
        </div>

        <!-- Native SVG Hourly Traffic Sparkline -->
        <NuxtLink to="/dash/traffic" class="lg:col-span-5 rounded-xl bg-slate-50/80 border border-slate-200/80 hover:border-najmgreen/60 px-3 py-2 flex flex-col justify-between transition">
          <div class="flex items-center justify-between text-[10px]">
            <span class="font-bold text-slate-700">روند بازدید ساعتی</span>
            <span class="text-slate-400 tabular-nums">اوج: <b class="text-emerald-700">{{ formatFa(timelineChart.maxPv) }}</b> بازدید</span>
          </div>
          <svg v-if="timelineChart.line" viewBox="0 0 320 64" class="w-full h-12 overflow-visible" preserveAspectRatio="none">
            <defs>
              <linearGradient id="dashSparkGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#10b981" stop-opacity="0.28" />
                <stop offset="100%" stop-color="#10b981" stop-opacity="0.02" />
              </linearGradient>
            </defs>
            <path :d="timelineChart.area" fill="url(#dashSparkGrad)" />
            <path :d="timelineChart.line" fill="none" stroke="#059669" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <div v-else class="h-12 flex items-center justify-center text-[10px] text-slate-400">
            داده زمانی کافی برای رسم نمودار ثبت نشده است
          </div>
        </NuxtLink>
      </div>

      <!-- Visual Proportional Bars: Top Pages + Sources + Devices -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <!-- Top Pages with Proportional Bars -->
        <div class="rounded-xl bg-slate-50/70 border border-slate-200/80 p-3 space-y-2">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-bold text-slate-800">صفحات پربازدید</span>
            <span class="text-[10px] text-slate-400">بازدید</span>
          </div>
          <div v-if="!topPagesList.length" class="py-3 text-center text-[11px] text-slate-400">بدون داده</div>
          <div v-else class="space-y-1.5">
            <NuxtLink
              v-for="pg in topPagesList.slice(0, 4)"
              :key="pg.url"
              to="/dash/traffic"
              class="block p-1.5 rounded-lg bg-white border border-slate-200/60 hover:border-najmgreen transition text-[11px]"
            >
              <div class="flex items-center justify-between gap-2 mb-1">
                <span class="font-mono text-slate-700 truncate text-[10px]" dir="ltr">{{ pg.url || '/' }}</span>
                <span class="font-bold text-najmgreen shrink-0 tabular-nums">{{ formatFa(pg.count) }}</span>
              </div>
              <div class="h-1 rounded-full bg-slate-100 overflow-hidden">
                <div class="h-full rounded-full bg-emerald-500" :style="{ width: Math.min(100, Math.round((Number(pg.count || 0) / maxPageViews) * 100)) + '%' }" />
              </div>
            </NuxtLink>
          </div>
        </div>

        <!-- Top Sources with Proportional Bars -->
        <div class="rounded-xl bg-slate-50/70 border border-slate-200/80 p-3 space-y-2">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-bold text-slate-800">کانال‌های ورودی</span>
            <span class="text-[10px] text-slate-400">سهم</span>
          </div>
          <div v-if="!trafficStats.source_breakdown?.length" class="py-3 text-center text-[11px] text-slate-400">بدون داده</div>
          <div v-else class="space-y-1.5">
            <NuxtLink
              v-for="src in trafficStats.source_breakdown.slice(0, 4)"
              :key="src.type"
              to="/dash/traffic"
              class="block p-1.5 rounded-lg bg-white border border-slate-200/60 hover:border-najmgreen transition text-[11px]"
            >
              <div class="flex items-center justify-between gap-2 mb-1">
                <span class="font-bold text-slate-800 truncate text-[10px]">{{ src.label }}</span>
                <span class="font-bold text-slate-600 shrink-0 tabular-nums text-[10px]">{{ formatFa(src.count) }} ({{ formatFa(src.percentage) }}٪)</span>
              </div>
              <div class="h-1 rounded-full bg-slate-100 overflow-hidden">
                <div class="h-full rounded-full bg-sky-500" :style="{ width: Math.min(100, Number(src.percentage || 0)) + '%' }" />
              </div>
            </NuxtLink>
          </div>
        </div>

        <!-- Devices & Returning Insight -->
        <div class="rounded-xl bg-slate-50/70 border border-slate-200/80 p-3 space-y-2 flex flex-col justify-between">
          <div class="space-y-2">
            <div class="flex items-center justify-between text-[11px]">
              <span class="font-bold text-slate-800">دستگاه‌ها و بازگشت</span>
              <span v-if="trafficStats.returning_rate_pct" class="px-1.5 py-0.5 rounded bg-violet-100 text-violet-800 text-[10px] font-bold tabular-nums">
                بازگشتی: {{ formatFa(trafficStats.returning_rate_pct) }}٪
              </span>
            </div>
            <div v-if="!deviceShares.length" class="py-3 text-center text-[11px] text-slate-400">داده دستگاه ثبت نشده</div>
            <div v-else class="space-y-1.5">
              <div v-for="dev in deviceShares" :key="dev.device" class="p-1.5 rounded-lg bg-white border border-slate-200/60 text-[11px]">
                <div class="flex items-center justify-between gap-2 mb-1">
                  <span class="font-bold text-slate-700 text-[10px]">{{ dev.device }}</span>
                  <span class="font-bold text-purple-700 tabular-nums text-[10px]">{{ formatFa(dev.percentage) }}٪ ({{ formatFa(dev.count) }})</span>
                </div>
                <div class="h-1 rounded-full bg-slate-100 overflow-hidden">
                  <div class="h-full rounded-full bg-purple-500" :style="{ width: Math.min(100, Number(dev.percentage || 0)) + '%' }" />
                </div>
              </div>
            </div>
          </div>
          <div v-if="trafficStats.unique_visitors" class="pt-1 border-t border-slate-200/70 flex items-center justify-between text-[10px] text-slate-500">
            <span>بازدیدکننده یکتا: <b class="text-slate-800">{{ formatFa(trafficStats.unique_visitors) }}</b></span>
            <span v-if="trafficStats.returning_visitors">تکراری: <b class="text-slate-800">{{ formatFa(trafficStats.returning_visitors) }}</b></span>
          </div>
        </div>
      </div>
    </div>

    <!-- Compact Main Workspace: Recent Requests + Quick Actions -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
      <!-- Left (2 Cols): Dense Inquiries Feed -->
      <div v-if="canRequests" class="lg:col-span-2 rounded-2xl bg-white border border-slate-200/90 p-4 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-1">
          <div class="flex items-center gap-2">
            <AdminIcon name="mail" class="w-4 h-4 text-emerald-700" />
            <h3 class="text-sm font-black text-slate-900">آخرین درخواست‌های استعلام</h3>
            <span v-if="requestsBreakdown.total > 0" class="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold tabular-nums">
              {{ formatFa(requestsBreakdown.total) }} فعال
            </span>
          </div>

          <NuxtLink to="/dash/requests" class="text-[11px] text-najmgreen hover:underline font-bold">
            مدیریت کامل ←
          </NuxtLink>
        </div>

        <div v-if="loading" class="py-5 text-center text-slate-400 text-xs">
          در حال دریافت اطلاعات...
        </div>

        <div v-else-if="requestsList.length === 0" class="py-5 text-center text-slate-400 text-xs">
          هنوز درخواستی ثبت نشده است.
        </div>

        <div v-else class="space-y-1.5">
          <NuxtLink
            v-for="req in requestsList.filter(r => !r.archived).slice(0, 5)"
            :key="req.id"
            to="/dash/requests"
            class="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-slate-50/80 border border-slate-200/70 hover:border-najmgreen hover:bg-emerald-50/25 transition-all"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-xs flex items-center justify-center shrink-0 border border-emerald-200/60">
                {{ (req.name || 'م').charAt(0) }}
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-xs font-bold text-slate-900 truncate">{{ req.name }}</span>
                  <span class="text-[10px] px-1.5 py-0.5 rounded font-bold" :class="leadStatusMeta(req.status).cls">
                    {{ leadStatusMeta(req.status).label }}
                  </span>
                  <span v-if="req.company" class="text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-500 truncate max-w-[120px]">
                    {{ req.company }}
                  </span>
                </div>
                <div class="text-[11px] text-slate-500 truncate">
                  <strong class="text-slate-700">{{ req.category }}</strong>
                  <span v-if="req.quantity" class="mr-2">· تیراژ: {{ req.quantity }}</span>
                </div>
              </div>
            </div>
            <div class="text-[11px] font-mono text-slate-500 shrink-0" dir="ltr">
              {{ req.phone }}
            </div>
          </NuxtLink>
        </div>
      </div>

      <!-- Right (1 Col): Compact Quick Actions -->
      <div v-if="quickLinks.length" :class="canRequests ? '' : 'lg:col-span-3'" class="rounded-2xl bg-white border border-slate-200/90 p-4 space-y-2.5">
        <h3 class="text-sm font-black text-slate-900">دسترسی سریع</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 text-xs">
          <NuxtLink
            v-for="link in quickLinks"
            :key="link.to"
            :to="link.to"
            class="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50/80 border border-slate-200/70 hover:border-najmgreen hover:bg-emerald-50/25 text-slate-800 transition-all"
          >
            <div class="flex items-center gap-2 font-bold min-w-0">
              <AdminIcon :name="link.icon" class="w-3.5 h-3.5 text-najmgreen shrink-0" />
              <span class="truncate">{{ link.label }}</span>
            </div>
            <span class="text-[11px] font-bold text-najmgreen shrink-0">{{ link.action }} ←</span>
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
const trafficRange = ref<'24h' | '7d' | '30d'>('7d')
let liveTimer: any = null

function formatFa(n: number) {
  return new Intl.NumberFormat('fa-IR').format(Math.round(n || 0))
}

function formatDurationFa(sec: number) {
  if (!sec || sec < 1) return '۰ ثانیه'
  if (sec < 60) return `${formatFa(Math.round(sec))} ثانیه`
  const mins = Math.floor(sec / 60)
  const rem = Math.round(sec % 60)
  return rem > 0 && mins < 10 ? `${formatFa(mins)} د ${formatFa(rem)} ث` : `${formatFa(mins)} دقیقه`
}

function leadStatusMeta(status?: string) {
  if (status === 'called_no_answer') return { label: 'بی‌پاسخ', cls: 'bg-amber-100 text-amber-800' }
  if (status === 'contacted') return { label: 'در حال پیگیری', cls: 'bg-sky-100 text-sky-800' }
  if (status === 'completed') return { label: 'تکمیل', cls: 'bg-emerald-100 text-emerald-800' }
  return { label: 'جدید', cls: 'bg-rose-100 text-rose-700' }
}

const pendingCount = computed(() =>
  requestsList.value.filter(r => !r.archived && r.status === 'new').length
)

const requestsBreakdown = computed(() => {
  const active = requestsList.value.filter(r => !r.archived)
  return {
    total: active.length,
    newCount: active.filter(r => !r.status || r.status === 'new').length,
    inProgress: active.filter(r => r.status === 'contacted' || r.status === 'called_no_answer').length,
    completed: active.filter(r => r.status === 'completed').length
  }
})

const pagesPerSession = computed(() => {
  const s = Number(trafficStats.value?.total_sessions || 0)
  const p = Number(trafficStats.value?.total_pageviews || 0)
  if (!s) return '۰'
  return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 }).format(p / s)
})

const timelineChart = computed(() => {
  const raw = Array.isArray(trafficStats.value?.hourly_timeline) ? trafficStats.value.hourly_timeline : []
  const pts = raw.slice(-24)
  if (pts.length < 2) return { line: '', area: '', maxPv: 0, totalPv: 0, points: [] as any[] }
  const w = 320
  const h = 64
  const pad = 4
  const maxPv = Math.max(1, ...pts.map((p: any) => Number(p.pageviews || 0)))
  const coords = pts.map((p: any, i: number) => {
    const x = pad + (i / (pts.length - 1)) * (w - pad * 2)
    const pv = Number(p.pageviews || 0)
    const y = h - pad - (pv / maxPv) * (h - pad * 2)
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), pv, sess: Number(p.sessions || 0), hour: p.hour || '' }
  })
  const line = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ')
  const area = `${line} L ${coords[coords.length - 1].x} ${h - pad} L ${coords[0].x} ${h - pad} Z`
  const totalPv = pts.reduce((s: number, p: any) => s + Number(p.pageviews || 0), 0)
  return { line, area, maxPv, totalPv, points: coords }
})

const maxPageViews = computed(() =>
  Math.max(1, ...topPagesList.value.slice(0, 5).map((p: any) => Number(p.count || 0)))
)

const deviceShares = computed(() => {
  const list = Array.isArray(trafficStats.value?.device_breakdown) ? trafficStats.value.device_breakdown : []
  return list.slice(0, 3)
})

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
      $fetch(`/api/analytics/traffic?time_range=${trafficRange.value}&exclude_admin=true`).catch(() => null)
    ])
    if (liveRes?.live) liveOnline.value = liveRes.live.active_visitors || 0
    if (trRes?.stats) trafficStats.value = trRes.stats
  } catch {}
}

function setTrafficRange(range: '24h' | '7d' | '30d') {
  if (trafficRange.value === range) return
  trafficRange.value = range
  void refreshAnalyticsSilent()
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
