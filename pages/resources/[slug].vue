<!-- pages/resources/[slug].vue -->
<template>
  <div :dir="isRTL ? 'rtl' : 'ltr'" class="min-h-[100svh] bg-najmback pb-28 text-gray-800">
    <!-- Header -->
    <header class="pt-6 sm:pt-12 pb-10 sm:pb-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-6" :class="isRTL ? 'text-right' : 'text-left'">
      <!-- Breadcrumbs -->
      <nav class="flex items-center gap-2 text-xs text-gray-500 flex-wrap">
        <NuxtLink :to="localePath('/')" class="hover:text-najmgreen transition">{{ tr('خانه', 'Home', 'الرئيسية') }}</NuxtLink>
        <span>/</span>
        <NuxtLink :to="localePath('/resources')" class="hover:text-najmgreen transition">{{ tr('منابع و قالب‌ها', 'Resources & Guides', 'المصادر والقوالب') }}</NuxtLink>
        <span>/</span>
        <span class="text-gray-900 font-bold text-d4 break-words" v-editable="'title'">{{ currentResource.title }}</span>
      </nav>

      <span
        class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-najmgreen/10 text-najmgreen text-d4 break-words"
        v-editable="'categoryLabel'"
      >
        {{ currentResource.categoryLabel }}
      </span>

      <h1 class="text-2xl sm:text-4xl font-extrabold text-gray-900 leading-tight text-d4 break-words" v-editable="'title'">
        {{ currentResource.title }}
      </h1>

      <p class="text-xs sm:text-sm text-gray-600 leading-relaxed break-words" v-editable="'description'">
        {{ currentResource.description }}
      </p>

      <!-- Metadata Strip -->
      <div class="flex items-center gap-4 text-xs text-gray-500 border-y border-gray-200 py-3 flex-wrap">
        <span>{{ tr('فرمت:', 'Format:', 'الصيغة:') }} <span class="font-bold text-gray-800" v-editable="'fileFormat'">{{ currentResource.fileFormat }}</span></span>
        <span>•</span>
        <span>{{ tr('حجم فایل:', 'File Size:', 'حجم الملف:') }} <span class="font-bold text-gray-800" v-editable="'fileSize'">{{ currentResource.fileSize }}</span></span>
        <span>•</span>
        <span v-editable="'specs.version'">{{ currentResource.specs?.version || tr('نسخه ۲۰۲۶', 'Edition 2026', 'إصدار ٢٠٢٦') }}</span>
      </div>
    </header>

    <!-- Main Content -->
    <main class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8" :class="isRTL ? 'text-right' : 'text-left'">
      <!-- Direct Download Box -->
      <div class="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-najmborder/40 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div class="flex items-center gap-4">
          <div class="w-14 h-14 rounded-2xl bg-najmgrey text-najmgreen flex items-center justify-center flex-shrink-0">
            <Icon name="mdi:file-download-outline" class="w-7 h-7" />
          </div>
          <div>
            <h3 class="text-base font-bold text-gray-900 text-d4 break-words" v-editable="'downloadBoxTitle'">
              {{ currentResource.downloadBoxTitle || tr('دانلود بسته کامل فایل فنی', 'Download Complete Technical Package', 'تحميل الحزمة الفنية الكاملة') }}
            </h3>
            <p class="text-xs text-gray-500 break-words" v-editable="'downloadBoxSubtitle'">
              {{ currentResource.downloadBoxSubtitle || tr('شامل فایل‌های وکتور AI، PDF استاندارد چاپ و راهنمای راهبری', 'Includes vector AI, print-ready PDF, and ICC color guidelines', 'يشمل ملفات فيكتور AI وملفات PDF جاهزة للطباعة ودليل الألوان') }}
            </p>
          </div>
        </div>

        <a
          v-if="resolvedDownloadUrl"
          :href="resolvedDownloadUrl"
          download
          class="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-najmgreen hover:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-2 transition shadow-xs whitespace-nowrap text-d4"
        >
          <Icon name="mdi:download" class="w-4 h-4" />
          <span>{{ tr(`دانلود مستقیم فایل (${currentResource.fileSize})`, `Direct Download (${currentResource.fileSize})`, `تحميل مباشر (${currentResource.fileSize})`) }}</span>
        </a>
        <span
          v-else
          class="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gray-100 text-gray-500 font-semibold text-xs flex items-center justify-center gap-2 whitespace-nowrap text-d4"
        >
          <Icon name="mdi:clock-outline" class="w-4 h-4" />
          <span>{{ tr('فایل به‌زودی بارگذاری می‌شود', 'File coming soon', 'الملف قريباً') }}</span>
        </span>
      </div>

      <!-- Guidelines Details -->
      <div class="bg-white rounded-3xl p-6 sm:p-12 shadow-xs border border-najmborder/40 space-y-6 leading-relaxed text-sm sm:text-base text-gray-700">
        <h2 class="text-xl font-bold text-gray-900 text-d4 break-words" v-editable="'guidelinesTitle'">
          {{ currentResource.guidelinesTitle || tr('راهنمای استفاده و ضوابط اجرایی', 'Usage Guidelines & Technical Guidelines', 'إرشادات الاستخدام والمعايير الفنية') }}
        </h2>
        <ul class="space-y-3 text-xs sm:text-sm text-gray-600">
          <li
            v-for="(guide, i) in (currentResource.guidelines || defaultGuidelines)"
            :key="i"
            class="relative flex items-start gap-2 break-words group"
          >
            <!-- In-place Item Action [+] / [-] -->
            <AdminArrayItemActions path="guidelines" :index="i" />

            <span class="w-1.5 h-1.5 rounded-full bg-najmgreen mt-2 shrink-0"></span>
            <span class="flex-1" v-editable="`guidelines.${i}`">{{ guide }}</span>
          </li>
        </ul>

        <AdminAddCardPlaceholder path="guidelines" :label="tr('افزودن بند راهنمای جدید', 'Add New Guideline Item', 'إضافة بند إرشادي جديد')" customClass="min-h-[60px] p-2" />
      </div>

      <!-- Contextual Industrial Workflow Links -->
      <ContextualFlowLinks :current-slug="slug" type="resource" />

      <!-- Contact CTA -->
      <div class="pt-6 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
        <span class="text-xs text-gray-500 break-words" v-editable="'contactCta'">
          {{ currentResource.contactCta || 'نیاز به راهنمایی بیشتر یا طراحی قالب اختصاصی دارید؟' }}
        </span>
        <NuxtLink
          :to="localePath('/contact')"
          class="px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold transition whitespace-nowrap"
        >
          <span v-editable="'contactBtn'">{{ currentResource.contactBtn || 'تماس با واحد لیتوگرافی و طراحی' }}</span>
        </NuxtLink>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { usePageUI } from '~/composables/ui/usePageUI'
