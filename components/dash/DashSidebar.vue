<!-- components/dash/DashSidebar.vue -->
<template>
  <aside
    class="flex flex-col shrink-0 bg-white border-l border-slate-200 text-slate-800 max-md:fixed max-md:inset-y-0 max-md:right-0 max-md:z-50 max-md:w-72 max-md:max-w-[85vw] max-md:shadow-2xl max-md:bg-white/98 max-md:backdrop-blur-xl max-md:transition-transform max-md:duration-200 max-md:ease-out md:relative md:h-screen md:z-30 md:translate-x-0 md:pointer-events-auto md:transition-[width] md:duration-200 md:ease-out overflow-x-clip"
    :class="[
      isCollapsed ? 'md:w-[60px]' : 'md:w-60',
      isMobileOpen ? 'max-md:translate-x-0 max-md:pointer-events-auto' : 'max-md:translate-x-full max-md:pointer-events-none'
    ]"
  >
    <!-- Brand -->
    <div class="h-14 flex items-center border-b border-slate-200 shrink-0 px-3 justify-between gap-2 overflow-hidden">
      <NuxtLink to="/dash" class="flex items-center gap-2.5 group shrink-0 min-w-0" @click="onNavClick">
        <div class="w-8 h-8 rounded-xl bg-najmgreen flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform p-1.5">
          <NajmEmblem class="w-full h-full" />
        </div>
        <div
          class="truncate font-bold text-[13px] text-slate-900 font-d4 transition-opacity duration-150 whitespace-nowrap"
          :class="isCollapsed && !isMobile ? 'opacity-0 pointer-events-none w-0' : 'opacity-100'"
        >
          چاپ و بسته‌بندی نجم
        </div>
      </NuxtLink>

      <button
        v-if="!isMobile"
        type="button"
        @click="toggleCollapse"
        @mouseenter="showTooltip($event, isCollapsed ? 'باز کردن منو' : 'بستن منو', true)"
        @mouseleave="hideTooltip"
        class="w-6.5 h-6.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer border border-slate-200 shrink-0"
        :class="isCollapsed ? 'fixed-toggle-hidden hidden' : ''"
        aria-label="تغییر عرض منو"
      >
        <AdminIcon name="chevron-right" class="w-3.5 h-3.5" />
      </button>

      <button
        v-else
        type="button"
        @click="$emit('closeMobile')"
        class="w-9 h-9 rounded-xl bg-slate-100 active:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer border border-slate-200"
        aria-label="بستن منو"
      >
        <AdminIcon name="x" class="w-4 h-4" />
      </button>
    </div>

    <!-- Expand Button (shown cleanly at top when collapsed on desktop) -->
    <div v-if="isCollapsed && !isMobile" class="px-2 pt-2 flex justify-center shrink-0">
      <button
        type="button"
        @click="toggleCollapse"
        @mouseenter="showTooltip($event, 'باز کردن منو', true)"
        @mouseleave="hideTooltip"
        class="w-9 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer border border-slate-200"
        aria-label="باز کردن منو"
      >
        <AdminIcon name="chevron-left" class="w-3.5 h-3.5" />
      </button>
    </div>

    <!-- Navigation Menu -->
    <nav class="flex-1 overflow-y-auto overflow-x-hidden px-2 py-2 space-y-0.5 custom-scrollbar">
      <NuxtLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        @click="onNavClick(); hideTooltip()"
        @mouseenter="isCollapsed && !isMobile ? showTooltip($event, item.label) : undefined"
        @mouseleave="hideTooltip"
        @touchstart.passive="onTouchStartTooltip($event, item.label)"
        @touchend.passive="onTouchEndTooltip"
        @touchcancel.passive="onTouchEndTooltip"
        @touchmove.passive="onTouchEndTooltip"
        class="relative flex items-center rounded-lg text-[11.5px] font-semibold transition-colors duration-150 group cursor-pointer h-[34px] max-md:h-[38px] overflow-hidden"
        :class="[
          route.path === item.to || (item.to !== '/dash' && route.path.startsWith(item.to))
            ? 'bg-najmgreen text-white shadow-xs font-bold'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
        ]"
      >
        <!-- Fixed right-anchored icon slot so icons NEVER jump during collapse/expand -->
        <span class="w-[44px] h-full flex items-center justify-center shrink-0">
          <AdminIcon :name="item.icon" class="w-3.5 h-3.5 shrink-0 transition-transform duration-150 group-hover:scale-110" />
        </span>

        <span
          class="truncate font-d4 whitespace-nowrap transition-opacity duration-150 pl-2 flex-1"
          :class="isCollapsed && !isMobile ? 'opacity-0 pointer-events-none' : 'opacity-100'"
        >
          {{ item.label }}
        </span>

        <span
          v-if="item.badge && (!isCollapsed || isMobile)"
          class="ml-2 px-1.5 py-0.5 rounded-full text-[9.5px] font-mono font-black tabular-nums transition-opacity duration-150 leading-none shrink-0"
          :class="route.path === item.to || (item.to !== '/dash' && route.path.startsWith(item.to))
            ? 'bg-white/25 text-white'
            : 'bg-rose-500 text-white shadow-2xs'"
        >
          {{ item.badge }}
        </span>
        <span
          v-else-if="isCollapsed && !isMobile && item.badge"
          class="absolute top-1.5 left-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white"
        />
      </NuxtLink>
    </nav>

    <!-- Bottom Actions (Compact Single Row + Icon-Only Visual Editor) -->
    <div
      class="px-2 py-2 max-md:pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] border-t border-slate-200 bg-slate-50/80 shrink-0 flex items-center gap-1.5"
      :class="isCollapsed && !isMobile ? 'flex-col' : 'flex-row'"
    >
      <NuxtLink
        to="/"
        @click="hideTooltip"
        @mouseenter="isCollapsed && !isMobile ? showTooltip($event, 'مشاهده سایت') : undefined"
        @mouseleave="hideTooltip"
        @touchstart.passive="onTouchStartTooltip($event, 'مشاهده سایت')"
        @touchend.passive="onTouchEndTooltip"
        @touchcancel.passive="onTouchEndTooltip"
        @touchmove.passive="onTouchEndTooltip"
        class="flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 bg-white border border-slate-200 text-[11px] font-semibold transition-colors overflow-hidden"
        :class="isCollapsed && !isMobile ? 'w-10 h-8 px-0' : 'gap-1.5 flex-1 h-8 px-2 min-w-0'"
      >
        <AdminIcon name="link" class="w-3.5 h-3.5 shrink-0" />
        <span v-if="!isCollapsed || isMobile" class="truncate font-d4 whitespace-nowrap">مشاهده سایت</span>
      </NuxtLink>

      <NuxtLink
        v-if="canVisualEdit"
        to="/?edit=true"
        target="_blank"
        aria-label="ویرایش بصری سایت"
        @click="hideTooltip"
        @mouseenter="showTooltip($event, 'ویرایش بصری سایت', true)"
        @mouseleave="hideTooltip"
        @touchstart.passive="onTouchStartTooltip($event, 'ویرایش بصری سایت')"
        @touchend.passive="onTouchEndTooltip"
        @touchcancel.passive="onTouchEndTooltip"
        @touchmove.passive="onTouchEndTooltip"
        class="flex items-center justify-center rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors shrink-0 h-8"
        :class="isCollapsed && !isMobile ? 'w-10' : 'w-8'"
      >
        <AdminIcon name="sparkles" class="w-3.5 h-3.5 shrink-0" />
      </NuxtLink>
    </div>

    <!-- Custom Instant Tooltip (Zero native delay, desktop hover + mobile press-and-hold) -->
    <Teleport to="body">
      <Transition name="sb-tip">
        <div
          v-if="tip.visible"
          class="fixed z-[95] px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold font-d4 shadow-lg pointer-events-none whitespace-nowrap"
          :style="tipStyle"
          dir="rtl"
        >
          {{ tip.text }}
        </div>
      </Transition>
    </Teleport>
  </aside>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute } from 'vue-router'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import NajmEmblem from '~/assets/icons/najm-emblem.svg'
