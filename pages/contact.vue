<!-- pages/contact.vue -->
<template>
  <div :dir="isRTL ? 'rtl' : 'ltr'" class="min-h-[100svh] pt-6 md:pt-12 pb-16 md:pb-20 px-4 md:px-6 lg:px-8 max-w-7xl mx-auto space-y-10 md:space-y-12">
    <!-- Hero Header -->
    <div class="text-center max-w-3xl mx-auto space-y-3 md:space-y-4">
      <span
        class="inline-block px-3.5 py-1 md:px-4 md:py-1.5 rounded-full text-xs text-d4 font-bold bg-najmgreen/10 text-najmgreen border border-najmgreen/20 break-words"
        v-editable="'badge'"
      >
        {{ uiContent.badge }}
      </span>
      <h1
        class="text-2xl md:text-4xl lg:text-5xl font-extrabold text-gray-900 tracking-tight text-d4 leading-[1.45] md:leading-snug break-words"
        v-editable="'title'"
      >
        {{ uiContent.title }}
      </h1>
      <p
        class="text-xs md:text-sm lg:text-base text-gray-600 leading-relaxed max-w-2xl mx-auto break-words"
        v-editable="'description'"
      >
        {{ uiContent.description }}
      </p>
    </div>

    <!-- Contact Info Cards Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
      <!-- Card 1: Phone -->
      <div
        class="bg-white rounded-3xl p-5 md:p-6 shadow-xs border border-najmborder/40 flex flex-col justify-between hover:shadow-md transition-all duration-300"
        :class="isRTL ? 'text-right' : 'text-left'"
      >
        <div>
          <div class="w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-najmgrey text-najmgreen flex items-center justify-center mb-3 md:mb-4">
            <Icon name="mdi:phone-in-talk-outline" class="w-5 h-5 md:w-6 md:h-6" />
          </div>
          <div class="min-w-0 flex-1">
            <h2 class="text-sm md:text-base font-bold text-gray-900 mb-1 text-d4 leading-snug" v-editable="'phoneLabel'">
              {{ uiContent.phoneLabel || 'تماس تلفنی مستقیم' }}
            </h2>
            <p class="text-xs text-gray-500 mb-3 md:mb-4 leading-relaxed" v-editable="'phoneSub'">{{ uiContent.phoneSub || 'پاسخگویی در ساعات کاری' }}</p>
          </div>
        </div>
        <div class="space-y-2 border-t border-gray-100 pt-3 md:pt-4">
          <div class="divide-y divide-gray-100/80" v-editable="'phone'">
            <a
              v-for="(item, pIdx) in parsedPhoneList"
              :key="pIdx"
              :href="cleanPhoneUrl(item.raw)"
              class="block py-1 first:pt-0 last:pb-0 text-sm font-semibold text-gray-800 hover:text-najmgreen transition-colors whitespace-nowrap"
              :dir="isRTL ? 'rtl' : 'ltr'"
            >
              <bdi dir="ltr" class="font-mono tabular-nums">{{ item.number }}</bdi>
              <span v-if="item.suffix" class="mr-1.5 text-xs font-medium text-gray-600 font-d4">{{ item.suffix }}</span>
            </a>
          </div>
        </div>
      </div>

      <!-- Card 2: Email -->
      <div
        class="bg-white rounded-3xl p-5 md:p-6 shadow-xs border border-najmborder/40 flex flex-col justify-between hover:shadow-md transition-all duration-300"
        :class="isRTL ? 'text-right' : 'text-left'"
      >
        <div>
          <div class="w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-najmgrey text-najmgreen flex items-center justify-center mb-3 md:mb-4">
            <Icon name="mdi:email-fast-outline" class="w-5 h-5 md:w-6 md:h-6" />
          </div>
          <div class="min-w-0 flex-1">
            <h2 class="text-sm md:text-base font-bold text-gray-900 mb-1 text-d4 leading-snug" v-editable="'emailLabel'">
              {{ uiContent.emailLabel || 'مکاتبه و ارسال فایل' }}
            </h2>
            <p class="text-xs text-gray-500 mb-3 md:mb-4 leading-relaxed" v-editable="'emailSub'">{{ uiContent.emailSub || 'ارسال فایل‌های طراحی' }}</p>
          </div>
        </div>
        <div class="space-y-2 border-t border-gray-100 pt-3 md:pt-4">
          <div class="flex items-center justify-between gap-2">
            <a
              :href="`mailto:${uiContent.email || 'info@chapenajm.com'}`"
              dir="ltr"
              class="min-w-0 truncate text-[13px] md:text-xs font-semibold text-gray-800 hover:text-najmgreen font-mono"
              v-editable="'email'"
            >
              {{ uiContent.email || 'info@chapenajm.com' }}
            </a>
            <button
              type="button"
              @click="copyEmail(uiContent.email || 'info@chapenajm.com')"
              class="shrink-0 w-7 h-7 rounded-lg bg-najmgrey/80 hover:bg-najmgreen hover:text-white text-gray-600 flex items-center justify-center transition cursor-pointer"
              :title="copiedEmail === (uiContent.email || 'info@chapenajm.com') ? 'کپی شد' : 'کپی ایمیل'"
              aria-label="کپی ایمیل"
            >
              <Icon :name="copiedEmail === (uiContent.email || 'info@chapenajm.com') ? 'mdi:check' : 'mdi:content-copy'" class="w-3.5 h-3.5" />
            </button>
          </div>
          <div class="flex items-center justify-between gap-2 pt-1.5 border-t border-gray-100/80">
            <a
              :href="`mailto:${uiContent.salesEmail || 'sales@chapenajm.com'}`"
              dir="ltr"
              class="min-w-0 truncate text-[13px] md:text-xs font-semibold text-gray-700 hover:text-najmgreen font-mono"
              v-editable="'salesEmail'"
            >
              {{ uiContent.salesEmail || 'sales@chapenajm.com' }}
            </a>
            <button
              type="button"
              @click="copyEmail(uiContent.salesEmail || 'sales@chapenajm.com')"
              class="shrink-0 w-7 h-7 rounded-lg bg-najmgrey/80 hover:bg-najmgreen hover:text-white text-gray-600 flex items-center justify-center transition cursor-pointer"
              :title="copiedEmail === (uiContent.salesEmail || 'sales@chapenajm.com') ? 'کپی شد' : 'کپی ایمیل فروش'"
              aria-label="کپی ایمیل فروش"
            >
              <Icon :name="copiedEmail === (uiContent.salesEmail || 'sales@chapenajm.com') ? 'mdi:check' : 'mdi:content-copy'" class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <!-- Card 3: Address / Location -->
      <div
        class="bg-white rounded-3xl p-5 md:p-6 shadow-xs border border-najmborder/40 flex flex-col justify-between hover:shadow-md transition-all duration-300"
        :class="isRTL ? 'text-right' : 'text-left'"
      >
        <div>
          <div class="w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-najmgrey text-najmgreen flex items-center justify-center mb-3 md:mb-4">
            <Icon name="mdi:map-marker-radius-outline" class="w-5 h-5 md:w-6 md:h-6" />
          </div>
          <div class="min-w-0 flex-1">
            <h2 class="text-sm md:text-base font-bold text-gray-900 mb-1 text-d4 leading-snug" v-editable="'addressLabel'">
              {{ uiContent.addressLabel || 'دفتر مرکزی و کارخانه' }}
            </h2>
            <p class="text-xs text-gray-600 leading-relaxed mb-3 break-words" v-editable="'address'">
              {{ uiContent.address }}
            </p>
          </div>
        </div>
        <button
          @click="copyAddress"
          class="w-full py-2 px-3 rounded-xl bg-najmgrey hover:bg-gray-200 text-gray-800 text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer"
        >
          <Icon :name="copied ? 'mdi:check' : 'mdi:content-copy'" class="w-4 h-4" />
          <span v-editable="'copyAddressBtn'">{{ copied ? (uiContent.copiedText || 'کپی شد!') : (uiContent.copyAddressBtn || 'کپی نشانی') }}</span>
        </button>
      </div>

      <!-- Card 4: Working Hours -->
      <div
        class="bg-white rounded-3xl p-5 md:p-6 shadow-xs border border-najmborder/40 flex flex-col justify-between hover:shadow-md transition-all duration-300"
        :class="isRTL ? 'text-right' : 'text-left'"
      >
        <div>
          <div class="w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-najmgrey text-najmgreen flex items-center justify-center mb-3 md:mb-4">
            <Icon name="mdi:clock-outline" class="w-5 h-5 md:w-6 md:h-6" />
          </div>
          <div class="min-w-0 flex-1">
            <h2 class="text-sm md:text-base font-bold text-gray-900 mb-1 text-d4 leading-snug" v-editable="'hoursLabel'">
              {{ uiContent.hoursLabel || 'ساعات کاری' }}
            </h2>
            <p class="text-xs text-gray-600 leading-relaxed mb-3 break-words" v-editable="'hours'">
              {{ uiContent.hours }}
            </p>
          </div>
        </div>
        <div class="border-t border-gray-100 pt-3 flex items-start gap-2">
          <span class="shrink-0 mt-1.5 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true"></span>
          <span class="min-w-0 text-xs leading-relaxed text-emerald-700 font-bold" v-editable="'hoursSub'">{{ uiContent.hoursSub || 'واحد فنی فعال است' }}</span>
        </div>
      </div>
    </div>

    <!-- Interactive Form & Map Container -->
    <div class="bg-white rounded-3xl p-5 md:p-12 shadow-xs border border-najmborder/40 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
      <!-- Quote Form -->
      <div class="lg:col-span-7 space-y-6" :class="isRTL ? 'text-right' : 'text-left'">
        <div class="space-y-1">
          <h2 class="text-xl md:text-2xl font-bold text-gray-900 text-d4 break-words" v-editable="'form.title'">
            {{ uiContent.form.title }}
          </h2>
          <p v-if="uiContent.form.subtitle" class="text-xs text-gray-500" v-editable="'form.subtitle'">
            {{ uiContent.form.subtitle }}
          </p>
        </div>

        <form @submit.prevent="handleSubmit" class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-gray-700 mb-1.5" v-editable="'form.nameLabel'">
                {{ (uiContent.form.nameLabel || 'نام و نام خانوادگی').replace(/\*+/g, '').trim() }}
                <span class="text-rose-500 mr-0.5">*</span>
              </label>
              <input
                v-model="form.name"
                type="text"
                required
                :placeholder="uiContent.form.namePlaceholder"
                class="w-full px-4 py-3 rounded-2xl bg-najmgrey/50 border border-najmborder/60 text-base md:text-xs text-gray-900 focus:bg-white focus:border-najmgreen focus:outline-none transition"
              />
            </div>
            <div>
              <SmartPhoneInput
                v-model="form.phone"
                :label="uiContent.form.phoneLabel || 'شماره تماس همراه'"
                required
                :placeholder="uiContent.form.phonePlaceholder || '۰۹۱۲۳۴۵۶۷۸۹'"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-gray-700 mb-1.5" v-editable="'form.companyLabel'">
                {{ uiContent.form.companyLabel || 'نام برند یا شرکت' }}
              </label>
              <input
                v-model="form.company"
                type="text"
                :placeholder="uiContent.form.companyPlaceholder"
                class="w-full px-4 py-3 rounded-2xl bg-najmgrey/50 border border-najmborder/60 text-base md:text-xs text-gray-900 focus:bg-white focus:border-najmgreen focus:outline-none transition"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-gray-700 mb-1.5" v-editable="'form.categoryLabel'">
                {{ uiContent.form.categoryLabel || 'نوع خدمت یا محصول' }}
              </label>
              <input
                v-model="form.category"
                type="text"
                :placeholder="uiContent.form.categoryPlaceholder"
                class="w-full px-4 py-3 rounded-2xl bg-najmgrey/50 border border-najmborder/60 text-base md:text-xs text-gray-900 focus:bg-white focus:border-najmgreen focus:outline-none transition"
              />
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-700 mb-1.5" v-editable="'form.messageLabel'">
              {{ uiContent.form.messageLabel || 'توضیحات و مشخصات پروژه *' }}
            </label>
            <textarea
              v-model="form.message"
              rows="4"
              required
              :placeholder="uiContent.form.messagePlaceholder"
              class="w-full px-4 py-3 rounded-2xl bg-najmgrey/50 border border-najmborder/60 text-base md:text-xs text-gray-900 focus:bg-white focus:border-najmgreen focus:outline-none transition leading-relaxed resize-none"
            ></textarea>
          </div>

          <button
            type="submit"
            :disabled="isSubmitting"
            class="w-full py-3.5 px-6 rounded-2xl bg-najmgreen hover:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition cursor-pointer disabled:opacity-50 text-d4"
          >
            <Icon v-if="isSubmitting" name="mdi:loading" class="w-4 h-4 animate-spin" />
            <span v-editable="'form.submitBtn'">{{ isSubmitting ? (uiContent.form.submitting || 'در حال ارسال...') : (uiContent.form.submitBtn || 'ارسال درخواست استعلام') }}</span>
          </button>

          <div v-if="submitted" class="p-4 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-center space-y-1">
            <div class="text-xs font-bold" v-editable="'form.successTitle'">{{ uiContent.form.successTitle || 'درخواست شما با موفقیت ثبت شد!' }}</div>
            <div class="text-[11px] text-emerald-700" v-editable="'form.successDesc'">{{ uiContent.form.successDesc || 'کارشناسان مهندسی فروش چاپ نجم به زودی با شما تماس خواهند گرفت.' }}</div>
          </div>

          <div v-if="submitError" class="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-2xl text-center text-xs font-medium">
            {{ submitError }}
          </div>
        </form>
      </div>

      <!-- Map & Directions -->
      <div class="lg:col-span-5 flex flex-col justify-between space-y-4">
        <div class="p-2 md:p-2.5 rounded-3xl bg-gray-50/80 border border-najmborder/30 h-72 md:h-80 w-full relative shadow-xs flex flex-col">
          <ClientOnly>
            <Map />
          </ClientOnly>
        </div>
      </div>
    </div>

    <!-- Management & Department Contact Directory -->
    <section class="bg-white rounded-3xl p-4 md:p-10 shadow-xs border border-najmborder/40 space-y-6" :class="isRTL ? 'text-right' : 'text-left'">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-5">
        <div class="space-y-1.5 min-w-0">
          <span
            class="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-najmgreen/10 text-najmgreen"
            v-editable="'directoryBadge'"
          >
            {{ uiContent.directoryBadge }}
          </span>
          <h2 class="text-lg md:text-2xl font-extrabold text-gray-900 text-d4 leading-snug" v-editable="'directoryTitle'">
            {{ uiContent.directoryTitle }}
          </h2>
        </div>

        <!-- 3 Fixed Landlines -->
        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <a
            v-for="(line, lIdx) in fixedLandlines"
            :key="lIdx"
            :href="`tel:${line.raw}`"
            dir="ltr"
            class="px-3 py-1.5 rounded-xl bg-najmgrey hover:bg-najmgreen hover:text-white text-gray-800 text-xs font-mono font-bold transition-colors flex items-center gap-1.5"
          >
            <Icon name="mdi:phone-outline" class="w-3.5 h-3.5" />
            <span v-editable="`fixedLandlines.${lIdx}.display`">{{ line.display }}</span>
          </a>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-4">
        <div
          v-for="(person, pIdx) in departmentDirectory"
          :key="pIdx"
          class="p-4 rounded-2xl bg-najmgrey/40 border border-najmborder/40 hover:border-najmgreen/40 hover:bg-white transition-all flex flex-col justify-between gap-2.5"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0 flex-1 space-y-1">
              <div class="text-sm font-bold text-gray-900 text-d4 leading-snug break-words" v-editable="`departmentDirectory.${pIdx}.name`">
                {{ person.name }}
              </div>
              <div class="text-xs text-gray-500 leading-relaxed break-words" v-editable="`departmentDirectory.${pIdx}.role`">
                {{ person.role }}
              </div>
            </div>
            <a
              :href="cleanPhoneUrl(person.tel || person.display || '')"
              dir="ltr"
              class="shrink-0 px-3 py-2 rounded-xl bg-white border border-najmborder/60 hover:border-najmgreen hover:text-najmgreen text-gray-800 text-xs font-mono font-bold transition-colors shadow-2xs whitespace-nowrap"
            >
              <span v-editable="`departmentDirectory.${pIdx}.display`">{{ person.display }}</span>
            </a>
          </div>
          <div
            v-if="person.email"
            class="pt-2 border-t border-gray-200/60 flex items-center justify-between gap-2"
          >
            <a
              :href="`mailto:${person.email}`"
              dir="ltr"
              class="text-[11px] font-mono font-semibold text-gray-600 hover:text-najmgreen transition-colors truncate"
              v-editable="`departmentDirectory.${pIdx}.email`"
            >
              {{ person.email }}
            </a>
            <button
              type="button"
              @click="copyEmail(person.email)"
              class="shrink-0 w-6 h-6 rounded-md bg-white hover:bg-najmgreen hover:text-white border border-gray-200/80 text-gray-500 flex items-center justify-center transition cursor-pointer"
              :title="copiedEmail === person.email ? 'کپی شد' : 'کپی ایمیل'"
              aria-label="کپی ایمیل"
            >
              <Icon :name="copiedEmail === person.email ? 'mdi:check' : 'mdi:content-copy'" class="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import Map from '~/components/map.vue'
