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
          {{ currentResource.contactCta }}
        </span>
        <NuxtLink
          :to="localePath('/contact')"
          class="px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold transition whitespace-nowrap"
        >
          <span v-editable="'contactBtn'">{{ currentResource.contactBtn }}</span>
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

const resourceSlugMeta: Record<string, { fa: { title: string; categoryLabel: string; description: string }; en: { title: string; categoryLabel: string; description: string }; ar: { title: string; categoryLabel: string; description: string } }> = {
  dielines: {
    fa: { title: 'قالب‌های تیغ و خطوط برش استاندارد (Die-Lines)', categoryLabel: 'قالب‌های تیغ', description: 'راهنمای فنی و ساختار استاندارد قالب‌های تیغ برای جعبه‌های مقوایی، قفل‌دار و هاردباکس.' },
    en: { title: 'Standard Box Dieline Templates (AI / PDF)', categoryLabel: 'Dieline Templates', description: 'Structural vector dieline specifications for folding cartons, tuck-end boxes, auto-lock bottoms, and rigid boxes.' },
    ar: { title: 'قوالب التكسير والدايكات القياسية (AI / PDF)', categoryLabel: 'قوالب الدايكات', description: 'المواصفات الفنية لقوالب التكسير القياسية للعلب الكرتونية والعلب ذات القفل الآلي والهاردبوكس.' }
  },
  'guide-bleed-and-margins': {
    fa: { title: 'راهنمای حاشیه برش (Bleed)، مارجین امن و خط‌تا', categoryLabel: 'راهنمای فنی چاپ', description: 'ضوابط تنظیم ۳ تا ۵ میلی‌متر لبه برش، فاصله امن متن‌ها از خط تیغ و تفکیک لایه‌های برش و تا.' },
    en: { title: 'Bleed, Safe Margins & Crease Line Setup Guide', categoryLabel: 'Technical Guide', description: 'Pre-press guidelines for setting 3–5 mm bleed, safe typography margins, and spot-color DieCut/Crease layers.' },
    ar: { title: 'دليل هوامش القص (Bleed) والمسافة الآمنة وخطوط الطي', categoryLabel: 'دليل فني للطباعة', description: 'إرشادات ضبط هامش القص ٣–٥ مم والمسافة الآمنة للنصوص وفصل طبقات القص والطي قبل الطباعة.' }
  },
  'template-auto-bottom-box': {
    fa: { title: 'قالب تیغ جعبه کف قفل‌دار (Auto-Lock Bottom)', categoryLabel: 'قالب تیغ', description: 'ساختار وکتور استاندارد جعبه با کف قفل‌دار خودکار مناسب محصولات سنگین‌تر و پرکنی سریع.' },
    en: { title: 'Auto-Lock Bottom Box Dieline Template', categoryLabel: 'Dieline Template', description: 'Standard structural layout for crash-lock (auto-bottom) folding cartons built for heavier retail products.' },
    ar: { title: 'قالب علبة بقفل سفلي آلي (Auto-Lock Bottom)', categoryLabel: 'قالب دايكات', description: 'الهيكل القياسي للعلب ذات القفل السفلي الآلي المناسبة للمنتجات الأثقل والتعبئة السريعة.' }
  },
  'template-magnetic-rigid-box': {
    fa: { title: 'قالب ساختار هاردباکس مگنتی (Magnetic Rigid Box)', categoryLabel: 'قالب تیغ', description: 'مشخصات فنی ابعاد، لولا، روکش و محل قرارگیری مگنت در جعبه‌های سخت لوکس.' },
    en: { title: 'Magnetic Closure Rigid Box Template', categoryLabel: 'Dieline Template', description: 'Structural layout and wrap specifications for book-style magnetic rigid gift boxes.' },
    ar: { title: 'قالب علبة هاردبوكس مغناطيسية (Magnetic Rigid Box)', categoryLabel: 'قالب دايكات', description: 'المواصفات الهيكلية والأبعاد ومواضع المغناطيس لعلب الهاردبوكس الفاخرة.' }
  },
  'template-tuck-end-box': {
    fa: { title: 'قالب تیغ جعبه دوطرف بازشو (Tuck-End Box)', categoryLabel: 'قالب تیغ', description: 'ساختار استاندارد جعبه‌های دارویی، آرایشی و مصرفی با درب زبانه‌ای.' },
    en: { title: 'Standard Tuck-End Carton Dieline Template', categoryLabel: 'Dieline Template', description: 'Classic straight and reverse tuck-end folding carton dieline for pharmaceutical and retail packaging.' },
    ar: { title: 'قالب علبة بغطاء لساني قياسي (Tuck-End Box)', categoryLabel: 'قالب دايكات', description: 'الهيكل القياسي لعلب الأدوية ومستحضرات التجميل ذات الإغلاق اللساني.' }
  }
}

const defaultGuidelines = computed(() => {
  const lang = (language.value || 'FA').toLowerCase()
  if (lang === 'en') {
    return [
      'Prepare all vector artwork in CMYK color space; avoid RGB conversion issues.',
      'Separate cut lines (DieCut) and fold lines (Crease) as spot colors set to Overprint.',
      'Include at least 3 mm bleed beyond outer cut edges on all artwork panels.',
      'Send your final print-ready file via the consultation page for pre-press review.'
    ]
  }
  if (lang === 'ar') {
    return [
      'تجهيز ملفات التصميم بنظام ألوان CMYK وتجنب استخدام RGB للطباعة الأوفست.',
      'فصل خطوط القص (DieCut) وخطوط الطي (Crease) كألوان خاصة (Spot) بوضع Overprint.',
      'ترك هامش قص (Bleed) لا يقل عن ٣ مم خارج الحواف الخارجية للتصميم.',
      'إرسال الملف النهائي عبر صفحة الاستشارة لمراجعته فنياً قبل الطباعة.'
    ]
  }
  return [
    'فایل‌های وکتور در فضای رنگی CMYK تنظیم شده‌اند؛ از تبدیل به RGB خودداری فرمایید.',
    'خطوط برش با رنگ اسپات DieCut و خطوط تا با رنگ Crease تفکیک شده و روی حالت Overprint قرار دارند.',
    'حداقل لبه برش (Bleed) در نظر گرفته شده ۳ میلیمتر از هر لبه بیرونی است.',
    'برای بررسی نهایی پیش از چاپ، فایل تکمیل‌شده را از طریق بخش استعلام برای کارشناسان لیتوگرافی ارسال نمایید.'
  ]
})

