<!-- components/dash/telemetry/DashTelemetryLive.vue -->
<template>
  <div class="space-y-5 font-d4">
    <!-- Compact Live Strip -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="p-5 rounded-2xl bg-white border border-emerald-200 flex items-center justify-between">
        <div>
          <div class="text-xs text-slate-500">کاربران یکتای آنلاین (۵ دقیقه اخیر)</div>
          <div class="text-3xl font-bold text-emerald-700 mt-1">{{ formatFaNumber(uniqueActiveUsers.length) }}</div>
        </div>
        <span class="relative flex h-3.5 w-3.5">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500"></span>
        </span>
      </div>

      <div class="p-5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between">
        <div>
          <div class="text-xs text-slate-500">صفحات در حال مشاهده</div>
          <div class="text-3xl font-bold text-sky-700 mt-1">{{ formatFaNumber(liveStats.active_pages?.length || 0) }}</div>
        </div>
        <AdminIcon name="eye" class="w-6 h-6 text-sky-500 opacity-70" />
      </div>

      <div class="p-5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between">
        <div>
          <div class="text-xs text-slate-500">بروزرسانی زنده</div>
          <div class="flex items-center gap-1.5 mt-2">
            <button
              v-for="sec in [5, 10, 0]"
              :key="sec"
              type="button"
              @click="$emit('change-interval', sec)"
              class="px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer"
              :class="refreshInterval === sec ? 'bg-najmgreen text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
            >
              {{ sec === 0 ? 'توقف' : `${formatFaNumber(sec)} ثانیه` }}
            </button>
          </div>
        </div>
        <AdminIcon name="refresh" class="w-5 h-5 text-slate-400" :class="{ 'animate-spin text-najmgreen': loading }" />
      </div>
    </div>

    <!-- Main 2-Column Live Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <!-- Deduplicated Active Users -->
      <div class="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-5 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 class="text-base font-bold text-slate-900">کاربران آنلاین هم‌اکنون</h3>
          <span class="text-xs font-bold text-slate-500">{{ formatFaNumber(uniqueActiveUsers.length) }} کاربر یکتا</span>
        </div>

        <div v-if="loading" class="space-y-2.5">
          <div v-for="n in 3" :key="n" class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 animate-pulse">
            <div class="flex items-center gap-3 flex-1">
              <div class="w-9 h-9 rounded-xl bg-slate-200 shrink-0" />
              <div class="space-y-2 flex-1">
                <div class="h-3.5 w-36 rounded bg-slate-200" />
                <div class="h-2.5 w-48 rounded bg-slate-100" />
              </div>
            </div>
            <div class="h-7 w-20 rounded-lg bg-slate-200 shrink-0" />
          </div>
        </div>

        <div v-else-if="uniqueActiveUsers.length === 0" class="py-12 text-center text-sm text-slate-400">
          در ۵ دقیقه اخیر بازدیدکننده‌ای ثبت نشده است.
        </div>

        <div v-else class="space-y-2.5">
          <div
            v-for="u in uniqueActiveUsers"
            :key="u.key"
            @click="$emit('open-session', u.latestSessionId)"
            class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-najmgreen hover:bg-emerald-50/20 transition flex flex-wrap items-center justify-between gap-3 cursor-pointer"
          >
            <div class="flex items-center gap-3 min-w-0">
              <div
                class="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 border"
                :class="[u.persona.palette.bg, u.persona.palette.text, u.persona.palette.border]"
              >
                {{ u.persona.avatarChar }}
              </div>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-sm font-bold text-slate-900 truncate">{{ u.persona.label }}</span>
                  <span class="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-bold text-slate-600">
                    {{ u.persona.device.label }} · {{ u.persona.browser.name }}
                  </span>
                </div>
                <div class="text-xs text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                  <span class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono font-bold truncate max-w-full sm:max-w-[220px]" dir="ltr">{{ u.currentPage }}</span>
                  <span>·</span>
                  <span>{{ formatFaNumber(u.pageCount) }} صفحه</span>
                  <span v-if="u.sessionCount > 1" class="text-[11px] text-slate-400">({{ formatFaNumber(u.sessionCount) }} تب/نشست)</span>
                </div>
                <div v-if="u.trail.length > 1" class="text-[11px] text-slate-400 font-mono truncate max-w-full sm:max-w-[360px] mt-1" dir="ltr">
                  {{ u.trail.slice(-4).join(' → ') }}
                </div>
              </div>
            </div>

            <div class="flex items-center gap-2.5 shrink-0">
              <span class="text-xs text-slate-400">{{ formatTimeAgoFa(u.lastSeen) }}</span>
              <span class="px-3 py-1.5 rounded-xl bg-najmgreen text-white text-xs font-bold">
                مرور مسیر ←
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Active Pages & Latest Events -->
      <div class="lg:col-span-5 space-y-5">
        <div class="rounded-3xl bg-white border border-slate-200 p-5 space-y-3">
          <h3 class="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">صفحات فعال هم‌اکنون</h3>
          <div v-if="!liveStats.active_pages?.length" class="py-6 text-center text-xs text-slate-400">صفحه فعالی ثبت نشده است.</div>
          <div v-else class="space-y-2">
            <div
              v-for="ap in liveStats.active_pages"
              :key="ap.url"
              class="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2 text-xs"
            >
              <code class="font-mono text-slate-700 truncate" dir="ltr">{{ ap.url || '/' }}</code>
              <span class="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold shrink-0">
                {{ formatFaNumber(ap.active_users) }} کاربر
              </span>
            </div>
          </div>
        </div>

        <div class="rounded-3xl bg-white border border-slate-200 p-5 space-y-3">
          <h3 class="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">آخرین رویدادهای زنده</h3>
          <div v-if="!liveStats.live_events?.length" class="py-6 text-center text-xs text-slate-400">رویدادی ثبت نشده است.</div>
          <div v-else class="space-y-2 max-h-72 overflow-y-auto">
            <div
              v-for="(ev, idx) in liveStats.live_events.slice(0, 10)"
              :key="idx"
              class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2 text-xs"
            >
              <div class="min-w-0">
                <div class="font-bold text-slate-800 truncate">{{ ev.label || ev.event_name }}</div>
                <div class="text-[11px] font-mono text-slate-400 truncate" dir="ltr">{{ ev.url || '/' }}</div>
              </div>
              <span class="text-[11px] text-slate-400 shrink-0">{{ formatTimeAgoFa(ev.timestamp) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { LiveRealTimeStats } from '~/types/telemetry'
import { formatFriendlyFingerprint } from '~/composables/useFriendlyFingerprint'

const props = defineProps<{
  liveStats: LiveRealTimeStats
  loading: boolean
  refreshInterval: number
}>()

defineEmits<{
  (e: 'change-interval', interval: number): void
  (e: 'open-session', sessionId: string): void
}>()

const uniqueActiveUsers = computed(() => {
  const sessions = props.liveStats?.active_sessions || []
  const map = new Map<string, any>()

  for (const s of sessions) {
    const key = s.fingerprint || s.visitor_id || s.ip_hash || s.session_id
    const existing = map.get(key)
    const sTime = new Date(s.last_seen || 0).getTime()
    const sCurrentPage = s.current_page || (s.pages && s.pages[s.pages.length - 1]) || '/'
    const sTrail = (s.page_trail && s.page_trail.length > 0 ? s.page_trail : s.pages) || []

    if (!existing) {
      map.set(key, {
        key,
        latestSessionId: s.session_id,
        lastSeen: s.last_seen,
        lastSeenTs: sTime,
        pageCount: s.page_count || 1,
        sessionCount: 1,
        currentPage: sCurrentPage,
        trail: [...sTrail],
        persona: formatFriendlyFingerprint(s.fingerprint, s.user_agent)
      })
    } else {
      existing.sessionCount += 1
      existing.pageCount = Math.max(existing.pageCount, s.page_count || 1)
      if (sTime > existing.lastSeenTs) {
        existing.lastSeenTs = sTime
        existing.lastSeen = s.last_seen
        existing.latestSessionId = s.session_id
        existing.currentPage = sCurrentPage
        if (sTrail.length > 0) existing.trail = [...sTrail]
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => b.lastSeenTs - a.lastSeenTs)
})

function formatFaNumber(num?: number): string {
  if (num == null) return '۰'
  return new Intl.NumberFormat('fa-IR').format(num)
}

function formatTimeAgoFa(ts?: string): string {
  if (!ts) return 'نامشخص'
  const diff = Math.max(0, Math.floor((Date.now() - new Date(ts).getTime()) / 1000))
  if (diff < 15) return 'هم‌اکنون'
  if (diff < 60) return `${formatFaNumber(diff)} ثانیه پیش`
  return `${formatFaNumber(Math.floor(diff / 60))} دقیقه پیش`
}
</script>
