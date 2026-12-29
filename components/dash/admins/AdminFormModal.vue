<!-- components/dash/admins/AdminFormModal.vue -->
<template>
  <Teleport to="body">
    <div
      v-if="modelValue"
      dir="rtl"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-5 font-d4"
      @click.self="close"
    >
      <div class="bg-white w-full max-w-4xl max-h-[92dvh] rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <!-- Modal Header -->
        <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 bg-slate-50/70">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-emerald-100 text-najmgreen flex items-center justify-center">
              <AdminIcon :name="isEdit ? 'edit' : 'plus'" class="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 class="text-sm sm:text-base font-bold text-slate-900">
                {{ isEdit ? `ویرایش ادمین: ${admin?.name}` : 'ایجاد ادمین و کاربر جدید' }}
              </h3>
              <p class="text-xs text-slate-500">
                تعیین مشخصات، ایمیل سازمانی و دسترسی‌های گرانولار به بخش‌های داشبورد
              </p>
            </div>
          </div>

          <button
            type="button"
            @click="close"
            class="w-8 h-8 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition"
            aria-label="بستن"
          >
            <AdminIcon name="x" class="w-4 h-4" />
          </button>
        </div>

        <!-- Modal Body -->
        <form @submit.prevent="submit" class="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-6">
          <div v-if="errorMsg" class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
            {{ errorMsg }}
          </div>

          <!-- Section 1: Identity & Role -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div class="space-y-1.5">
              <label class="block text-xs font-bold text-slate-700">نام و نام خانوادگی *</label>
              <input
                v-model="form.name"
                type="text"
                required
                placeholder="مثلاً: سارا محمدی"
                class="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-base sm:text-sm text-slate-900 focus:outline-none focus:border-najmgreen"
              />
            </div>

            <div class="space-y-1.5">
              <label class="block text-xs font-bold text-slate-700">ایمیل ورود *</label>
              <input
                v-model="form.email"
                type="email"
                dir="ltr"
                required
                placeholder="user@chapenajm.com"
                class="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-base sm:text-sm text-slate-900 focus:outline-none focus:border-najmgreen text-left"
              />
            </div>

            <div class="space-y-1.5">
              <label class="block text-xs font-bold text-slate-700">سمت / عنوان شغلی</label>
              <input
                v-model="form.title"
                type="text"
                placeholder="مثلاً: کارشناس فروش و استعلام"
                class="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-base sm:text-sm text-slate-900 focus:outline-none focus:border-najmgreen"
              />
            </div>

            <div class="space-y-1.5">
              <label class="block text-xs font-bold text-slate-700">شماره تماس</label>
              <input
                v-model="form.phone"
                type="text"
                dir="ltr"
                placeholder="0912..."
                class="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-base sm:text-sm text-slate-900 focus:outline-none focus:border-najmgreen text-left"
              />
            </div>

            <div class="space-y-1.5">
              <label class="block text-xs font-bold text-slate-700">نقش پایه</label>
              <DashSelect
                v-model="form.role"
                :options="roleSelectOptions"
                @change="onRoleChange"
              />
            </div>

            <div class="space-y-1.5">
              <label class="block text-xs font-bold text-slate-700">عنوان نمایشی نقش (قابل ویرایش)</label>
              <input
                v-model="form.roleLabel"
                type="text"
                :placeholder="defaultRoleLabel"
                class="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-base sm:text-sm text-slate-900 focus:outline-none focus:border-najmgreen"
              />
            </div>

            <div v-if="!isEdit" class="space-y-1.5">
              <label class="block text-xs font-bold text-slate-700">گذرواژه ورود * (حداقل ۸ کاراکتر)</label>
              <div class="flex items-center gap-1.5">
                <input
                  v-model="form.password"
                  type="text"
                  dir="ltr"
                  required
                  minlength="8"
                  placeholder="••••••••"
                  class="flex-1 min-w-0 h-10 px-3 rounded-xl border border-slate-200 bg-white text-base sm:text-sm text-slate-900 focus:outline-none focus:border-najmgreen text-left font-mono"
                />
                <button
                  type="button"
                  @click="generatePassword"
                  class="h-10 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 cursor-pointer shrink-0"
                  title="ساخت رمز تصادفی امن"
                >
                  <AdminIcon name="key" class="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <!-- Status & Super Admin Toggles -->
          <div class="flex flex-wrap items-center gap-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <label class="inline-flex items-center gap-2 cursor-pointer select-none">
              <input v-model="form.active" type="checkbox" class="w-4 h-4 accent-emerald-600 rounded" />
              <span class="text-xs font-bold text-slate-800">حساب کاربری فعال باشد</span>
            </label>

            <label class="inline-flex items-center gap-2 cursor-pointer select-none">
              <input v-model="form.isSuperAdmin" @change="onSuperAdminChange" type="checkbox" class="w-4 h-4 accent-amber-600 rounded" />
              <span class="text-xs font-bold text-slate-800">سطح سوپر ادمین (مدیریت ادمین‌ها و حالت POV)</span>
            </label>

            <label class="inline-flex items-center gap-2 cursor-pointer select-none">
              <input v-model="form.permissions.visualEdit" type="checkbox" class="w-4 h-4 accent-emerald-600 rounded" />
              <span class="text-xs font-bold text-slate-800">دسترسی ویرایش بصری سایت (?edit=true)</span>
            </label>

            <label class="inline-flex items-center gap-2 cursor-pointer select-none">
              <input v-model="form.showOnContact" type="checkbox" class="w-4 h-4 accent-emerald-600 rounded" />
              <span class="text-xs font-bold text-slate-800">نمایش در فهرست تماس عمومی سایت (/contact)</span>
            </label>
          </div>

          <!-- Section 2: Corporate Email (@chapenajm.com) -->
          <div class="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2">
                <AdminIcon name="mail" class="w-4 h-4 text-najmgreen" />
                <h4 class="text-xs sm:text-sm font-bold text-slate-900">ایمیل سازمانی (@chapenajm.com)</h4>
              </div>
              <label class="inline-flex items-center gap-2 cursor-pointer select-none">
                <input v-model="form.createMailbox" type="checkbox" class="w-4 h-4 accent-emerald-600 rounded" />
                <span class="text-xs font-semibold text-emerald-800">
                  {{ isEdit ? 'افزودن / همگام‌سازی در صندوق‌های ایمیل پنل' : 'ساخت و ثبت خودکار صندوق ایمیل سازمانی' }}
                </span>
              </label>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="space-y-1">
                <label class="block text-[11px] font-bold text-slate-600">نشانی صندوق ایمیل</label>
                <div v-if="!isEdit && form.createMailbox" class="flex items-center" dir="ltr">
                  <input
                    v-model="form.mailboxLocalPart"
                    type="text"
                    placeholder="name"
                    class="flex-1 min-w-0 h-9 px-3 rounded-l-xl border border-slate-200 bg-white text-base sm:text-xs text-slate-900 focus:outline-none focus:border-najmgreen font-mono"
                  />
                  <span class="h-9 px-2.5 flex items-center bg-slate-100 border border-l-0 border-slate-200 rounded-r-xl text-xs text-slate-600 font-mono shrink-0">
                    @chapenajm.com
                  </span>
                </div>
                <div v-else class="flex items-center gap-2">
                  <input
                    v-model="form.mailboxAddress"
                    type="email"
                    dir="ltr"
                    list="existing-mailboxes"
                    placeholder="user@chapenajm.com"
                    class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-base sm:text-xs text-slate-900 focus:outline-none focus:border-najmgreen text-left font-mono"
                  />
                  <datalist id="existing-mailboxes">
                    <option v-for="mb in availableMailboxes" :key="mb" :value="mb" />
                  </datalist>
                </div>
              </div>

              <div v-if="!isEdit && form.createMailbox" class="space-y-1">
                <label class="block text-[11px] font-bold text-slate-600">امضای ایمیل (اختیاری)</label>
                <input
                  v-model="form.mailboxSignature"
                  type="text"
                  placeholder="چاپ و بسته‌بندی نجم"
                  class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-base sm:text-xs text-slate-900 focus:outline-none focus:border-najmgreen"
                />
              </div>
            </div>

            <div class="pt-2 border-t border-slate-100 space-y-3">
              <div class="space-y-1 sm:max-w-sm">
                <label class="block text-[11px] font-bold text-slate-600">شناسه تلگرام (Chat ID برای اتصال ربات)</label>
                <input
                  v-model="form.telegramChatId"
                  type="text"
                  dir="ltr"
                  inputmode="numeric"
                  placeholder="123456789"
                  class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-base sm:text-xs text-slate-900 focus:outline-none focus:border-najmgreen text-left font-mono"
                />
                <p class="text-[10px] text-slate-400">
                  برای دریافت شناسه، دستور <span dir="ltr" class="font-mono text-slate-600">/id</span> را در ربات تلگرام چاپ نجم ارسال کنید.
                </p>
              </div>

              <div class="space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <label class="block text-[11px] font-bold text-slate-700">دسترسی به صندوق‌های ایمیل اضافه (پیش‌فرض: فقط ایمیل شخصی خودش)</label>
                  <span v-if="form.isSuperAdmin" class="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                    سوپر ادمین همیشه به info@ و sales@ دسترسی دارد
                  </span>
                </div>
                <div class="flex flex-wrap gap-2">
                  <label
                    v-for="mb in selectableMailboxes"
                    :key="mb"
                    class="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono cursor-pointer select-none transition"
                    :class="isMailboxChecked(mb) ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
                    dir="ltr"
                  >
                    <input
                      type="checkbox"
                      :checked="isMailboxChecked(mb)"
                      :disabled="form.isSuperAdmin && CORE_SHARED_MAILBOXES.includes(mb)"
                      @change="toggleAllowedMailbox(mb)"
                      class="w-3.5 h-3.5 accent-emerald-600 rounded"
                    />
                    <span>{{ mb }}</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <!-- Section 3: Granular Permissions Matrix -->
          <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 class="text-sm font-bold text-slate-900">ماتریس دسترسی‌های گرانولار (بخش به بخش)</h4>
                <p class="text-xs text-slate-500">
                  مشخص کنید این ادمین دقیقاً کدام صفحات داشبورد و کدام عملیات را ببیند یا انجام دهد.
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  @click="applyRolePreset"
                  class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 cursor-pointer transition"
                >
                  پیش‌فرض نقش انتخابی
                </button>
                <button
                  type="button"
                  @click="toggleAllView(true)"
                  class="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200 cursor-pointer transition"
                >
                  انتخاب همه
                </button>
                <button
                  type="button"
                  @click="toggleAllView(false)"
                  class="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 cursor-pointer transition"
                >
                  حذف همه
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div
                v-for="mod in DASH_MODULES_CATALOG"
                :key="mod.id"
                class="p-3 rounded-2xl border transition"
                :class="form.permissions.modules[mod.id]?.view
                  ? 'border-emerald-200 bg-emerald-50/30'
                  : 'border-slate-200 bg-slate-50/50 opacity-80'"
              >
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0">
                    <div class="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 text-slate-700">
                      <AdminIcon :name="mod.icon" class="w-3.5 h-3.5" />
                    </div>
                    <div class="min-w-0">
                      <div class="text-xs font-bold text-slate-900 truncate">{{ mod.label }}</div>
                      <div class="text-[10px] text-slate-500 truncate">{{ mod.description }}</div>
                    </div>
                  </div>
                </div>

                <div class="mt-2.5 flex flex-wrap gap-1.5">
                  <label
                    v-for="act in mod.actions"
                    :key="act.key"
                    class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer select-none transition"
                    :class="form.permissions.modules[mod.id]?.[act.key]
                      ? 'bg-white border-emerald-300 text-emerald-800 shadow-2xs'
                      : 'bg-white/60 border-slate-200 text-slate-500'"
                  >
                    <input
                      type="checkbox"
                      :checked="Boolean(form.permissions.modules[mod.id]?.[act.key])"
                      @change="toggleAction(mod.id, act.key, ($event.target as HTMLInputElement).checked)"
                      class="w-3.5 h-3.5 accent-emerald-600 rounded"
                    />
                    <span>{{ act.label }}</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <!-- Notes -->
          <div class="space-y-1.5">
            <label class="block text-xs font-bold text-slate-700">یادداشت مدیریتی (داخلی)</label>
            <textarea
              v-model="form.notes"
              rows="2"
              placeholder="توضیحات درباره محدوده مسئولیت این کاربر..."
              class="w-full p-3 rounded-xl border border-slate-200 bg-white text-base sm:text-xs text-slate-900 focus:outline-none focus:border-najmgreen"
            ></textarea>
          </div>
        </form>

        <!-- Modal Footer -->
        <div class="px-5 py-3.5 border-t border-slate-200 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            @click="close"
            class="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition"
          >
            انصراف
          </button>
          <button
            type="button"
            :disabled="saving"
            @click="submit"
            class="px-5 py-2 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer transition disabled:opacity-60 flex items-center gap-2"
          >
            <AdminIcon :name="saving ? 'loader-2' : 'save'" class="w-4 h-4" :class="{ 'animate-spin': saving }" />
            <span>{{ saving ? 'در حال ذخیره...' : isEdit ? 'ذخیره تغییرات' : 'ایجاد ادمین' }}</span>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import { DASH_ROLES, type DashRoleId } from '~/utils/dashRoles'
