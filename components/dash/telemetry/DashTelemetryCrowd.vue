<!-- components/dash/telemetry/DashTelemetryCrowd.vue -->
<template>
  <div class="space-y-3 font-d4">
    <!-- Stage Toolbar -->
    <div class="px-3 py-2.5 rounded-2xl bg-white border border-slate-200/90 flex flex-col md:flex-row md:items-center justify-between gap-2">
      <div class="flex items-center justify-between md:justify-start gap-2 text-[11px]">
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            @click="togglePlay"
            :disabled="replayEvents.length === 0"
            class="h-8 px-3 rounded-xl font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            :class="isPlaying
              ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-xs'
              : 'bg-najmgreen hover:bg-emerald-800 text-white shadow-xs'"
          >
            <span>{{ isPlaying ? '⏸ توقف' : '▶ بازپخش حرکت‌ها' }}</span>
          </button>

          <button
            v-if="replayActive"
            type="button"
            @click="stopReplay"
            class="h-8 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition cursor-pointer whitespace-nowrap"
          >
            پایان
          </button>
        </div>

        <div class="inline-flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200/80 shrink-0">
          <button
            v-for="spd in speeds"
            :key="spd"
            type="button"
            @click="replaySpeed = spd"
            class="px-2 py-1 rounded-lg font-bold text-[10px] transition cursor-pointer tabular-nums"
            :class="replaySpeed === spd ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'"
          >
            {{ toFa(spd) }}×
          </button>
        </div>

        <span v-if="effectiveFocusKey" class="px-2 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 font-bold flex items-center gap-1.5">
          <span class="truncate max-w-[110px]">{{ focusActorLabel }}</span>
          <button type="button" @click="clearIsolation" class="hover:text-rose-600 cursor-pointer">×</button>
        </span>
      </div>

      <!-- Legend -->
      <div class="flex flex-wrap items-center justify-between md:justify-end gap-x-3 gap-y-1 text-[10px] text-slate-500 pt-1.5 md:pt-0 border-t md:border-t-0 border-slate-100">
        <div class="flex flex-wrap items-center gap-2.5">
          <span class="inline-flex items-center gap-1">
            <span class="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-200" />
            آنلاین
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="w-2 h-2 rounded-full bg-amber-400" />
            تبدیل‌شده
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="px-1 rounded bg-blue-600 text-white text-[8px] font-black leading-[12px]">G</span>
            گوگل
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="px-1 rounded bg-teal-700 text-white text-[8px] font-black leading-[12px]">GPT</span>
            چت‌جی‌پی‌تی
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="px-1 rounded bg-slate-900 text-white text-[8px] font-black leading-[12px]">×۲</span>
            بازگشتی
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="px-1 rounded bg-rose-600 text-white text-[8px] font-black leading-[12px]">BOT</span>
            مشکوک/بات
          </span>
        </div>
        <span class="font-bold text-slate-700 tabular-nums">
          {{ toFa(visibleVisitors.length) }} نفر در {{ toFa(zones.length) }} صفحه
        </span>
      </div>
    </div>

    <!-- Replay Progress Bar -->
    <div v-if="replayActive" class="px-3.5 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-1.5">
      <div class="flex items-center justify-between gap-2 text-[11px]">
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span class="font-bold text-emerald-950 truncate">
            {{ lastMoveLabel || 'شروع بازپخش مسیر حرکت کاربران...' }}
          </span>
        </div>
        <span class="text-[10px] font-bold text-emerald-800 shrink-0 tabular-nums">
          {{ toFa(replayIndex) }} / {{ toFa(replayEvents.length) }}
        </span>
      </div>
      <div class="h-1.5 w-full rounded-full bg-emerald-100 overflow-hidden">
        <div
          class="h-full bg-emerald-600 rounded-full transition-all duration-300"
          :style="{ width: `${replayProgressPct}%` }"
        />
      </div>
    </div>

    <!-- Main Abstract Crowd Stage Canvas -->
    <div
      ref="stageRef"
      class="relative w-full rounded-2xl border border-slate-200 bg-[#f8faf9] overflow-hidden select-none"
      :style="{ height: `${stageHeight}px`, backgroundImage: 'radial-gradient(#cbd5e1 0.8px, transparent 0.8px)', backgroundSize: '18px 18px' }"
    >
      <div v-if="loading" class="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 h-full">
        <div
          v-for="n in 6"
          :key="n"
          class="rounded-xl bg-white/80 border border-slate-200/80 p-3 flex flex-col justify-between animate-pulse"
        >
          <div class="flex items-center justify-between">
            <div class="h-3 w-24 rounded bg-slate-200" />
            <div class="h-4 w-6 rounded-full bg-slate-100" />
          </div>
          <div class="flex items-center gap-2.5 pt-2">
            <div class="w-9 h-9 rounded-full bg-slate-200" />
            <div class="w-9 h-9 rounded-full bg-slate-200/80" />
            <div class="w-9 h-9 rounded-full bg-slate-100" />
          </div>
        </div>
      </div>

      <div v-else-if="visibleVisitors.length === 0" class="absolute inset-0 flex items-center justify-center text-xs text-slate-500">
        کاربری در این فیلتر حضور ندارد.
      </div>

      <template v-else>
        <!-- Zone Rooms -->
        <div
          v-for="z in zones"
          :key="z.url"
          class="absolute rounded-xl bg-white/80 border border-slate-200/90 backdrop-blur-[1px] transition-colors"
          :class="activeZoneUrl === z.url ? 'border-emerald-400 bg-emerald-50/40' : ''"
          :style="{
            left: `${z.x}px`,
            top: `${z.y}px`,
            width: `${z.w}px`,
            height: `${z.h}px`
          }"
        >
          <div class="px-2 py-1 flex items-center justify-between gap-1 border-b border-slate-100/90">
            <span class="text-[10px] font-bold text-slate-700 truncate" dir="ltr" :title="z.url">
              {{ shortZoneLabel(z.url) }}
            </span>
            <span
              class="px-1.5 py-0.2 rounded-full text-[9px] font-black shrink-0 tabular-nums"
              :class="zoneCounts[z.url] ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'"
            >
              {{ toFa(zoneCounts[z.url] || 0) }}
            </span>
          </div>
        </div>

        <!-- Trajectory Lines SVG Layer -->
        <svg
          class="absolute inset-0 w-full h-full pointer-events-none"
          :viewBox="`0 0 ${stageWidth} ${stageHeight}`"
        >
          <g v-for="tr in activeTrails" :key="tr.id">
            <line
              :x1="tr.x1"
              :y1="tr.y1"
              :x2="tr.x2"
              :y2="tr.y2"
              :stroke="tr.color"
              stroke-width="1.5"
              stroke-dasharray="3 3"
              stroke-linecap="round"
              :opacity="tr.opacity"
            />
            <circle :cx="tr.x1" :cy="tr.y1" r="2" :fill="tr.color" :opacity="tr.opacity * 0.6" />
          </g>
        </svg>

        <!-- Clean Circular User Avatars with Timestamp, Excluded Slash & Lang Effect -->
        <div
          v-for="item in positionedAvatars"
          :key="item.v.actor_key"
          @mouseenter="onHoverStart(item.v, $event)"
          @mouseleave="onHoverEnd(item.v)"
          class="group absolute top-0 left-0 flex flex-col items-center cursor-pointer avatar-mover"
          :class="{
            'opacity-20 scale-90': effectiveFocusKey && effectiveFocusKey !== item.v.actor_key,
            'z-30': hoveredVisitor?.actor_key === item.v.actor_key || activeActorKey === item.v.actor_key,
            'z-10': hoveredVisitor?.actor_key !== item.v.actor_key && activeActorKey !== item.v.actor_key
          }"
          :style="{
            width: `${SLOT_W}px`,
            height: `${SLOT_H}px`,
            transform: `translate3d(${item.x}px, ${item.y}px, 0)`,
            transitionDuration: `${moveDurationMs}ms`
          }"
        >
          <!-- Always-Visible Relative Time Above Avatar -->
          <span
            class="text-[9px] leading-none font-bold tabular-nums mb-0.5 whitespace-nowrap px-1 rounded"
            :class="item.v.is_online ? 'text-emerald-700 bg-emerald-50/90' : 'text-slate-400'"
          >
            {{ item.v.is_online ? 'آنلاین' : formatCompactTimeAgo(item.v.last_seen) }}
          </span>

          <!-- Language Switch Ripple Effect -->
          <span
            v-if="langSwitchEffects[item.v.actor_key]"
            class="absolute top-2.5 left-1/2 -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-full bg-indigo-600 text-white text-[8px] font-black shadow-md animate-bounce pointer-events-none z-40"
          >
            ⇄ {{ langSwitchEffects[item.v.actor_key] }}
          </span>

          <!-- Circular Avatar Body (No Dashed Ring, No Boxy Background) -->
          <button
            type="button"
            @mouseenter="onHoverStart(item.v, $event)"
            @click="onAvatarClick(item.v, $event)"
            class="relative flex items-center justify-center rounded-full focus:outline-none transition-transform duration-150 group-hover:scale-110 active:scale-95 avatar-float cursor-pointer ring-2 ring-white shadow-sm"
            :class="[
              item.v.is_excluded ? 'opacity-75 saturate-75' : '',
              hoveredVisitor?.actor_key === item.v.actor_key ? 'ring-emerald-500/80 ring-offset-2 scale-110' : '',
              activeActorKey === item.v.actor_key ? 'ring-emerald-500 ring-offset-2' : '',
              item.v.session_count > 1 && !item.v.is_excluded ? 'outline outline-1 outline-offset-1 outline-slate-300' : ''
            ]"
            :style="{
              width: `${AVATAR_SIZE}px`,
              height: `${AVATAR_SIZE}px`,
              background: `linear-gradient(135deg, ${item.fill}, #ffffff)`,
              border: `1.5px solid ${item.stroke}`,
              animationDelay: `${item.floatDelay}s`,
              animationDuration: `${item.floatDur}s`
            }"
          >
            <!-- Online Soft Pulse Ring -->
            <span
              v-if="item.v.is_online"
              class="absolute -inset-1 rounded-full bg-emerald-400/25 animate-ping pointer-events-none"
              style="animation-duration: 2.6s"
            />

            <!-- Clear Device / Bot / User Icon -->
            <svg
              v-if="item.v.is_bot"
              viewBox="0 0 24 24"
              class="w-4 h-4 text-violet-700"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M12 8V4H8" />
              <rect width="16" height="12" x="4" y="8" rx="2" />
              <path d="M2 14h2" />
              <path d="M20 14h2" />
              <path d="M15 13v2" />
              <path d="M9 13v2" />
            </svg>
            <svg
              v-else-if="deviceKind(item.v) === 'mobile'"
              viewBox="0 0 24 24"
              class="w-4 h-4"
              :style="{ color: item.stroke }"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <rect x="7" y="2.5" width="10" height="19" rx="2.2" />
              <line x1="11" y1="18" x2="13" y2="18" stroke-linecap="round" />
            </svg>
            <svg
              v-else-if="deviceKind(item.v) === 'tablet'"
              viewBox="0 0 24 24"
              class="w-4 h-4"
              :style="{ color: item.stroke }"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <rect x="4" y="3.5" width="16" height="17" rx="2" />
              <circle cx="12" cy="17.5" r="0.8" fill="currentColor" />
            </svg>
            <svg
              v-else
              viewBox="0 0 24 24"
              class="w-4 h-4"
              :style="{ color: item.stroke }"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <rect x="3" y="4.5" width="18" height="12" rx="2" />
              <path d="M2 19.5h20" stroke-linecap="round" />
            </svg>

            <!-- Subtle Translucent Red Diagonal Slash for Excluded Visitors -->
            <span
              v-if="item.v.is_excluded"
              class="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden rounded-full"
            >
              <span class="w-[130%] h-[2px] bg-rose-500/55 rotate-45 rounded-full" />
            </span>

            <!-- Top-Left: Acquisition Source Micro-Badge (G / GPT / AI / S / ↗) -->
            <span
              v-if="sourceMicroBadge(item.v)"
              class="absolute -top-1.5 -left-1.5 px-1 rounded-full text-[7px] font-black leading-[12px] ring-1 ring-white shadow-2xs pointer-events-none"
              :class="sourceMicroBadge(item.v)!.cls"
              :title="sourceMicroBadge(item.v)!.title"
            >
              {{ sourceMicroBadge(item.v)!.text }}
            </span>

            <!-- Top-Right: Bot/Suspicious Pill OR Visit Count Pill (×2, ×3...) -->
            <span
              v-if="isSuspiciousBot(item.v)"
              class="absolute -top-1.5 -right-1.5 px-1 rounded-full bg-rose-600 text-white text-[6.5px] font-black leading-[12px] ring-1 ring-white shadow-2xs pointer-events-none"
              title="رفتار مشکوک به ربات یا بات‌فارم"
            >
              BOT
            </span>
            <span
              v-else-if="item.v.session_count > 1"
              class="absolute -top-1.5 -right-1.5 px-1 rounded-full bg-slate-900 text-white text-[7px] font-black leading-[12px] ring-1 ring-white shadow-2xs tabular-nums pointer-events-none"
              :title="`بازدید شماره ${toFa(item.v.session_count)}`"
            >
              ×{{ toFa(item.v.session_count) }}
            </span>

            <!-- Language Indicator Badge (EN / AR) -->
            <span
              v-if="item.lang !== 'FA'"
              class="absolute -bottom-1 -left-1 px-1 rounded-full bg-indigo-600 text-white text-[7px] font-black leading-[11px] ring-1 ring-white"
            >
              {{ item.lang }}
            </span>

            <!-- Bottom-Right: Converted Dot OR Online Dot -->
            <span
              v-if="item.v.conversions && item.v.conversions.length > 0"
              class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-1.5 ring-white"
              title="کاربر تبدیل‌شده (تماس یا استعلام)"
            />
            <span
              v-else-if="item.v.is_online"
              class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-1.5 ring-white"
              title="هم‌اکنون آنلاین"
            />
          </button>

          <!-- Presence Duration Bar (empty for <= 1s bounces; longer = deeper stay) -->
          <div
            class="mt-1 w-9 py-0.5 flex items-center justify-center cursor-help"
            @mouseenter.stop="onBarHoverStart(item.v, $event)"
            @mouseleave.stop="onBarHoverEnd"
            @click.stop
          >
            <div class="w-full h-[4px] rounded-full bg-slate-200/80 overflow-hidden">
              <div
                v-if="durationBarWidth(item.v) > 0"
                class="h-full rounded-full transition-all duration-300"
                :class="durationBarColor(item.v)"
                :style="{ width: `${durationBarWidth(item.v)}%` }"
              />
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- Non-Obstructive Frosted Hover Inspector Card (Desktop Hover Only) -->
    <Teleport to="body">
      <Transition name="crowd-tip">
        <div
          v-if="hoveredVisitor && !mobileSheetVisitor"
          :key="hoveredVisitor.actor_key"
          @mouseenter="cancelHoverClose"
          @mouseleave="onHoverEnd(hoveredVisitor)"
          @click.stop
          class="crowd-popover fixed z-[80] w-60 p-2.5 rounded-2xl bg-white/95 backdrop-blur-md text-slate-800 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.18)] border border-slate-200/90 text-[11px] font-d4 space-y-2 max-md:hidden"
          dir="rtl"
          :style="tooltipStyle"
        >
        <!-- Header: Identity & Status -->
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 min-w-0">
            <span
              class="w-2 h-2 rounded-full shrink-0"
              :class="hoveredVisitor.is_online ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'"
            />
            <span class="font-extrabold text-slate-900 truncate">
              {{ hoveredVisitor.alias || personaFor(hoveredVisitor).label }}
            </span>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <span
              v-if="hoveredVisitor.is_excluded"
              class="px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-600 border border-rose-200/80 text-[9px] font-bold"
            >
              مستثنی
            </span>
            <span
              v-if="hoveredVisitor.is_online"
              class="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[9px] font-bold"
            >
              آنلاین
            </span>
            <span v-else class="text-[9px] font-semibold text-slate-400">
              {{ formatTimeAgo(hoveredVisitor.last_seen) }}
            </span>
          </div>
        </div>

        <!-- Current Page -->
        <div class="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200/70 text-[10px] font-mono text-emerald-700 truncate" dir="ltr">
          {{ currentActorPage(hoveredVisitor) }}
        </div>

        <!-- Compact Quick Actions -->
        <div class="grid grid-cols-3 gap-1">
          <button
            type="button"
            @click="toggleIsolate(hoveredVisitor)"
            class="h-7 px-1.5 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition cursor-pointer border"
            :class="effectiveFocusKey === hoveredVisitor.actor_key
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border-slate-200/80'"
          >
            <svg viewBox="0 0 24 24" class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M3 12h3m12 0h3M12 3v3m0 12v3" stroke-linecap="round" />
            </svg>
            <span>{{ effectiveFocusKey === hoveredVisitor.actor_key ? 'لغو' : 'ایزوله' }}</span>
          </button>

          <button
            type="button"
            @click="replaySingleVisitor(hoveredVisitor)"
            class="h-7 px-1.5 rounded-lg bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-slate-200/80 text-[10px] font-bold flex items-center justify-center gap-1 transition cursor-pointer"
          >
            <svg viewBox="0 0 24 24" class="w-3 h-3 shrink-0" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
            <span>بازپخش</span>
          </button>

          <button
            type="button"
            @click="openVisitorDetails(hoveredVisitor)"
            class="h-7 px-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white border border-slate-900 text-[10px] font-bold flex items-center justify-center gap-1 transition cursor-pointer"
          >
            <span>پرونده</span>
          </button>
        </div>

        <!-- Compact Hardware & Network Chips -->
        <div class="flex flex-wrap gap-1 text-[9px] text-slate-600">
          <span class="px-1.5 py-0.5 rounded-md bg-slate-100/90 truncate max-w-full">
            {{ deviceDisplay(hoveredVisitor) }} · {{ browserDisplay(hoveredVisitor) }}
          </span>
          <span v-if="hoveredVisitor.device_meta?.memory_gb" class="px-1.5 py-0.5 rounded-md bg-slate-100/90">
            {{ toFa(hoveredVisitor.device_meta.memory_gb) }}GB
          </span>
          <span v-if="hoveredVisitor.device_meta?.screen" class="px-1.5 py-0.5 rounded-md bg-slate-100/90 font-mono" dir="ltr">
            {{ hoveredVisitor.device_meta.screen }}
          </span>
          <span v-if="hoveredVisitor.device_meta?.network" class="px-1.5 py-0.5 rounded-md bg-slate-100/90 uppercase font-mono">
            {{ hoveredVisitor.device_meta.network }}
          </span>
        </div>

        <!-- Footer: Activity & Region -->
        <div class="flex items-center justify-between pt-1.5 border-t border-slate-100 text-[10px] text-slate-500">
          <span class="font-semibold text-slate-700">
            {{ toFa(hoveredVisitor.total_pageviews) }} بازدید · {{ toFa(hoveredVisitor.total_taps) }} کلیک · {{ formatPresenceDuration(hoveredVisitor.total_duration_sec) }}
          </span>
          <span class="truncate max-w-[85px]" dir="ltr">{{ hoveredVisitor.region || 'نامشخص' }}</span>
        </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Mobile Touch-First Bottom Sheet Inspector (tap avatar to open, tap backdrop / swipe down / X to close) -->
    <Teleport to="body">
      <Transition name="crowd-backdrop">
        <div
          v-if="mobileSheetVisitor"
          class="fixed inset-0 z-[85] bg-slate-900/35 backdrop-blur-[1px]"
          @click="closeMobileSheet"
        />
      </Transition>
      <Transition name="crowd-sheet">
        <div
          v-if="mobileSheetVisitor"
          class="fixed inset-x-0 bottom-0 z-[90] rounded-t-3xl bg-white border-t border-slate-200 shadow-[0_-16px_40px_-12px_rgba(15,23,42,0.22)] p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] font-d4 space-y-3"
          dir="rtl"
          :style="sheetDragOffset > 0 ? { transform: `translateY(${sheetDragOffset}px)`, transition: 'none' } : undefined"
          @touchstart.passive="onSheetTouchStart"
          @touchmove.passive="onSheetTouchMove"
          @touchend.passive="onSheetTouchEnd"
          @click.stop
        >
          <!-- Drag Handle -->
          <div class="w-10 h-1 rounded-full bg-slate-300 mx-auto -mt-1 mb-1" />

          <!-- Header -->
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span
                class="w-2.5 h-2.5 rounded-full shrink-0"
                :class="mobileSheetVisitor.is_online ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'"
              />
              <span class="text-sm font-extrabold text-slate-900 truncate">
                {{ mobileSheetVisitor.alias || personaFor(mobileSheetVisitor).label }}
              </span>
              <span
                v-if="mobileSheetVisitor.is_excluded"
                class="px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-600 border border-rose-200/80 text-[10px] font-bold shrink-0"
              >
                مستثنی
              </span>
              <span
                v-else-if="mobileSheetVisitor.is_online"
                class="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[10px] font-bold shrink-0"
              >
                آنلاین
              </span>
            </div>

            <button
              type="button"
              @click="closeMobileSheet"
              class="w-8 h-8 rounded-xl bg-slate-100 active:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="بستن"
            >
              ×
            </button>
          </div>

          <!-- Current Page -->
          <div class="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-mono text-emerald-700 truncate" dir="ltr">
            {{ currentActorPage(mobileSheetVisitor) }}
          </div>

          <!-- Thumb-Friendly Quick Actions -->
          <div class="grid grid-cols-3 gap-2">
            <button
              type="button"
              @click="toggleIsolate(mobileSheetVisitor); closeMobileSheet()"
              class="h-10 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border cursor-pointer active:scale-95 transition"
              :class="effectiveFocusKey === mobileSheetVisitor.actor_key
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 text-slate-800 border-slate-200'"
            >
              <span>{{ effectiveFocusKey === mobileSheetVisitor.actor_key ? 'لغو ایزوله' : 'ایزوله' }}</span>
            </button>

            <button
              type="button"
              @click="replaySingleVisitor(mobileSheetVisitor); closeMobileSheet()"
              class="h-10 px-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition"
            >
              <span>بازپخش</span>
            </button>

            <button
              type="button"
              @click="openMobileVisitorDetails(mobileSheetVisitor)"
              class="h-10 px-2 rounded-xl bg-slate-900 text-white border border-slate-900 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition"
            >
              <span>پرونده کامل</span>
            </button>
          </div>

          <!-- Compact Hardware & Time Details -->
          <div class="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
            <span class="px-2 py-0.5 rounded-lg bg-slate-100">
              {{ deviceDisplay(mobileSheetVisitor) }} · {{ browserDisplay(mobileSheetVisitor) }}
            </span>
            <span class="px-2 py-0.5 rounded-lg bg-slate-100 font-semibold">
              مدت حضور: {{ formatPresenceDuration(mobileSheetVisitor.total_duration_sec) }}
            </span>
            <span v-if="!mobileSheetVisitor.is_online" class="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-500">
              {{ formatTimeAgo(mobileSheetVisitor.last_seen) }}
            </span>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Dedicated Presence Bar Hover Pill -->
    <Teleport to="body">
      <div
        v-if="hoveredDurationVisitor"
        class="fixed z-[85] pointer-events-none px-2.5 py-1.5 rounded-xl bg-slate-900/95 text-white shadow-lg border border-slate-700/80 text-[10px] font-d4 flex items-center gap-1.5 whitespace-nowrap backdrop-blur-xs"
        dir="rtl"
        :style="durationTooltipStyle"
      >
        <span
          class="w-2 h-2 rounded-full shrink-0"
          :class="(hoveredDurationVisitor.total_duration_sec || 0) <= 1 ? 'bg-slate-400' : durationBarColor(hoveredDurationVisitor)"
        />
        <span class="text-slate-300">مدت حضور:</span>
        <span class="font-extrabold text-white tabular-nums">
          {{ formatPresenceDuration(hoveredDurationVisitor.total_duration_sec) }}
        </span>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import type { UniqueVisitorSummary } from '~/types/telemetry'
