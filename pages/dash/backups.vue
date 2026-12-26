<!-- pages/dash/backups.vue -->
<template>
  <div class="space-y-6">
    <!-- Top Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-lg sm:text-xl font-bold text-slate-900 font-d4">
          مدیریت بکاپ‌ها، بازیابی، زمان‌بندی و رصد داده‌ها
        </h2>
        <p class="text-xs text-slate-500 mt-0.5">
          گرفتن نسخه‌ی پشتیبان کامل از دیتابیس، تنظیم بکاپ خودکار، بازیابی یک‌کلیکی و خواندن محتوای تمام بخش‌ها
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="refreshAll"
          :disabled="loading"
          class="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
        >
          <AdminIcon name="refresh" class="w-3.5 h-3.5" :class="{ 'animate-spin': loading }" />
          <span>بروزرسانی</span>
        </button>

        <button
          type="button"
          @click="downloadExport('leads-csv')"
          class="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition-colors cursor-pointer"
        >
          <AdminIcon name="download" class="w-3.5 h-3.5" />
          <span>خروجی اکسل استعلام‌ها (CSV)</span>
        </button>

        <button
          type="button"
          @click="downloadExport('json')"
          class="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-cyan-700 border border-cyan-200 text-xs font-semibold transition-colors cursor-pointer"
        >
          <AdminIcon name="download" class="w-3.5 h-3.5" />
          <span>خروجی خوانا (JSON)</span>
        </button>
      </div>
    </div>

    <!-- Feedback Banner -->
    <div
      v-if="banner.text"
      class="px-4 py-3 rounded-xl border text-xs flex items-center justify-between gap-3"
      :class="banner.type === 'error'
        ? 'bg-rose-50 border-rose-200 text-rose-700'
        : 'bg-emerald-50 border-emerald-200 text-emerald-700'"
    >
      <span>{{ banner.text }}</span>
      <button type="button" @click="banner.text = ''" class="text-slate-500 hover:text-slate-900 cursor-pointer">
        <AdminIcon name="x" class="w-3.5 h-3.5" />
      </button>
    </div>

    <!-- Live Monitoring Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="rounded-2xl bg-white border border-slate-200 p-4 space-y-1.5">
        <div class="flex items-center justify-between text-xs text-slate-500">
          <span>وضعیت سرور دیتابیس</span>
          <span
            class="px-2 py-0.5 rounded-md text-[10px] font-bold"
            :class="overview.health.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'"
          >
            {{ overview.health.ok ? 'متصل و سالم' : 'قطع' }}
          </span>
        </div>
        <div class="text-lg font-bold text-slate-900 font-d4">
          {{ toPersianDigits(overview.health.latency) }} میلی‌ثانیه
        </div>
        <div class="text-[11px] text-slate-500 font-mono truncate" dir="ltr">
          {{ overview.health.pbUrl || '—' }}
        </div>
      </div>

      <div class="rounded-2xl bg-white border border-slate-200 p-4 space-y-1.5">
        <div class="flex items-center justify-between text-xs text-slate-500">
          <span>فایل‌های بکاپ کامل (.zip)</span>
          <AdminIcon name="history" class="w-4 h-4 text-emerald-700" />
        </div>
        <div class="text-lg font-bold text-slate-900 font-d4">
          {{ toPersianDigits(overview.backups.length) }} نسخه
        </div>
        <div class="text-[11px] text-slate-500">
          حجم کل: {{ formatBytes(overview.totalBackupSize) }}
        </div>
      </div>

      <div class="rounded-2xl bg-white border border-slate-200 p-4 space-y-1.5">
        <div class="flex items-center justify-between text-xs text-slate-500">
          <span>برنامه‌ی بکاپ خودکار</span>
          <AdminIcon name="clock-bolt" class="w-4 h-4 text-amber-700" />
        </div>
        <div class="text-lg font-bold text-slate-900 font-d4">
          {{ overview.schedule.enabled ? 'فعال' : 'غیرفعال' }}
        </div>
        <div class="text-[11px] text-slate-500 truncate">
          {{ describeCron(overview.schedule.cron) }} (نگهداری تا {{ toPersianDigits(overview.schedule.cronMaxKeep) }} نسخه)
        </div>
      </div>

      <div class="rounded-2xl bg-white border border-slate-200 p-4 space-y-1.5">
        <div class="flex items-center justify-between text-xs text-slate-500">
          <span>رکوردهای زنده‌ی دیتابیس</span>
          <AdminIcon name="file" class="w-4 h-4 text-cyan-700" />
        </div>
        <div class="text-lg font-bold text-slate-900 font-d4">
          {{ toPersianDigits(totalRecords) }} رکورد
        </div>
        <div class="text-[11px] text-slate-500 truncate">
          {{ toPersianDigits(collectionCount('pages')) }} صفحه · {{ toPersianDigits(overview.leadsCount) }} استعلام · {{ toPersianDigits(collectionCount('products')) }} محصول
        </div>
      </div>
    </div>

    <!-- Main Grid: Schedule + Backups Table -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Schedule Settings (4 Cols) -->
      <div class="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 class="text-sm font-bold text-slate-900 font-d4 flex items-center gap-2">
            <AdminIcon name="clock-bolt" class="w-4 h-4 text-amber-700" />
            <span>تنظیم برنامه‌ی بکاپ خودکار</span>
          </h3>
        </div>

        <div class="space-y-3 text-xs">
          <label class="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <span class="font-bold text-slate-800">بکاپ خودکار زمان‌بندی‌شده</span>
            <input
              v-model="scheduleForm.enabled"
              type="checkbox"
              class="w-4 h-4 accent-emerald-500 cursor-pointer"
            />
          </label>

          <div v-if="scheduleForm.enabled" class="space-y-3">
            <div class="space-y-1.5">
              <label class="font-bold text-slate-700">بازه زمانی آماده:</label>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="preset in cronPresets"
                  :key="preset.cron"
                  type="button"
                  @click="scheduleForm.cron = preset.cron"
                  class="px-2.5 py-2 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer text-center"
                  :class="scheduleForm.cron === preset.cron
                    ? 'bg-najmgreen text-white border-emerald-300'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'"
                >
                  {{ preset.label }}
                </button>
              </div>
            </div>

            <div class="space-y-1">
              <label class="font-bold text-slate-700">الگوی کرون (Cron ۵ بخشی):</label>
              <input
                v-model="scheduleForm.cron"
                type="text"
                dir="ltr"
                placeholder="0 3 * * *"
                class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 font-mono"
              />
            </div>
          </div>

          <div class="space-y-1">
            <label class="font-bold text-slate-700">حداکثر تعداد نسخه‌ی نگهداری‌شده:</label>
            <input
              v-model.number="scheduleForm.cronMaxKeep"
              type="number"
              min="1"
              max="100"
              dir="ltr"
              class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 font-mono"
            />
            <p class="text-[11px] text-slate-500">
              نسخه‌های قدیمی‌تر پس از رسیدن به این سقف به‌صورت خودکار پاک می‌شوند.
            </p>
          </div>

          <button
            type="button"
            @click="saveSchedule"
            :disabled="savingSchedule"
            class="w-full py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <AdminIcon name="save" class="w-3.5 h-3.5" />
            <span>{{ savingSchedule ? 'در حال ذخیره...' : 'ذخیره برنامه‌ی بکاپ' }}</span>
          </button>
        </div>

        <!-- JSON Snapshot Restore Box -->
        <div class="pt-3 border-t border-slate-200 space-y-2.5">
          <div class="text-xs font-bold text-slate-800 font-d4">بازیابی از فایل خروجی JSON</div>
          <p class="text-[11px] text-slate-500 leading-relaxed">
            اگر قبلاً خروجی خوانای JSON گرفته باشید، می‌توانید متن صفحات، محصولات، مقالات و تنظیمات را از آن بازگردانی کنید.
          </p>
          <label class="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold border border-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
            <AdminIcon name="upload" class="w-3.5 h-3.5" />
            <span>{{ importingJson ? 'در حال بازیابی JSON...' : 'انتخاب و بازیابی فایل JSON' }}</span>
            <input type="file" accept=".json,application/json" class="hidden" @change="onJsonImport" :disabled="importingJson" />
          </label>
        </div>
      </div>

      <!-- Full Backups Manager (8 Cols) -->
      <div class="lg:col-span-8 rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <h3 class="text-sm font-bold text-slate-900 font-d4 flex items-center gap-2">
              <AdminIcon name="history" class="w-4 h-4 text-emerald-700" />
              <span>نسخه‌های بکاپ کامل دیتابیس (.zip)</span>
            </h3>
            <p class="text-[11px] text-slate-500 mt-0.5">
              شامل کل پایگاه‌داده، فرم‌ها، تنظیمات و فایل‌های آپلودشده روی سرور نجم
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <input
              v-model="newBackupName"
              type="text"
              dir="ltr"
              placeholder="نام دلخواه (اختیاری)"
              class="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 w-full sm:w-40"
            />
            <button
              type="button"
              @click="createBackup"
              :disabled="creatingBackup"
              class="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <AdminIcon name="plus" class="w-3.5 h-3.5" />
              <span>{{ creatingBackup ? 'در حال ساخت...' : 'ایجاد بکاپ فوری' }}</span>
            </button>

            <label class="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer">
              <AdminIcon name="upload" class="w-3.5 h-3.5" />
              <span>{{ uploadingZip ? 'در حال آپلود...' : 'آپلود .zip' }}</span>
              <input type="file" accept=".zip,application/zip" class="hidden" @change="onZipUpload" :disabled="uploadingZip" />
            </label>
          </div>
        </div>

        <div v-if="overview.backups.length === 0" class="p-8 text-center rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-500 space-y-2">
          <p>هنوز هیچ فایل بکاپ کاملی روی سرور ساخته نشده است.</p>
          <p class="text-[11px] text-slate-500">روی «ایجاد بکاپ فوری» کلیک کنید تا اولین نسخه‌ی کامل ذخیره شود.</p>
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full min-w-[560px] text-xs text-right">
            <thead>
              <tr class="text-slate-500 border-b border-slate-200">
                <th class="py-2.5 px-3 font-semibold">نام فایل بکاپ</th>
                <th class="py-2.5 px-3 font-semibold">حجم</th>
                <th class="py-2.5 px-3 font-semibold">تاریخ ایجاد (تهران)</th>
                <th class="py-2.5 px-3 font-semibold text-left">عملیات</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="b in overview.backups" :key="b.key" class="hover:bg-slate-50 transition-colors">
                <td class="py-3 px-3 font-mono text-slate-800" dir="ltr">{{ b.key }}</td>
                <td class="py-3 px-3 text-slate-700 whitespace-nowrap">{{ formatBytes(b.size) }}</td>
                <td class="py-3 px-3 text-slate-500 whitespace-nowrap">{{ formatTehranDate(b.modified) }}</td>
                <td class="py-3 px-3">
                  <div class="flex items-center justify-end gap-1.5">
                    <a
                      :href="`/api/admin/backups/download?key=${encodeURIComponent(b.key)}`"
                      class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center gap-1 transition-colors"
                      title="دانلود فایل کامل بکاپ"
                    >
                      <AdminIcon name="download" class="w-3.5 h-3.5" />
                      <span>دانلود</span>
                    </a>
                    <button
                      type="button"
                      @click="confirmRestoreKey = b.key"
                      class="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 flex items-center gap-1 transition-colors cursor-pointer"
                      title="بازیابی دیتابیس به این نسخه"
                    >
                      <AdminIcon name="revert" class="w-3.5 h-3.5" />
                      <span>بازیابی</span>
                    </button>
                    <button
                      type="button"
                      @click="deleteBackup(b.key)"
                      class="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors cursor-pointer"
                      title="حذف نسخه"
                    >
                      <AdminIcon name="trash" class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Readable Data & Backup Inspector -->
    <div class="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h3 class="text-sm font-bold text-slate-900 font-d4 flex items-center gap-2">
            <AdminIcon name="eye" class="w-4 h-4 text-cyan-700" />
            <span>رصد و خواندن محتوای دیتابیس</span>
          </h3>
          <p class="text-[11px] text-slate-500 mt-0.5">
            مشاهده‌ی خوانا و دقیق صفحات، استعلام‌های مشتریان، محصولات، مقالات و تنظیمات بدون نیاز به دسترسی فنی سرور
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div class="relative w-full sm:w-auto">
            <input
              v-model="inspectorSearch"
              type="text"
              placeholder="جست‌وجو در رکوردها..."
              class="h-9 pr-8 pl-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 w-full sm:w-52"
            />
            <AdminIcon name="search" class="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-2.5" />
          </div>
        </div>
      </div>

      <!-- Tabs -->
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="tab in inspectorTabs"
          :key="tab.id"
          type="button"
          @click="activeTab = tab.id; selectedRecord = null"
          class="px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
          :class="activeTab === tab.id
            ? 'bg-najmgreen text-white font-bold'
            : 'bg-slate-50 text-slate-500 hover:text-slate-900 border border-slate-200'"
        >
          <span>{{ tab.label }}</span>
          <span class="px-1.5 py-0.5 rounded-md bg-slate-900/10 text-[10px]">
            {{ toPersianDigits(tabCount(tab.id)) }}
          </span>
        </button>
      </div>

      <!-- Inspector Split Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <!-- Records List (5 Cols) -->
        <div class="lg:col-span-5 rounded-xl bg-slate-50 border border-slate-200 p-3 max-h-[460px] overflow-y-auto custom-scrollbar space-y-1.5">
          <div v-if="filteredRecords.length === 0" class="p-6 text-center text-xs text-slate-500">
            موردی برای نمایش وجود ندارد.
          </div>

          <button
            v-for="(item, idx) in filteredRecords"
            :key="item.id || idx"
            type="button"
            @click="inspectItem(item)"
            class="w-full text-right p-3 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-2"
            :class="selectedRecordKey === (item.id || item.slug || idx)
              ? 'bg-emerald-50 border-emerald-300 text-slate-900'
              : 'bg-white border-slate-200/80 hover:border-slate-300 text-slate-700'"
          >
            <div class="min-w-0 space-y-0.5">
              <div class="text-xs font-bold truncate font-d4">
                {{ itemPrimaryTitle(item) }}
              </div>
              <div class="text-[11px] text-slate-500 truncate">
                {{ itemSubtitle(item) }}
              </div>
            </div>
            <AdminIcon name="eye" class="w-3.5 h-3.5 text-slate-500 shrink-0" />
          </button>
        </div>

        <!-- Readable Detail Viewer (7 Cols) -->
        <div class="lg:col-span-7 rounded-xl bg-slate-50 border border-slate-200 p-4 max-h-[460px] overflow-y-auto custom-scrollbar">
          <div v-if="loadingRecord" class="p-8 text-center text-xs text-slate-500">
            در حال بارگذاری اطلاعات رکورد...
          </div>

          <div v-else-if="!selectedRecord" class="p-8 text-center text-xs text-slate-500">
            برای خواندن جزئیات کامل، یکی از موارد سمت راست را انتخاب کنید.
          </div>

          <div v-else class="space-y-3">
            <div class="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
              <div class="text-xs font-bold text-slate-900 font-d4 truncate">
                {{ itemPrimaryTitle(selectedRecord) }}
              </div>
              <button
                type="button"
                @click="copyJson(selectedRecord)"
                class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
              >
                <AdminIcon name="copy" class="w-3 h-3" />
                <span>کپی JSON</span>
              </button>
            </div>

            <!-- Human-Readable Key Summary -->
            <div v-if="readablePairs.length" class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div
                v-for="pair in readablePairs"
                :key="pair.label"
                class="p-2.5 rounded-lg bg-white border border-slate-200/80 space-y-0.5"
              >
                <div class="text-[10px] text-slate-500">{{ pair.label }}</div>
                <div class="text-slate-900 break-words leading-relaxed">{{ pair.value }}</div>
              </div>
            </div>

            <!-- Full Formatted JSON -->
            <div class="space-y-1">
              <div class="text-[11px] text-slate-500 font-semibold">ساختار کامل داده‌ها (JSON):</div>
              <pre
                dir="ltr"
                class="p-3 rounded-xl bg-white border border-slate-200/80 text-[11px] leading-relaxed text-emerald-700 font-mono overflow-x-auto max-h-72 custom-scrollbar"
              >{{ JSON.stringify(selectedRecord, null, 2) }}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Restore Confirmation Modal -->
    <div
      v-if="confirmRestoreKey"
      class="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div class="max-w-md w-full max-h-[90dvh] overflow-y-auto rounded-2xl bg-white border border-amber-200 p-5 space-y-4 shadow-xl">
        <div class="space-y-1.5">
          <h3 class="text-sm font-bold text-amber-700 font-d4">تأیید بازیابی کامل دیتابیس</h3>
          <p class="text-xs text-slate-700 leading-relaxed">
            با بازیابی نسخه‌ی <span class="font-mono text-slate-900" dir="ltr">{{ confirmRestoreKey }}</span>، وضعیت فعلی دیتابیس به زمان ثبت این بکاپ برگردانده می‌شود. پیش از بازیابی می‌توانید یک بکاپ فوری از وضعیت فعلی بگیرید.
          </p>
        </div>

        <div class="flex items-center justify-end gap-2">
          <button
            type="button"
            @click="confirmRestoreKey = ''"
            :disabled="restoring"
            class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="button"
            @click="executeRestore"
            :disabled="restoring"
            class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {{ restoring ? 'در حال بازیابی...' : 'تأیید و بازیابی' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import { useDashboardState, useDashboardHydrated } from '~/composables/useDashboardCache'

definePageMeta({
  layout: 'dash'
})

const backupsHydrated = useDashboardHydrated('dash-backups')
const loading = ref(false)
const creatingBackup = ref(false)
const savingSchedule = ref(false)
const uploadingZip = ref(false)
const importingJson = ref(false)
const restoring = ref(false)
const loadingRecord = ref(false)

const newBackupName = ref('')
const confirmRestoreKey = ref('')
const inspectorSearch = useDashboardState<string>('dash-backups-search', () => '')
const activeTab = useDashboardState<'pages' | 'leads' | 'products' | 'blog' | 'settings'>('dash-backups-tab', () => 'pages')
const selectedRecord = ref<any>(null)
const selectedRecordKey = ref<string | number>('')

const banner = reactive<{ type: 'success' | 'error'; text: string }>({ type: 'success', text: '' })

const overview = reactive<{
  health: { ok: boolean; latency: number; pbUrl: string }
  schedule: { cron: string; cronMaxKeep: number; enabled: boolean }
  backups: Array<{ key: string; size: number; modified: string }>
  totalBackupSize: number
  collections: Array<{ name: string; count: number }>
  leadsCount: number
}>({
  health: { ok: false, latency: 0, pbUrl: '' },
  schedule: { cron: '', cronMaxKeep: 3, enabled: false },
  backups: [],
  totalBackupSize: 0,
  collections: [],
  leadsCount: 0
})

const scheduleForm = reactive({
  enabled: false,
  cron: '0 3 * * *',
  cronMaxKeep: 7
})

const inspectorData = reactive<{
  pages: any[]
  leads: any[]
  products: any[]
  blog: any[]
  settings: any[]
}>({
  pages: [],
  leads: [],
  products: [],
  blog: [],
  settings: []
})

const cronPresets = [
  { label: 'هر ۶ ساعت', cron: '0 */6 * * *' },
  { label: 'هر ۱۲ ساعت', cron: '0 */12 * * *' },
  { label: 'روزانه ۳ بامداد', cron: '0 3 * * *' },
  { label: 'هفتگی جمعه‌ها', cron: '0 3 * * 5' }
]

const inspectorTabs = [
  { id: 'pages', label: 'صفحات و محتوا' },
  { id: 'leads', label: 'فرم‌های استعلام' },
  { id: 'products', label: 'محصولات' },
  { id: 'blog', label: 'مقالات' },
  { id: 'settings', label: 'تنظیمات' }
] as const

const totalRecords = computed(() =>
  overview.collections.reduce((sum, c) => sum + (c.count || 0), 0)
)

function collectionCount(name: string): number {
  return overview.collections.find((c) => c.name === name)?.count || 0
}

function tabCount(tabId: string): number {
  return (inspectorData as any)[tabId]?.length || 0
}

const filteredRecords = computed(() => {
  const list: any[] = (inspectorData as any)[activeTab.value] || []
  const q = inspectorSearch.value.trim().toLowerCase()
  if (!q) return list
  return list.filter((item) => JSON.stringify(item).toLowerCase().includes(q))
})

const readablePairs = computed(() => {
  const rec = selectedRecord.value
  if (!rec || typeof rec !== 'object') return []
  const pairs: Array<{ label: string; value: string }> = []
  const map: Array<[string, string]> = [
    ['slug', 'مسیر / شناسه'],
    ['title', 'عنوان'],
    ['name', 'نام'],
    ['company', 'شرکت / مجموعه'],
    ['phone', 'تلفن تماس'],
    ['phone_number', 'شماره تماس'],
    ['email', 'ایمیل'],
    ['contact_email', 'ایمیل تماس'],
    ['category', 'دسته‌بندی'],
    ['quantity', 'تیراژ'],
    ['status', 'وضعیت'],
    ['createdAtTehran', 'زمان ثبت'],
    ['updated', 'آخرین ویرایش']
  ]
  for (const [k, label] of map) {
    if (rec[k] !== undefined && rec[k] !== null && rec[k] !== '') {
      pairs.push({ label, value: String(rec[k]) })
    }
  }
  return pairs
})

function notify(type: 'success' | 'error', text: string) {
  banner.type = type
  banner.text = text
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type, text } }))
  }
}