import SmartPhoneInput from '~/components/common/SmartPhoneInput.vue'
import { usePageUI } from '~/composables/ui/usePageUI'
import { useAdminEditable } from '~/composables/useAdminEditable'
import { useLocale } from '~/composables/useLocale'
import { getBaseSchemaForSlugAndLang } from '~/composables/ui/schemaRegistry'

definePageMeta({
  name: 'تماس با ما - چاپ و بسته‌بندی نجم',
  layout: 'default'
})

const { language } = useLocale()
const isRTL = computed(() => language.value === 'FA' || language.value === 'AR')

const { ui, allUi } = usePageUI('contact')
useAdminEditable('contact', allUi)

useAppSeo({
  title: {
    fa: 'تماس با ما | مجتمع چاپ و بسته‌بندی نجم',
    en: 'Contact Us | Najm Printing & Packaging',
    ar: 'اتصل بنا | مجمع نجم للطباعة والتغليف'
  },
  description: {
    fa: 'راه‌های ارتباطی مستقیم، تلفن کارشناسان فروش، ایمیل دریافت فایل‌های چاپی و نشانی کارخانه مجتمع چاپ و بسته‌بندی نجم در تهران برای هماهنگی جلسات و سفارشات.',
    en: 'Contact information, direct sales numbers, file submission email, and factory address of Najm Printing & Packaging in Tehran for quotations and consultation.',
    ar: 'معلومات الاتصال المباشر، أرقام المبيعات، البريد الإلكتروني لاستلام ملفات التصميم، وعنوان مصنع مجمع نجم للطباعة والتغليف في طهران.'
  },
  slug: '/contact',
  breadcrumbs: [
    { name: 'خانه', url: 'https://chapenajm.com' },
    { name: 'تماس با ما', url: 'https://chapenajm.com/contact' }
  ]
})