import { formatFriendlyFingerprint } from '~/composables/useFriendlyFingerprint'

const AVATAR_SIZE = 34
const SLOT_W = 50
const SLOT_H = 60

function sourceMicroBadge(v: UniqueVisitorSummary): { text: string; cls: string; title: string } | null {
  const src = v.source_type || 'direct'
  if (src === 'google_organic') return { text: 'G', cls: 'bg-blue-600 text-white', title: 'ورود از جست‌وجوی گوگل' }
  if (src === 'google_ads') return { text: 'Ad', cls: 'bg-amber-500 text-white', title: 'ورود از تبلیغات گوگل' }
  if (src === 'chatgpt') return { text: 'GPT', cls: 'bg-teal-700 text-white', title: 'ورود از ChatGPT' }
  if (src === 'ai_assistant') return { text: 'AI', cls: 'bg-violet-600 text-white', title: 'ورود از دستیار هوش مصنوعی' }
  if (src === 'social') return { text: 'S', cls: 'bg-pink-600 text-white', title: 'ورود از شبکه اجتماعی' }
  if (src === 'utm' || src === 'referral') return { text: '↗', cls: 'bg-slate-600 text-white', title: 'ورود ارجاعی / کمپین' }
  return null
}

function isSuspiciousBot(v: UniqueVisitorSummary): boolean {
  if (v.is_bot) return true
  const ua = String(v.user_agent || '').toLowerCase()
  if (/headless|bot|crawler|spider|puppeteer|playwright|selenium|curl|wget|python-urllib|bytespider|ahrefs|semrush|mj12bot/i.test(ua)) return true
  // Suspicious zero-engagement single-page instant bounce from non-IR datacenter without interaction
  const region = String(v.region || '')
  const isForeign = Boolean(region && !region.includes('(IR)') && !region.includes('ایران'))
  if (isForeign && (v.total_duration_sec || 0) <= 1 && (v.max_scroll_pct || 0) === 0 && (v.page_count || 1) <= 1 && (v.session_count || 1) <= 1) {
    return true
  }
  return false
}
const PAD_X = 8
const HEADER_H = 28
const PAD_TOP = 8
const PAD_BOTTOM = 8
const GAP = 6
const ROW_GAP = 8

