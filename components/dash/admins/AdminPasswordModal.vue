<!-- components/dash/admins/AdminPasswordModal.vue -->
<template>
  <Teleport to="body">
    <div
      v-if="modelValue && admin"
      dir="rtl"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 font-d4"
      @click.self="close"
    >
      <div class="bg-white w-full max-w-md max-h-[90dvh] flex flex-col rounded-3xl border border-slate-200 shadow-2xl overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/70 shrink-0">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AdminIcon name="key" class="w-4 h-4" />
            </div>
            <div class="min-w-0">
              <h3 class="text-sm font-bold text-slate-900">تغییر گذرواژه ادمین</h3>
              <p class="text-[11px] text-slate-500 truncate">{{ admin.name }} ({{ admin.email }})</p>
            </div>
          </div>
          <button
            type="button"
            @click="close"
            class="w-8 h-8 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
          >
            <AdminIcon name="x" class="w-4 h-4" />
          </button>
        </div>

        <form @submit.prevent="submit" class="p-5 space-y-4 overflow-y-auto">
          <div v-if="errorMsg" class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
            {{ errorMsg }}
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-bold text-slate-700">گذرواژه جدید (حداقل ۸ کاراکتر)</label>
            <div class="flex items-center gap-1.5">
              <input
                v-model="password"
                type="text"
                dir="ltr"
                required
                minlength="8"
                placeholder="حداقل ۸ کاراکتر..."
                class="flex-1 min-w-0 h-10 px-3 rounded-xl border border-slate-200 bg-white text-base sm:text-sm text-slate-900 focus:outline-none focus:border-najmgreen text-left font-mono"
              />
              <button
                type="button"
                @click="generatePassword"
                class="h-10 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 cursor-pointer shrink-0"
                title="تولید رمز تصادفی"
              >
                تصادفی
              </button>
              <button
                type="button"
                :disabled="!password"
                @click="copyPassword"
                class="h-10 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer disabled:opacity-40"
                title="کپی"
              >
                <AdminIcon name="copy" class="w-4 h-4" />
              </button>
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              @click="close"
              class="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              :disabled="saving || password.length < 8"
              class="px-5 py-2 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60 flex items-center gap-2"
            >
              <AdminIcon :name="saving ? 'loader-2' : 'check'" class="w-4 h-4" :class="{ 'animate-spin': saving }" />
              <span>{{ saving ? 'در حال ثبت...' : 'تغییر گذرواژه' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'

const props = defineProps<{
  modelValue: boolean
  admin: any | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'saved'): void
}>()

const password = ref('')
const saving = ref(false)
const errorMsg = ref('')

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      password.value = ''
      errorMsg.value = ''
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
  password.value = out
}

function copyPassword() {
  if (!password.value || typeof navigator === 'undefined') return
  navigator.clipboard?.writeText(password.value).catch(() => {})
}

async function submit() {
  if (!props.admin?.id || password.value.length < 8) return
  saving.value = true
  errorMsg.value = ''
  try {
    const res = await $fetch<{ ok: boolean; message?: string }>(`/api/admin/admins/${props.admin.id}/password`, {
      method: 'POST',
      body: { password: password.value }
    })
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('toast', {
          detail: { type: 'success', text: res?.message || 'گذرواژه با موفقیت تغییر کرد.' }
        })
      )
    }
    emit('saved')
    close()
  } catch (err: any) {
    errorMsg.value = err?.data?.message || err?.statusMessage || err?.message || 'خطا در تغییر گذرواژه'
  } finally {
    saving.value = false
  }
}
</script>