import DashSelect from '~/components/dash/DashSelect.vue'
import {
  DASH_MODULES_CATALOG,
  buildDefaultPermissionsForRole,
  normalizePermissions,
  type DashActionKey,
  type DashModuleId,
  type DashPermissionsMap
} from '~/utils/adminPermissions'

const props = defineProps<{
  modelValue: boolean
  admin?: any | null
  availableMailboxes?: string[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'saved'): void
}>()

const isEdit = computed(() => Boolean(props.admin?.id))
const rolesList = computed(() => Object.values(DASH_ROLES))
const roleSelectOptions = computed(() => rolesList.value.map((r) => ({ value: r.id, label: r.label })))
const defaultRoleLabel = computed(() => (DASH_ROLES as any)[form.role]?.label || '')
const saving = ref(false)
const errorMsg = ref('')

const CORE_SHARED_MAILBOXES = ['info@chapenajm.com', 'sales@chapenajm.com']
const CORE_SYSTEM_MAILBOXES = ['noreply@chapenajm.com', 'postmaster@chapenajm.com']
const selectableMailboxes = computed(() => {
  const personal = (form.mailboxAddress || '').trim().toLowerCase()
  const all = new Set<string>([...CORE_SHARED_MAILBOXES, ...CORE_SYSTEM_MAILBOXES])
  for (const m of props.availableMailboxes || []) {
    const clean = String(m || '').trim().toLowerCase()
    if (clean) all.add(clean)
  }
  if (personal) all.delete(personal)
  return Array.from(all)
})