const baseSchema = computed(() => getBaseSchemaForSlugAndLang('contact', language.value) || {})

const uiContent = computed(() => {
  const base = baseSchema.value || {}
  const remote = ui.value || {}
  return {
    ...base,
    ...remote,
    form: {
      ...(base.form || {}),
      ...(remote.form || {})
    }
  }
})

const phoneList = computed<string[]>(() => {
  const raw = uiContent.value.phone
  if (!raw) return []
  if (Array.isArray(raw)) return raw.map(v => String(v).trim()).filter(Boolean)
  if (typeof raw === 'string') {
    const lines = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean)
    return lines.length > 0 ? lines : [raw]
  }
  return []
})

const parsedPhoneList = computed(() => {
  return phoneList.value.map((raw) => {
    const m = raw.match(/^(.*?)\s+((?:الی|إلى|to)\s+[\d۰-۹٠-٩]+)$/i)
    if (m) {
      return { raw, number: m[1].trim(), suffix: m[2].trim() }
    }
    return { raw, number: raw, suffix: '' }
  })
})

function cleanPhoneUrl(phone: string): string {
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
  let res = phone
  persianDigits.forEach((d, i) => { res = res.replaceAll(d, String(i)) })
  arabicDigits.forEach((d, i) => { res = res.replaceAll(d, String(i)) })
  res = res.replace(/\s*(?:الی|إلى|to)\s*\d+\s*$/i, '')
  res = res.replace(/\s*[-–—]\s*\d{1,2}\s*$/, '')
  res = res.replace(/[()]/g, ' ')
  if (res.includes('667979113')) res = res.replace('667979113', '66797911')
  const match = res.match(/(\+?\d[\d\s-]{5,}\d)/)
  if (match) {
    return 'tel:' + match[1].replace(/[\s-]/g, '')
  }
  return 'tel:' + res.replace(/[^\d+]/g, '')
}

