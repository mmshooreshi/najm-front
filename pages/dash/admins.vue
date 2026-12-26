<!-- pages/dash/admins.vue -->
<template>
  <div class="space-y-6 font-d4">
    <!-- Top Executive Header -->
    <div class="rounded-3xl bg-gradient-to-l from-emerald-50 via-white to-white p-5 sm:p-6 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="space-y-1">
        <div class="flex items-center gap-2.5 flex-wrap">
          <div class="w-9 h-9 rounded-xl bg-najmgreen text-white flex items-center justify-center shrink-0">
            <AdminIcon name="shield" class="w-5 h-5" />
          </div>
          <h2 class="text-lg sm:text-xl font-bold text-slate-900">مدیریت سوپر ادمین، دسترسی‌ها و نمای POV</h2>
        </div>
        <p class="text-xs sm:text-sm text-slate-500">
          تعریف کاربران جدید، تخصیص ایمیل سازمانی، تنظیم دسترسی گرانولار به بخش‌ها، تغییر رمز و ورود به زاویه دید هر ادمین
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5 shrink-0">
        <button
          type="button"
          :disabled="loading"
          @click="loadAll"
          class="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <AdminIcon name="refresh" class="w-4 h-4" :class="{ 'animate-spin': loading }" />
          <span>بروزرسانی</span>
        </button>

        <button
          type="button"
          @click="openCreate"
          class="px-4 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-xs transition flex items-center gap-2 cursor-pointer"
        >
          <AdminIcon name="plus" class="w-4 h-4" />
          <span>ایجاد ادمین جدید</span>
        </button>
      </div>
    </div>

    <!-- 4 KPI Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <div class="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3">
        <div>
          <div class="text-xs text-slate-500 font-semibold">کل ادمین‌ها</div>
          <div class="text-2xl font-bold text-slate-900 mt-1">{{ fa(summary.totalAdmins) }}</div>
          <div class="text-[11px] text-amber-700 font-semibold mt-0.5">{{ fa(summary.superAdmins) }} سوپر ادمین</div>
        </div>
        <div class="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
          <AdminIcon name="users" class="w-5 h-5" />
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3">
        <div>
          <div class="text-xs text-slate-500 font-semibold">ادمین‌های فعال</div>
          <div class="text-2xl font-bold text-emerald-700 mt-1">{{ fa(summary.activeAdmins) }}</div>
          <div class="text-[11px] text-slate-500 mt-0.5">{{ fa(summary.activeThisWeek) }} نفر فعال در هفته اخیر</div>
        </div>
        <div class="w-10 h-10 rounded-xl bg-emerald-50 text-najmgreen flex items-center justify-center shrink-0">
          <AdminIcon name="check" class="w-5 h-5" />
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3">
        <div>
          <div class="text-xs text-slate-500 font-semibold">ورودهای {{ fa(daysWindow) }} روز اخیر</div>
          <div class="text-2xl font-bold text-slate-900 mt-1">{{ fa(activityData.totalLogins) }}</div>
          <div class="text-[11px] text-slate-500 mt-0.5">ثبت خودکار در تمام روزهای هفته</div>
        </div>
        <div class="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
          <AdminIcon name="key" class="w-5 h-5" />
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3">
        <div>
          <div class="text-xs text-slate-500 font-semibold">بازدید بخش‌های پنل</div>
          <div class="text-2xl font-bold text-slate-900 mt-1">{{ fa(activityData.totalVisits) }}</div>
          <div class="text-[11px] text-slate-500 mt-0.5">ردیابی صفحات استفاده‌شده</div>
        </div>
        <div class="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
          <AdminIcon name="chart-pie" class="w-5 h-5" />
        </div>
      </div>
    </div>

    <!-- Navigation Tabs -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="inline-flex max-w-full overflow-x-auto no-scrollbar p-1 rounded-2xl bg-white border border-slate-200 gap-1">
        <button
          type="button"
          @click="activeTab = 'admins'"
          class="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
          :class="activeTab === 'admins' ? 'bg-najmgreen text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-50'"
        >
          <AdminIcon name="users" class="w-4 h-4 shrink-0" />
          <span>ادمین‌ها و دسترسی‌ها</span>
        </button>

        <button
          type="button"
          @click="activeTab = 'analytics'"
          class="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
          :class="activeTab === 'analytics' ? 'bg-najmgreen text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-50'"
        >
          <AdminIcon name="chart-pie" class="w-4 h-4 shrink-0" />
          <span>نمودار و فعالیت هفتگی</span>
        </button>

        <button
          type="button"
          @click="activeTab = 'audit'"
          class="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
          :class="activeTab === 'audit' ? 'bg-najmgreen text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-50'"
        >
          <AdminIcon name="history" class="w-4 h-4 shrink-0" />
          <span>گزارش رویدادها</span>
        </button>
      </div>

      <div v-if="activeTab === 'analytics'" class="flex items-center gap-2">
        <span class="text-xs text-slate-500 font-semibold">بازه گزارش:</span>
        <select
          v-model.number="daysWindow"
          @change="loadActivity"
          class="h-9 px-3 rounded-xl border border-slate-200 bg-white text-base sm:text-xs font-bold text-slate-800 focus:outline-none focus:border-najmgreen"
        >
          <option :value="7">{{ fa(7) }} روز اخیر</option>
          <option :value="14">{{ fa(14) }} روز اخیر</option>
          <option :value="30">{{ fa(30) }} روز اخیر</option>
        </select>
      </div>
    </div>

    <!-- TAB 1: Admins Directory & Granular Permissions -->
    <div v-if="activeTab === 'admins'" class="space-y-4">
      <!-- Search & Filter Bar -->
      <div class="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div class="relative flex-1">
          <AdminIcon name="search" class="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="جستجو بر اساس نام، ایمیل، سمت یا ایمیل سازمانی..."
            class="w-full h-10 pr-9 pl-3 rounded-xl border border-slate-200 bg-slate-50/50 text-base sm:text-xs text-slate-900 focus:outline-none focus:border-najmgreen focus:bg-white"
          />
        </div>

        <div class="w-full sm:w-48 shrink-0">
          <DashSelect
            v-model="roleFilter"
            size="sm"
            :options="[{ value: 'all', label: 'همه نقش‌ها' }, ...rolesList.map((r) => ({ value: r.id, label: r.label }))]"
          />
        </div>

        <div class="w-full sm:w-40 shrink-0">
          <DashSelect
            v-model="statusFilter"
            size="sm"
            :options="[
              { value: 'all', label: 'همه وضعیت‌ها' },
              { value: 'active', label: 'فقط فعال' },
              { value: 'inactive', label: 'فقط غیرفعال' }
            ]"
          />
        </div>
      </div>

      <!-- Admins List -->
      <div v-if="loading && !admins.length" class="bg-white rounded-3xl border border-slate-200 p-12 text-center text-xs text-slate-500">
        در حال بارگذاری فهرست ادمین‌ها...
      </div>

      <div v-else-if="!filteredAdmins.length" class="bg-white rounded-3xl border border-slate-200 p-12 text-center text-xs text-slate-500">
        ادمین یا کاربری مطابق جستجوی شما یافت نشد.
      </div>

      <div v-else class="grid grid-cols-1 gap-3">
        <div
          v-for="adm in filteredAdmins"
          :key="adm.id"
          class="bg-white rounded-2xl border p-4 transition hover:shadow-sm"
          :class="adm.active ? 'border-slate-200' : 'border-rose-200/80 bg-rose-50/20'"
        >
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <!-- Left: Identity & Contact -->
            <div class="flex items-start gap-3.5 min-w-0">
              <div
                class="w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-base shrink-0"
                :class="adm.isSuperAdmin ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-emerald-100 text-najmgreen'"
              >
                {{ (adm.name || 'ا').slice(0, 1) }}
              </div>

              <div class="min-w-0 space-y-1">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-sm font-bold text-slate-900">{{ adm.name }}</span>
                  <span
                    v-if="adm.isSuperAdmin"
                    class="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold"
                  >
                    سوپر ادمین
                  </span>
                  <span
                    class="px-2 py-0.5 rounded-md text-[10px] font-bold border"
                    :class="adm.active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'"
                  >
                    {{ adm.active ? 'فعال' : 'غیرفعال' }}
                  </span>
                  <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                    {{ adm.roleLabel || roleLabel(adm.role) }}
                  </span>
                </div>

                <div class="text-xs text-slate-600">{{ adm.title || 'کارشناس پنل' }}</div>

                <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-0.5">
                  <span dir="ltr" class="font-mono text-slate-700">{{ adm.email }}</span>
                  <span v-if="adm.mailboxAddress" dir="ltr" class="inline-flex items-center gap-1 font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md">
                    <AdminIcon name="mail" class="w-3 h-3" />
                    {{ adm.mailboxAddress }}
                  </span>
                  <span v-if="adm.phone" class="inline-flex items-center gap-1">
                    <AdminIcon name="phone" class="w-3 h-3" />
                    {{ fa(adm.phone) }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Middle: Activity & Granular Summary -->
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 lg:gap-5 text-xs shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-100">
              <div>
                <div class="text-[10px] text-slate-400 font-semibold">آخرین ورود</div>
                <div class="font-bold text-slate-800 mt-0.5">{{ formatTehranDateTime(adm.lastLoginAt || adm.lastSeenAt) }}</div>
                <div class="text-[10px] text-slate-500">کل ورودها: {{ fa(adm.loginCount || (adm.weeklyLogins || 0)) }}</div>
              </div>

              <div>
                <div class="text-[10px] text-slate-400 font-semibold">فعالیت ۷ روزه</div>
                <div class="font-bold text-slate-800 mt-0.5">
                  {{ fa(adm.weeklyLogins || 0) }} ورود / {{ fa(adm.weeklyVisits || 0) }} بازدید
                </div>
                <div v-if="adm.lastSection" class="text-[10px] text-emerald-700 truncate max-w-[160px]">
                  آخرین بخش: {{ getModuleLabelByRoute(adm.lastSection) }}
                </div>
              </div>

              <div class="col-span-2 sm:col-span-1">
                <div class="text-[10px] text-slate-400 font-semibold">دسترسی بخش‌ها</div>
                <div class="font-bold text-slate-800 mt-0.5">
                  {{ adm.isSuperAdmin ? 'کامل (همه بخش‌ها)' : `${fa(countAllowedModules(adm))} از ${fa(totalModulesCount)} بخش` }}
                </div>
                <div class="text-[10px] text-slate-500">
                  ویرایش بصری: {{ adm.permissions?.visualEdit ? 'دارد' : 'ندارد' }}
                </div>
              </div>
            </div>

            <!-- Right: Actions (POV, Edit, Password, Toggle, Delete) -->
            <div class="flex flex-wrap items-center gap-1.5 shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-100">
              <button
                v-if="!adm.isSuperAdmin && adm.id !== userProfile?.id"
                type="button"
                :disabled="povLoadingId === adm.id"
                @click="startPov(adm)"
                class="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                title="مشاهده داشبورد دقیقاً از زاویه دید این ادمین"
              >
                <AdminIcon :name="povLoadingId === adm.id ? 'loader-2' : 'eye'" class="w-3.5 h-3.5" :class="{ 'animate-spin': povLoadingId === adm.id }" />
                <span>نمای POV</span>
              </button>

              <button
                type="button"
                @click="openEdit(adm)"
                class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
              >
                <AdminIcon name="edit" class="w-3.5 h-3.5" />
                <span>دسترسی و ویرایش</span>
              </button>

              <button
                type="button"
                @click="openPassword(adm)"
                class="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold transition cursor-pointer flex items-center gap-1"
                title="تغییر گذرواژه"
              >
                <AdminIcon name="key" class="w-3.5 h-3.5" />
                <span class="sm:hidden lg:inline">رمز</span>
              </button>

              <button
                v-if="!adm.isSuperAdmin && adm.id !== userProfile?.id"
                type="button"
                @click="deleteAdmin(adm)"
                class="w-8 h-8 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 hover:border-rose-200 flex items-center justify-center transition cursor-pointer"
                title="حذف ادمین"
              >
                <AdminIcon name="trash" class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 2: Weekly Activity Analytics -->
    <AdminWeeklyAnalytics
      v-else-if="activeTab === 'analytics'"
      :weekday-totals="activityData.weekdayTotals"
      :top-sections="activityData.topSections"
      :per-admin="activityData.perAdmin"
    />

    <!-- TAB 3: Audit & Event Log -->
    <div v-else class="bg-white rounded-3xl border border-slate-200 overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-200">
        <h3 class="text-sm font-bold text-slate-900">گزارش لحظه‌ای رویدادها و تغییرات</h3>
        <p class="text-xs text-slate-500">ثبت ورودها، جابجایی بین بخش‌ها، تغییر رمزها و ورود به حالت POV</p>
      </div>

      <div v-if="!activityData.recentEvents.length" class="p-10 text-center text-xs text-slate-400">
        هنوز رویدادی ثبت نشده است.
      </div>

      <div v-else class="divide-y divide-slate-100">
        <div
          v-for="evt in activityData.recentEvents"
          :key="evt.id"
          class="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-slate-50/60"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0" :class="eventBadgeClass(evt.type)">
              {{ eventTypeLabel(evt.type) }}
            </span>
            <span class="font-bold text-slate-900 shrink-0">{{ evt.adminName }}</span>
            <span class="text-slate-600 truncate">{{ evt.detail || evt.sectionLabel || '' }}</span>
          </div>

          <div class="flex items-center gap-3 text-[11px] text-slate-500 shrink-0">
            <span v-if="evt.actorName && evt.actorName !== evt.adminName">توسط: {{ evt.actorName }}</span>
            <span v-if="evt.ip" dir="ltr" class="font-mono">{{ evt.ip }}</span>
            <span class="font-semibold text-slate-700">{{ formatTehranDateTime(evt.ts) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Create / Edit Modal -->
    <AdminFormModal
      v-model="formModalOpen"
      :admin="selectedAdmin"
      :available-mailboxes="availableMailboxes"
      @saved="loadAll"
    />

    <!-- Password Modal -->
    <AdminPasswordModal
      v-model="passwordModalOpen"
      :admin="selectedAdmin"
      @saved="loadAll"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import AdminFormModal from '~/components/dash/admins/AdminFormModal.vue'
import AdminPasswordModal from '~/components/dash/admins/AdminPasswordModal.vue'
import AdminWeeklyAnalytics from '~/components/dash/admins/AdminWeeklyAnalytics.vue'
import DashSelect from '~/components/dash/DashSelect.vue'
import { DASH_ROLES } from '~/utils/dashRoles'
import { useDashRole } from '~/composables/useDashRole'
import {
  DASH_MODULES_CATALOG,
  formatTehranDateTime,
  getModuleLabelByRoute,
  toPersianDigits
} from '~/utils/adminPermissions'

definePageMeta({ layout: 'dash' })

const { userProfile } = useDashRole()
const fa = (v: string | number) => toPersianDigits(v)
const rolesList = computed(() => Object.values(DASH_ROLES))
const totalModulesCount = DASH_MODULES_CATALOG.length

const activeTab = ref<'admins' | 'analytics' | 'audit'>('admins')
const loading = ref(false)
const admins = ref<any[]>([])
const availableMailboxes = ref<string[]>([])
const summary = reactive({
  totalAdmins: 0,
  activeAdmins: 0,
  superAdmins: 0,
  weeklyLogins: 0,
  weeklyVisits: 0,
  activeThisWeek: 0
})

const daysWindow = ref(7)
const activityData = reactive<{
  totalLogins: number
  totalVisits: number
  weekdayTotals: any[]
  topSections: any[]
  perAdmin: any[]
  recentEvents: any[]
}>({
  totalLogins: 0,
  totalVisits: 0,
  weekdayTotals: [],
  topSections: [],
  perAdmin: [],
  recentEvents: []
})

const searchQuery = ref('')
const roleFilter = ref('all')
const statusFilter = ref('all')

const formModalOpen = ref(false)
const passwordModalOpen = ref(false)
const selectedAdmin = ref<any | null>(null)
const povLoadingId = ref('')

const filteredAdmins = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return admins.value.filter((a) => {
    if (roleFilter.value !== 'all' && a.role !== roleFilter.value) return false
    if (statusFilter.value === 'active' && !a.active) return false
    if (statusFilter.value === 'inactive' && a.active) return false
    if (!q) return true
    return (
      String(a.name || '').toLowerCase().includes(q) ||
      String(a.email || '').toLowerCase().includes(q) ||
      String(a.title || '').toLowerCase().includes(q) ||
      String(a.mailboxAddress || '').toLowerCase().includes(q)
    )
  })
})

function roleLabel(role: string): string {
  return (DASH_ROLES as any)[role]?.label || role
}

function countAllowedModules(adm: any): number {
  const mods = adm?.permissions?.modules || {}
  return DASH_MODULES_CATALOG.filter((m) => mods[m.id]?.view).length
}

function eventTypeLabel(type: string): string {
  const map: Record<string, string> = {
    login: 'ورود',
    section_visit: 'بازدید بخش',
    admin_created: 'ایجاد ادمین',
    admin_updated: 'ویرایش دسترسی',
    admin_deleted: 'حذف ادمین',
    password_changed: 'تغییر رمز',
    impersonate_start: 'شروع POV',
    impersonate_stop: 'خروج POV'
  }
  return map[type] || type
}

function eventBadgeClass(type: string): string {
  if (type === 'login') return 'bg-emerald-50 text-emerald-700 border border-emerald-200'
  if (type === 'section_visit') return 'bg-sky-50 text-sky-700 border border-sky-200'
  if (type === 'impersonate_start' || type === 'impersonate_stop') {
    return 'bg-amber-50 text-amber-800 border border-amber-200'
  }
  if (type === 'admin_deleted') return 'bg-rose-50 text-rose-700 border border-rose-200'
  return 'bg-slate-100 text-slate-700 border border-slate-200'
}

async function loadAdmins() {
  const res = await $fetch<any>('/api/admin/admins')
  if (res?.ok) {
    admins.value = res.admins || []
    availableMailboxes.value = res.availableMailboxes || []
    Object.assign(summary, res.summary || {})
  }
}

async function loadActivity() {
  const res = await $fetch<any>(`/api/admin/admins/activity?days=${daysWindow.value}`)
  if (res?.ok) {
    activityData.totalLogins = res.totalLogins || 0
    activityData.totalVisits = res.totalVisits || 0
    activityData.weekdayTotals = res.weekdayTotals || []
    activityData.topSections = res.topSections || []
    activityData.perAdmin = res.perAdmin || []
    activityData.recentEvents = res.recentEvents || []
  }
}

async function loadAll() {
  loading.value = true
  try {
    await Promise.all([loadAdmins(), loadActivity()])
  } catch (err: any) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('toast', {
          detail: { type: 'error', text: err?.data?.message || 'خطا در دریافت اطلاعات ادمین‌ها' }
        })
      )
    }
  } finally {
    loading.value = false
  }
}