function isMailboxChecked(mb: string) {
  if (form.isSuperAdmin && CORE_SHARED_MAILBOXES.includes(mb)) return true
  return form.allowedMailboxes.includes(mb)
}

function toggleAllowedMailbox(mb: string) {
  if (form.isSuperAdmin && CORE_SHARED_MAILBOXES.includes(mb)) return
  const idx = form.allowedMailboxes.indexOf(mb)
  if (idx >= 0) form.allowedMailboxes.splice(idx, 1)
  else form.allowedMailboxes.push(mb)
  form.sharedMailAccess = CORE_SHARED_MAILBOXES.every((s) => form.allowedMailboxes.includes(s))
}

const form = reactive<{
  name: string
  email: string
  title: string
  phone: string
  role: DashRoleId
  roleLabel: string
  password: string
  active: boolean
  showOnContact: boolean
  isSuperAdmin: boolean
  createMailbox: boolean
  mailboxLocalPart: string
  mailboxAddress: string
  mailboxSignature: string
  telegramChatId: string
  sharedMailAccess: boolean
  allowedMailboxes: string[]
  notes: string
  permissions: DashPermissionsMap
}>({
  name: '',
  email: '',
  title: '',
  phone: '',
  role: 'sales',
  roleLabel: '',
  password: '',
  active: true,
  showOnContact: true,
  isSuperAdmin: false,
  createMailbox: false,
  mailboxLocalPart: '',
  mailboxAddress: '',
  mailboxSignature: '',
  telegramChatId: '',
  sharedMailAccess: false,
  allowedMailboxes: [],
  notes: '',
  permissions: buildDefaultPermissionsForRole('sales')
})