import { useDashRole } from '~/composables/useDashRole'

const props = defineProps<{
  isMobileOpen?: boolean
  isMobile?: boolean
}>()

const emit = defineEmits<{
  (e: 'closeMobile'): void
}>()

function onNavClick() {
  if (props.isMobile || (typeof window !== 'undefined' && window.innerWidth < 768)) {
    emit('closeMobile')
  }
}

const route = useRoute()
const isCollapsed = ref(false)
const { canVisualEdit, isRouteAllowed, isSuperAdmin } = useDashRole()

// Custom instant tooltip (desktop hover + mobile press-and-hold)
const tip = ref({ visible: false, text: '', x: 0, y: 0 })
let longPressTimer: ReturnType<typeof setTimeout> | null = null

const tipStyle = computed(() => ({
  left: `${Math.max(12, tip.value.x)}px`,
  top: `${Math.max(16, tip.value.y)}px`,
  transform: 'translate(-100%, -50%)'
}))

function toggleCollapse() {
  hideTooltip()
  isCollapsed.value = !isCollapsed.value
}

function showTooltip(e: MouseEvent | TouchEvent, text: string, force = false) {
  if (!force && !isCollapsed.value) return
  const el = (e.currentTarget as HTMLElement | null)
  if (!el) return
  const rect = el.getBoundingClientRect()
  tip.value = {
    visible: true,
    text,
    x: rect.left - 8,
    y: rect.top + rect.height / 2
  }
}

function hideTooltip() {
  if (longPressTimer) {
    clearTimeout(longPressTimer)
    longPressTimer = null
  }
  if (tip.value.visible) {
    tip.value.visible = false
  }
}

function onTouchStartTooltip(e: TouchEvent, text: string) {
  if (longPressTimer) clearTimeout(longPressTimer)
  const el = e.currentTarget as HTMLElement | null
  if (!el) return
  longPressTimer = setTimeout(() => {
    const rect = el.getBoundingClientRect()
    tip.value = {
      visible: true,
      text,
      x: Math.max(140, rect.left - 8),
      y: rect.top + rect.height / 2
    }
  }, 280)
}