const fixedLandlines = computed(() =>
  Array.isArray(uiContent.value.fixedLandlines) && uiContent.value.fixedLandlines.length > 0
    ? uiContent.value.fixedLandlines
    : (baseSchema.value?.fixedLandlines || [])
)

const departmentDirectory = computed(() =>
  Array.isArray(uiContent.value.departmentDirectory) && uiContent.value.departmentDirectory.length > 0
    ? uiContent.value.departmentDirectory
    : (baseSchema.value?.departmentDirectory || [])
)

const form = reactive({
  name: '',
  company: '',
  phone: '',
  category: '',
  message: ''
})

const isSubmitting = ref(false)
const submitted = ref(false)
const submitError = ref('')
const copied = ref(false)
const copiedEmail = ref('')

function copyEmail(addr: string) {
  if (!addr) return
  navigator.clipboard?.writeText(addr)
  copiedEmail.value = addr
  setTimeout(() => {
    if (copiedEmail.value === addr) copiedEmail.value = ''
  }, 2000)
}

async function handleSubmit() {
  if (!form.phone) return
  isSubmitting.value = true
  submitError.value = ''
  try {
    const res: any = await $fetch('/api/consultation/submit', {
      method: 'POST',
      body: {
        name: form.name || 'کاربر فرم تماس',
        phone: form.phone,
        company: form.company,
        category: form.category || 'استعلام قیمت / تماس مستقیم',
        description: form.message,
        sourcePage: '/contact',
        productContext: form.category || 'فرم تماس با ما'
      }
    })

    if (res?.ok) {
      submitted.value = true
      form.name = ''
      form.company = ''
      form.phone = ''
      form.category = ''
      form.message = ''
      setTimeout(() => {
        submitted.value = false
      }, 7000)
    } else {
      submitError.value = res?.error || 'خطا در ثبت درخواست'
    }
  } catch (err: any) {
    console.error('Contact submission error:', err)
    submitError.value = 'خطایی در ارسال اطلاعات رخ داد. لطفاً با شماره‌های ما تماس حاصل فرمایید.'
  } finally {
    isSubmitting.value = false
  }
}

function copyAddress() {
  const addr = uiContent.value.address
  navigator.clipboard?.writeText(addr)
  copied.value = true
  setTimeout(() => (copied.value = false), 2500)
}
</script>