watch(
  () => [props.modelValue, props.admin],
  ([open]) => {
    if (!open) return
    errorMsg.value = ''
    if (props.admin) {
      form.name = props.admin.name || ''
      form.email = props.admin.email || ''
      form.title = props.admin.title || ''
      form.phone = props.admin.phone || ''
      form.role = (props.admin.role || 'sales') as DashRoleId
      form.roleLabel = props.admin.roleLabel || ''
      form.password = ''
      form.active = props.admin.active !== false
      form.showOnContact = typeof props.admin.showOnContact === 'boolean'
        ? props.admin.showOnContact
        : !['shooreshi', 'h.safari'].includes(props.admin.id)
      form.isSuperAdmin = Boolean(props.admin.isSuperAdmin)
      form.createMailbox = false
      form.mailboxAddress = props.admin.mailboxAddress || ''
      form.mailboxLocalPart = (props.admin.mailboxAddress || props.admin.email || '').split('@')[0] || ''
      form.mailboxSignature = ''
      form.telegramChatId = props.admin.telegramChatId || ''
      const explicitList = Array.isArray(props.admin.allowedMailboxes)
        ? props.admin.allowedMailboxes.map((m: any) => String(m || '').trim().toLowerCase()).filter(Boolean)
        : null
      if (explicitList) {
        form.allowedMailboxes = Array.from(new Set(explicitList))
      } else if (props.admin.isSuperAdmin || props.admin.role === 'owner') {
        form.allowedMailboxes = [...CORE_SHARED_MAILBOXES, ...CORE_SYSTEM_MAILBOXES]
      } else if (props.admin.sharedMailAccess === true) {
        form.allowedMailboxes = [...CORE_SHARED_MAILBOXES]
      } else {
        form.allowedMailboxes = []
      }
      form.sharedMailAccess = CORE_SHARED_MAILBOXES.every((s) => form.allowedMailboxes.includes(s))
      form.notes = props.admin.notes || ''
      form.permissions = normalizePermissions(props.admin.permissions, form.role)
    } else {
      form.name = ''
      form.email = ''
      form.title = ''
      form.phone = ''
      form.role = 'sales'
      form.roleLabel = ''
      form.password = ''
      form.active = true
      form.showOnContact = true
      form.isSuperAdmin = false
      form.createMailbox = true
      form.mailboxLocalPart = ''
      form.mailboxAddress = ''
      form.mailboxSignature = ''
      form.telegramChatId = ''
      form.sharedMailAccess = false
      form.allowedMailboxes = []
      form.notes = ''
      form.permissions = buildDefaultPermissionsForRole('sales')
    }
  },
  { immediate: true }
)

