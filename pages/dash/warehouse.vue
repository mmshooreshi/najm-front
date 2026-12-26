<!-- pages/dash/warehouse.vue -->
<template>
  <div class="space-y-4 font-d4 text-slate-900">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-lg sm:text-xl font-bold text-slate-900">انبار و کنترل موجودی</h2>
        <p class="text-xs text-slate-500 mt-0.5">مدیریت موجودی کاغذ، مقوا، ملزومات چاپ و ثبت دقیق ورود و خروج (کاردکس)</p>
      </div>

      <div class="flex items-center gap-2 self-start">
        <button
          type="button"
          :disabled="loading"
          @click="loadWarehouse"
          class="h-9 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
        >
          <AdminIcon name="refresh" class="w-3.5 h-3.5" :class="{ 'animate-spin': loading }" />
          <span>بروزرسانی</span>
        </button>

        <button
          type="button"
          @click="openCreateItem"
          class="h-9 px-4 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
        >
          <AdminIcon name="plus" class="w-3.5 h-3.5" />
          <span>ثبت کالا</span>
        </button>
      </div>
    </div>

    <!-- Compact Metrics -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
      <div class="bg-white rounded-2xl border border-slate-200 px-3.5 sm:px-4 py-3">
        <div class="text-[11px] text-slate-500 font-semibold">تعداد اقلام</div>
        <div class="text-xl font-bold text-slate-900 mt-0.5">{{ fa(items.length) }}</div>
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 px-4 py-3">
        <div class="text-[11px] text-slate-500 font-semibold">نیازمند شارژ</div>
        <div class="text-xl font-bold mt-0.5" :class="lowStockCount > 0 ? 'text-rose-700' : 'text-slate-900'">
          {{ fa(lowStockCount) }}
        </div>
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 px-4 py-3">
        <div class="text-[11px] text-slate-500 font-semibold">تعداد گردش کاردکس</div>
        <div class="text-xl font-bold text-slate-900 mt-0.5">{{ fa(movements.length) }}</div>
      </div>
    </div>

    <!-- Tabs & Filters -->
    <div class="p-3 rounded-2xl bg-white border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
      <div class="inline-flex max-w-full overflow-x-auto no-scrollbar p-1 rounded-xl bg-slate-100/80 gap-1 self-start">
        <button
          type="button"
          @click="activeTab = 'inventory'"
          class="px-3.5 py-1.5 rounded-lg font-bold transition cursor-pointer"
          :class="activeTab === 'inventory' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-900'"
        >
          موجودی انبار ({{ fa(items.length) }})
        </button>
        <button
          type="button"
          @click="activeTab = 'ledger'"
          class="px-3.5 py-1.5 rounded-lg font-bold transition cursor-pointer"
          :class="activeTab === 'ledger' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-900'"
        >
          کاردکس ورود و خروج ({{ fa(movements.length) }})
        </button>
      </div>

      <div v-if="activeTab === 'inventory'" class="flex flex-wrap items-center gap-2">
        <div class="relative flex-1 min-w-[200px]">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="جستجوی کد، نام کالا یا ابعاد..."
            class="w-full h-9 pr-8 pl-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs focus:bg-white focus:border-najmgreen focus:outline-none"
          />
          <AdminIcon name="search" class="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
        </div>

        <div class="w-full sm:w-48 shrink-0">
          <DashSelect
            v-model="categoryFilter"
            size="sm"
            :options="[{ value: 'all', label: 'همه دسته‌ها' }, ...categories]"
          />
        </div>

        <label class="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer select-none">
          <input v-model="onlyLowStock" type="checkbox" class="accent-rose-600" />
          <span>فقط کمبود</span>
        </label>
      </div>
    </div>

    <!-- Inventory Table -->
    <div v-if="activeTab === 'inventory'" class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div v-if="loading && !items.length" class="p-12 text-center text-xs text-slate-500">
        در حال دریافت اطلاعات انبار...
      </div>

      <div v-else-if="!filteredItems.length" class="p-12 text-center text-xs text-slate-500 space-y-2">
        <div>هنوز کالایی ثبت نشده یا با فیلتر فعلی موردی یافت نشد.</div>
        <button
          v-if="!items.length"
          type="button"
          @click="openCreateItem"
          class="px-4 py-2 rounded-xl bg-najmgreen text-white text-xs font-bold cursor-pointer"
        >
          ثبت اولین کالا
        </button>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[720px] text-xs text-right">
          <thead class="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
            <tr>
              <th class="py-3 px-4">کد</th>
              <th class="py-3 px-4">نام کالا</th>
              <th class="py-3 px-4">دسته</th>
              <th class="py-3 px-4">گرماژ / ابعاد</th>
              <th class="py-3 px-4">محل نگهداری</th>
              <th class="py-3 px-4">موجودی</th>
              <th class="py-3 px-4 text-left">عملیات</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="item in filteredItems" :key="item.id" class="hover:bg-slate-50/70 transition">
              <td class="py-3 px-4 font-mono text-slate-500 whitespace-nowrap" dir="ltr">{{ item.sku }}</td>
              <td class="py-3 px-4">
                <div class="font-bold text-slate-900">{{ item.name }}</div>
                <div v-if="item.notes" class="text-[11px] text-slate-500 mt-0.5 truncate max-w-[240px]">{{ item.notes }}</div>
              </td>
              <td class="py-3 px-4 whitespace-nowrap text-slate-600">{{ categoryLabel(item.category) }}</td>
              <td class="py-3 px-4 text-slate-600 whitespace-nowrap">{{ item.spec || '—' }}</td>
              <td class="py-3 px-4 text-slate-600 whitespace-nowrap">{{ item.location || '—' }}</td>
              <td class="py-3 px-4 whitespace-nowrap">
                <span
                  class="font-bold font-mono"
                  :class="isLow(item) ? 'text-rose-700' : 'text-slate-900'"
                >
                  {{ fa(item.quantity) }}
                </span>
                <span class="text-slate-500 mr-1">{{ item.unit }}</span>
                <span
                  v-if="isLow(item)"
                  class="mr-2 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold"
                >
                  کمبود
                </span>
              </td>
              <td class="py-3 px-4 whitespace-nowrap">
                <div class="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    @click="openMoveModal(item, 'in')"
                    class="h-7 px-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold cursor-pointer transition"
                  >
                    ورود
                  </button>
                  <button
                    type="button"
                    @click="openMoveModal(item, 'out')"
                    class="h-7 px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold cursor-pointer transition"
                  >
                    خروج
                  </button>
                  <button
                    type="button"
                    @click="openEditItem(item)"
                    class="h-7 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[11px] font-bold cursor-pointer transition"
                    title="ویرایش مشخصات"
                  >
                    <AdminIcon name="edit" class="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    @click="deleteItem(item)"
                    class="h-7 px-2 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 hover:border-rose-200 cursor-pointer transition"
                    title="حذف کالا"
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

    <!-- Ledger Table -->
    <div v-else class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div v-if="!movements.length" class="p-12 text-center text-xs text-slate-500">
        هنوز هیچ ورود یا خروجی ثبت نشده است.
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[720px] text-xs text-right">
          <thead class="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
            <tr>
              <th class="py-3 px-4">زمان</th>
              <th class="py-3 px-4">کالا</th>
              <th class="py-3 px-4">نوع گردش</th>
              <th class="py-3 px-4">تغییر</th>
              <th class="py-3 px-4">مانده</th>
              <th class="py-3 px-4">شماره سفارش / توضیح</th>
              <th class="py-3 px-4">ثبت‌کننده</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="mv in movements" :key="mv.id" class="hover:bg-slate-50/70">
              <td class="py-3 px-4 text-slate-500 whitespace-nowrap">{{ mv.timeLabel }}</td>
              <td class="py-3 px-4 font-bold text-slate-900">{{ mv.itemName }}</td>
              <td class="py-3 px-4 whitespace-nowrap">
                <span
                  class="px-2 py-0.5 rounded text-[10px] font-bold border"
                  :class="mv.type === 'in'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : mv.type === 'out'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200'"
                >
                  {{ mv.type === 'in' ? 'ورود' : mv.type === 'out' ? 'خروج' : 'اصلاح موجودی' }}
                </span>
              </td>
              <td class="py-3 px-4 font-mono font-bold whitespace-nowrap" dir="ltr" :class="mv.delta >= 0 ? 'text-emerald-700' : 'text-rose-700'">
                {{ mv.delta >= 0 ? `+${mv.delta}` : mv.delta }}
              </td>
              <td class="py-3 px-4 font-mono text-slate-800">{{ fa(mv.afterQty) }}</td>
              <td class="py-3 px-4 text-slate-600">
                <span v-if="mv.orderRef" class="font-bold text-slate-800 ml-1">{{ mv.orderRef }}:</span>
                <span>{{ mv.note || '—' }}</span>
              </td>
              <td class="py-3 px-4 text-slate-600 whitespace-nowrap">{{ mv.actorName }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Create / Edit Item Modal -->
    <div v-if="itemModalOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs" @click.self="itemModalOpen = false">
      <div class="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xl text-xs">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 class="text-sm font-bold text-slate-900">{{ editingItemId ? 'ویرایش مشخصات کالا' : 'ثبت کالای جدید در انبار' }}</h3>
          <button type="button" @click="itemModalOpen = false" class="text-slate-400 hover:text-slate-800 cursor-pointer">
            <AdminIcon name="x" class="w-4 h-4" />
          </button>
        </div>

        <form @submit.prevent="submitItem" class="space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="font-bold text-slate-700">نام کالا *</label>
              <input v-model="itemForm.name" required type="text" placeholder="مثال: مقوای ایندربرد" class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-najmgreen focus:outline-none" />
            </div>
            <div class="space-y-1">
              <label class="font-bold text-slate-700">کد کالا (SKU)</label>
              <input v-model="itemForm.sku" type="text" dir="ltr" placeholder="خودکار" class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-najmgreen focus:outline-none font-mono" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="font-bold text-slate-700">دسته‌بندی</label>
              <DashSelect v-model="itemForm.category" size="sm" :options="categories" />
            </div>
            <div class="space-y-1">
              <label class="font-bold text-slate-700">گرماژ / ابعاد</label>
              <input v-model="itemForm.spec" type="text" placeholder="مثال: ۳۰۰ گرم — ۷۰×۱۰۰" class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-najmgreen focus:outline-none" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div v-if="!editingItemId" class="space-y-1">
              <label class="font-bold text-slate-700">موجودی اولیه</label>
              <input v-model.number="itemForm.quantity" type="number" min="0" class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-najmgreen focus:outline-none font-mono" />
            </div>
            <div class="space-y-1">
              <label class="font-bold text-slate-700">واحد</label>
              <input v-model="itemForm.unit" type="text" placeholder="برگ / پالت / کیلو" class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-najmgreen focus:outline-none" />
            </div>
            <div class="space-y-1">
              <label class="font-bold text-slate-700">حد هشدار کمبود</label>
              <input v-model.number="itemForm.minStock" type="number" min="0" class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-najmgreen focus:outline-none font-mono" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="font-bold text-slate-700">محل نگهداری / قفسه</label>
              <input v-model="itemForm.location" type="text" placeholder="مثال: سالن انبار ۱ — پالت B" class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-najmgreen focus:outline-none" />
            </div>
            <div class="space-y-1">
              <label class="font-bold text-slate-700">توضیحات</label>
              <input v-model="itemForm.notes" type="text" placeholder="اختیاری" class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-najmgreen focus:outline-none" />
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" @click="itemModalOpen = false" class="h-9 px-4 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer">انصراف</button>
            <button type="submit" :disabled="saving" class="h-9 px-5 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white font-bold cursor-pointer disabled:opacity-50">
              {{ saving ? 'در حال ذخیره...' : 'ذخیره' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Stock Movement Modal -->
    <div v-if="moveModalOpen && activeMoveItem" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs" @click.self="moveModalOpen = false">
      <div class="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xl text-xs">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 class="text-sm font-bold text-slate-900">
              {{ moveForm.type === 'in' ? 'ثبت ورود کالا' : moveForm.type === 'out' ? 'ثبت خروج کالا' : 'اصلاح دستی موجودی' }}
            </h3>
            <p class="text-[11px] text-slate-500 mt-0.5">{{ activeMoveItem.name }} (موجودی فعلی: {{ fa(activeMoveItem.quantity) }} {{ activeMoveItem.unit }})</p>
          </div>
          <button type="button" @click="moveModalOpen = false" class="text-slate-400 hover:text-slate-800 cursor-pointer">
            <AdminIcon name="x" class="w-4 h-4" />
          </button>
        </div>

        <form @submit.prevent="submitMove" class="space-y-3">
          <div class="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100">
            <button type="button" @click="moveForm.type = 'in'" class="py-1.5 rounded-lg font-bold cursor-pointer" :class="moveForm.type === 'in' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-500'">ورود</button>
            <button type="button" @click="moveForm.type = 'out'" class="py-1.5 rounded-lg font-bold cursor-pointer" :class="moveForm.type === 'out' ? 'bg-white text-amber-800 shadow-2xs' : 'text-slate-500'">خروج</button>
            <button type="button" @click="moveForm.type = 'adjust'" class="py-1.5 rounded-lg font-bold cursor-pointer" :class="moveForm.type === 'adjust' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'">اصلاح موجودی</button>
          </div>

          <div class="space-y-1">
            <label class="font-bold text-slate-700">{{ moveForm.type === 'adjust' ? 'موجودی نهایی جدید' : `تعداد (${activeMoveItem.unit})` }}</label>
            <input v-model.number="moveForm.amount" required type="number" min="0" class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-najmgreen focus:outline-none font-mono" />
          </div>

          <div class="space-y-1">
            <label class="font-bold text-slate-700">شماره سفارش / ارجاع (اختیاری)</label>
            <input v-model="moveForm.orderRef" type="text" placeholder="مثال: سفارش ۱۴۰۵-۳۲" class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-najmgreen focus:outline-none" />
          </div>

          <div class="space-y-1">
            <label class="font-bold text-slate-700">توضیح (اختیاری)</label>
            <input v-model="moveForm.note" type="text" placeholder="تحویل به سالن چاپ / رسید خرید..." class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-najmgreen focus:outline-none" />
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" @click="moveModalOpen = false" class="h-9 px-4 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer">انصراف</button>
            <button type="submit" :disabled="saving" class="h-9 px-5 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white font-bold cursor-pointer disabled:opacity-50">
              ثبت گردش
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import DashSelect from '~/components/dash/DashSelect.vue'
import { toPersianDigits } from '~/utils/adminPermissions'

definePageMeta({ layout: 'dash' })

const fa = (v: string | number) => toPersianDigits(v)

const categories = [
  { value: 'board', label: 'مقوا (ایندربرد، پشت طوسی...)' },
  { value: 'paper', label: 'کاغذ (گلاسه، تحریر، کرافت...)' },
  { value: 'consumable', label: 'ملزومات (مرکب، زینک، سلفون، چسب)' },
  { value: 'diecut', label: 'قالب تیغ و کلیشه' },
  { value: 'finished', label: 'محصولات آماده تحویل' }
]

function categoryLabel(val: string) {
  return categories.find((c) => c.value === val)?.label.split(' ')[0] || val
}

const loading = ref(false)
const saving = ref(false)
const activeTab = ref<'inventory' | 'ledger'>('inventory')
const items = ref<any[]>([])
const movements = ref<any[]>([])

const searchQuery = ref('')
const categoryFilter = ref('all')
const onlyLowStock = ref(false)

const isLow = (item: any) => item.minStock > 0 && item.quantity <= item.minStock
const lowStockCount = computed(() => items.value.filter(isLow).length)

const filteredItems = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return items.value.filter((item) => {
    if (categoryFilter.value !== 'all' && item.category !== categoryFilter.value) return false
    if (onlyLowStock.value && !isLow(item)) return false
    if (!q) return true
    return (
      String(item.name || '').toLowerCase().includes(q) ||
      String(item.sku || '').toLowerCase().includes(q) ||
      String(item.spec || '').toLowerCase().includes(q) ||
      String(item.location || '').toLowerCase().includes(q)
    )
  })
})

const itemModalOpen = ref(false)
const editingItemId = ref('')
const itemForm = reactive({
  sku: '',
  name: '',
  category: 'board',
  spec: '',
  unit: 'برگ',
  quantity: 0,
  minStock: 0,
  location: '',
  notes: ''
})

const moveModalOpen = ref(false)
const activeMoveItem = ref<any>(null)
const moveForm = reactive<{ type: 'in' | 'out' | 'adjust'; amount: number; orderRef: string; note: string }>({
  type: 'in',
  amount: 0,
  orderRef: '',
  note: ''
})

async function loadWarehouse() {
  loading.value = true
  try {
    const res = await $fetch<any>('/api/admin/warehouse')
    if (res?.ok) {
      items.value = res.items || []
      movements.value = res.movements || []
    }
  } finally {
    loading.value = false
  }
}

function openCreateItem() {
  editingItemId.value = ''
  Object.assign(itemForm, { sku: '', name: '', category: 'board', spec: '', unit: 'برگ', quantity: 0, minStock: 0, location: '', notes: '' })
  itemModalOpen.value = true
}

function openEditItem(item: any) {
  editingItemId.value = item.id
  Object.assign(itemForm, {
    sku: item.sku || '',
    name: item.name || '',
    category: item.category || 'board',
    spec: item.spec || '',
    unit: item.unit || 'برگ',
    quantity: item.quantity || 0,
    minStock: item.minStock || 0,
    location: item.location || '',
    notes: item.notes || ''
  })
  itemModalOpen.value = true
}

async function submitItem() {
  saving.value = true
  try {
    if (editingItemId.value) {
      await $fetch(`/api/admin/warehouse/${editingItemId.value}`, { method: 'PATCH', body: itemForm })
    } else {
      await $fetch('/api/admin/warehouse', { method: 'POST', body: itemForm })
    }
    itemModalOpen.value = false
    await loadWarehouse()
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: err?.data?.statusMessage || 'خطا در ذخیره کالا' } }))
  } finally {
    saving.value = false
  }
}

async function deleteItem(item: any) {
  if (typeof window !== 'undefined' && !window.confirm(`آیا از حذف «${item.name}» اطمینان دارید؟`)) return
  await $fetch(`/api/admin/warehouse/${item.id}`, { method: 'DELETE' })
  await loadWarehouse()
}

function openMoveModal(item: any, type: 'in' | 'out') {
  activeMoveItem.value = item
  Object.assign(moveForm, { type, amount: 0, orderRef: '', note: '' })
  moveModalOpen.value = true
}

async function submitMove() {
  if (!activeMoveItem.value) return
  saving.value = true
  try {
    await $fetch('/api/admin/warehouse/move', {
      method: 'POST',
      body: { itemId: activeMoveItem.value.id, ...moveForm }
    })
    moveModalOpen.value = false
    await loadWarehouse()
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: err?.data?.statusMessage || 'خطا در ثبت گردش' } }))
  } finally {
    saving.value = false
  }
}

onMounted(loadWarehouse)
</script>