const props = defineProps<{
  visitors: UniqueVisitorSummary[]
  loading?: boolean
  focusActorKey?: string | null
  autoPlayToken?: number
}>()

const emit = defineEmits<{
  (e: 'select-visitor', v: UniqueVisitorSummary): void
  (e: 'clear-focus'): void
  (e: 'prefetch-visitor', actorKey: string): void
}>()

const localFocusKey = ref<string | null>(null)
const effectiveFocusKey = computed(() => props.focusActorKey || localFocusKey.value)
const langSwitchEffects = ref<Record<string, string>>({})
let hoverOpenTimer: ReturnType<typeof setTimeout> | null = null
let hoverCloseTimer: ReturnType<typeof setTimeout> | null = null

const stageRef = ref<HTMLElement | null>(null)
const stageWidth = ref(920)
let resizeObserver: ResizeObserver | null = null

const isPlaying = ref(false)
const replayActive = ref(false)
const replaySpeed = ref(1)
const speeds = [1, 2, 4]
const replayIndex = ref(0)
const activeActorKey = ref<string | null>(null)
const activeZoneUrl = ref<string | null>(null)
const lastMoveLabel = ref('')
const replayActorPage = ref<Record<string, string>>({})
const activeTrails = ref<Array<{ id: string; x1: number; y1: number; x2: number; y2: number; color: string; opacity: number }>>([])
let playTimer: ReturnType<typeof setTimeout> | null = null

