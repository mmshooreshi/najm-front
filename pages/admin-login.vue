<!-- pages/admin-login.vue -->
<template>
  <div
    dir="rtl"
    style="min-height: 100vh; min-height: 100dvh;"
    class="min-h-screen w-full bg-gradient-to-br from-[#F4F8F6] via-[#F9FBFA] to-[#ECF4F0] flex flex-col items-center justify-center p-4 sm:p-6 font-d4 relative overflow-hidden"
  >
    <!-- Subtle ambient accents -->
    <div class="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-emerald-200/25 blur-3xl"></div>
    <div class="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-teal-200/25 blur-3xl"></div>

    <!-- Top Back Link -->
    <div class="w-full max-w-[420px] mb-4 flex items-center justify-between relative z-10">
      <NuxtLink
        to="/"
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-najmgreen transition px-2.5 py-1.5 rounded-xl hover:bg-white/70"
      >
        <AdminIcon name="chevron-right" class="w-3.5 h-3.5" />
        <span>بازگشت به سایت</span>
      </NuxtLink>
      <span class="text-[11px] font-semibold text-slate-400">chapenajm.com</span>
    </div>

    <!-- Login Card -->
    <div class="w-full max-w-[420px] bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/80 shadow-xl shadow-slate-900/5 p-6 sm:p-8 relative z-10">
      <!-- Brand Header -->
      <div class="flex flex-col items-center text-center mb-6">
        <div class="w-14 h-14 rounded-2xl bg-najmgreen flex items-center justify-center shadow-md shadow-emerald-900/15 mb-3.5 p-2.5">
          <NajmEmblem class="w-full h-full" />
        </div>
        <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
          ورود به پنل مدیریت
        </h1>
        <p class="text-xs text-slate-500 mt-1.5">
          مجتمع چاپ و بسته‌بندی صنعتی نجم
        </p>
      </div>

      <form @submit.prevent="onSubmit" class="space-y-4">
        <!-- Email -->
        <div class="space-y-1.5">
          <label for="admin-email" class="block text-xs font-bold text-slate-700">
            ایمیل سازمانی
          </label>
          <div class="relative flex items-center">
            <span class="absolute right-3.5 text-slate-400 pointer-events-none">
              <AdminIcon name="mail" class="w-4 h-4" />
            </span>
            <input
              id="admin-email"
              v-model="email"
              type="email"
              dir="ltr"
              autocomplete="username email"
              required
              autofocus
              placeholder="name@chapenajm.com"
              class="w-full h-11 pr-10 pl-9 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 text-left focus:outline-none focus:border-najmgreen focus:ring-3 focus:ring-emerald-500/15 transition"
            />
            <button
              v-if="email"
              type="button"
              @click="email = ''"
              tabindex="-1"
              aria-label="پاک کردن ایمیل"
              class="absolute left-3 w-5 h-5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200/70 flex items-center justify-center cursor-pointer transition"
            >
              <AdminIcon name="x" class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <!-- Password -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <label for="admin-password" class="block text-xs font-bold text-slate-700">
              گذرواژه
            </label>
            <span v-if="capsLockOn" class="text-[11px] font-semibold text-amber-600">
              کلید Caps Lock روشن است
            </span>
          </div>
          <div class="relative flex items-center">
            <span class="absolute right-3.5 text-slate-400 pointer-events-none">
              <AdminIcon name="lock" class="w-4 h-4" />
            </span>
            <input
              id="admin-password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              dir="ltr"
              autocomplete="current-password"
              required
              placeholder="••••••••••••"
              @keyup="checkCapsLock"
              @keydown="checkCapsLock"
              class="w-full h-11 pr-10 pl-10 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 text-left focus:outline-none focus:border-najmgreen focus:ring-3 focus:ring-emerald-500/15 transition font-mono"
            />
            <button
              type="button"
              @click="showPassword = !showPassword"
              :aria-label="showPassword ? 'مخفی کردن گذرواژه' : 'نمایش گذرواژه'"
              class="absolute left-3 w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer transition"
            >
              <AdminIcon :name="showPassword ? 'eye-off' : 'eye'" class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Remember Me & Session Info -->
        <div class="flex items-center justify-between pt-0.5">
          <label class="inline-flex items-center gap-2 cursor-pointer select-none group">
            <input
              v-model="rememberMe"
              type="checkbox"
              class="w-4 h-4 rounded border-slate-300 text-najmgreen accent-emerald-700 cursor-pointer"
            />
            <span class="text-xs font-semibold text-slate-600 group-hover:text-slate-900 transition">
              مرا به خاطر بسپار (۳۰ روز)
            </span>
          </label>

          <span class="text-[11px] text-slate-400 flex items-center gap-1">
            <AdminIcon name="shield" class="w-3.5 h-3.5 text-emerald-600" />
            <span>اتصال امن</span>
          </span>
        </div>

        <!-- Error Alert -->
        <div
          v-if="errorMsg"
          role="alert"
          class="flex items-center gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 border border-rose-200"
        >
          <AdminIcon name="alert-circle" class="w-4 h-4 shrink-0 text-rose-600" />
          <span>{{ errorMsg }}</span>
        </div>

        <!-- Submit Button -->
        <button
          type="submit"
          :disabled="isLoading"
          class="w-full h-11 rounded-xl bg-najmgreen hover:bg-emerald-800 active:scale-[0.99] text-white text-sm font-bold shadow-md shadow-emerald-900/15 cursor-pointer transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          <AdminIcon v-if="isLoading" name="loader-2" class="w-4 h-4 animate-spin" />
          <span>{{ isLoading ? 'در حال بررسی و ورود...' : 'ورود به پیشخوان' }}</span>
        </button>
      </form>

      <!-- Footer Helper -->
      <div class="mt-6 pt-4 border-t border-slate-100 text-center text-[11px] text-slate-400">
        در صورت فراموشی رمز عبور با مدیریت کل یا ادمین سیستم هماهنگ کنید.
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import NajmEmblem from '~/assets/icons/najm-emblem.svg'