import { useAdminEditable } from '~/composables/useAdminEditable'
import { useLocale } from '~/composables/useLocale'
import { useAppSeo } from '~/composables/useAppSeo'
import ContextualFlowLinks from '~/components/seo/ContextualFlowLinks.vue'

definePageMeta({
  layout: 'default'
})

const { language, localePath, tr } = useLocale()
const isRTL = computed(() => language.value === 'FA' || language.value === 'AR')

const route = useRoute()
const slug = computed(() => (route.params.slug as string) || '')
const pageSlug = computed(() => `resources-${slug.value}`)

const { ui, allUi } = usePageUI(pageSlug.value)
useAdminEditable(pageSlug.value, allUi)

const defaultGuidelines = [
  'فایل‌های وکتور در فضای رنگی CMYK تنظیم شده‌اند؛ از تبدیل به RGB خودداری فرمایید.',
  'خطوط برش با رنگ اسپات DieCut و خطوط تا با رنگ Crease تفکیک شده و روی حالت Overprint قرار دارند.',
  'حداقل لبه برش (Bleed) در نظر گرفته شده ۳ میلیمتر از هر لبه بیرونی است.',
  'برای بررسی نهایی پیش از چاپ، فایل تکمیل‌شده را از طریق بخش استعلام برای کارشناسان لیتوگرافی ارسال نمایید.'
]

const fallbackResource = {
  title: 'راهنمای آماده‌سازی فایل و مشخصات فنی چاپ',
  categoryLabel: 'راهنمای فنی',
  description: 'دستورالعمل خروجی استاندارد PDF/X-1a، تنظیم رزولوشن ۳۰۰DPI، درصد ترکیب رنگ مشکی پرکلاغی و تنظیمات Overprint برای لیتوگرافی CTP.',
  fileFormat: 'PDF / AI Vector',
  fileSize: '4.8 MB',
  downloadUrl: '#',
  downloadBoxTitle: 'دانلود بسته کامل فایل فنی',
  downloadBoxSubtitle: 'شامل فایل‌های وکتور AI، PDF استاندارد چاپ و راهنمای راهبری',
  guidelinesTitle: 'راهنمای استفاده و ضوابط اجرایی',
  guidelines: defaultGuidelines,
  contactCta: 'نیاز به راهنمایی بیشتر یا طراحی قالب اختصاصی دارید؟',
  contactBtn: 'تماس با واحد لیتوگرافی و طراحی'
}

const currentResource = computed(() => {
  const dynamicUi = ui.value || {}
  if (dynamicUi && Object.keys(dynamicUi).length > 0 && dynamicUi.title) {
    return {
      ...fallbackResource,
      ...dynamicUi
    }
  }
  return {
    ...fallbackResource,
    title: slug.value.replace(/-/g, ' ') || fallbackResource.title
  }
})

const resolvedDownloadUrl = computed(() => {
  const raw = (currentResource.value.downloadUrl || '').trim()
  if (raw && raw !== '#' && !raw.startsWith('/images/') && !raw.startsWith('/videos/')) return raw
  if (slug.value === 'guide-cmyk-color-profile' || slug.value.includes('cmyk')) {
    return '/downloads/cmyk-color-guide-najm.pdf'
  }
  return ''
})

useAppSeo({
  title: computed(() => `${currentResource.value.title} | مرکز دانلود و راهنمای فنی نجم`),
  description: computed(() => currentResource.value.description),
  type: 'resource',
  slug: computed(() => `resources/${slug.value}`)
})
</script>