watch(
  () => form.email,
  (val) => {
    if (!isEdit.value && form.createMailbox && val.includes('@') && !form.mailboxLocalPart) {
      form.mailboxLocalPart = val.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '').toLowerCase()
    }
  }
)

function close() {
  emit('update:modelValue', false)
}

function generatePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%'
  let out = ''
  for (let i = 0; i < 12; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  form.password = out
}

function onRoleChange() {
  if (!isEdit.value) {
    form.permissions = buildDefaultPermissionsForRole(form.role)
    if (form.role === 'owner') {
      form.isSuperAdmin = true
      form.permissions.visualEdit = true
      toggleAllView(true)
    }
  }
}

function onSuperAdminChange() {
  if (form.isSuperAdmin) {
    form.permissions.visualEdit = true
    toggleAllView(true)
  }
}

function applyRolePreset() {
  form.permissions = buildDefaultPermissionsForRole(form.role)
}

function toggleAllView(val: boolean) {
  for (const mod of DASH_MODULES_CATALOG) {
    const cur = { ...(form.permissions.modules[mod.id] || { view: false }) }
    cur.view = val
    for (const act of mod.actions) {
      cur[act.key] = val
    }
    form.permissions.modules[mod.id] = cur
  }
}

function toggleAction(moduleId: DashModuleId, action: DashActionKey, checked: boolean) {
  const modDef = DASH_MODULES_CATALOG.find((m) => m.id === moduleId)
  const cur = { ...(form.permissions.modules[moduleId] || { view: false }) }
  cur[action] = checked
  if (action === 'view' && !checked && modDef) {
    for (const a of modDef.actions) {
      if (a.key !== 'view') cur[a.key] = false
    }
  } else if (action !== 'view' && checked) {
    cur.view = true
  }
  form.permissions.modules[moduleId] = cur
}

