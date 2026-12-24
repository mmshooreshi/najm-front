<!-- pages/contact.vue -->
<template>
  <div :dir="isRTL ? 'rtl' : 'ltr'" class="min-h-screen pt-20 sm:pt-24 pb-16 sm:pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10 sm:space-y-12">
    <!-- Hero Header -->
    <div class="text-center max-w-3xl mx-auto space-y-3 sm:space-y-4">
      <span
        class="inline-block px-3.5 py-1 sm:px-4 sm:py-1.5 rounded-full text-xs text-d4 font-bold bg-najmgreen/10 text-najmgreen border border-najmgreen/20 break-words"
        v-editable="'badge'"
      >
        {{ uiContent.badge }}
      </span>
      <h1
        class="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 tracking-tight text-d4 leading-tight break-words"
        v-editable="'title'"
      >
        {{ uiContent.title }}
      </h1>
      <p
        class="text-xs sm:text-sm lg:text-base text-gray-600 leading-relaxed max-w-2xl mx-auto break-words"
        v-editable="'description'"
      >
        {{ uiContent.description }}
      </p>
    </div>

    <!-- Contact Info Cards Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      <!-- Card 1: Phone -->
      <div
        class="bg-white rounded-3xl p-5 sm:p-6 shadow-xs border border-najmborder/40 flex flex-col justify-between hover:shadow-md transition-all duration-300"
        :class="isRTL ? 'text-right' : 'text-left'"
      >
        <div>
          <div class="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-najmgrey text-najmgreen flex items-center justify-center mb-3 sm:mb-4">
            <Icon name="mdi:phone-in-talk-outline" class="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <h3 class="text-sm sm:text-base font-bold text-gray-900 mb-1 text-d4 break-words" v-editable="'phoneLabel'">
            {{ uiContent.phoneLabel || 'تماس تلفنی مستقیم' }}
          </h3>
          <p class="text-xs text-gray-500 mb-3 sm:mb-4" v-editable="'phoneSub'">{{ uiContent.phoneSub || 'پاسخگویی در ساعات کاری' }}</p>
        </div>
        <div class="space-y-2 border-t border-gray-100 pt-3 sm:pt-4">
          <div class="divide-y divide-gray-100/80" v-editable="'phone'">
            <a
              v-for="(num, pIdx) in phoneList"
              :key="pIdx"
              :href="cleanPhoneUrl(num)"
              class="block py-1 first:pt-0 last:pb-0 text-sm font-semibold text-gray-800 hover:text-najmgreen ltr font-mono transition-colors"
            >
              {{ num }}
            </a>
          </div>
        </div>
      </div>

      <!-- Card 2: Email -->
      <div
        class="bg-white rounded-3xl p-5 sm:p-6 shadow-xs border border-najmborder/40 flex flex-col justify-between hover:shadow-md transition-all duration-300"
        :class="isRTL ? 'text-right' : 'text-left'"
      >
        <div>
          <div class="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-najmgrey text-najmgreen flex items-center justify-center mb-3 sm:mb-4">
            <Icon name="mdi:email-fast-outline" class="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <h3 class="text-sm sm:text-base font-bold text-gray-900 mb-1 text-d4 break-words" v-editable="'emailLabel'">
            {{ uiContent.emailLabel || 'مکاتبه و ارسال فایل' }}
          </h3>
          <p class="text-xs text-gray-500 mb-3 sm:mb-4" v-editable="'emailSub'">{{ uiContent.emailSub || 'ارسال فایل‌های طراحی' }}</p>
        </div>
        <div class="space-y-2 border-t border-gray-100 pt-3 sm:pt-4">
          <a :href="`mailto:${uiContent.email || 'info@chapenajm.com'}`" class="block text-xs font-semibold text-gray-800 hover:text-najmgreen ltr font-mono break-all" v-editable="'email'">
            {{ uiContent.email }}
          </a>
        </div>
      </div>

      <!-- Card 3: Address / Location -->
      <div
        class="bg-white rounded-3xl p-5 sm:p-6 shadow-xs border border-najmborder/40 flex flex-col justify-between hover:shadow-md transition-all duration-300"
        :class="isRTL ? 'text-right' : 'text-left'"
      >
        <div>
          <div class="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-najmgrey text-najmgreen flex items-center justify-center mb-3 sm:mb-4">
            <Icon name="mdi:map-marker-radius-outline" class="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <h3 class="text-sm sm:text-base font-bold text-gray-900 mb-1 text-d4 break-words" v-editable="'addressLabel'">
            {{ uiContent.addressLabel || 'دفتر مرکزی و کارخانه' }}
          </h3>
          <p class="text-xs text-gray-600 leading-relaxed mb-3 break-words" v-editable="'address'">
            {{ uiContent.address }}
          </p>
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
        class="bg-white rounded-3xl p-5 sm:p-6 shadow-xs border border-najmborder/40 flex flex-col justify-between hover:shadow-md transition-all duration-300"
        :class="isRTL ? 'text-right' : 'text-left'"
      >
        <div>
          <div class="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-najmgrey text-najmgreen flex items-center justify-center mb-3 sm:mb-4">
            <Icon name="mdi:clock-outline" class="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <h3 class="text-sm sm:text-base font-bold text-gray-900 mb-1 text-d4 break-words" v-editable="'hoursLabel'">
            {{ uiContent.hoursLabel || 'ساعات کاری' }}
          </h3>
          <p class="text-xs text-gray-600 leading-relaxed mb-3 break-words" v-editable="'hours'">
            {{ uiContent.hours }}
          </p>
        </div>
        <div class="border-t border-gray-100 pt-3">
          <span class="inline-flex items-center gap-1.5 text-xs text-emerald-600 font-bold" v-editable="'hoursSub'">
            <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            {{ uiContent.hoursSub || 'واحد فنی فعال است' }}
          </span>
        </div>
      </div>
    </div>

    <!-- Interactive Form & Map Container -->
    <div class="bg-white rounded-3xl p-6 sm:p-12 shadow-xs border border-najmborder/40 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
      <!-- Quote Form -->
      <div class="lg:col-span-7 space-y-6" :class="isRTL ? 'text-right' : 'text-left'">
        <div class="space-y-1">
          <h2 class="text-xl sm:text-2xl font-bold text-gray-900 text-d4 break-words" v-editable="'form.title'">
            {{ uiContent.form.title }}
          </h2>
          <p v-if="uiContent.form.subtitle" class="text-xs text-gray-500" v-editable="'form.subtitle'">
            {{ uiContent.form.subtitle }}
          </p>
        </div>

        <form @submit.prevent="handleSubmit" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                class="w-full px-4 py-3 rounded-2xl bg-najmgrey/50 border border-najmborder/60 text-xs text-gray-900 focus:bg-white focus:border-najmgreen focus:outline-none transition"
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

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-gray-700 mb-1.5" v-editable="'form.companyLabel'">
                {{ uiContent.form.companyLabel || 'نام برند یا شرکت' }}
              </label>
              <input
                v-model="form.company"
                type="text"
                :placeholder="uiContent.form.companyPlaceholder"
                class="w-full px-4 py-3 rounded-2xl bg-najmgrey/50 border border-najmborder/60 text-xs text-gray-900 focus:bg-white focus:border-najmgreen focus:outline-none transition"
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
                class="w-full px-4 py-3 rounded-2xl bg-najmgrey/50 border border-najmborder/60 text-xs text-gray-900 focus:bg-white focus:border-najmgreen focus:outline-none transition"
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
              class="w-full px-4 py-3 rounded-2xl bg-najmgrey/50 border border-najmborder/60 text-xs text-gray-900 focus:bg-white focus:border-najmgreen focus:outline-none transition leading-relaxed resize-none"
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
        <div class="p-2 sm:p-2.5 rounded-3xl bg-gray-50/80 border border-najmborder/30 h-72 sm:h-80 w-full relative shadow-xs flex flex-col">
          <ClientOnly>
            <Map />
          </ClientOnly>
        </div>
      </div>
    </div>

    <!-- Management & Department Contact Directory -->
    <section class="bg-white rounded-3xl p-6 sm:p-10 shadow-xs border border-najmborder/40 space-y-6" :class="isRTL ? 'text-right' : 'text-left'">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-5">
        <div class="space-y-1">
          <span class="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-najmgreen/10 text-najmgreen">
            {{ isRTL ? 'ارتباط مستقیم با واحدها' : 'Direct Department Directory' }}
          </span>
          <h2 class="text-lg sm:text-2xl font-extrabold text-gray-900 text-d4">
            {{ isRTL ? 'فهرست تماس مدیران و مسئولان چاپ نجم' : 'Najm Management & Department Contacts' }}
          </h2>
        </div>

        <!-- 3 Fixed Landlines -->
        <div class="flex flex-wrap items-center gap-2" dir="ltr">
          <a
            v-for="line in fixedLandlines"
            :key="line.raw"
            :href="`tel:${line.raw}`"
            class="px-3 py-1.5 rounded-xl bg-najmgrey hover:bg-najmgreen hover:text-white text-gray-800 text-xs font-mono font-bold transition-colors flex items-center gap-1.5"
          >
            <Icon name="mdi:phone-outline" class="w-3.5 h-3.5" />
            <span>{{ isRTL ? line.fa : line.en }}</span>
          </a>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <div
          v-for="person in departmentDirectory"
          :key="person.name"
          class="p-4 rounded-2xl bg-najmgrey/40 border border-najmborder/40 hover:border-najmgreen/40 hover:bg-white transition-all flex items-center justify-between gap-3"
        >
          <div class="min-w-0 space-y-1">
            <div class="text-xs sm:text-sm font-bold text-gray-900 text-d4 truncate">
              {{ isRTL ? person.name : person.nameEn }}
            </div>
            <div class="text-[11px] text-gray-500 leading-snug">
              {{ isRTL ? person.role : person.roleEn }}
            </div>
          </div>
          <a
            :href="`tel:${person.tel}`"
            dir="ltr"
            class="shrink-0 px-3 py-1.5 rounded-xl bg-white border border-najmborder/60 hover:border-najmgreen hover:text-najmgreen text-gray-800 text-xs font-mono font-bold transition-colors shadow-2xs"
          >
            {{ isRTL ? person.displayFa : person.displayEn }}
          </a>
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