const fallbackResource = computed(() => {
  const lang = ((language.value || 'FA').toLowerCase() === 'en' ? 'en' : (language.value || 'FA').toLowerCase() === 'ar' ? 'ar' : 'fa') as 'fa' | 'en' | 'ar'
  const slugInfo = resourceSlugMeta[slug.value]?.[lang]
  if (lang === 'en') {
    return {
      title: slugInfo?.title || slug.value.replace(/-/g, ' ') || 'Pre-Press File Preparation Guide',
      categoryLabel: slugInfo?.categoryLabel || 'Technical Resource',
      description: slugInfo?.description || 'Pre-press PDF/X-1a export guidelines, 300 DPI image setup, CMYK ink coverage, and overprint rules for sheetfed offset printing.',
      fileFormat: 'PDF / AI Vector',
      fileSize: '4.8 MB',
      downloadUrl: '',
      downloadBoxTitle: 'Download Complete Technical Package',
      downloadBoxSubtitle: 'Includes vector AI, print-ready PDF, and color prep guidelines',
      guidelinesTitle: 'Usage & Technical Guidelines',
      guidelines: defaultGuidelines.value,
      contactCta: 'Need further guidance or a custom dieline engineered for your box?',
      contactBtn: 'Contact Pre-Press & Design Team'
    }
  }
  if (lang === 'ar') {
    return {
      title: slugInfo?.title || slug.value.replace(/-/g, ' ') || 'دليل تجهيز الملفات والمواصفات الفنية للطباعة',
      categoryLabel: slugInfo?.categoryLabel || 'مصدر فني',
      description: slugInfo?.description || 'إرشادات تصدير ملفات PDF القياسية بدقة ٣٠٠ DPI ونظام ألوان CMYK وإعدادات الطباعة الأوفست.',
      fileFormat: 'PDF / AI Vector',
      fileSize: '4.8 MB',
      downloadUrl: '',
      downloadBoxTitle: 'تحميل الحزمة الفنية الكاملة',
      downloadBoxSubtitle: 'يشمل ملفات فيكتور AI وملفات PDF جاهزة للطباعة ودليل الألوان',
      guidelinesTitle: 'إرشادات الاستخدام والمعايير الفنية',
      guidelines: defaultGuidelines.value,
      contactCta: 'هل تحتاجون إلى مساعدة إضافية أو تصميم قالب مخصص لعلبتكم؟',
      contactBtn: 'تواصل مع قسم التصميم والليثوغرافيا'
    }
  }
  return {
    title: slugInfo?.title || 'راهنمای آماده‌سازی فایل و مشخصات فنی چاپ',
    categoryLabel: slugInfo?.categoryLabel || 'راهنمای فنی',
    description: slugInfo?.description || 'دستورالعمل خروجی استاندارد PDF/X-1a، تنظیم رزولوشن ۳۰۰DPI، درصد ترکیب رنگ مشکی و تنظیمات Overprint برای لیتوگرافی CTP.',
    fileFormat: 'PDF / AI Vector',
    fileSize: '4.8 MB',
    downloadUrl: '',
    downloadBoxTitle: 'دانلود بسته کامل فایل فنی',
    downloadBoxSubtitle: 'شامل فایل‌های وکتور AI، PDF استاندارد چاپ و راهنمای راهبری',
    guidelinesTitle: 'راهنمای استفاده و ضوابط اجرایی',
    guidelines: defaultGuidelines.value,
    contactCta: 'نیاز به راهنمایی بیشتر یا طراحی قالب اختصاصی دارید؟',
    contactBtn: 'تماس با واحد لیتوگرافی و طراحی'
  }
})

const currentResource = computed(() => {
  const lang = (language.value || 'FA').toLowerCase()
  const fb = fallbackResource.value
  const dynamicUi = ui.value || {}
  const hasPersian = (v: any) => typeof v === 'string' && /[\u0600-\u06FF]/.test(v)
  const hasPersianOnly = (v: any) => typeof v === 'string' && /[پچژگکی]|راهنمای|بسته‌بندی|قالب‌های|لیتوگرافی/.test(v)
  const isWrongLang = (v: any) => (lang === 'en' && hasPersian(v)) || (lang === 'ar' && hasPersianOnly(v))
  if (dynamicUi && Object.keys(dynamicUi).length > 0 && dynamicUi.title && !isWrongLang(dynamicUi.title)) {
    return {
      ...fb,
      ...dynamicUi,
      guidelines: Array.isArray(dynamicUi.guidelines) && dynamicUi.guidelines.length > 0 && !dynamicUi.guidelines.some(isWrongLang)
        ? dynamicUi.guidelines
        : fb.guidelines
    }
  }
  return fb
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
  title: computed(() => `${currentResource.value.title} | ${tr('مرکز دانلود و راهنمای فنی نجم', 'Najm Technical Resources', 'مركز الموارد الفنية - نجم')}`),
  description: computed(() => currentResource.value.description),
  type: 'resource',
  slug: computed(() => `resources/${slug.value}`)
})
</script>

