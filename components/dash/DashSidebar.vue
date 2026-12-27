<!-- components/dash/DashSidebar.vue -->
<template>
  <aside
    class="flex flex-col shrink-0 bg-white border-l border-slate-200 transition-all duration-300 ease-in-out text-slate-800 max-md:fixed max-md:inset-y-0 max-md:right-0 max-md:z-50 max-md:w-72 max-md:max-w-[85vw] max-md:shadow-2xl max-md:bg-white/98 max-md:backdrop-blur-xl md:relative md:h-screen md:z-30 md:translate-x-0 md:pointer-events-auto"
    :class="[
      isCollapsed ? 'md:w-20' : 'md:w-60',
      isMobileOpen ? 'max-md:translate-x-0 max-md:pointer-events-auto' : 'max-md:translate-x-full max-md:pointer-events-none'
    ]"
  >
    <!-- Brand -->
    <div
      class="h-14 flex items-center border-b border-slate-200 shrink-0 transition-all duration-200"
      :class="isCollapsed && !isMobile ? 'px-2 justify-center gap-1' : 'px-3 justify-between'"
    >
      <NuxtLink to="/dash" class="flex items-center gap-2.5 group shrink-0 min-w-0" @click="onNavClick">
        <div
          class="rounded-xl bg-najmgreen flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform p-1.5"
          :class="isCollapsed && !isMobile ? 'w-8 h-8' : 'w-8 h-8'"
        >
          <NajmEmblem class="w-full h-full" />
        </div>
        <div v-if="!isCollapsed || isMobile" class="truncate font-bold text-[13px] text-slate-900 font-d4">
          چاپ و بسته‌بندی نجم
        </div>
      </NuxtLink>

      <button
        v-if="!isMobile"
        type="button"
        @click="isCollapsed = !isCollapsed"
        class="rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer border border-slate-200 shrink-0"
        :class="isCollapsed ? 'w-6 h-7' : 'w-6.5 h-6.5'"
        :title="isCollapsed ? 'باز کردن منو' : 'بستن منو'"
      >
        <AdminIcon :name="isCollapsed ? 'chevron-left' : 'chevron-right'" class="w-3.5 h-3.5" />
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

    <!-- Navigation Menu -->
    <nav class="flex-1 overflow-y-auto px-2 py-2 space-y-0.5 custom-scrollbar">
      <NuxtLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        @click="onNavClick"
        class="relative flex items-center rounded-lg text-[11.5px] font-semibold transition-all duration-150 group cursor-pointer"
        :class="[
          isCollapsed && !isMobile ? 'w-9 h-9 mx-auto justify-center px-0' : 'gap-2.5 px-2.5 py-1.5 min-h-[34px] max-md:min-h-[38px] max-md:py-2',
          route.path === item.to || (item.to !== '/dash' && route.path.startsWith(item.to))
            ? 'bg-najmgreen text-white shadow-xs font-bold'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
        ]"
        :title="isCollapsed ? item.label : ''"
      >
        <AdminIcon :name="item.icon" class="w-3.5 h-3.5 shrink-0 transition-transform group-hover:scale-110" />
        <span v-if="!isCollapsed || isMobile" class="truncate font-d4">{{ item.label }}</span>
        <span
          v-if="(!isCollapsed || isMobile) && item.badge"
          class="mr-auto px-1.5 py-0.5 rounded-full text-[9.5px] font-mono font-black tabular-nums transition-colors leading-none"
          :class="route.path === item.to || (item.to !== '/dash' && route.path.startsWith(item.to))
            ? 'bg-white/25 text-white'
            : 'bg-rose-500 text-white shadow-2xs'"
        >
          {{ item.badge }}
        </span>
        <span
          v-else-if="isCollapsed && !isMobile && item.badge"
          class="absolute top-1 left-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white"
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
        :title="isCollapsed && !isMobile ? 'مشاهده سایت' : ''"
        class="flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 bg-white border border-slate-200 text-[11px] font-semibold transition-colors"
        :class="isCollapsed && !isMobile ? 'w-9 h-9 px-0' : 'gap-1.5 flex-1 h-8 px-2 min-w-0'"
      >
        <AdminIcon name="link" class="w-3.5 h-3.5 shrink-0" />
        <span v-if="!isCollapsed || isMobile" class="truncate font-d4">مشاهده سایت</span>
      </NuxtLink>

      <NuxtLink
        v-if="canVisualEdit"
        to="/?edit=true"
        target="_blank"
        title="ویرایش بصری سایت"
        aria-label="ویرایش بصری سایت"
        class="flex items-center justify-center rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors shrink-0"
        :class="isCollapsed && !isMobile ? 'w-9 h-9' : 'w-8 h-8'"
      >
        <AdminIcon name="sparkles" class="w-3.5 h-3.5 shrink-0" />
      </NuxtLink>
    </div>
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
      $fetch<{ ok?: boolean; folders?: Array<{ role: string; unread?: number }> }>('/api/admin/mail/inbox', {
        query: { folder: 'inbox', mailbox: activeMb },
        credentials: 'include'
      })
        .then((res) => {
          const inbox = Array.isArray(res?.folders) ? res.folders.find((f) => f.role === 'inbox') : null
          if (inbox && typeof inbox.unread === 'number') {
            unreadMailCount.value = Math.max(0, inbox.unread)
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
