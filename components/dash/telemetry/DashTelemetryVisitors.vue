<!-- components/dash/telemetry/DashTelemetryVisitors.vue -->
<template>
  <div class="space-y-4 font-d4">
    <!-- Compact Segment & Search Bar -->
    <div class="relative overflow-hidden p-3 rounded-2xl bg-white border border-slate-200/90 space-y-2.5">
      <!-- Cohort / Segment Pills -->
      <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs -mx-1 px-1">
        <button
          v-for="seg in segments"
          :key="seg.key"
          type="button"
          @click="selectSegment(seg.key)"
          class="h-8 px-2.5 rounded-xl font-bold transition cursor-pointer flex items-center gap-1.5 border whitespace-nowrap shrink-0 tabular-nums"
          :class="segment === seg.key
            ? 'bg-najmgreen text-white border-najmgreen shadow-xs'
            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'"
        >
          <span>{{ seg.label }}</span>
          <span class="text-[11px] opacity-80">{{ toFa(seg.count) }}</span>
        </button>
      </div>

      <!-- View Switcher + Full-width Search Input -->
      <div class="flex items-center gap-2 w-full">
        <div class="inline-flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200/80 shrink-0 h-9">
          <button
            type="button"
            @click="viewMode = 'crowd'"
            class="h-full px-2.5 rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap"
            :class="viewMode === 'crowd' ? 'bg-white text-najmgreen shadow-2xs' : 'text-slate-500 hover:text-slate-800'"
          >
            آواتار
          </button>
          <button
            type="button"
            @click="viewMode = 'cards'"
            class="h-full px-2.5 rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap"
            :class="viewMode === 'cards' ? 'bg-white text-najmgreen shadow-2xs' : 'text-slate-500 hover:text-slate-800'"
          >
            لیست
          </button>
        </div>
        <input
          v-model="search"
          type="text"
          placeholder="جستجو نام، شهر، صفحه..."
          class="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base md:text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 flex-1 min-w-0"
        />
        <button
          v-if="search"
          type="button"
          @click="search = ''"
          class="h-9 w-9 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer shrink-0"
          title="پاک کردن جستجو"
          aria-label="پاک کردن جستجو"
        >
          ✕
        </button>
      </div>

      <div
        v-if="search && (focusKey && search === focusKey)"
        class="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900"
      >
        <span class="font-bold">
          فیلتر تمرکز فعال روی: <span class="font-mono" dir="ltr">{{ focusKey }}</span>
        </span>
        <button
          type="button"
          @click="clearFocusFilter"
          class="px-2 py-0.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-bold hover:bg-emerald-100 cursor-pointer"
        >
          نمایش همه مستثنی‌ها
        </button>
      </div>
      <!-- Zero-shift bottom progress indicator -->
      <div
        v-if="loading && visitors.length > 0"
        class="pointer-events-none absolute bottom-0 inset-x-0 h-[2.5px] bg-emerald-100/80 overflow-hidden"
      >
        <div class="h-full w-1/3 bg-najmgreen rounded-full animate-[shimmer_1.1s_infinite_ease-in-out]" />
      </div>
    </div>

    <!-- Skeleton Loading Grid -->
    <div v-if="loading && viewMode === 'cards'" class="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div
        v-for="n in 6"
        :key="n"
        class="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-2.5 animate-pulse"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 flex-1">
            <div class="w-8 h-8 rounded-lg bg-slate-200 shrink-0" />
            <div class="space-y-1.5 flex-1">
              <div class="h-3.5 w-32 rounded bg-slate-200" />
              <div class="h-2.5 w-48 rounded bg-slate-100" />
            </div>
          </div>
          <div class="h-2.5 w-14 rounded bg-slate-100" />
        </div>
        <div class="h-6 rounded-lg bg-slate-50 border border-slate-100" />
        <div class="flex items-center justify-between pt-1">
          <div class="h-2.5 w-28 rounded bg-slate-100" />
          <div class="flex gap-1.5">
            <div class="h-6 w-14 rounded-lg bg-slate-100" />
            <div class="h-6 w-16 rounded-lg bg-slate-100" />
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="filteredVisitors.length === 0" class="p-10 rounded-2xl bg-white border border-slate-200 text-center text-xs text-slate-500">
      شخصی با فیلترهای انتخاب‌شده یافت نشد.
    </div>

    <!-- Abstract Tiny Avatar Crowd Stage -->
    <DashTelemetryCrowd
      v-else-if="viewMode === 'crowd'"
      :visitors="filteredVisitors"
      :loading="loading"
      :focus-actor-key="crowdFocusActorKey"
      :auto-play-token="crowdAutoPlayToken"
      @select-visitor="openVisitor"
      @prefetch-visitor="prefetchVisitor"
      @clear-focus="crowdFocusActorKey = null"
    />

    <!-- Clean Compact Persons Grid -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div
        v-for="v in filteredVisitors.slice(0, 60)"
        :key="v.actor_key"
        @mouseenter="prefetchVisitor(v.actor_key)"
        @click="openVisitor(v)"
        class="p-3.5 rounded-2xl bg-white border transition cursor-pointer flex flex-col gap-2.5"
        :class="isHighlightedVisitor(v)
          ? 'border-emerald-500 ring-2 ring-emerald-400/70 bg-emerald-50/30 shadow-md'
          : 'border-slate-200 hover:border-najmgreen hover:shadow-xs'"
      >
        <!-- Row 1: Avatar + Name + Essential Status + Time -->
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <div
              class="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border"
              :class="v.is_bot
                ? 'bg-violet-50 text-violet-700 border-violet-200'
                : [personaFor(v).palette.bg, personaFor(v).palette.text, personaFor(v).palette.border]"
              :title="v.is_bot ? (v.bot_reason || 'بات‌فارم / ربات خودکار') : undefined"
            >
              <svg v-if="v.is_bot" viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 8V4H8" />
                <rect width="16" height="12" x="4" y="8" rx="2" />
                <path d="M2 14h2" />
                <path d="M20 14h2" />
                <path d="M15 13v2" />
                <path d="M9 13v2" />
              </svg>
              <template v-else>{{ personaFor(v).avatarChar }}</template>
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="text-[13px] font-black text-slate-900 truncate">{{ v.alias || personaFor(v).label }}</span>
                <span
                  v-if="v.is_bot"
                  class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-violet-100 text-violet-800 border border-violet-200 text-[10px] font-bold shrink-0"
                  :title="v.bot_reason || 'بات‌فارم / ربات خودکار'"
                >
                  بات‌فارم
                </span>
                <span
                  v-if="currentFingerprint && v.fingerprint && v.fingerprint === currentFingerprint"
                  class="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold shrink-0"
                >
                  خودم
                </span>
                <span
                  v-else-if="v.is_excluded || v.is_admin"
                  class="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold shrink-0"
                >
                  {{ v.is_admin && !v.is_excluded ? 'ادمین' : 'مستثنی' }}
                </span>
                <span
                  v-if="v.is_online"
                  class="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                  title="آنلاین"
                />
              </div>
              <div class="text-[11px] text-slate-500 truncate mt-0.5">
                {{ v.device?.name || personaFor(v).device.label }} · {{ v.browser?.name || personaFor(v).browser.name }}<span v-if="v.region"> · {{ v.region }}</span> · {{ sourceLabel(v.source_type) }}
              </div>
            </div>
          </div>

          <span class="text-[10px] text-slate-400 shrink-0 pt-0.5">{{ formatTimeAgo(v.last_seen) }}</span>
        </div>

        <!-- Row 2: Compact Inline Stats + Optional Admin/Network Identity -->
        <div class="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100 text-[11px] text-slate-600">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span><strong class="text-slate-900">{{ toFa(v.total_pageviews) }}</strong> بازدید</span>
            <span class="text-slate-300">•</span>
            <span><strong class="text-slate-900">{{ formatDurationShort(v.total_dwell_sec) }}</strong> حضور</span>
            <span class="text-slate-300">•</span>
            <span><strong class="text-slate-900">{{ toFa(v.session_count) }}</strong> نشست</span>
            <span v-if="v.max_scroll_pct > 0" class="text-slate-300">•</span>
            <span v-if="v.max_scroll_pct > 0" class="text-emerald-700 font-bold">{{ toFa(v.max_scroll_pct) }}٪ اسکرول</span>
            <span v-if="v.total_taps > 0" class="text-slate-300">•</span>
            <span v-if="v.total_taps > 0"><strong class="text-slate-900">{{ toFa(v.total_taps) }}</strong> کلیک</span>
          </div>
          <span
            v-if="(v as any).network_label && (v as any).network_label !== v.alias"
            class="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200/70 text-indigo-700 text-[10px] font-bold truncate max-w-[170px]"
            :title="`نام شبکه ثبت‌شده هنگام لاگین: ${(v as any).network_label}`"
          >
            {{ (v as any).network_label }}
          </span>
        </div>

        <!-- Row 3: Slim Footer (fp + concise actions) -->
        <div class="flex items-center justify-between gap-2 text-[11px]" @click.stop>
          <span class="font-mono text-[10px] text-slate-400 truncate" dir="ltr">
            {{ v.fingerprint || v.short_id }}<span v-if="v.ip_hash"> · {{ v.ip_hash.slice(0, 8) }}</span>
          </span>
          <div class="flex items-center gap-1 shrink-0">
            <button
              v-if="v.fingerprint || v.visitor_id"
              type="button"
              @click="$emit('open-alias-modal', v.fingerprint || v.visitor_id || '')"
              class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 font-bold text-[10px] cursor-pointer transition"
            >
              نامگذاری
            </button>
            <button
              v-if="v.fingerprint || v.visitor_id"
              type="button"
              @click="$emit('toggle-exclude', { fingerprint: v.fingerprint, visitor_id: v.visitor_id, ip_hash: v.ip_hash, action: v.is_excluded ? 'include' : 'exclude' })"
              class="px-2 py-1 rounded-lg font-bold text-[10px] border cursor-pointer transition"
              :class="v.is_excluded
                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                : 'bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700 border-slate-200'"
            >
              {{ v.is_excluded ? 'بازگردانی' : 'مستثنی' }}
            </button>
            <button
              type="button"
              @click="openVisitor(v)"
              class="px-2 py-1 rounded-lg bg-white hover:bg-slate-50 text-emerald-700 border border-emerald-200 font-bold text-[10px] cursor-pointer transition"
            >
              پروفایل ←
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Person Detail Slide-Over Drawer -->
    <Teleport to="body">
      <div
        v-if="drawerOpen"
        class="fixed inset-0 z-[60] bg-slate-900/35 backdrop-blur-xs flex justify-end font-d4"
        dir="rtl"
        @click.self="drawerOpen = false"
      >
        <div class="w-full max-w-xl bg-white h-[100dvh] shadow-2xl border-r border-slate-200 flex flex-col overflow-hidden">
          <!-- Compact Header -->
          <div class="px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/90">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <span
                  v-if="selectedDetail?.is_bot || selectedSummary?.is_bot"
                  class="w-6 h-6 rounded-lg bg-violet-100 text-violet-700 border border-violet-200 flex items-center justify-center shrink-0"
                  title="بات‌فارم / ربات خودکار"
                >
                  <svg viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 8V4H8" />
                    <rect width="16" height="12" x="4" y="8" rx="2" />
                    <path d="M2 14h2" />
                    <path d="M20 14h2" />
                    <path d="M15 13v2" />
                    <path d="M9 13v2" />
                  </svg>
                </span>
                <h3 class="text-sm font-black text-slate-900 truncate">
                  {{ selectedDetail?.alias || (selectedSummary ? personaFor(selectedSummary).label : 'پروفایل کاربر') }}
                </h3>
                <span
                  v-if="selectedDetail?.is_bot || selectedSummary?.is_bot"
                  class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-violet-100 text-violet-800 border border-violet-200"
                >
                  بات‌فارم
                </span>
                <span v-if="selectedDetail?.is_online" class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  آنلاین
                </span>
                <span
                  v-if="selectedSummary && currentFingerprint && selectedSummary.fingerprint === currentFingerprint"
                  class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white"
                >
                  خودم
                </span>
                <span
                  v-else-if="selectedSummary?.is_excluded || selectedSummary?.is_admin"
                  class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200"
                >
                  مستثنی
                </span>
              </div>
              <p class="text-[10px] font-mono text-slate-400 truncate mt-0.5" dir="ltr">
                {{ selectedSummary?.short_id }} · {{ selectedSummary?.fingerprint || selectedSummary?.visitor_id }}
              </p>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                v-if="selectedSummary?.fingerprint || selectedSummary?.visitor_id"
                type="button"
                @click="$emit('toggle-exclude', { fingerprint: selectedSummary.fingerprint, visitor_id: selectedSummary.visitor_id, ip_hash: selectedSummary.ip_hash, action: selectedSummary.is_excluded ? 'include' : 'exclude' })"
                class="h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer transition"
                :class="selectedSummary.is_excluded
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                  : 'bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 border-slate-200'"
              >
                {{ selectedSummary.is_excluded ? 'بازگردانی' : 'مستثنی کردن' }}
              </button>
              <button
                v-if="selectedSummary?.fingerprint || selectedSummary?.visitor_id"
                type="button"
                @click="$emit('open-alias-modal', selectedSummary.fingerprint || selectedSummary.visitor_id || '')"
                class="h-7 px-2.5 rounded-lg bg-white border border-slate-200 hover:bg-emerald-50 hover:border-emerald-200 text-[11px] font-bold text-slate-700 cursor-pointer"
              >
                نام / لیبل
              </button>
              <button
                type="button"
                @click="drawerOpen = false"
                class="h-7 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>

          <!-- Compact Body -->
          <div class="flex-1 overflow-y-auto px-4 py-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] space-y-3.5 custom-scrollbar">
            <!-- Instant Summary Strip (shows immediately even while full timeline is loading) -->
            <template v-if="detailLoading && !selectedDetail && selectedSummary">
              <div class="grid grid-cols-4 divide-x divide-x-reverse divide-slate-200 rounded-xl bg-slate-50 border border-slate-200/80 overflow-hidden">
                <div class="px-2.5 py-2 text-center">
                  <div class="text-[10px] text-slate-500">نشست</div>
                  <div class="text-sm font-black text-slate-900">{{ toFa(selectedSummary.session_count) }}</div>
                </div>
                <div class="px-2.5 py-2 text-center">
                  <div class="text-[10px] text-slate-500">صفحه</div>
                  <div class="text-sm font-black text-sky-700">{{ toFa(selectedSummary.total_pageviews) }}</div>
                </div>
                <div class="px-2.5 py-2 text-center">
                  <div class="text-[10px] text-slate-500">حضور</div>
                  <div class="text-xs font-black text-purple-700 leading-5">{{ formatDurationShort(selectedSummary.total_duration_sec) }}</div>
                </div>
                <div class="px-2.5 py-2 text-center">
                  <div class="text-[10px] text-slate-500">وضعیت</div>
                  <div class="text-xs font-black text-emerald-700 leading-5">{{ selectedSummary.is_online ? 'آنلاین' : formatTimeAgo(selectedSummary.last_seen) }}</div>
                </div>
              </div>
              <div class="rounded-xl bg-emerald-50/60 border border-emerald-200/70 px-3 py-2 flex items-center gap-2 text-xs text-emerald-900">
                <span class="w-3.5 h-3.5 rounded-full border-2 border-emerald-600 border-t-transparent animate-spin shrink-0" />
                <span>در حال دریافت تاریخچه کامل و نشست‌ها...</span>
              </div>
            </template>

            <template v-else-if="!detailLoading && !selectedDetail && selectedSummary">
              <!-- Graceful Fallback: Show available summary stats + compact retry bar instead of empty error -->
              <div class="rounded-xl bg-amber-50/80 border border-amber-200 px-3 py-2 flex items-center justify-between gap-2">
                <span class="text-[11px] text-amber-900 font-medium">تاریخچه کامل نشست‌ها دریافت نشد؛ خلاصه موجود نمایش داده می‌شود.</span>
                <button
                  type="button"
                  @click="openVisitor(selectedSummary)"
                  class="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer shrink-0 transition"
                >
                  تلاش مجدد
                </button>
              </div>
              <div class="grid grid-cols-4 divide-x divide-x-reverse divide-slate-200 rounded-xl bg-slate-50 border border-slate-200/80 overflow-hidden">
                <div class="px-2.5 py-2 text-center">
                  <div class="text-[10px] text-slate-500">نشست</div>
                  <div class="text-sm font-black text-slate-900">{{ toFa(selectedSummary.session_count) }}</div>
                </div>
                <div class="px-2.5 py-2 text-center">
                  <div class="text-[10px] text-slate-500">صفحه</div>
                  <div class="text-sm font-black text-sky-700">{{ toFa(selectedSummary.total_pageviews) }}</div>
                </div>
                <div class="px-2.5 py-2 text-center">
                  <div class="text-[10px] text-slate-500">حضور</div>
                  <div class="text-xs font-black text-purple-700 leading-5">{{ formatDurationShort(selectedSummary.total_dwell_sec || selectedSummary.total_duration_sec) }}</div>
                </div>
                <div class="px-2.5 py-2 text-center">
                  <div class="text-[10px] text-slate-500">اسکرول</div>
                  <div class="text-sm font-black text-emerald-700">{{ toFa(selectedSummary.max_scroll_pct) }}٪</div>
                </div>
              </div>
              <div v-if="selectedSummary.pages?.length" class="space-y-1.5">
                <div class="text-xs font-black text-slate-800">صفحات دیده‌شده</div>
                <div class="space-y-1">
                  <div v-for="pg in selectedSummary.pages" :key="pg.url" class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/70 text-[11px]">
                    <span class="font-mono text-slate-700 truncate" dir="ltr">{{ pg.url }}</span>
                    <span class="text-slate-500 shrink-0">{{ toFa(pg.views) }} بازدید</span>
                  </div>
                </div>
              </div>
            </template>

            <template v-else-if="selectedDetail">
              <!-- Bot Farm / Automated Scraper Explanation Banner -->
              <div
                v-if="selectedDetail.is_bot"
                class="rounded-2xl border border-violet-200 bg-gradient-to-l from-violet-50/90 via-violet-50/50 to-white p-3.5 space-y-2"
              >
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="w-7 h-7 rounded-lg bg-violet-100 text-violet-700 border border-violet-200 flex items-center justify-center shrink-0">
                      <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 8V4H8" />
                        <rect width="16" height="12" x="4" y="8" rx="2" />
                        <path d="M2 14h2" />
                        <path d="M20 14h2" />
                        <path d="M15 13v2" />
                        <path d="M9 13v2" />
                      </svg>
                    </span>
                    <div>
                      <div class="text-xs font-black text-violet-950">{{ selectedDetail.bot_reason || 'بات / خزنده خودکار' }}</div>
                      <div class="text-[10px] text-violet-700">از آمار ترافیک واقعی و نرخ تبدیل سایت حذف شده است</div>
                    </div>
                  </div>
                  <span class="px-2 py-0.5 rounded-full bg-violet-600 text-white text-[10px] font-bold shrink-0">فیلترشده</span>
                </div>

                <p v-if="selectedDetail.bot_signals?.kind === 'bot_farm'" class="text-[11px] leading-5 text-slate-700">
                  این اثرانگشت دستگاه با
                  <strong class="text-violet-950">{{ toFa(selectedDetail.bot_signals.distinct_visitor_ids) }} شناسه مرورگر یکتا</strong>
                  روی
                  <strong class="text-violet-950">{{ toFa(selectedDetail.bot_signals.distinct_ips) }} آی‌پی متفاوت</strong>
                  مشاهده شده است (آستانه تشخیص: حداقل {{ toFa(selectedDetail.bot_signals.threshold_vids) }} شناسه روی {{ toFa(selectedDetail.bot_signals.threshold_ips) }} آی‌پی).
                  یک کاربر واقعی هرگز با یک دستگاه هم‌زمان از چند کشور و آی‌پی مختلف با شناسه‌های مرورگر جدید وارد نمی‌شود.
                </p>
                <div v-else-if="selectedDetail.bot_signals?.kind === 'headless_hardware' && selectedDetail.bot_signals?.indicators?.length" class="space-y-1">
                  <p class="text-[11px] leading-5 text-slate-700">
                    سیگنال‌های سخت‌افزاری یا شبکه‌ای غیرانسانی (مرورگر خودکار / هدلس) در این بازدید تشخیص داده شده است:
                  </p>
                  <ul class="list-disc list-inside text-[11px] text-violet-950 space-y-0.5">
                    <li v-for="ind in selectedDetail.bot_signals.indicators" :key="ind">{{ toFa(ind) }}</li>
                  </ul>
                </div>
                <p v-else class="text-[11px] leading-5 text-slate-700">
                  رشته <code class="px-1 py-0.5 rounded bg-violet-100/70 text-violet-900 font-mono text-[10px]" dir="ltr">User-Agent</code>
                  این بازدیدکننده متعلق به خزنده یا ابزار تست خودکار است و در آمار ترافیک واقعی محاسبه نمی‌شود.
                </p>

                <div v-if="selectedDetail.bot_signals?.regions?.length" class="flex flex-wrap items-center gap-1 pt-0.5">
                  <span class="text-[10px] text-violet-700 font-bold ml-1">موقعیت‌های مشاهده‌شده:</span>
                  <span
                    v-for="reg in selectedDetail.bot_signals.regions"
                    :key="reg"
                    class="px-1.5 py-0.5 rounded-md bg-white border border-violet-200/80 text-[10px] font-mono text-slate-700"
                    dir="ltr"
                  >
                    {{ reg }}
                  </span>
                </div>
              </div>

              <!-- Compact KPI Strip -->
              <div class="grid grid-cols-4 divide-x divide-x-reverse divide-slate-200 rounded-xl bg-slate-50 border border-slate-200/80 overflow-hidden">
                <div class="px-2.5 py-2 text-center">
                  <div class="text-[10px] text-slate-500">نشست</div>
                  <div class="text-sm font-black text-slate-900">{{ toFa(selectedDetail.session_count) }}</div>
                </div>
                <div class="px-2.5 py-2 text-center">
                  <div class="text-[10px] text-slate-500">صفحه</div>
                  <div class="text-sm font-black text-sky-700">{{ toFa(selectedDetail.total_pageviews) }}</div>
                </div>
                <div class="px-2.5 py-2 text-center">
                  <div class="text-[10px] text-slate-500">حضور</div>
                  <div class="text-xs font-black text-purple-700 leading-5">{{ formatDurationShort(selectedDetail.total_dwell_sec) }}</div>
                </div>
                <div class="px-2.5 py-2 text-center">
                  <div class="text-[10px] text-slate-500">اسکرول</div>
                  <div class="text-sm font-black text-emerald-700">{{ toFa(selectedDetail.max_scroll_pct) }}٪</div>
                </div>
              </div>

              <!-- Real Attention Breakdown: Pizza-Slice Minute Clocks (1 dial = 60s) -->
              <div v-if="selectedDetail.attention" class="rounded-2xl border border-slate-200/90 bg-gradient-to-l from-slate-50/70 via-white to-white p-3 space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="text-xs font-black text-slate-900">توجه واقعی کاربر</span>
                    <button
                      type="button"
                      class="px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer transition active:scale-95"
                      :class="engagementInsight.tone"
                      :title="engagementInsight.tooltip"
                      @click="showInsightHint = !showInsightHint"
                    >
                      {{ engagementInsight.label }}
                    </button>
                  </div>

                  <div class="flex items-center gap-1.5 text-[10px]">
                    <span
                      class="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-bold border border-emerald-200/70 tabular-nums"
                      title="نسبت زمان فعال به کل زمان حضور"
                    >
                      تمرکز {{ toFa(attentionPct('active_sec')) }}٪
                    </span>
                    <span
                      class="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold tabular-nums"
                      title="میانگین زمان حضور در هر صفحه"
                    >
                      {{ formatDurationShort(avgSecPerPage) }} / صفحه
                    </span>
                  </div>
                </div>

                <!-- Optional tapped insight explanation (mobile-friendly) -->
                <div
                  v-if="showInsightHint"
                  class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[10px] leading-4"
                >
                  <span>{{ engagementInsight.tooltip }}</span>
                  <button type="button" class="text-slate-300 hover:text-white px-1 cursor-pointer" @click="showInsightHint = false">×</button>
                </div>

                <!-- Pizza-Slice Minute Dials (1 dial = 60s) -->
                <div v-if="attentionClockPies.length > 0" class="flex items-center flex-wrap gap-2 py-1">
                  <button
                    v-for="pie in attentionClockPies"
                    :key="pie.index"
                    type="button"
                    class="relative group/pie flex flex-col items-center justify-center rounded-full p-0.5 transition-transform duration-150 cursor-pointer focus:outline-none"
                    :class="activeInspectedPie?.index === pie.index ? 'scale-110 ring-2 ring-slate-900/25 bg-white shadow-sm' : 'hover:scale-105'"
                    :aria-label="pie.tooltip"
                    @mouseenter="hoveredPieIndex = pie.index"
                    @mouseleave="hoveredPieIndex = null"
                    @click.stop="toggleTappedPie(pie.index)"
                  >
                    <svg viewBox="0 0 32 32" class="w-8 h-8 shrink-0 drop-shadow-[0_1px_1px_rgba(15,23,42,0.06)]">
                      <!-- Base Dial (1 full minute = 60s) -->
                      <circle cx="16" cy="16" r="13" fill="#f1f5f9" stroke="#e2e8f0" stroke-width="1" />
                      <!-- Minute ticks (12, 3, 6, 9) -->
                      <line x1="16" y1="3.5" x2="16" y2="5.5" stroke="#cbd5e1" stroke-width="1" stroke-linecap="round" />
                      <line x1="28.5" y1="16" x2="26.5" y2="16" stroke="#cbd5e1" stroke-width="1" stroke-linecap="round" />
                      <line x1="16" y1="28.5" x2="16" y2="26.5" stroke="#cbd5e1" stroke-width="1" stroke-linecap="round" />
                      <line x1="3.5" y1="16" x2="5.5" y2="16" stroke="#cbd5e1" stroke-width="1" stroke-linecap="round" />
                      <!-- Colored Pizza Slices -->
                      <template v-for="(seg, si) in pie.segments" :key="si">
                        <circle
                          v-if="seg.full"
                          cx="16"
                          cy="16"
                          r="12"
                          :fill="seg.color"
                        />
                        <path
                          v-else
                          :d="seg.d"
                          :fill="seg.color"
                        />
                      </template>
                      <!-- Clean Inner Center Hole -->
                      <circle cx="16" cy="16" r="2.2" fill="#ffffff" fill-opacity="0.92" />
                    </svg>
                    <!-- Clean RTL Tooltip on Desktop Hover -->
                    <span
                      dir="rtl"
                      class="hidden sm:block pointer-events-none opacity-0 group-hover/pie:opacity-100 transition-opacity duration-100 absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold whitespace-nowrap z-20 shadow-md"
                    >
                      {{ pie.shortLabel }}
                    </span>
                  </button>

                  <span
                    v-if="attentionOverflowMinutes > 0"
                    class="h-8 px-2.5 rounded-full bg-emerald-600 text-white text-[10px] font-black inline-flex items-center justify-center tabular-nums"
                    :title="`مجموع زمان نمایش‌داده‌شده: ${formatDurationShort(visibleAttentionTotal)}`"
                  >
                    +{{ toFa(attentionOverflowMinutes) }} دقیقه
                  </span>

                  <span class="text-[10px] text-slate-400 mr-auto tabular-nums">
                    هر دایره = ۱ دقیقه · کل: <b class="text-slate-700">{{ formatDurationShort(visibleAttentionTotal) }}</b>
                  </span>
                </div>

                <!-- Empty state if user hid all 3 color layers -->
                <div v-else class="flex items-center justify-between gap-2 py-2 px-2.5 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-[11px] text-slate-500">
                  <span>همه رنگ‌ها مخفی شده‌اند.</span>
                  <button
                    type="button"
                    class="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold cursor-pointer hover:bg-slate-800"
                    @click="resetAttentionLayers"
                  >
                    نمایش همه
                  </button>
                </div>

                <!-- Live Per-Minute Breakdown Bar (Hover on Desktop / Tap on Mobile) -->
                <div
                  class="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-[10px] transition-colors"
                  :class="activeInspectedPie ? 'bg-slate-900 text-white' : 'bg-slate-50/90 text-slate-500 border border-slate-200/70'"
                >
                  <template v-if="activeInspectedPie">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="font-black text-white bg-white/15 px-1.5 py-0.5 rounded">
                        دقیقه {{ toFa(activeInspectedPie.minuteNum) }}
                      </span>
                      <span v-if="activeInspectedPie.activeSec > 0" class="inline-flex items-center gap-1">
                        <span class="w-2 h-2 rounded-full bg-emerald-400" />
                        <span>{{ toFa(activeInspectedPie.activeSec) }} ثانیه فعال</span>
                      </span>
                      <span v-if="activeInspectedPie.idleSec > 0" class="inline-flex items-center gap-1">
                        <span class="w-2 h-2 rounded-full bg-amber-400" />
                        <span>{{ toFa(activeInspectedPie.idleSec) }} ثانیه بیکار</span>
                      </span>
                      <span v-if="activeInspectedPie.awaySec > 0" class="inline-flex items-center gap-1">
                        <span class="w-2 h-2 rounded-full bg-slate-300" />
                        <span>{{ toFa(activeInspectedPie.awaySec) }} ثانیه تب دیگر</span>
                      </span>
                      <span v-if="activeInspectedPie.totalSec === 0" class="text-slate-300">
                        هنوز زمانی ثبت نشده است
                      </span>
                    </div>
                    <button
                      v-if="tappedPieIndex !== null"
                      type="button"
                      class="text-slate-300 hover:text-white px-1 cursor-pointer font-bold"
                      aria-label="بستن جزئیات"
                      @click="tappedPieIndex = null"
                    >
                      ×
                    </button>
                  </template>
                  <template v-else>
                    <span>روی هر دایره بروید یا در موبایل لمس کنید تا جزئیات همان دقیقه نمایش داده شود.</span>
                  </template>
                </div>

                <!-- Compact Percentage Guide Bar (respects hidden layers) -->
                <div class="flex h-2 rounded-full overflow-hidden bg-slate-100">
                  <div
                    class="bg-emerald-500 transition-all duration-200"
                    :style="{ width: (hiddenAttentionKeys.active ? 0 : attentionPct('active_sec')) + '%' }"
                    :title="`فعال: ${formatDurationShort(selectedDetail.attention.active_sec)} (${toFa(attentionPct('active_sec'))}٪)`"
                  />
                  <div
                    class="bg-amber-400 transition-all duration-200"
                    :style="{ width: (hiddenAttentionKeys.idle ? 0 : attentionPct('idle_sec')) + '%' }"
                    :title="`بیکار/خواندن: ${formatDurationShort(selectedDetail.attention.idle_sec)} (${toFa(attentionPct('idle_sec'))}٪)`"
                  />
                  <div
                    class="bg-slate-300 transition-all duration-200"
                    :style="{ width: (hiddenAttentionKeys.away ? 0 : attentionPct('away_sec')) + '%' }"
                    :title="`تب دیگر/قفل: ${formatDurationShort(selectedDetail.attention.away_sec)} (${toFa(attentionPct('away_sec'))}٪)`"
                  />
                </div>

                <!-- Interactive Color Layer Toggles (Click/Tap to hide or show any color) -->
                <div class="flex flex-wrap items-center gap-1.5 text-[10px]">
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border transition cursor-pointer select-none"
                    :class="hiddenAttentionKeys.active
                      ? 'bg-slate-50 border-slate-200 text-slate-400 line-through opacity-60'
                      : 'bg-emerald-50/70 border-emerald-200/80 text-slate-700 hover:bg-emerald-50'"
                    title="کلیک برای مخفی/نمایش زمان فعال (اسکرول، حرکت ماوس یا کلیک)"
                    @click="toggleAttentionLayer('active')"
                  >
                    <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                    <span>فعال <b>{{ formatDurationShort(selectedDetail.attention.active_sec) }}</b> ({{ toFa(attentionPct('active_sec')) }}٪)</span>
                  </button>

                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border transition cursor-pointer select-none"
                    :class="hiddenAttentionKeys.idle
                      ? 'bg-slate-50 border-slate-200 text-slate-400 line-through opacity-60'
                      : 'bg-amber-50/70 border-amber-200/80 text-slate-700 hover:bg-amber-50'"
                    title="کلیک برای مخفی/نمایش زمان بیکار/خواندن (صفحه باز بوده ولی ورودی ثبت نشده)"
                    @click="toggleAttentionLayer('idle')"
                  >
                    <span class="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                    <span>بیکار/خواندن <b>{{ formatDurationShort(selectedDetail.attention.idle_sec) }}</b> ({{ toFa(attentionPct('idle_sec')) }}٪)</span>
                  </button>

                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border transition cursor-pointer select-none"
                    :class="hiddenAttentionKeys.away
                      ? 'bg-slate-50 border-slate-200 text-slate-400 line-through opacity-60'
                      : 'bg-slate-100/80 border-slate-200 text-slate-700 hover:bg-slate-100'"
                    title="کلیک برای مخفی/نمایش زمان تب دیگر/قفل"
                    @click="toggleAttentionLayer('away')"
                  >
                    <span class="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" />
                    <span>تب دیگر/قفل <b>{{ formatDurationShort(selectedDetail.attention.away_sec) }}</b> ({{ toFa(attentionPct('away_sec')) }}٪)</span>
                  </button>

                  <span v-if="selectedDetail.attention.tab_switches > 0" class="px-1.5 py-0.5 text-slate-500" title="تعداد دفعات بازگشت کاربر به تب سایت">
                    بازگشت به تب: <b>{{ toFa(selectedDetail.attention.tab_switches) }} بار</b>
                  </span>
                  <span v-if="selectedDetail.attention.unfocused_sec > 5" class="px-1.5 py-0.5 text-slate-500" title="زمانی که پنجره مرورگر در پس‌زمینه بوده است">
                    پنجره بی‌تمرکز: <b>{{ formatDurationShort(selectedDetail.attention.unfocused_sec) }}</b>
                  </span>
                </div>
              </div>
              <div v-else class="text-[10px] text-slate-400 px-1">
                تفکیک زمان فعال/بیکار/تب دیگر برای بازدیدهای جدید ثبت می‌شود.
              </div>

              <!-- Context Chips (Unified Chronological Attribution — never contradicts) -->
              <div v-if="selectedSummary" class="flex flex-wrap items-center gap-1.5 text-[10px]">
                <template v-if="attributionSummary.hasMultiSource">
                  <span
                    class="px-2 py-0.5 rounded-md font-bold"
                    :class="sourceBadgeTone(attributionSummary.firstSource)"
                    :title="attributionSummary.firstRef || ''"
                  >
                    اولین ورود: {{ attributionSummary.firstLabel }}
                  </span>
                  <span
                    class="px-2 py-0.5 rounded-md font-bold"
                    :class="sourceBadgeTone(attributionSummary.latestSource)"
                    :title="attributionSummary.latestRef || ''"
                  >
                    آخرین ورود: {{ attributionSummary.latestLabel }}
                  </span>
                </template>
                <span
                  v-else
                  class="px-2 py-0.5 rounded-md font-bold"
                  :class="sourceBadgeTone(attributionSummary.latestSource)"
                  :title="attributionSummary.latestRef || ''"
                >
                  ورود: {{ attributionSummary.latestLabel }}
                </span>
                <span v-if="selectedSummary.region" class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono" dir="ltr">
                  {{ selectedSummary.region }}
                </span>
                <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600" dir="ltr">
                  {{ deviceFullLabel(selectedDetail || selectedSummary) }} · {{ browserFullLabel(selectedDetail || selectedSummary) }}
                </span>
                <button
                  type="button"
                  @click="replaySelectedVisitor"
                  class="px-2 py-0.5 rounded-md bg-najmgreen hover:bg-emerald-800 text-white font-bold cursor-pointer transition"
                >
                  ▶ بازپخش حرکت این کاربر
                </button>
                <span
                  v-for="conv in (selectedSummary.conversions || [])"
                  :key="conv"
                  class="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold"
                >
                  {{ conv }}
                </span>
              </div>

              <!-- Acquisition & Context Insights -->
              <div v-if="insightChips.length" class="flex flex-wrap items-center gap-1.5 text-[10px]">
                <span
                  v-for="chip in insightChips"
                  :key="chip.text"
                  class="px-2 py-0.5 rounded-md font-bold"
                  :class="chip.tone"
                  :dir="chip.ltr ? 'ltr' : 'rtl'"
                  :title="chip.title || ''"
                >
                  {{ chip.text }}
                </span>
              </div>

              <!-- Copied texts (invisible leads) -->
              <div v-if="selectedDetail.copies && selectedDetail.copies.length" class="space-y-1">
                <h4 class="text-[11px] font-black text-slate-800">متن‌های کپی‌شده ({{ toFa(selectedDetail.copies.length) }})</h4>
                <div class="divide-y divide-slate-100 rounded-lg border border-amber-200 bg-amber-50/40 overflow-hidden">
                  <div v-for="(c, i) in selectedDetail.copies" :key="i" class="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <span class="truncate min-w-0 flex-1 font-bold text-slate-800">{{ c.text }}</span>
                    <span class="text-[10px] text-slate-500 shrink-0">{{ copyKindLabel(c.kind) }} · {{ formatTimeAgo(c.timestamp) }}</span>
                  </div>
                </div>
              </div>

              <!-- Grouped Hardware, Display & Network Specs (All deep data preserved + insightful badges & tooltips) -->
              <div v-if="deviceSpecGroups.device.length > 0 || deviceSpecGroups.network.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-2">
                <!-- Device & Display Card -->
                <div v-if="deviceSpecGroups.device.length > 0" class="rounded-xl bg-slate-50/80 border border-slate-200/80 p-2.5 space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[10.5px] font-black text-slate-700">دستگاه و نمایشگر</span>
                    <span
                      v-if="hardwareTierBadge"
                      class="px-1.5 py-0.5 rounded text-[9.5px] font-bold"
                      :class="hardwareTierBadge.tone"
                      :title="hardwareTierBadge.tooltip"
                    >
                      {{ hardwareTierBadge.label }}
                    </span>
                  </div>
                  <div class="grid grid-cols-2 gap-1.5 text-[10px]">
                    <div
                      v-for="spec in deviceSpecGroups.device"
                      :key="spec.label"
                      class="px-2 py-1 rounded-lg bg-white border border-slate-200/70 flex items-center justify-between gap-1.5 min-w-0"
                      :title="spec.tooltip || ''"
                    >
                      <span class="text-slate-400 shrink-0">{{ spec.label }}</span>
                      <span class="font-bold text-slate-800 truncate" :dir="spec.ltr ? 'ltr' : 'rtl'">{{ spec.value }}</span>
                    </div>
                  </div>
                </div>

                <!-- Network & Locale Card -->
                <div v-if="deviceSpecGroups.network.length > 0" class="rounded-xl bg-slate-50/80 border border-slate-200/80 p-2.5 space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[10.5px] font-black text-slate-700">شبکه و موقعیت</span>
                    <span
                      v-if="networkQualityBadge"
                      class="px-1.5 py-0.5 rounded text-[9.5px] font-bold"
                      :class="networkQualityBadge.tone"
                      :title="networkQualityBadge.tooltip"
                    >
                      {{ networkQualityBadge.label }}
                    </span>
                  </div>
                  <div class="grid grid-cols-2 gap-1.5 text-[10px]">
                    <div
                      v-for="spec in deviceSpecGroups.network"
                      :key="spec.label"
                      class="px-2 py-1 rounded-lg bg-white border border-slate-200/70 flex items-center justify-between gap-1.5 min-w-0"
                      :title="spec.tooltip || ''"
                    >
                      <span class="text-slate-400 shrink-0">{{ spec.label }}</span>
                      <span class="font-bold text-slate-800 truncate" :dir="spec.ltr ? 'ltr' : 'rtl'">{{ spec.value }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Sessions List (Compact) -->
              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <h4 class="text-[11px] font-black text-slate-800">نشست‌های ثبت‌شده ({{ toFa(selectedDetail.sessions.length) }})</h4>
                  <span class="text-[10px] text-slate-400">برای مشاهده جزئیات کامل روی هر نشست کلیک کنید</span>
                </div>
                <div class="space-y-1">
                  <button
                    v-for="(s, sIdx) in selectedDetail.sessions"
                    :key="s.session_id"
                    type="button"
                    @mouseenter="prefetchSession(s.session_id)"
                    @click="$emit('open-session', s.session_id)"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 hover:bg-emerald-50/60 border border-slate-200 hover:border-emerald-300 transition flex items-center justify-between gap-2 text-xs text-right cursor-pointer"
                  >
                    <div class="min-w-0 flex-1">
                      <div class="flex flex-wrap items-center gap-1.5">
                        <span class="px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700 text-[9.5px] font-black tabular-nums">
                          نشست {{ toFa(selectedDetail.sessions.length - sIdx) }}
                        </span>
                        <span
                          class="px-1.5 py-0.5 rounded text-[9.5px] font-bold"
                          :class="sourceBadgeTone(s.source_type || 'direct')"
                          :title="s.referrer || ''"
                        >
                          {{ formatSessionSource(s) }}
                        </span>
                        <span class="font-bold text-slate-800 text-[11px]">{{ formatDurationShort(s.duration_sec) }}</span>
                        <span class="text-slate-300">•</span>
                        <span class="text-[11px] text-slate-600">{{ toFa(s.page_count) }} صفحه</span>
                        <span class="text-slate-300">•</span>
                        <span class="text-[10px] text-slate-400">{{ formatTimeAgo(s.last_seen || s.first_seen) }}</span>
                      </div>
                      <div class="text-[10px] text-slate-500 font-mono truncate mt-0.5" dir="ltr">
                        {{ (s.page_trail?.length ? s.page_trail : s.pages).slice(-4).join(' → ') || '/' }}
                      </div>
                    </div>
                    <span class="px-2 py-0.5 rounded bg-white border border-emerald-200 text-emerald-700 font-bold text-[10px] shrink-0">
                      مسیر ←
                    </span>
                  </button>
                </div>
              </div>

              <!-- Pages Visited (Dense Rows + Inline Scroll Bar) -->
              <div class="space-y-1.5">
                <h4 class="text-[11px] font-black text-slate-800">صفحات دیده‌شده ({{ toFa(selectedDetail.pages.length) }})</h4>
                <div class="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white overflow-hidden">
                  <div
                    v-for="p in selectedDetail.pages"
                    :key="p.url"
                    class="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <span class="font-mono text-slate-700 truncate min-w-0 flex-1" dir="ltr">{{ p.url }}</span>
                    <div class="flex items-center gap-2 shrink-0 text-[10px] text-slate-500">
                      <span>{{ toFa(p.views) }} بار</span>
                      <span class="text-slate-300">|</span>
                      <span>{{ formatDurationShort(p.dwell_sec) }}</span>
                      <span class="text-slate-300">|</span>
                      <div class="flex items-center gap-1 w-16">
                        <div class="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div class="h-full bg-emerald-500 rounded-full" :style="{ width: `${Math.min(100, p.max_scroll_pct || 0)}%` }" />
                        </div>
                        <span class="font-bold text-emerald-700 w-7 text-left">{{ toFa(p.max_scroll_pct) }}٪</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Compact Event Timeline (Noisy heartbeats/field_perf hidden) -->
              <div class="space-y-1.5">
                <h4 class="text-[11px] font-black text-slate-800">رویدادهای کلیدی اخیر ({{ toFa(filteredPersonTimeline.length) }})</h4>
                <div v-if="filteredPersonTimeline.length === 0" class="py-4 text-center text-[11px] text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                  رویداد کلیدی ثبت نشده است.
                </div>
                <div v-else class="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white overflow-hidden">
                  <div
                    v-for="(ev, i) in filteredPersonTimeline"
                    :key="i"
                    class="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div class="min-w-0 flex items-center gap-2 flex-1">
                      <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="timelineDotColor(ev.event_name)" />
                      <span class="font-bold text-slate-800 truncate">{{ eventLabel(ev) }}</span>
                      <span class="text-[10px] font-mono text-slate-400 truncate" dir="ltr">{{ ev.url }}</span>
                    </div>
                    <span class="text-[10px] text-slate-400 shrink-0">{{ formatTimeAgo(ev.timestamp) }}</span>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import DashTelemetryCrowd from '~/components/dash/telemetry/DashTelemetryCrowd.vue'
import { useDashboardState } from '~/composables/useDashboardCache'
import type { UniqueVisitorSummary, UniqueVisitorDetail, UniqueVisitorTimelineItem } from '~/types/telemetry'
import { formatFriendlyFingerprint } from '~/composables/useFriendlyFingerprint'
import { guessAppleModel, detectInAppBrowser, detectVpn, describeClickIds, referrerHost, navTypeLabel } from '~/utils/telemetryInsights'

const props = defineProps<{
  visitors: UniqueVisitorSummary[]
  loading?: boolean
  authHeaders?: Record<string, string>
  showExcluded?: boolean
  currentFingerprint?: string
  focusKey?: string
  focusTrigger?: number
}>()

const emit = defineEmits<{
  (e: 'refresh'): void
  (e: 'open-session', sessionId: string): void
  (e: 'open-alias-modal', fingerprint: string): void
  (e: 'toggle-show-excluded'): void
  (e: 'toggle-exclude', payload: { fingerprint: string | null; visitor_id: string | null; ip_hash: string | null; action: 'exclude' | 'include' }): void
}>()

const search = ref('')
const segment = ref<'all' | 'returning' | 'converted' | 'online' | 'excluded'>('all')
const viewMode = ref<'crowd' | 'cards'>('crowd')
const crowdFocusActorKey = ref<string | null>(null)
const crowdAutoPlayToken = ref(0)
const drawerOpen = ref(false)
const detailLoading = ref(false)
const selectedSummary = ref<UniqueVisitorSummary | null>(null)
const selectedDetail = ref<UniqueVisitorDetail | null>(null)

function toFa(val: number | string | null | undefined): string {
  if (val === null || val === undefined) return '۰'
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return '۰ ثانیه'
  if (sec < 60) return `${toFa(Math.round(sec))} ثانیه`
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return s > 0 ? `${toFa(m)} دقیقه و ${toFa(s)} ثانیه` : `${toFa(m)} دقیقه`
}

function formatDurationShort(sec: number): string {
  if (!sec || sec <= 0) return '۰ ث'
  if (sec < 60) return `${toFa(Math.round(sec))} ث`
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return s > 0 ? `${toFa(m)}د ${toFa(s)}ث` : `${toFa(m)} د`
}

const filteredPersonTimeline = computed(() => {
  const list = selectedDetail.value?.timeline || []
  return list
    .filter((ev) => ev.event_name !== 'heartbeat' && ev.event_name !== 'field_perf')
    .slice()
    .reverse()
    .slice(0, 30)
})

function timelineDotColor(name: string): string {
  if (['sales_handoff', 'volume_inquired', 'dieline_download', 'spec_configured'].includes(name)) return 'bg-emerald-600'
  if (name === 'tap_heat') return 'bg-amber-500'
  if (name === 'scroll_dwell' || name === 'scroll_depth') return 'bg-sky-500'
  if (name === 'page_view') return 'bg-indigo-500'
  if (name === 'ui_error' || name === 'hesitation_trigger') return 'bg-rose-500'
  if (name === 'text_copy') return 'bg-amber-600'
  if (name === 'tab_return') return 'bg-slate-300'
  return 'bg-slate-400'
}

function formatTimeAgo(iso: string): string {
  if (!iso) return ''
  const diff = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (diff < 60) return `${toFa(diff)} ثانیه پیش`
  if (diff < 3600) return `${toFa(Math.floor(diff / 60))} دقیقه پیش`
  if (diff < 86400) return `${toFa(Math.floor(diff / 3600))} ساعت پیش`
  return `${toFa(Math.floor(diff / 86400))} روز پیش`
}

function personaFor(v: UniqueVisitorSummary) {
  return formatFriendlyFingerprint(v.fingerprint || v.actor_key, v.user_agent)
}

function deviceFullLabel(v: UniqueVisitorSummary): string {
  const m = v.device_meta
  const model = m?.model || guessAppleModel(v.user_agent, m?.screen, m?.dpr) || v.device?.model
  const os = m?.os || v.device?.os || v.device?.name || 'نامشخص'
  const ver = m?.os_version || v.device?.os_version
  return [model, `${os}${ver ? ' ' + ver : ''}`].filter(Boolean).join(' · ')
}

function browserFullLabel(v: UniqueVisitorSummary): string {
  const b = v.device_meta?.browser || v.browser?.name || 'نامشخص'
  const ver = v.device_meta?.browser_version || v.browser?.version
  return ver ? `${b} ${ver}` : b
}

const deviceSpecGroups = computed(() => {
  const v = selectedDetail.value || selectedSummary.value
  if (!v) return { device: [], network: [] }
  const m = v.device_meta || {}
  const device: Array<{ label: string; value: string; ltr?: boolean; tooltip?: string }> = []
  const network: Array<{ label: string; value: string; ltr?: boolean; tooltip?: string }> = []

  const model = m.model || guessAppleModel(v.user_agent, m.screen, m.dpr) || v.device?.model
  if (model) device.push({ label: 'مدل', value: model, ltr: true, tooltip: 'مدل تشخیص‌داده‌شده دستگاه کاربر' })
  const os = m.os || v.device?.os
  const osVer = m.os_version || v.device?.os_version
  const shortOsVer = osVer ? String(osVer).split('.')[0] : ''
  if (os) device.push({ label: 'سیستم‌عامل', value: shortOsVer ? `${os} ${shortOsVer}` : os, ltr: true, tooltip: osVer ? `${os} ${osVer}` : os })
  const br = m.browser || v.browser?.name
  const brVer = m.browser_version || v.browser?.version
  const shortBr = br ? String(br).replace(/^Google\s+/i, '') : ''
  const shortBrVer = brVer ? String(brVer).split('.')[0] : ''
  if (br) device.push({ label: 'مرورگر', value: shortBrVer ? `${shortBr} ${shortBrVer}` : shortBr, ltr: true, tooltip: brVer ? `${br} ${brVer}` : br })
  if (m.memory_gb) device.push({ label: 'رم', value: `${toFa(m.memory_gb)} GB`, tooltip: 'حافظه رم تخمینی دستگاه (deviceMemory)' })
  if (m.cpu_cores) device.push({ label: 'پردازنده', value: `${toFa(m.cpu_cores)} هسته`, tooltip: 'تعداد هسته‌های منطقی پردازنده' })
  if (m.screen) device.push({ label: 'نمایشگر', value: m.screen, ltr: true, tooltip: 'رزولوشن کل صفحه‌نمایش دستگاه' })
  if (m.viewport) {
    let vpTip = 'اندازه پنجره قابل مشاهده مرورگر'
    if (m.screen && m.viewport.includes('x') && m.screen.includes('x')) {
      const [sw, sh] = m.screen.split('x').map(Number)
      const [vw, vh] = m.viewport.split('x').map(Number)
      if (sw > 0 && sh > 0 && vw > 0 && vh > 0) {
        vpTip = `حدود ${toFa(Math.min(100, Math.round((vw / sw) * 100)))}٪ عرض و ${toFa(Math.min(100, Math.round((vh / sh) * 100)))}٪ ارتفاع نمایشگر`
      }
    }
    device.push({ label: 'پنجره', value: m.viewport, ltr: true, tooltip: vpTip })
  }
  if (m.dpr) device.push({ label: 'DPR', value: `${toFa(m.dpr)}×`, tooltip: 'تراکم پیکسل نمایشگر (۱× عادی، ۲× یا ۳× باکیفیت/رتینا)' })
  if (m.color_scheme) device.push({ label: 'تم سیستم', value: m.color_scheme === 'dark' ? 'تیره' : 'روشن', tooltip: 'ترجیح رنگ سیستم‌عامل کاربر' })
  if (m.orientation) device.push({ label: 'جهت', value: m.orientation === 'landscape' ? 'افقی' : 'عمودی', tooltip: 'جهت‌گیری صفحه‌نمایش هنگام بازدید' })
  if (m.standalone) device.push({ label: 'حالت', value: 'نصب‌شده (PWA)', tooltip: 'سایت به صورت اپلیکیشن نصب‌شده باز شده است' })

  if (m.network) network.push({ label: 'شبکه', value: m.network, ltr: true, tooltip: 'نوع اتصال گزارش‌شده مرورگر (مثل 4g یا wifi)' })
  if (m.rtt_ms != null) network.push({ label: 'تأخیر', value: `${toFa(m.rtt_ms)} ms`, ltr: true, tooltip: 'زمان رفت‌وبرگشت بسته (RTT)؛ زیر ۸۰ms سریع، ۸۰ تا ۲۰۰ms عادی و بالاتر کند است' })
  if (m.downlink_mbps != null) network.push({ label: 'سرعت', value: `${toFa(m.downlink_mbps)} Mbps`, ltr: true, tooltip: 'پهنای باند تقریبی دانلود کاربر بر حسب مگابیت بر ثانیه' })
  if (m.timezone) {
    const shortTz = m.timezone === 'Asia/Tehran' ? 'تهران' : String(m.timezone).split('/').pop() || m.timezone
    network.push({ label: 'منطقه', value: shortTz, ltr: m.timezone !== 'Asia/Tehran', tooltip: `منطقه زمانی سیستم: ${m.timezone}` })
  }
  if (m.language) {
    const primaryLang = String(m.language || m.languages || '').split(',')[0].trim()
    network.push({ label: 'زبان', value: primaryLang, ltr: true, tooltip: `زبان‌های مرورگر: ${m.languages || m.language}` })
  }
  if (m.save_data) network.push({ label: 'صرفه‌جویی داده', value: 'روشن', tooltip: 'کاربر حالت ذخیره اینترنت (Data Saver) را فعال کرده است' })

  return { device, network }
})

const hardwareTierBadge = computed(() => {
  const v = selectedDetail.value || selectedSummary.value
  const m = v?.device_meta || {}
  const ram = Number(m.memory_gb || 0)
  const cpu = Number(m.cpu_cores || 0)
  if (!ram && !cpu) return null
  if (ram >= 8 && cpu >= 6) return { label: 'قدرتمند', tone: 'bg-emerald-100 text-emerald-800', tooltip: 'سخت‌افزار رده‌بالا (رم ۸+ و ۶+ هسته)' }
  if (ram >= 4 || cpu >= 4) return { label: 'متوسط', tone: 'bg-sky-100 text-sky-800', tooltip: 'سخت‌افزار استاندارد روزمره' }
  return { label: 'اقتصادی', tone: 'bg-amber-100 text-amber-800', tooltip: 'دستگاه سبک‌تر؛ سرعت بارگذاری اهمیت بالایی دارد' }
})

const networkQualityBadge = computed(() => {
  const v = selectedDetail.value || selectedSummary.value
  const m = v?.device_meta || {}
  const rtt = m.rtt_ms != null ? Number(m.rtt_ms) : null
  const dl = m.downlink_mbps != null ? Number(m.downlink_mbps) : null
  if (rtt === null && dl === null) return null
  if ((rtt !== null && rtt <= 80) && (dl === null || dl >= 5)) {
    return { label: 'سریع', tone: 'bg-emerald-100 text-emerald-800', tooltip: 'اتصال باکیفیت و پاسخ سریع' }
  }
  if ((rtt !== null && rtt <= 200) || (dl !== null && dl >= 1.5)) {
    return { label: 'معمولی', tone: 'bg-amber-100 text-amber-800', tooltip: 'اتصال متوسط با تأخیر قابل قبول' }
  }
  return { label: 'کند', tone: 'bg-rose-100 text-rose-800', tooltip: 'اتصال کند یا ناپایدار' }
})

const attentionTotal = computed(() => {
  const a = selectedDetail.value?.attention
  if (!a) return 0
  return a.active_sec + a.idle_sec + a.away_sec
})

const avgSecPerPage = computed(() => {
  const pages = Math.max(1, Number(selectedDetail.value?.total_pageviews || 1))
  return Math.round(attentionTotal.value / pages)
})

const engagementInsight = computed(() => {
  const total = attentionTotal.value
  const active = Number(selectedDetail.value?.attention?.active_sec || 0)
  const hasConv = Boolean(selectedSummary.value?.conversions?.length)
  if (hasConv) return { label: 'تبدیل‌شده / گرم', tone: 'bg-emerald-100 text-emerald-800 border-emerald-200', tooltip: 'کاربر اقدام کلیدی (تماس، واتساپ، استعلام یا دانلود) انجام داده است' }
  if (active >= 180 || total >= 240) return { label: 'درگیری عمیق', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200', tooltip: 'بیش از ۳ دقیقه حضور فعال و بررسی دقیق سایت' }
  if (active >= 45 || total >= 60) return { label: 'علاقه‌مند', tone: 'bg-sky-50 text-sky-800 border-sky-200', tooltip: 'بین ۴۵ ثانیه تا ۳ دقیقه مطالعه و بررسی' }
  if (total >= 12) return { label: 'مرور کوتاه', tone: 'bg-amber-50 text-amber-800 border-amber-200', tooltip: 'بررسی کوتاه‌مدت (کمتر از ۱ دقیقه)' }
  return { label: 'پرش سریع', tone: 'bg-rose-50 text-rose-800 border-rose-200', tooltip: 'کمتر از ۱۲ ثانیه حضور (احتمال خروج سریع)' }
})

function pieSlicePath(cx: number, cy: number, r: number, startFrac: number, endFrac: number): string {
  const startAngle = startFrac * Math.PI * 2 - Math.PI / 2
  const endAngle = endFrac * Math.PI * 2 - Math.PI / 2
  const x1 = cx + r * Math.cos(startAngle)
  const y1 = cy + r * Math.sin(startAngle)
  const x2 = cx + r * Math.cos(endAngle)
  const y2 = cy + r * Math.sin(endAngle)
  const largeArc = endFrac - startFrac > 0.5 ? 1 : 0
  return `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`
}

const MAX_PIZZA_PIES = 12
type AttentionLayerKey = 'active' | 'idle' | 'away'
const hiddenAttentionKeys = ref<Record<AttentionLayerKey, boolean>>({
  active: false,
  idle: false,
  away: false
})
const hoveredPieIndex = ref<number | null>(null)
const tappedPieIndex = ref<number | null>(null)
const showInsightHint = ref(false)

function toggleAttentionLayer(key: AttentionLayerKey) {
  hiddenAttentionKeys.value[key] = !hiddenAttentionKeys.value[key]
  tappedPieIndex.value = null
  hoveredPieIndex.value = null
}

function resetAttentionLayers() {
  hiddenAttentionKeys.value = { active: false, idle: false, away: false }
}

function toggleTappedPie(index: number) {
  tappedPieIndex.value = tappedPieIndex.value === index ? null : index
}

watch(
  () => selectedDetail.value?.visitor_id,
  () => {
    tappedPieIndex.value = null
    hoveredPieIndex.value = null
    showInsightHint.value = false
  }
)

const visibleAttentionTotal = computed(() => {
  const a = selectedDetail.value?.attention
  if (!a) return 0
  return (
    (hiddenAttentionKeys.value.active ? 0 : Math.max(0, Math.round(Number(a.active_sec || 0)))) +
    (hiddenAttentionKeys.value.idle ? 0 : Math.max(0, Math.round(Number(a.idle_sec || 0)))) +
    (hiddenAttentionKeys.value.away ? 0 : Math.max(0, Math.round(Number(a.away_sec || 0))))
  )
})

const attentionClockPies = computed(() => {
  const a = selectedDetail.value?.attention
  if (!a) return []
  const rawQueue: Array<{ key: AttentionLayerKey; sec: number; color: string }> = [
    { key: 'active', sec: Math.max(0, Math.round(Number(a.active_sec || 0))), color: '#10b981' },
    { key: 'idle', sec: Math.max(0, Math.round(Number(a.idle_sec || 0))), color: '#f59e0b' },
    { key: 'away', sec: Math.max(0, Math.round(Number(a.away_sec || 0))), color: '#cbd5e1' }
  ]
  const queue = rawQueue.filter((q) => !hiddenAttentionKeys.value[q.key])
  const totalSec = queue.reduce((s, q) => s + q.sec, 0)
  if (queue.length === 0) return []
  if (totalSec === 0) {
    return [{
      index: 0,
      minuteNum: 1,
      totalSec: 0,
      activeSec: 0,
      idleSec: 0,
      awaySec: 0,
      segments: [],
      shortLabel: 'دقیقه ۱ — ۰ ثانیه',
      tooltip: 'هنوز زمان حضوری ثبت نشده است'
    }]
  }

  const totalMinutes = Math.ceil(totalSec / 60)
  const pieCount = Math.min(MAX_PIZZA_PIES, totalMinutes)
  const pies: Array<{
    index: number
    minuteNum: number
    totalSec: number
    activeSec: number
    idleSec: number
    awaySec: number
    segments: Array<{ full: boolean; d: string; color: string }>
    shortLabel: string
    tooltip: string
  }> = []

  let qIdx = 0
  let qRem = queue[0].sec

  for (let m = 0; m < pieCount; m++) {
    let used = 0
    let activeM = 0
    let idleM = 0
    let awayM = 0
    const segments: Array<{ full: boolean; d: string; color: string }> = []

    while (used < 60 && qIdx < queue.length) {
      if (qRem <= 0) {
        qIdx++
        if (qIdx < queue.length) qRem = queue[qIdx].sec
        continue
      }
      const take = Math.min(60 - used, qRem)
      const startFrac = used / 60
      const endFrac = (used + take) / 60
      const item = queue[qIdx]
      if (item.key === 'active') activeM += take
      else if (item.key === 'idle') idleM += take
      else awayM += take

      segments.push({
        full: take >= 60,
        d: take >= 60 ? '' : pieSlicePath(16, 16, 12, startFrac, endFrac),
        color: item.color
      })
      used += take
      qRem -= take
    }

    const parts: string[] = []
    if (activeM > 0) parts.push(`${toFa(activeM)} ثانیه فعال`)
    if (idleM > 0) parts.push(`${toFa(idleM)} ثانیه بیکار`)
    if (awayM > 0) parts.push(`${toFa(awayM)} ثانیه تب دیگر`)

    pies.push({
      index: m,
      minuteNum: m + 1,
      totalSec: used,
      activeSec: activeM,
      idleSec: idleM,
      awaySec: awayM,
      segments,
      shortLabel: `دقیقه ${toFa(m + 1)} — ${toFa(used)} ثانیه`,
      tooltip: `دقیقه ${toFa(m + 1)} (${parts.join(' · ')})`
    })
  }
  return pies
})

const activeInspectedPie = computed(() => {
  const idx = tappedPieIndex.value ?? hoveredPieIndex.value
  if (idx === null) return null
  return attentionClockPies.value.find((p) => p.index === idx) || null
})

const attentionOverflowMinutes = computed(() => {
  const totalMinutes = Math.ceil(visibleAttentionTotal.value / 60)
  return Math.max(0, totalMinutes - MAX_PIZZA_PIES)
})

function attentionPct(key: 'active_sec' | 'idle_sec' | 'away_sec'): number {
  const a = selectedDetail.value?.attention
  const total = attentionTotal.value
  if (!a || total <= 0) return 0
  return Math.round((a[key] / total) * 1000) / 10
}

function copyKindLabel(kind: string): string {
  return kind === 'phone' ? 'شماره تلفن' : kind === 'email' ? 'ایمیل' : kind === 'address' ? 'آدرس' : 'متن'
}

const insightChips = computed(() => {
  const v = selectedDetail.value || selectedSummary.value
  if (!v) return []
  const m: Record<string, any> = v.device_meta || {}
  const a: Record<string, any> = v.attribution || {}
  const chips: Array<{ text: string; tone: string; ltr?: boolean; title?: string }> = []

  if (detectVpn(v.region, m.timezone)) {
    chips.push({ text: 'فیلترشکن (IP خارجی، ساعت دستگاه تهران)', tone: 'bg-rose-100 text-rose-800', title: `${v.region} / ${m.timezone}` })
  }
  const inApp = detectInAppBrowser(v.user_agent)
  if (inApp) chips.push({ text: `باز شده در: ${inApp}`, tone: 'bg-indigo-100 text-indigo-800' })

  for (const c of describeClickIds(a)) chips.push({ text: `کلیک تبلیغ: ${c}`, tone: 'bg-amber-100 text-amber-800', ltr: true })
  if (a.utm_campaign || a.utm_source) {
    chips.push({ text: `کمپین: ${[a.utm_source, a.utm_medium, a.utm_campaign].filter(Boolean).join(' / ')}`, tone: 'bg-amber-50 text-amber-800', ltr: true })
  }
  if (a.utm_term) chips.push({ text: `کلمه کلیدی: ${a.utm_term}`, tone: 'bg-amber-50 text-amber-800' })

  if (a.landing_page && a.landing_page !== '/') chips.push({ text: `صفحه فرود: ${a.landing_page}`, tone: 'bg-slate-100 text-slate-700', ltr: true })

  const nav = navTypeLabel(a.nav_type, a.prerendered)
  if (nav && nav !== 'ورود عادی') chips.push({ text: nav, tone: 'bg-slate-100 text-slate-600' })

  if (Number(a.visit_number) > 1) {
    const days = Number(a.days_since_last_visit)
    const ago = Number.isFinite(days) ? (days < 1 ? 'امروز' : `${toFa(Math.round(days))} روز پیش`) : ''
    chips.push({ text: `بازدید شماره ${toFa(a.visit_number)}${ago ? ' · قبلی ' + ago : ''}`, tone: 'bg-emerald-50 text-emerald-800' })
    if (a.first_ever_source) chips.push({ text: `اولین آشنایی: ${a.first_ever_source}`, tone: 'bg-emerald-50 text-emerald-800', ltr: true })
  }
  return chips
})

function replaySelectedVisitor() {
  const key = selectedSummary.value?.actor_key || selectedDetail.value?.actor_key
  if (!key) return
  drawerOpen.value = false
  viewMode.value = 'crowd'
  crowdFocusActorKey.value = key
  crowdAutoPlayToken.value += 1
}

function sourceBadgeTone(src: string): string {
  const map: Record<string, string> = {
    google_organic: 'bg-blue-50 text-blue-800 border border-blue-200/80',
    google_ads: 'bg-amber-50 text-amber-800 border border-amber-200/80',
    chatgpt: 'bg-teal-50 text-teal-800 border border-teal-200/80',
    ai_assistant: 'bg-violet-50 text-violet-800 border border-violet-200/80',
    social: 'bg-pink-50 text-pink-800 border border-pink-200/80',
    utm: 'bg-amber-50 text-amber-800 border border-amber-200/80',
    referral: 'bg-indigo-50 text-indigo-800 border border-indigo-200/80',
    direct: 'bg-slate-100 text-slate-700 border border-slate-200/80'
  }
  return map[src] || map.direct
}

function formatSessionSource(s: any): string {
  const src = s?.source_type || 'direct'
  const label = sourceLabel(src)
  const host = referrerHost(s?.referrer)
  if (host && src !== 'direct' && !label.toLowerCase().includes(host.toLowerCase())) {
    return `${label} (${host})`
  }
  return label
}

const attributionSummary = computed(() => {
  const sessions = selectedDetail.value?.sessions || []
  if (sessions.length > 0) {
    const latest = sessions[0]
    const first = sessions[sessions.length - 1]
    const latestSrc = latest?.source_type || selectedSummary.value?.source_type || 'direct'
    const firstSrc = first?.source_type || latestSrc
    const latestLabel = formatSessionSource(latest)
    const firstLabel = formatSessionSource(first)
    return {
      hasMultiSource: sessions.length > 1 && (firstSrc !== latestSrc || firstLabel !== latestLabel),
      firstSource: firstSrc,
      firstLabel,
      firstRef: first?.referrer || '',
      latestSource: latestSrc,
      latestLabel,
      latestRef: latest?.referrer || ''
    }
  }
  const fallbackSrc = selectedSummary.value?.source_type || 'direct'
  const fallbackHost = referrerHost(selectedDetail.value?.attribution?.landing_referrer || selectedSummary.value?.referrer)
  const baseLabel = sourceLabel(fallbackSrc)
  return {
    hasMultiSource: false,
    firstSource: fallbackSrc,
    firstLabel: baseLabel,
    firstRef: '',
    latestSource: fallbackSrc,
    latestLabel: fallbackHost && fallbackSrc !== 'direct' ? `${baseLabel} (${fallbackHost})` : baseLabel,
    latestRef: fallbackHost || ''
  }
})

function sourceLabel(src: string): string {
  const map: Record<string, string> = {
    google_organic: 'جست‌وجوی گوگل',
    google_ads: 'تبلیغات گوگل',
    chatgpt: 'ChatGPT',
    ai_assistant: 'دستیار هوش مصنوعی',
    social: 'شبکه اجتماعی',
    utm: 'کمپین UTM',
    referral: 'ارجاعی',
    direct: 'مستقیم'
  }
  return map[src] || 'مستقیم'
}

function eventLabel(ev: UniqueVisitorTimelineItem): string {
  const map: Record<string, string> = {
    page_view: 'مشاهده صفحه',
    tap_heat: `کلیک روی ${ev.label || 'المان'}`,
    scroll_dwell: `مطالعه (${toFa(ev.scroll_pct || 0)}٪)`,
    sales_handoff: 'اقدام تماس / واتساپ',
    volume_inquired: 'ثبت استعلام تیراژ',
    dieline_download: 'دانلود قالب تیغ',
    spec_configured: 'محاسبه‌گر ابعاد',
    hesitation_trigger: 'تردید / کلیک مکرر',
    ui_error: 'خطای صفحه',
    text_copy: `کپی متن: ${ev.label || ''}`,
    tab_return: `برگشت به تب بعد از ${formatDurationShort(ev.dwell_sec || 0)}`,
    scroll_depth: `اسکرول تا ${toFa(ev.scroll_pct || 0)}٪`
  }
  return map[ev.event_name] || ev.event_name
}

const segments = computed(() => [
  { key: 'all' as const, label: 'همه', count: props.visitors.length },
  { key: 'returning' as const, label: 'بازگشتی', count: props.visitors.filter((v) => v.session_count > 1).length },
  { key: 'converted' as const, label: 'تبدیل‌شده', count: props.visitors.filter((v) => (v.conversions?.length || 0) > 0).length },
  { key: 'online' as const, label: 'آنلاین', count: props.visitors.filter((v) => v.is_online).length },
  { key: 'excluded' as const, label: 'مستثنی', count: props.visitors.filter((v) => v.is_excluded || v.is_admin).length }
])

function selectSegment(key: 'all' | 'returning' | 'converted' | 'online' | 'excluded') {
  segment.value = key
  if (key === 'excluded' && !props.showExcluded) {
    emit('toggle-show-excluded')
  }
}

function isHighlightedVisitor(v: UniqueVisitorSummary): boolean {
  if (props.focusKey) {
    return v.fingerprint === props.focusKey || v.ip_hash === props.focusKey || v.visitor_id === props.focusKey
  }
  return Boolean(props.currentFingerprint && v.fingerprint === props.currentFingerprint && segment.value === 'excluded')
}

function clearFocusFilter() {
  search.value = ''
  segment.value = 'excluded'
}

watch(
  () => props.focusTrigger,
  () => {
    if (props.focusKey) {
      segment.value = 'excluded'
      search.value = props.focusKey
    } else if (props.showExcluded) {
      segment.value = 'excluded'
      search.value = ''
    }
  },
  { immediate: true }
)

const filteredVisitors = computed(() => {
  const q = search.value.trim().toLowerCase()
  return props.visitors.filter((v) => {
    if (segment.value === 'returning' && v.session_count <= 1) return false
    if (segment.value === 'converted' && (!v.conversions || v.conversions.length === 0)) return false
    if (segment.value === 'online' && !v.is_online) return false
    if (segment.value === 'excluded' && !v.is_excluded && !v.is_admin) return false
    if (!q) return true
    const hay = [
      v.alias,
      personaFor(v).label,
      v.short_id,
      v.fingerprint,
      v.ip_hash,
      v.region,
      v.ip,
      v.utm_campaign,
      v.utm_source,
      v.search_query,
      ...(v.pages || []).map((p) => p.url)
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return hay.includes(q)
  })
})

const visitorDetailCache = useDashboardState<Record<string, { detail: UniqueVisitorDetail; ts: number }>>('visitor-detail-cache', () => ({}))
const sessionDetailCache = useDashboardState<Record<string, { data: any; ts: number }>>('session-detail-cache', () => ({}))
const visitorInFlight = new Map<string, Promise<UniqueVisitorDetail | null>>()
const sessionInFlight = new Map<string, Promise<void>>()

async function fetchVisitorDetailCached(actorKey: string): Promise<UniqueVisitorDetail | null> {
  if (!actorKey) return null
  const existing = visitorInFlight.get(actorKey)
  if (existing) return existing
  const p = (async () => {
    try {
      const res = await $fetch<{ detail: UniqueVisitorDetail | null }>('/api/analytics/visitors', {
        query: { key: actorKey },
        credentials: 'include',
        headers: props.authHeaders || {},
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined
      })
      if (res?.detail) {
        visitorDetailCache.value[actorKey] = { detail: res.detail, ts: Date.now() }
        return res.detail
      }
      return null
    } catch {
      return null
    } finally {
      visitorInFlight.delete(actorKey)
    }
  })()
  visitorInFlight.set(actorKey, p)
  return p
}

function prefetchVisitor(actorKey: string) {
  if (!actorKey) return
  const cached = visitorDetailCache.value[actorKey]
  if (cached && Date.now() - cached.ts < 45_000) return
  fetchVisitorDetailCached(actorKey)
}

function prefetchSession(sessionId: string) {
  if (!sessionId) return
  const cached = sessionDetailCache.value[sessionId]
  if (cached && Date.now() - cached.ts < 45_000) return
  if (sessionInFlight.has(sessionId)) return
  const p = (async () => {
    try {
      const res = await $fetch(`/api/analytics/session/${encodeURIComponent(sessionId)}`, {
        credentials: 'include',
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined
      })
      if (res) sessionDetailCache.value[sessionId] = { data: res, ts: Date.now() }
    } catch {} finally {
      sessionInFlight.delete(sessionId)
    }
  })()
  sessionInFlight.set(sessionId, p)
}

async function openVisitor(v: UniqueVisitorSummary) {
  selectedSummary.value = v
  drawerOpen.value = true

  const cached = visitorDetailCache.value[v.actor_key]
  if (cached?.detail) {
    selectedDetail.value = cached.detail
    detailLoading.value = false
    cached.detail.sessions?.slice(0, 3).forEach((s) => prefetchSession(s.session_id))
    if (v.is_online || Date.now() - cached.ts > 45_000) {
      const fresh = await fetchVisitorDetailCached(v.actor_key)
      if (fresh && selectedSummary.value?.actor_key === v.actor_key) {
        selectedDetail.value = fresh
        fresh.sessions?.slice(0, 3).forEach((s) => prefetchSession(s.session_id))
      }
    }
    return
  }

  selectedDetail.value = null
  detailLoading.value = true
  try {
    const fresh = await fetchVisitorDetailCached(v.actor_key)
    if (selectedSummary.value?.actor_key === v.actor_key) {
      selectedDetail.value = fresh
      fresh?.sessions?.slice(0, 3).forEach((s) => prefetchSession(s.session_id))
    }
  } finally {
    detailLoading.value = false
  }
}
</script>