function openCreate() {
  selectedAdmin.value = null
  formModalOpen.value = true
}

function openEdit(adm: any) {
  selectedAdmin.value = adm
  formModalOpen.value = true
}

function openPassword(adm: any) {
  selectedAdmin.value = adm
  passwordModalOpen.value = true
}

async function startPov(adm: any) {
  povLoadingId.value = adm.id
  try {
    const res = await $fetch<{ ok: boolean; redirectTo?: string }>('/api/admin/impersonate/start', {
      method: 'POST',
      body: { adminId: adm.id }
    })
    if (res?.ok) {
      if (typeof window !== 'undefined') {
        window.location.href = res.redirectTo || '/dash'
      } else {
        await navigateTo(res.redirectTo || '/dash')
      }
    }
  } catch (err: any) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('toast', {
          detail: { type: 'error', text: err?.data?.message || 'امکان ورود به نمای POV وجود ندارد.' }
        })
      )
    }
  } finally {
    povLoadingId.value = ''
  }
}

async function deleteAdmin(adm: any) {
  if (typeof window !== 'undefined') {
    const ok = window.confirm(`آیا از حذف ادمین «${adm.name}» اطمینان دارید؟`)
    if (!ok) return
  }
  try {
    await $fetch(`/api/admin/admins/${adm.id}`, { method: 'DELETE' })
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('toast', {
          detail: { type: 'success', text: `ادمین «${adm.name}» حذف شد.` }
        })
      )
    }
    await loadAll()
  } catch (err: any) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('toast', {
          detail: { type: 'error', text: err?.data?.message || err?.statusMessage || 'خطا در حذف ادمین' }
        })
      )
    }
  }
}

onMounted(() => {
  loadAll()
})
</script>
