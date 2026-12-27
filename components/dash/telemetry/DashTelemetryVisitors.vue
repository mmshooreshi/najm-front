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
              :class="[personaFor(v).palette.bg, personaFor(v).palette.text, personaFor(v).palette.border]"
            >
              {{ personaFor(v).avatarChar }}
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="text-[13px] font-black text-slate-900 truncate">{{ v.alias || personaFor(v).label }}</span>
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
                <h3 class="text-sm font-black text-slate-900 truncate">
                  {{ selectedDetail?.alias || (selectedSummary ? personaFor(selectedSummary).label : 'پروفایل کاربر') }}
                </h3>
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

            <div v-else-if="!detailLoading && !selectedDetail && selectedSummary" class="py-10 text-center space-y-2.5">
              <p class="text-xs text-slate-500">تاریخچه کامل این شخص دریافت نشد.</p>
              <button
                type="button"
                @click="openVisitor(selectedSummary)"
                class="px-3.5 py-1.5 rounded-lg bg-najmgreen text-white text-xs font-bold cursor-pointer"
              >
                تلاش مجدد
              </button>
            </div>

            <template v-else-if="selectedDetail">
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

              <!-- Real Attention Breakdown (visible vs active vs idle vs background tab) -->
              <div v-if="selectedDetail.attention" class="rounded-xl border border-slate-200/80 bg-white px-3 py-2 space-y-1.5">
                <div class="flex items-center justify-between text-[10px]">
                  <span class="font-black text-slate-800">توجه واقعی کاربر</span>
                  <span class="text-slate-400">از {{ formatDurationShort(attentionTotal) }} حضور کل</span>
                </div>
                <div class="flex h-2 rounded-full overflow-hidden bg-slate-100">
                  <div class="bg-emerald-500" :style="{ width: attentionPct('active_sec') + '%' }" />
                  <div class="bg-amber-400" :style="{ width: attentionPct('idle_sec') + '%' }" />
                  <div class="bg-slate-300" :style="{ width: attentionPct('away_sec') + '%' }" />
                </div>
                <div class="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-600">
                  <span><span class="inline-block w-2 h-2 rounded-full bg-emerald-500 align-middle" /> فعال <b>{{ formatDurationShort(selectedDetail.attention.active_sec) }}</b></span>
                  <span><span class="inline-block w-2 h-2 rounded-full bg-amber-400 align-middle" /> بیکار/خواندن <b>{{ formatDurationShort(selectedDetail.attention.idle_sec) }}</b></span>
                  <span><span class="inline-block w-2 h-2 rounded-full bg-slate-300 align-middle" /> تب دیگر/صفحه قفل <b>{{ formatDurationShort(selectedDetail.attention.away_sec) }}</b></span>
                  <span v-if="selectedDetail.attention.tab_switches > 0">بازگشت به تب: <b>{{ toFa(selectedDetail.attention.tab_switches) }} بار</b></span>
                  <span v-if="selectedDetail.attention.unfocused_sec > 5">پنجره بی‌تمرکز: <b>{{ formatDurationShort(selectedDetail.attention.unfocused_sec) }}</b></span>
                </div>
              </div>
              <div v-else class="text-[10px] text-slate-400 px-1">
                تفکیک زمان فعال/بیکار/تب دیگر برای بازدیدهای جدید ثبت می‌شود.
              </div>

              <!-- Context Chips -->
              <div v-if="selectedSummary" class="flex flex-wrap items-center gap-1.5 text-[10px]">
                <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold">
                  ورود: {{ sourceLabel(selectedSummary.source_type) }}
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

              <!-- Hardware & Device Specs -->
              <div v-if="selectedDeviceSpecs.length > 0" class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px]">
                <div
                  v-for="spec in selectedDeviceSpecs"
                  :key="spec.label"
                  class="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-1.5"
                >
                  <span class="text-slate-400 shrink-0">{{ spec.label }}</span>
                  <span class="font-bold text-slate-800 truncate" :dir="spec.ltr ? 'ltr' : 'rtl'">{{ spec.value }}</span>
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
                    v-for="s in selectedDetail.sessions"
                    :key="s.session_id"
                    type="button"
                    @mouseenter="prefetchSession(s.session_id)"
                    @click="$emit('open-session', s.session_id)"
                    class="w-full px-3 py-2 rounded-lg bg-slate-50 hover:bg-emerald-50/60 border border-slate-200 hover:border-emerald-300 transition flex items-center justify-between gap-2 text-xs text-right cursor-pointer"
                  >
                    <div class="min-w-0 flex-1">
                      <div class="flex flex-wrap items-center gap-1.5">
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

const selectedDeviceSpecs = computed(() => {
  const v = selectedDetail.value || selectedSummary.value
  if (!v) return []
  const m = v.device_meta || {}
  const rows: Array<{ label: string; value: string; ltr?: boolean }> = []
  const model = m.model || guessAppleModel(v.user_agent, m.screen, m.dpr) || v.device?.model
  if (model) rows.push({ label: 'مدل', value: model, ltr: true })
  const os = m.os || v.device?.os
  const osVer = m.os_version || v.device?.os_version
  if (os) rows.push({ label: 'سیستم‌عامل', value: osVer ? `${os} ${osVer}` : os, ltr: true })
  const br = m.browser || v.browser?.name
  const brVer = m.browser_version || v.browser?.version
  if (br) rows.push({ label: 'مرورگر', value: brVer ? `${br} ${brVer}` : br, ltr: true })
  if (m.memory_gb) rows.push({ label: 'رم', value: `${toFa(m.memory_gb)} GB` })
  if (m.cpu_cores) rows.push({ label: 'پردازنده', value: `${toFa(m.cpu_cores)} هسته` })
  if (m.screen) rows.push({ label: 'نمایشگر', value: m.screen, ltr: true })
  if (m.viewport) rows.push({ label: 'پنجره', value: m.viewport, ltr: true })
  if (m.dpr) rows.push({ label: 'DPR', value: `${toFa(m.dpr)}×` })
  if (m.network) rows.push({ label: 'شبکه', value: m.network, ltr: true })
  if (m.timezone) rows.push({ label: 'منطقه زمانی', value: m.timezone, ltr: true })
  if (m.language) rows.push({ label: 'زبان', value: m.languages || m.language, ltr: true })
  if (m.rtt_ms != null) rows.push({ label: 'تأخیر شبکه', value: `${toFa(m.rtt_ms)} ms` })
  if (m.downlink_mbps != null) rows.push({ label: 'سرعت اینترنت', value: `${toFa(m.downlink_mbps)} Mbps` })
  if (m.color_scheme) rows.push({ label: 'تم سیستم', value: m.color_scheme === 'dark' ? 'تیره' : 'روشن' })
  if (m.orientation) rows.push({ label: 'جهت', value: m.orientation === 'landscape' ? 'افقی' : 'عمودی' })
  if (m.standalone) rows.push({ label: 'حالت', value: 'نصب‌شده (PWA)' })
  if (m.save_data) rows.push({ label: 'صرفه‌جویی داده', value: 'روشن' })
  return rows
})

const attentionTotal = computed(() => {
  const a = selectedDetail.value?.attention
  if (!a) return 0
  return a.active_sec + a.idle_sec + a.away_sec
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

  const refHost = referrerHost(a.landing_referrer || v.referrer)
  if (refHost) chips.push({ text: `مبدأ: ${refHost}`, tone: 'bg-slate-100 text-slate-700', ltr: true, title: a.landing_referrer || v.referrer || '' })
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
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined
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
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined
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