definePageMeta({
  layout: false
})

useHead({
  title: 'ورود به پنل مدیریت • چاپ نجم',
  htmlAttrs: {
    lang: 'fa',
    dir: 'rtl'
  }
})

const route = useRoute()

const REMEMBER_EMAIL_KEY = 'najm_admin_remember_email'
const email = ref('')
const password = ref('')
const rememberMe = ref(true)
const showPassword = ref(false)
const capsLockOn = ref(false)
const errorMsg = ref<string | null>(null)
const isLoading = ref(false)

onMounted(() => {
  try {
    const saved = localStorage.getItem(REMEMBER_EMAIL_KEY)
    if (saved) {
      email.value = saved
      rememberMe.value = true
    }
  } catch {}
})

function checkCapsLock(e: KeyboardEvent) {
  if (typeof e.getModifierState === 'function') {
    capsLockOn.value = e.getModifierState('CapsLock')
  }
}

async function onSubmit() {
  errorMsg.value = null
  if (!email.value.trim() || !password.value.trim()) {
    errorMsg.value = 'لطفاً ایمیل و گذرواژه را وارد کنید.'
    return
  }

  isLoading.value = true
  try {
    try {
      if (rememberMe.value) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, email.value.trim())
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY)
      }
    } catch {}

    await $fetch('/api/admin/login', {
      method: 'POST',
      credentials: 'include',
      body: {
        email: email.value.trim(),
        password: password.value,
        rememberMe: rememberMe.value
      }
    })

    const redirectTo = (route.query.redirect as string) || '/dash'
    window.location.href = redirectTo
  } catch (err: any) {
    const status = err?.statusCode || err?.response?.status
    const msg = err?.data?.message || err?.statusMessage || err?.message || ''
    if (status === 504 || status === 502 || status === 503 || msg.includes('504') || msg.includes('timeout')) {
      errorMsg.value = 'پاسخی از سرور دریافت نشد (Timeout). لطفاً چند لحظه دیگر دوباره تلاش کنید.'
    } else if (msg === 'Failed to authenticate.' || status === 401 || msg.includes('401')) {
      errorMsg.value = 'ایمیل یا گذرواژه اشتباه است.'
    } else {
      errorMsg.value = 'خطا در برقراری ارتباط با سرور. لطفاً دوباره تلاش کنید.'
    }
  } finally {
    isLoading.value = false
  }
}
</script>