function onTouchEndTooltip() {
  hideTooltip()
}

const unreadRequestsCount = ref(0)
const unreadMailCount = ref(0)
let badgeTimer: ReturnType<typeof setInterval> | null = null

function toFaDigits(n: number): string {
  return String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

async function fetchSidebarBadges() {
  if (typeof window === 'undefined') return
  const tasks: Promise<void>[] = []

  if (isSuperAdmin.value || isRouteAllowed('/dash/requests')) {
    tasks.push(
      $fetch<{ items?: any[]; requests?: any[] }>('/api/admin/requests', { credentials: 'include' })
        .then((res) => {
          const list = Array.isArray(res?.items) ? res.items : (Array.isArray(res?.requests) ? res.requests : [])
          unreadRequestsCount.value = list.filter((r) => !r.archived && r.status === 'new').length
        })
        .catch(() => {})
    )
  }

  if (isSuperAdmin.value || isRouteAllowed('/dash/mail')) {
    const activeMb = typeof localStorage !== 'undefined'
      ? (localStorage.getItem('najm_active_mailbox') || 'info@chapenajm.com')
      : 'info@chapenajm.com'
    tasks.push(
      $fetch<{ ok?: boolean; folders?: Array<{ role: string; total?: number; unread?: number }>; messages?: any[] }>('/api/admin/mail/inbox', {
        query: { folder: 'inbox', mailbox: activeMb },
        credentials: 'include'
      })
        .then((res) => {
          const inbox = Array.isArray(res?.folders) ? res.folders.find((f) => f.role === 'inbox') : null
          if (inbox) {
            unreadMailCount.value = computeEffectiveFolderUnread(inbox, res?.messages, activeMb)
          }
        })
        .catch(() => {})
    )
  }

  await Promise.all(tasks)
}

function onMailUnreadEvent(e: Event) {
  const count = (e as CustomEvent<{ unread?: number }>).detail?.unread
  if (typeof count === 'number' && count >= 0) {
    unreadMailCount.value = count
  }
}

function onBadgesRefreshEvent() {
  void fetchSidebarBadges()
}

onMounted(() => {
  void fetchSidebarBadges()
  badgeTimer = setInterval(fetchSidebarBadges, 60000)
  window.addEventListener('dash-mail-unread', onMailUnreadEvent)
  window.addEventListener('dash-badges-refresh', onBadgesRefreshEvent)
})

onBeforeUnmount(() => {
  if (badgeTimer) {
    clearInterval(badgeTimer)
    badgeTimer = null
  }
  window.removeEventListener('dash-mail-unread', onMailUnreadEvent)
  window.removeEventListener('dash-badges-refresh', onBadgesRefreshEvent)
  hideTooltip()
})

watch(() => route.path, () => {
  void fetchSidebarBadges()
})

const allNavItems = [
  { to: '/dash', icon: 'dashboard', label: 'پیشخوان' },
  { to: '/dash/requests', icon: 'mail', label: 'درخواست‌ها و استعلام' },
  { to: '/dash/warehouse', icon: 'folder', label: 'انبار و موجودی' },
  { to: '/dash/messaging', icon: 'chat', label: 'پیام‌رسان و ربات‌ها' },
  { to: '/dash/mail', icon: 'mail', label: 'ایمیل سازمانی (@chapenajm)' },
  { to: '/dash/blog', icon: 'file', label: 'نوشته‌ها و مقالات' },
  { to: '/dash/products', icon: 'crop', label: 'محصولات و نمونه‌کارها' },
  { to: '/dash/content', icon: 'edit', label: 'متن‌ها، سئو و صفحات' },
  { to: '/dash/media', icon: 'photo', label: 'رسانه‌ها و فایل‌ها' },
  { to: '/dash/resources', icon: 'download', label: 'قالب‌های تیغ و دانلودها' },
  { to: '/dash/traffic', icon: 'chart-pie', label: 'آمار بازدید و ترافیک' },
  { to: '/dash/backups', icon: 'history', label: 'پشتیبان‌گیری و بازیابی' },
  { to: '/dash/admins', icon: 'shield', label: 'مدیریت ادمین‌ها', superOnly: true },
  { to: '/dash/settings', icon: 'settings', label: 'تنظیمات سایت' }
]

const navItems = computed(() =>
  allNavItems
    .filter((item: any) => (item.superOnly ? isSuperAdmin.value : isRouteAllowed(item.to)))
    .map((item) => {
      if (item.to === '/dash/requests' && unreadRequestsCount.value > 0) {
        return { ...item, badge: toFaDigits(unreadRequestsCount.value) }
      }
      if (item.to === '/dash/mail' && unreadMailCount.value > 0) {
        return { ...item, badge: toFaDigits(unreadMailCount.value) }
      }
      return item
    })
)
</script>

<style scoped>
.sb-tip-enter-active {
  transition: opacity 90ms ease-out, transform 90ms ease-out;
}
.sb-tip-leave-active {
  transition: opacity 70ms ease-in, transform 70ms ease-in;
}
.sb-tip-enter-from,
.sb-tip-leave-to {
  opacity: 0;
}
</style>
