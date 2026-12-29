<!-- pages/history.vue -->
<template>
  <div :dir="isRTL ? 'rtl' : 'ltr'" class="min-h-[100svh] bg-najmback pb-20 sm:pb-28 text-gray-800">
    <!-- Hero Header -->
    <header class="pt-6 sm:pt-12 pb-8 sm:pb-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center space-y-3 sm:space-y-4">
      <span class="inline-block px-3.5 py-1 sm:px-4 sm:py-1.5 rounded-full text-xs font-bold bg-najmgreen/10 text-najmgreen border border-najmgreen/20 text-d4">
        {{ ui?.stats || tr('از ۱۳۹۳ تا امروز • مسیر رشد مجتمع چاپ نجم', 'Since 2014 (1393) • Najm Printing Growth Journey', 'منذ ٢٠١٤ (١٣٩٣) • مسيرة نمو مجمع نجم للطباعة') }}
      </span>
      <h1 class="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 leading-tight text-d4">
        {{ ui?.title || tr('تاریخچه و مسیر تکامل چاپ و بسته‌بندی نجم', 'History & Evolution of Najm Printing & Packaging', 'تاريخ ومسيرة تطور مجمع نجم للطباعة والتغليف') }}
      </h1>
      <p class="text-xs sm:text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">
        {{ ui?.subtitle || tr('داستان تبدیل یک کارگاه چاپ دقیق به یکی از مجهزترین مجتمع‌های چاپ افست و بسته‌بندی تخصصی کشور با اتکا به کیفیت، صداقت و فناوری روز دنیا.', 'How Najm grew from a dedicated sheetfed press workshop into a specialized industrial offset printing and packaging complex.', 'قصة تطور ورشة طباعة دقيقة إلى واحد من أبرز المجمعات الصناعية للطباعة الأوفست والتغليف المتخصص.') }}
      </p>
    </header>

    <!-- Timeline Journey (Mobile-First Responsive Timeline) -->
    <main class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
      <div
        class="relative space-y-12 sm:space-y-16"
        :class="isRTL ? 'border-r-2 border-najmgreen/20 pr-4 sm:pr-10 mr-2 sm:mr-8' : 'border-l-2 border-najmgreen/20 pl-4 sm:pl-10 ml-2 sm:ml-8'"
      >
        <article v-for="(m, idx) in localizedMilestones" :key="idx" class="relative group">
          <div
            class="absolute top-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center"
            :class="[
              isRTL ? '-right-[23px] sm:-right-[49px]' : '-left-[23px] sm:-left-[49px]',
              m.current
                ? 'bg-najmgreen border-3 sm:border-4 border-emerald-200 shadow-md'
                : 'bg-white border-3 sm:border-4 border-najmgreen shadow-xs'
            ]"
          >
            <div v-if="m.current" class="w-2 h-2 rounded-full bg-white animate-ping"></div>
            <div v-else class="w-1.5 h-1.5 rounded-full bg-najmgreen"></div>
          </div>
          <div class="space-y-2.5" :class="isRTL ? 'text-right' : 'text-left'">
            <div class="flex items-center gap-2 sm:gap-3 flex-wrap">
              <span
                class="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-lg sm:rounded-xl text-white text-[11px] sm:text-xs font-bold font-mono"
                :class="m.current ? 'bg-emerald-600' : 'bg-najmgreen'"
              >{{ m.year }}</span>
              <span class="text-[11px] sm:text-xs font-bold text-d4" :class="m.current ? 'text-emerald-800' : 'text-gray-500'">{{ m.tag }}</span>
            </div>
            <h2 class="text-base sm:text-2xl font-bold text-gray-900 text-d4">{{ m.title }}</h2>
            <p class="text-xs sm:text-sm text-gray-600 leading-relaxed max-w-3xl">{{ m.desc }}</p>
          </div>
        </article>
      </div>
    </main>

    <!-- Bottom CTA Bar -->
    <section class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20">
      <div class="bg-najmgreen text-white rounded-3xl p-6 sm:p-12 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div class="space-y-2" :class="isRTL ? 'text-right' : 'text-left'">
          <h3 class="text-lg sm:text-2xl font-bold text-d4">{{ ui?.ctaTitle || tr('پروژه چاپ یا بسته‌بندی بعدی خود را با ما آغاز کنید', 'Start Your Next Packaging & Print Project With Us', 'ابدأ مشروعك القادم للطباعة والتغليف معنا') }}</h3>
          <p class="text-xs text-emerald-100">{{ ui?.ctaDescription || tr('کارشناسان ما آماده ارائه مشاوره فنی در انتخاب متریال و بهینه‌سازی فرم‌های چاپی هستند.', 'Our technical engineers are ready to consult on structural design, materials, and print optimization.', 'مهندسونا مستعدون لتقديم الاستشارة الفنية لاختيار الخامات وتحسين قوالب الطباعة.') }}</p>
        </div>
        <NuxtLink
          :to="localePath('/contact')"
          class="w-full sm:w-auto text-center px-7 py-3 rounded-2xl bg-white text-najmgreen font-bold text-xs hover:bg-emerald-50 transition whitespace-nowrap shadow-xs text-d4"
        >
          {{ ui?.ctaBtn || tr('تماس و استعلام پروژه', 'Contact & Project Inquiries', 'تواصل وطلب عرض سعر') }}
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { usePageUI } from '~/composables/ui/usePageUI'
import { useLocale } from '~/composables/useLocale'
import { useAppSeo } from '~/composables/useAppSeo'