async function submit() {
  errorMsg.value = ''
  saving.value = true
  try {
    if (isEdit.value && props.admin?.id) {
      await $fetch(`/api/admin/admins/${props.admin.id}`, {
        method: 'PATCH',
        body: {
          name: form.name,
          email: form.email,
          title: form.title,
          phone: form.phone,
          role: form.role,
          roleLabel: form.roleLabel.trim(),
          active: form.active,
          showOnContact: form.showOnContact,
          isSuperAdmin: form.isSuperAdmin,
          mailboxAddress: form.mailboxAddress,
          createMailbox: form.createMailbox,
          telegramChatId: form.telegramChatId.trim(),
          sharedMailAccess: CORE_SHARED_MAILBOXES.every((s) => form.allowedMailboxes.includes(s)),
          allowedMailboxes: form.allowedMailboxes,
          notes: form.notes,
          permissions: form.permissions
        }
      })
    } else {
      await $fetch('/api/admin/admins', {
        method: 'POST',
        body: {
          name: form.name,
          email: form.email,
          password: form.password,
          title: form.title,
          phone: form.phone,
          role: form.role,
          roleLabel: form.roleLabel.trim(),
          active: form.active,
          showOnContact: form.showOnContact,
          isSuperAdmin: form.isSuperAdmin,
          createMailbox: form.createMailbox,
          mailboxLocalPart: form.mailboxLocalPart,
          mailboxAddress: form.mailboxAddress,
          mailboxSignature: form.mailboxSignature,
          telegramChatId: form.telegramChatId.trim(),
          sharedMailAccess: CORE_SHARED_MAILBOXES.every((s) => form.allowedMailboxes.includes(s)),
          allowedMailboxes: form.allowedMailboxes,
          notes: form.notes,
          permissions: form.permissions
        }
      })
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('toast', {
          detail: {
            type: 'success',
            text: isEdit.value ? 'تغییرات ادمین با موفقیت ذخیره شد.' : 'ادمین جدید با موفقیت ایجاد شد.'
          }
        })
      )
    }
    emit('saved')
    close()
  } catch (err: any) {
    errorMsg.value = err?.data?.message || err?.statusMessage || err?.message || 'خطا در ذخیره اطلاعات'
  } finally {
    saving.value = false
  }
}
</script>