const hoveredVisitor = ref<UniqueVisitorSummary | null>(null)
const hoverRect = ref({ left: 0, right: 0, top: 0, bottom: 0 })
const hoveredDurationVisitor = ref<UniqueVisitorSummary | null>(null)
const durationBarRect = ref({ left: 0, right: 0, top: 0, bottom: 0 })

const ABSTRACTS_COLORS = [
  { fill: '#dbeafe', stroke: '#2563eb' },
  { fill: '#d1fae5', stroke: '#059669' },
  { fill: '#fef3c7', stroke: '#d97706' },
  { fill: '#ede9fe', stroke: '#7c3aed' },
  { fill: '#ffe4e6', stroke: '#e11d48' },
  { fill: '#cffafe', stroke: '#0891b2' },
  { fill: '#fce7f3', stroke: '#db2777' },
  { fill: '#e0e7ff', stroke: '#4f46e5' },
  { fill: '#dcfce7', stroke: '#16a34a' },
  { fill: '#f1f5f9', stroke: '#475569' }
]

function hashStr(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function toFa(val: number | string | null | undefined): string {
  if (val === null || val === undefined) return '۰'
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function personaFor(v: UniqueVisitorSummary) {
  return formatFriendlyFingerprint(v.fingerprint || v.actor_key, v.user_agent)
}

function formatTimeAgo(iso: string): string {
  if (!iso) return ''
  const diff = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (diff < 60) return `${toFa(diff)} ثانیه پیش`
  if (diff < 3600) return `${toFa(Math.floor(diff / 60))} دقیقه پیش`
  if (diff < 86400) return `${toFa(Math.floor(diff / 3600))} ساعت پیش`
  return `${toFa(Math.floor(diff / 86400))} روز پیش`
}

function formatCompactTimeAgo(iso: string): string {
  if (!iso) return ''
  const diff = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (diff < 60) return `${toFa(diff)} ث`
  if (diff < 3600) return `${toFa(Math.floor(diff / 60))} د`
  if (diff < 86400) return `${toFa(Math.floor(diff / 3600))} س`
  return `${toFa(Math.floor(diff / 86400))} ر`
}

function normalizeZoneUrl(url: string): string {
  if (!url) return '/'
  let clean = url.split('?')[0].split('#')[0].trim() || '/'
  if (clean === '/en' || clean === '/ar') return '/'
  clean = clean.replace(/^\/(?:en|ar)(?=\/)/, '')
  if (clean.length > 1 && clean.endsWith('/')) clean = clean.slice(0, -1)
  return clean || '/'
}

function detectLangFromUrl(url: string): 'FA' | 'EN' | 'AR' {
  const clean = (url || '').trim().toLowerCase()
  if (clean === '/en' || clean.startsWith('/en/')) return 'EN'
  if (clean === '/ar' || clean.startsWith('/ar/')) return 'AR'
  return 'FA'
}

function deviceKind(v: UniqueVisitorSummary): 'mobile' | 'tablet' | 'desktop' {
  const d = (v.device?.type || v.device?.name || v.device_meta?.model || v.user_agent || '').toLowerCase()
  if (d.includes('ipad') || d.includes('tablet')) return 'tablet'
  if (d.includes('mobile') || d.includes('iphone') || d.includes('android') || d.includes('phone')) return 'mobile'
  return 'desktop'
}

function shortZoneLabel(url: string): string {
  if (!url || url === '/') return '/ (خانه)'
  if (url.length <= 22) return url
  return url.slice(0, 21) + '…'
}

function deviceDisplay(v: UniqueVisitorSummary): string {
  const m = v.device_meta
  const model = m?.model || v.device?.model
  const os = m?.os || v.device?.os || v.device?.name || 'نامشخص'
  const rawVer = m?.os_version || v.device?.os_version
  const shortVer = rawVer ? String(rawVer).split('.')[0] : ''
  return [model, `${os}${shortVer ? ' ' + shortVer : ''}`].filter(Boolean).join(' · ')
}

function browserDisplay(v: UniqueVisitorSummary): string {
  const b = v.device_meta?.browser || v.browser?.name || 'نامشخص'
  const rawVer = v.device_meta?.browser_version || v.browser?.version
  const shortVer = rawVer ? String(rawVer).split('.')[0] : ''
  return shortVer ? `${b} ${shortVer}` : b
}

const visibleVisitors = computed(() => props.visitors)

const maxDurationSec = computed(() => {
  let max = 60
  for (const v of visibleVisitors.value) {
    const d = Number(v.total_duration_sec || 0)
    if (d > max) max = d
  }
  return max
})

function durationBarWidth(v: UniqueVisitorSummary): number {
  const sec = Math.max(0, Math.round(Number(v.total_duration_sec || 0)))
  if (sec <= 1) return 0
  return Math.min(100, Math.max(12, Math.round(Math.sqrt(sec / maxDurationSec.value) * 100)))
}

function durationBarColor(v: UniqueVisitorSummary): string {
  const sec = Math.max(0, Math.round(Number(v.total_duration_sec || 0)))
  if (sec >= 120) return 'bg-emerald-500'
  if (sec >= 15) return 'bg-sky-500'
  return 'bg-amber-400'
}

function formatPresenceDuration(rawSec?: number | null): string {
  const sec = Math.max(0, Math.round(Number(rawSec || 0)))
  if (sec <= 1) return `${toFa(sec)} ثانیه`
  if (sec < 60) return `${toFa(sec)} ثانیه`
  const mins = Math.floor(sec / 60)
  const remSec = sec % 60
  if (mins < 60) {
    return remSec > 0 ? `${toFa(mins)} دقیقه و ${toFa(remSec)} ثانیه` : `${toFa(mins)} دقیقه`
  }
  const hrs = Math.floor(mins / 60)
  const remMin = mins % 60
  return remMin > 0 ? `${toFa(hrs)} ساعت و ${toFa(remMin)} دقیقه` : `${toFa(hrs)} ساعت`
}

const focusActorLabel = computed(() => {
  if (!effectiveFocusKey.value) return ''
  const found = props.visitors.find((v) => v.actor_key === effectiveFocusKey.value)
  return found ? (found.alias || personaFor(found).label) : ''
})

function toggleIsolate(v: UniqueVisitorSummary) {
  if (localFocusKey.value === v.actor_key) {
    localFocusKey.value = null
  } else {
    localFocusKey.value = v.actor_key
  }
}

function clearIsolation() {
  localFocusKey.value = null
  emit('clear-focus')
}

function replaySingleVisitor(v: UniqueVisitorSummary) {
  localFocusKey.value = v.actor_key
  stopReplay()
  startReplay()
}

function currentActorRawPage(v: UniqueVisitorSummary): string {
  if (replayActive.value && replayActorPage.value[v.actor_key]) {
    return replayActorPage.value[v.actor_key]
  }
  return v.current_page || v.pages?.[0]?.url || '/'
}

function currentActorPage(v: UniqueVisitorSummary): string {
  return normalizeZoneUrl(currentActorRawPage(v))
}

// Chronological list of all page transitions for replay
const replayEvents = computed(() => {
  const pool = effectiveFocusKey.value
    ? visibleVisitors.value.filter((v) => v.actor_key === effectiveFocusKey.value)
    : visibleVisitors.value

  const evs: Array<{ actor_key: string; label: string; url: string; rawUrl: string; lang: 'FA' | 'EN' | 'AR'; timestamp: string }> = []
  for (const v of pool) {
    const label = v.alias || personaFor(v).label
    const trail = v.page_trail && v.page_trail.length > 0
      ? v.page_trail
      : (v.pages || []).map((p) => ({ url: p.url, timestamp: v.first_seen }))
    for (const pt of trail) {
      if (pt.url) {
        evs.push({
          actor_key: v.actor_key,
          label,
          url: normalizeZoneUrl(pt.url),
          rawUrl: pt.url,
          lang: detectLangFromUrl(pt.url),
          timestamp: pt.timestamp
        })
      }
    }
  }
  return evs.sort((a, b) => a.timestamp.localeCompare(b.timestamp))
})

const replayProgressPct = computed(() => {
  if (replayEvents.value.length === 0) return 0
  return Math.min(100, Math.round((replayIndex.value / replayEvents.value.length) * 100))
})

const moveDurationMs = computed(() => {
  if (!replayActive.value) return 480
  return Math.max(160, Math.round(520 / replaySpeed.value))
})

// Determine all unique normalized page zones (EN/AR variants merge into the same room)
const zoneUrls = computed(() => {
  const counts = new Map<string, number>()
  for (const v of visibleVisitors.value) {
    const cur = normalizeZoneUrl(v.current_page || v.pages?.[0]?.url || '/')
    counts.set(cur, (counts.get(cur) || 0) + 1)
    if (replayActive.value && v.page_trail) {
      for (const pt of v.page_trail) {
        const norm = normalizeZoneUrl(pt.url)
        if (!counts.has(norm)) counts.set(norm, 0)
      }
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([u]) => u)
})

const zoneCounts = computed(() => {
  const map: Record<string, number> = {}
  for (const v of visibleVisitors.value) {
    const p = currentActorPage(v)
    map[p] = (map[p] || 0) + 1
  }
  return map
})

interface ZoneRect {
  url: string
  x: number
  y: number
  w: number
  h: number
}

const gridLayout = computed(() => {
  const urls = zoneUrls.value
  const n = urls.length
  if (n === 0) return { zones: [] as ZoneRect[], height: 240 }
  const outerPad = 12
  const gutter = 10
  const cols = stageWidth.value >= 760 ? Math.min(3, n) : (stageWidth.value >= 480 ? Math.min(2, n) : 1)
  const rows = Math.ceil(n / cols)
  const cellW = (stageWidth.value - outerPad * 2 - gutter * (cols - 1)) / cols
  const innerW = Math.max(SLOT_W, cellW - PAD_X * 2)
  const avatarCols = Math.max(1, Math.floor((innerW + GAP) / (SLOT_W + GAP)))
  const counts = zoneCounts.value

  const rowHeights: number[] = Array.from({ length: rows }, () => 104)
  urls.forEach((url, idx) => {
    const row = Math.floor(idx / cols)
    const count = Math.max(1, counts[url] || 0)
    const avatarRows = Math.max(1, Math.ceil(count / avatarCols))
    const reqH = HEADER_H + PAD_TOP + avatarRows * SLOT_H + (avatarRows - 1) * ROW_GAP + PAD_BOTTOM
    if (reqH > rowHeights[row]) rowHeights[row] = reqH
  })

  const rowY: number[] = []
  let curY = outerPad
  for (let r = 0; r < rows; r++) {
    rowY.push(curY)
    curY += rowHeights[r] + (r < rows - 1 ? gutter : 0)
  }
  const totalHeight = Math.max(240, Math.round(curY + outerPad))

  const rects: ZoneRect[] = urls.map((url, idx) => {
    const col = idx % cols
    const row = Math.floor(idx / cols)
    return {
      url,
      x: Math.round(outerPad + col * (cellW + gutter)),
      y: Math.round(rowY[row]),
      w: Math.round(cellW),
      h: Math.round(rowHeights[row])
    }
  })

  return { zones: rects, height: totalHeight }
})

const stageHeight = computed(() => gridLayout.value.height)

const zones = computed<ZoneRect[]>(() => gridLayout.value.zones)

const zoneRectMap = computed(() => {
  const m = new Map<string, ZoneRect>()
  for (const z of zones.value) m.set(z.url, z)
  return m
})

const positionedAvatars = computed(() => {
  const grouped = new Map<string, UniqueVisitorSummary[]>()
  const fallbackZone = zones.value[0]?.url || '/'
  for (const v of visibleVisitors.value) {
    const rawPage = currentActorPage(v)
    const targetUrl = zoneRectMap.value.has(rawPage) ? rawPage : fallbackZone
    if (!grouped.has(targetUrl)) grouped.set(targetUrl, [])
    grouped.get(targetUrl)!.push(v)
  }

  const out: Array<{
    v: UniqueVisitorSummary
    x: number
    y: number
    fill: string
    stroke: string
    lang: 'FA' | 'EN' | 'AR'
    floatDelay: number
    floatDur: number
  }> = []

  for (const [url, list] of grouped.entries()) {
    const z = zoneRectMap.value.get(url)
    if (!z) continue
    const innerW = Math.max(SLOT_W, z.w - PAD_X * 2)
    const cols = Math.max(1, Math.floor((innerW + GAP) / (SLOT_W + GAP)))
    const sorted = list.slice().sort((a, b) => a.actor_key.localeCompare(b.actor_key))

    sorted.forEach((v, idx) => {
      const col = idx % cols
      const row = Math.floor(idx / cols)
      const h = hashStr(v.actor_key)
      const color = ABSTRACTS_COLORS[h % ABSTRACTS_COLORS.length]
      const x = z.x + PAD_X + col * (SLOT_W + GAP)
      const y = z.y + HEADER_H + PAD_TOP + row * (SLOT_H + ROW_GAP)
      out.push({
        v,
        x: Math.round(x),
        y: Math.round(y),
        fill: color.fill,
        stroke: color.stroke,
        lang: detectLangFromUrl(currentActorRawPage(v)),
        floatDelay: Number(((h % 30) * 0.1).toFixed(1)),
        floatDur: Number((3.2 + (h % 16) * 0.12).toFixed(1))
      })
    })
  }
  return out
})

function findAvatarCenter(actorKey: string): { x: number; y: number; color: string } | null {
  const item = positionedAvatars.value.find((a) => a.v.actor_key === actorKey)
  if (!item) return null
  return { x: item.x + SLOT_W / 2, y: item.y + SLOT_H / 2, color: item.stroke }
}

function addTrail(x1: number, y1: number, x2: number, y2: number, color: string) {
  const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  activeTrails.value.push({ id, x1, y1, x2, y2, color, opacity: 0.75 })
  if (activeTrails.value.length > 10) activeTrails.value.shift()
  setTimeout(() => {
    const idx = activeTrails.value.findIndex((t) => t.id === id)
    if (idx >= 0) activeTrails.value[idx].opacity = 0.2
  }, 450)
  setTimeout(() => {
    activeTrails.value = activeTrails.value.filter((t) => t.id !== id)
  }, 2200)
}

function clearTimer() {
  if (playTimer) {
    clearTimeout(playTimer)
    playTimer = null
  }
}

function stepReplay() {
  if (!isPlaying.value) return
  const list = replayEvents.value
  if (replayIndex.value >= list.length) {
    isPlaying.value = false
    activeActorKey.value = null
    activeZoneUrl.value = null
    return
  }

  const ev = list[replayIndex.value]
  const prevRaw = replayActorPage.value[ev.actor_key] || ''
  const prevNorm = normalizeZoneUrl(prevRaw)
  const prevLang = detectLangFromUrl(prevRaw)
  const prev = findAvatarCenter(ev.actor_key)

  replayActorPage.value = {
    ...replayActorPage.value,
    [ev.actor_key]: ev.rawUrl
  }
  activeActorKey.value = ev.actor_key
  activeZoneUrl.value = ev.url

  if (prevRaw && prevNorm === ev.url && prevLang !== ev.lang) {
    lastMoveLabel.value = `${ev.label}: تغییر زبان ← ${ev.lang}`
    langSwitchEffects.value = { ...langSwitchEffects.value, [ev.actor_key]: ev.lang }
    setTimeout(() => {
      const next = { ...langSwitchEffects.value }
      delete next[ev.actor_key]
      langSwitchEffects.value = next
    }, 1500)
  } else {
    lastMoveLabel.value = `${ev.label} → ${shortZoneLabel(ev.url)}`
  }
  replayIndex.value += 1

  // Compute destination center on next frame to draw trajectory line
  if (prev) {
    requestAnimationFrame(() => {
      const next = findAvatarCenter(ev.actor_key)
      if (next && (Math.abs(next.x - prev.x) > 4 || Math.abs(next.y - prev.y) > 4)) {
        addTrail(prev.x, prev.y, next.x, next.y, prev.color)
      }
    })
  }

  const delay = Math.max(180, Math.round(780 / replaySpeed.value))
  playTimer = setTimeout(stepReplay, delay)
}

function startReplay() {
  clearTimer()
  if (replayEvents.value.length === 0) return
  if (!replayActive.value || replayIndex.value >= replayEvents.value.length) {
    replayActive.value = true
    replayIndex.value = 0
    // Place everyone at their first trail page before stepping
    const initial: Record<string, string> = {}
    for (const v of visibleVisitors.value) {
      initial[v.actor_key] = v.page_trail?.[0]?.url || v.pages?.[0]?.url || v.current_page || '/'
    }
    replayActorPage.value = initial
    activeTrails.value = []
  }
  isPlaying.value = true
  playTimer = setTimeout(stepReplay, 200)
}

function togglePlay() {
  if (isPlaying.value) {
    isPlaying.value = false
    clearTimer()
  } else {
    startReplay()
  }
}

function stopReplay() {
  clearTimer()
  isPlaying.value = false
  replayActive.value = false
  replayIndex.value = 0
  activeActorKey.value = null
  activeZoneUrl.value = null
  lastMoveLabel.value = ''
  replayActorPage.value = {}
  activeTrails.value = []
}

watch(
  () => props.autoPlayToken,
  (val) => {
    if (val) {
      stopReplay()
      startReplay()
    }
  }
)

function cancelHoverOpen() {
  if (hoverOpenTimer) {
    clearTimeout(hoverOpenTimer)
    hoverOpenTimer = null
  }
}

function cancelHoverClose() {
  if (hoverCloseTimer) {
    clearTimeout(hoverCloseTimer)
    hoverCloseTimer = null
  }
}

function onHoverStart(v: UniqueVisitorSummary, e: MouseEvent) {
  if (typeof window !== 'undefined' && window.matchMedia?.('(hover: none) and (pointer: coarse)').matches) return
  emit('prefetch-visitor', v.actor_key)
  cancelHoverClose()
  cancelHoverOpen()
  hoveredDurationVisitor.value = null
  const el = e.currentTarget as HTMLElement | null
  const rect = el
    ? (() => {
        const r = el.getBoundingClientRect()
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }
      })()
    : { left: e.clientX, right: e.clientX, top: e.clientY, bottom: e.clientY }

  const apply = () => {
    hoverRect.value = rect
    hoveredVisitor.value = v
  }

  // If already inspecting another avatar, switch immediately; from idle use brief intent delay
  if (hoveredVisitor.value) {
    apply()
  } else {
    hoverOpenTimer = setTimeout(() => {
      hoverOpenTimer = null
      apply()
    }, 110)
  }
}

function onHoverEnd(v: UniqueVisitorSummary) {
  cancelHoverOpen()
  cancelHoverClose()
  hoverCloseTimer = setTimeout(() => {
    hoverCloseTimer = null
    if (hoveredVisitor.value?.actor_key === v.actor_key) {
      hoveredVisitor.value = null
    }
  }, 90)
}

function onBarHoverStart(v: UniqueVisitorSummary, e: MouseEvent) {
  cancelHoverClose()
  hoveredVisitor.value = null
  hoveredDurationVisitor.value = v
  const el = e.currentTarget as HTMLElement | null
  if (el) {
    const r = el.getBoundingClientRect()
    durationBarRect.value = { left: r.left, right: r.right, top: r.top, bottom: r.bottom }
  }
}

function onBarHoverEnd() {
  hoveredDurationVisitor.value = null
}

const durationTooltipStyle = computed(() => {
  const r = durationBarRect.value
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const centerX = (r.left + r.right) / 2
  const x = Math.min(Math.max(12, centerX - 65), Math.max(12, vw - 160))
  const y = r.bottom + 8 + 32 <= vh - 12 ? r.bottom + 8 : Math.max(12, r.top - 36)
  return { left: `${Math.round(x)}px`, top: `${Math.round(y)}px` }
})

// Mobile touch-first bottom sheet state
const mobileSheetVisitor = ref<UniqueVisitorSummary | null>(null)
const sheetDragOffset = ref(0)
let sheetStartY = 0

function isTouchViewport(): boolean {
  if (typeof window === 'undefined') return false
  return window.innerWidth < 768 || Boolean(window.matchMedia?.('(hover: none) and (pointer: coarse)').matches)
}

function onAvatarClick(v: UniqueVisitorSummary, _e: MouseEvent) {
  emit('prefetch-visitor', v.actor_key)
  if (isTouchViewport()) {
    hoveredVisitor.value = null
    sheetDragOffset.value = 0
    mobileSheetVisitor.value = v
    return
  }
  emit('select-visitor', v)
}

function closeMobileSheet() {
  mobileSheetVisitor.value = null
  sheetDragOffset.value = 0
}

function openMobileVisitorDetails(v: UniqueVisitorSummary) {
  closeMobileSheet()
  emit('select-visitor', v)
}

function onSheetTouchStart(e: TouchEvent) {
  sheetStartY = e.touches?.[0]?.clientY || 0
  sheetDragOffset.value = 0
}

function onSheetTouchMove(e: TouchEvent) {
  const dy = (e.touches?.[0]?.clientY || 0) - sheetStartY
  if (dy > 0) sheetDragOffset.value = dy
}

function onSheetTouchEnd() {
  if (sheetDragOffset.value > 55) {
    closeMobileSheet()
  } else {
    sheetDragOffset.value = 0
  }
}

function openVisitorDetails(v: UniqueVisitorSummary) {
  hoveredVisitor.value = null
  emit('select-visitor', v)
}

const tooltipStyle = computed(() => {
  const CARD_W = 240
  const CARD_H = 185
  const GAP = 10
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const r = hoverRect.value

  // Strictly prefer BELOW or ABOVE so horizontal neighbors remain 100% accessible
  const centerX = (r.left + r.right) / 2
  const x = Math.min(Math.max(12, centerX - CARD_W / 2), Math.max(12, vw - CARD_W - 12))
  let y: number
  if (r.bottom + GAP + CARD_H <= vh - 12) {
    y = r.bottom + GAP
  } else if (r.top - GAP - CARD_H >= 12) {
    y = r.top - GAP - CARD_H
  } else {
    // Tight viewport fallback: place beside if vertically cramped
    y = Math.min(Math.max(12, r.top - 12), Math.max(12, vh - CARD_H - 12))
  }

  return { left: `${Math.round(x)}px`, top: `${Math.round(y)}px` }
})

function updateStageWidth() {
  if (stageRef.value) {
    stageWidth.value = Math.max(300, stageRef.value.clientWidth)
  }
}

onMounted(() => {
  updateStageWidth()
  if (typeof ResizeObserver !== 'undefined' && stageRef.value) {
    resizeObserver = new ResizeObserver(updateStageWidth)
    resizeObserver.observe(stageRef.value)
  }
})

onBeforeUnmount(() => {
  clearTimer()
  cancelHoverOpen()
  cancelHoverClose()
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
})
</script>

<style scoped>
.avatar-mover {
  transition-property: transform, opacity;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}

@keyframes avatarDrift {
  0%, 100% { transform: translate3d(0, 0, 0); }
  50% { transform: translate3d(0, -1.5px, 0); }
}

.avatar-float {
  animation-name: avatarDrift;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  will-change: transform;
}

.crowd-popover {
  will-change: opacity, transform;
  transform-origin: top center;
}
.crowd-tip-enter-active {
  transition: opacity 0.14s cubic-bezier(0.22, 1, 0.36, 1), transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
}
.crowd-tip-leave-active {
  transition: opacity 0.1s ease, transform 0.1s ease;
  pointer-events: none;
}
.crowd-tip-enter-from,
.crowd-tip-leave-to {
  opacity: 0;
  transform: translate3d(0, 4px, 0) scale(0.97);
}

.crowd-backdrop-enter-active,
.crowd-backdrop-leave-active {
  transition: opacity 160ms ease;
}
.crowd-backdrop-enter-from,
.crowd-backdrop-leave-to {
  opacity: 0;
}

.crowd-sheet-enter-active {
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}
.crowd-sheet-leave-active {
  transition: transform 160ms ease-in;
}
.crowd-sheet-enter-from,
.crowd-sheet-leave-to {
  transform: translate3d(0, 100%, 0);
}
</style>