function toPersianDigits(val: string | number): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
  return String(val).replace(/\d/g, (d) => digits[Number(d)] || d)
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '۰ بایت'
  if (bytes < 1024) return `${toPersianDigits(bytes)} بایت`
  if (bytes < 1024 * 1024) return `${toPersianDigits((bytes / 1024).toFixed(1))} کیلوبایت`
  return `${toPersianDigits((bytes / (1024 * 1024)).toFixed(2))} مگابایت`
}

function formatTehranDate(iso: string): string {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

function describeCron(cron: string): string {
  if (!cron) return 'برنامه‌ی خودکار خاموش است'
  const match = cronPresets.find((p) => p.cron === cron)
  return match ? match.label : `کرون: ${cron}`
}

function itemPrimaryTitle(item: any): string {
  return item?.title || item?.name || item?.site_title || item?.slug || item?.id || 'رکورد'
}

function itemSubtitle(item: any): string {
  if (activeTab.value === 'leads') {
    return [item?.phone, item?.category, item?.createdAtTehran || item?.createdAt].filter(Boolean).join(' · ')
  }
  if (activeTab.value === 'pages') {
    const langs = Array.isArray(item?.locales) && item.locales.length ? item.locales.join('/').toUpperCase() : '—'
    return `/${item.slug} · زبان‌ها: ${langs} · ${formatBytes(item.sizeBytes || 0)}`
  }
  return item?.slug || item?.contact_email || item?.updated || ''
}

async function fetchOverview() {
  const data = await $fetch<any>('/api/admin/backups')
  overview.health = data.health
  overview.schedule = data.schedule
  overview.backups = data.backups || []
  overview.totalBackupSize = data.totalBackupSize || 0
  overview.collections = data.collections || []
  overview.leadsCount = data.leadsCount || 0

  scheduleForm.enabled = Boolean(data.schedule?.enabled)
  scheduleForm.cron = data.schedule?.cron || '0 3 * * *'
  scheduleForm.cronMaxKeep = data.schedule?.cronMaxKeep || 7
}

async function fetchInspector() {
  const data = await $fetch<any>('/api/admin/backups/inspect?mode=summary')
  inspectorData.pages = data.pages || []
  inspectorData.leads = data.leads || []
  inspectorData.products = data.products || []
  inspectorData.blog = data.blog || []
  inspectorData.settings = data.settings || []
}

async function refreshAll() {
  if (!backupsHydrated.value) loading.value = true
  try {
    await Promise.all([fetchOverview(), fetchInspector()])
    backupsHydrated.value = true
  } catch (err: any) {
    notify('error', err?.data?.statusMessage || err?.message || 'خطا در دریافت اطلاعات بکاپ')
  } finally {
    loading.value = false
  }
}

async function createBackup() {
  creatingBackup.value = true
  try {
    await $fetch('/api/admin/backups', {
      method: 'POST',
      body: { name: newBackupName.value.trim() || undefined }
    })
    newBackupName.value = ''
    await fetchOverview()
    notify('success', 'بکاپ کامل جدید با موفقیت ساخته شد.')
  } catch (err: any) {
    notify('error', err?.data?.statusMessage || 'ساخت بکاپ ناموفق بود.')
  } finally {
    creatingBackup.value = false
  }
}

async function deleteBackup(key: string) {
  try {
    await $fetch(`/api/admin/backups?key=${encodeURIComponent(key)}`, { method: 'DELETE' })
    await fetchOverview()
    notify('success', `نسخه‌ی ${key} حذف شد.`)
  } catch (err: any) {
    notify('error', err?.data?.statusMessage || 'حذف بکاپ ناموفق بود.')
  }
}

async function executeRestore() {
  if (!confirmRestoreKey.value) return
  restoring.value = true
  try {
    await $fetch('/api/admin/backups/restore', {
      method: 'POST',
      body: { key: confirmRestoreKey.value }
    })
    const restoredKey = confirmRestoreKey.value
    confirmRestoreKey.value = ''
    notify('success', `بازیابی از نسخه‌ی ${restoredKey} ارسال شد؛ سرور تا چند لحظه مجدداً بارگذاری می‌شود.`)
    setTimeout(() => { refreshAll() }, 2500)
  } catch (err: any) {
    notify('error', err?.data?.statusMessage || 'بازیابی بکاپ ناموفق بود.')
  } finally {
    restoring.value = false
  }
}

async function saveSchedule() {
  savingSchedule.value = true
  try {
    const payload = {
      cron: scheduleForm.enabled ? scheduleForm.cron.trim() : '',
      cronMaxKeep: Number(scheduleForm.cronMaxKeep) || 7
    }
    await $fetch('/api/admin/backups/schedule', {
      method: 'PATCH',
      body: payload
    })
    await fetchOverview()
    notify('success', 'تنظیمات زمان‌بندی بکاپ خودکار ذخیره شد.')
  } catch (err: any) {
    notify('error', err?.data?.statusMessage || 'ذخیره‌ی برنامه‌ی بکاپ ناموفق بود.')
  } finally {
    savingSchedule.value = false
  }
}

async function onZipUpload(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  uploadingZip.value = true
  try {
    const form = new FormData()
    form.append('file', file)
    await $fetch('/api/admin/backups/upload', { method: 'POST', body: form })
    await fetchOverview()
    notify('success', `فایل ${file.name} آپلود شد و آماده‌ی بازیابی است.`)
  } catch (err: any) {
    notify('error', err?.data?.statusMessage || 'آپلود فایل بکاپ ناموفق بود.')
  } finally {
    uploadingZip.value = false
    input.value = ''
  }
}

async function onJsonImport(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  importingJson.value = true
  try {
    const raw = await file.text()
    const parsed = JSON.parse(raw)
    const res = await $fetch<any>('/api/admin/backups/import-json', {
      method: 'POST',
      body: parsed
    })
    await refreshAll()
    notify('success', `بازیابی از فایل JSON انجام شد: ${JSON.stringify(res.summary)}`)
  } catch (err: any) {
    notify('error', err?.data?.statusMessage || err?.message || 'بازیابی فایل JSON ناموفق بود.')
  } finally {
    importingJson.value = false
    input.value = ''
  }
}

function downloadExport(format: 'json' | 'leads-csv') {
  window.location.href = `/api/admin/backups/inspect?mode=export&format=${format}`
}

async function inspectItem(item: any) {
  selectedRecordKey.value = item.id || item.slug || ''
  if (activeTab.value === 'leads' || activeTab.value === 'settings') {
    selectedRecord.value = item
    return
  }

  loadingRecord.value = true
  try {
    const res = await $fetch<any>(
      `/api/admin/backups/inspect?mode=record&collection=${activeTab.value}&id=${encodeURIComponent(item.id)}`
    )
    selectedRecord.value = res.record
  } catch (err: any) {
    selectedRecord.value = item
    notify('error', err?.data?.statusMessage || 'خطا در خواندن جزئیات رکورد')
  } finally {
    loadingRecord.value = false
  }
}

async function copyJson(obj: any) {
  try {
    await navigator.clipboard.writeText(JSON.stringify(obj, null, 2))
    notify('success', 'متن JSON در کلیپ‌بورد کپی شد.')
  } catch {
    notify('error', 'امکان کپی خودکار وجود نداشت.')
  }
}

onMounted(() => {
  refreshAll()
})
</script>