function cleanPhoneUrl(phone: string): string {
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
  let res = phone
  persianDigits.forEach((d, i) => { res = res.replaceAll(d, String(i)) })
  arabicDigits.forEach((d, i) => { res = res.replaceAll(d, String(i)) })
  if (res.includes('667979113')) res = res.replace('667979113', '66797911')
  const match = res.match(/(\+?\d[\d\s-]{5,}\d)/)
  if (match) {
    return 'tel:' + match[1].replace(/[\s-]/g, '')
  }
  return 'tel:' + res.replace(/[^\d+]/g, '')
}

const fixedLandlines = [
  { raw: '02166797911', fa: '۰۲۱-۶۶۷۹۷۹۱۱', en: '+98 21 6679 7911' },
  { raw: '02166797912', fa: '۰۲۱-۶۶۷۹۷۹۱۲', en: '+98 21 6679 7912' },
  { raw: '02166797913', fa: '۰۲۱-۶۶۷۹۷۹۱۳', en: '+98 21 6679 7913' }
]

const departmentDirectory = [
  {
    name: 'آقای مسعود درویش‌توانگر',
    nameEn: 'Masoud Darvish-Tavangar',
    role: 'مدیریت چاپخانه',
    roleEn: 'Managing Director',
    tel: '09126139374',
    displayFa: '۰۹۱۲۶۱۳۹۳۷۴',
    displayEn: '0912 613 9374'
  },
  {
    name: 'آقای سعید درویش‌توانگر',
    nameEn: 'Saeed Darvish-Tavangar',
    role: 'مدیریت سالن چاپ و امور فنی چاپ',
    roleEn: 'Print Hall & Technical Operations',
    tel: '02166797911',
    displayFa: 'تلفن ثابت',
    displayEn: 'Landline'
  },
  {
    name: 'آقای مهندس شاهی',
    nameEn: 'Eng. Shahi',
    role: 'مدیریت تعمیرات و امور فنی دستگاه‌ها',
    roleEn: 'Maintenance & Machinery Engineering',
    tel: '02166797911',
    displayFa: 'تلفن ثابت',
    displayEn: 'Landline'
  },
  {
    name: 'آقای سعید وجدانی',
    nameEn: 'Saeed Vojdani',
    role: 'مدیر بازاریابی',
    roleEn: 'Marketing Manager',
    tel: '09125308769',
    displayFa: '۰۹۱۲۵۳۰۸۷۶۹',
    displayEn: '0912 530 8769'
  },
  {
    name: 'آقای رحمان‌پور',
    nameEn: 'Mr. Rahmanpour',
    role: 'هماهنگی سفارش مشتری و تحویل به سالن چاپ',
    roleEn: 'Order Coordination & Press Dispatch',
    tel: '09333204203',
    displayFa: '۰۹۳۳۳۲۰۴۲۰۳',
    displayEn: '0933 320 4203'
  },
  {
    name: 'خانم پیری',
    nameEn: 'Ms. Piri',
    role: 'هماهنگی سفارش مشتری و تحویل به سالن چاپ',
    roleEn: 'Order Coordination & Press Dispatch',
    tel: '02166797911',
    displayFa: 'تلفن ثابت',
    displayEn: 'Landline'
  },
  {
    name: 'خانم کلهیدری',
    nameEn: 'Ms. Kalheidari',
    role: 'مسئول واحد طراحی و اصلاح فایل‌های مشتری',
    roleEn: 'Design & Pre-Press File Preparation',
    tel: '02166797911',
    displayFa: 'تلفن ثابت',
    displayEn: 'Landline'
  },
  {
    name: 'آقای رحمانی',
    nameEn: 'Mr. Rahmani',
    role: 'جعبه‌سازی، کارتن‌سازی، لترپرس و خدمات پس از چاپ',
    roleEn: 'Box Making, Letterpress & Finishing',
    tel: '02166797911',
    displayFa: 'تلفن ثابت',
    displayEn: 'Landline'
  },
  {
    name: 'آقای برهمند',
    nameEn: 'Mr. Barahmand',
    role: 'ساخت ماکت و صحافی',
    roleEn: 'Mockup & Binding',
    tel: '09358941335',
    displayFa: '۰۹۳۵۸۹۴۱۳۳۵',
    displayEn: '0935 894 1335'
  },
  {
    name: 'خانم حسن‌پور',
    nameEn: 'Ms. Hasanpour',
    role: 'مسئول امور مالی',
    roleEn: 'Finance & Accounting',
    tel: '02166797911',
    displayFa: 'تلفن ثابت',
    displayEn: 'Landline'
  }
]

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