definePageMeta({
  name: 'تاریخچه مجتمع چاپ نجم',
  layout: 'default'
})

const { language, localePath, tr } = useLocale()
const isRTL = computed(() => language.value === 'FA' || language.value === 'AR')

const { ui } = usePageUI('history')

const localizedMilestones = computed(() => [
  {
    year: tr('۱۳۹۳', '2014 (1393)', '٢٠١٤ (١٣٩٣)'),
    tag: tr('شروع فعالیت', 'Foundation', 'تأسيس المجمع'),
    title: tr('تأسیس با یک دستگاه دو ورقی و دستگاه صحافی', 'Founded with a 2-Sheet Offset Press & Binding Line', 'التأسيس بماكينة طباعة ثنائية الورق وماكينة تجليد'),
    desc: tr('آغاز فعالیت رسمی مجتمع چاپ نجم با یک دستگاه چاپ افست دو ورقی و دستگاه صحافی.', 'Official launch of Najm Printing Complex with our first 2-sheet offset press and binding unit.', 'الانطلاق الرسمي لمجمع نجم للطباعة بماكينة أوفست ثنائية الورق ووحدة تجليد.'),
    current: false
  },
  {
    year: tr('۱۳۹۵', '2016 (1395)', '٢٠١٦ (١٣٩٥)'),
    tag: tr('توسعه خط چاپ', 'Pressroom Expansion', 'توسعة خط الطباعة'),
    title: tr('افزودن دستگاه دو ورقی دوم', 'Installation of Second 2-Sheet Press', 'إضافة ماكينة ثنائية الورق ثانية'),
    desc: tr('افزایش ظرفیت تولید چاپ افست ورقی با نصب دستگاه دو ورقی دوم.', 'Expanded sheetfed offset capacity by commissioning a second 2-sheet press.', 'زيادة الطاقة الإنتاجية للطباعة الأوفست بتركيب الماكينة الثانية.'),
    current: false
  },
  {
    year: tr('۱۳۹۶', '2017 (1396)', '٢٠١٧ (١٣٩٦)'),
    tag: tr('خدمات تکمیلی', 'Post-Press Finishing', 'خدمات التشطيب'),
    title: tr('راه‌اندازی دستگاه سلفون', 'In-House Lamination Line Launch', 'تشغيل خط السلوفان الداخلي'),
    desc: tr('تکمیل زنجیره پس از چاپ با افزودن دستگاه سلفون‌کشی داخل مجتمع.', 'Completed our in-house post-press workflow by adding thermal lamination equipment.', 'استكمال سلسلة ما بعد الطباعة بإضافة ماكينة السلوفان داخل المجمع.'),
    current: false
  },
  {
    year: tr('۱۳۹۷', '2018 (1397)', '٢٠١٨ (١٣٩٧)'),
    tag: tr('افزایش مقیاس', 'Scale-Up', 'التوسع الصناعي'),
    title: tr('افزودن دستگاه چهار و نیم ورقی', 'Commissioning of 4.5-Sheet Offset Press', 'إضافة ماكينة أوفست ٤٫٥ ورق'),
    desc: tr('تجهیز مجتمع به دستگاه چاپ افست چهار و نیم ورقی برای پروژه‌های با ابعاد و تیراژ بالاتر.', 'Equipped the facility with a 4.5-sheet offset press for larger-format and higher-volume packaging runs.', 'تجهيز المجمع بماكينة أوفست كبيرة للمشاريع ذات المقاسات والكميات الأكبر.'),
    current: false
  },
  {
    year: tr('۱۴۰۵', '2026 (1405)', '٢٠٢٦ (١٤٠٥)'),
    tag: tr('امروز', 'Today', 'اليوم'),
    title: tr('ادامه کار با بهترین کیفیت چاپ', 'Continued Commitment to Print Quality', 'الاستمرار بأعلى معايير جودة الطباعة'),
    desc: tr('ادامه فعالیت مجتمع چاپ و بسته‌بندی نجم با تمرکز بر کیفیت، نظارت دقیق و پاسخگویی مستمر به مشتریان.', 'Continuing industrial printing and packaging operations with close quality supervision and responsive customer support.', 'مواصلة أعمال الطباعة والتغليف بالتركيز على الجودة والرقابة الدقيقة وخدمة العملاء.'),
    current: true
  }
])

useAppSeo({
  title: computed(() => ui.value?.title || tr('تاریخچه و مسیر تکامل چاپ و بسته‌بندی نجم', 'History & Evolution of Najm Printing & Packaging', 'تاريخ ومسيرة تطور مجمع نجم للطباعة والتغليف')),
  description: computed(() => ui.value?.subtitle || tr('داستان تبدیل یک کارگاه چاپ دقیق به یکی از مجهزترین مجتمع‌های چاپ افست و بسته‌بندی تخصصی کشور.', 'How Najm grew from a dedicated sheetfed press workshop into a specialized industrial offset printing and packaging complex.', 'قصة تطور ورشة طباعة دقيقة إلى واحد من أبرز المجمعات الصناعية للطباعة الأوفست والتغليف المتخصص.')),
  type: 'about',
  slug: 'history'
})
</script>
