<!-- pages/history.vue -->
<template>
  <div dir="rtl" class="min-h-[100svh] bg-najmback pb-20 sm:pb-28 text-gray-800">
    <!-- Hero Header -->
    <header class="pt-6 sm:pt-12 pb-8 sm:pb-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center space-y-3 sm:space-y-4">
      <span class="inline-block px-3.5 py-1 sm:px-4 sm:py-1.5 rounded-full text-xs font-bold bg-najmgreen/10 text-najmgreen border border-najmgreen/20 text-d4">
        {{ ui?.stats || 'از ۱۳۹۳ تا امروز • مسیر رشد مجتمع چاپ نجم' }}
      </span>
      <h1 class="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 leading-tight text-d4">
        {{ ui?.title || 'تاریخچه و مسیر تکامل چاپ و بسته‌بندی نجم' }}
      </h1>
      <p class="text-xs sm:text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">
        {{ ui?.subtitle || 'داستان تبدیل یک کارگاه لیتوگرافی دقیق به یکی از مجهزترین مجتمع‌های چاپ افست و بسته‌بندی تخصصی کشور با اتکا به کیفیت، صداقت و فناوری روز دنیا.' }}
      </p>
    </header>

    <!-- Timeline Journey (Mobile-First Responsive Timeline) -->
    <main class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="relative border-r-2 border-najmgreen/20 pr-4 sm:pr-10 mr-2 sm:mr-8 space-y-12 sm:space-y-16">
        <!-- Milestone 1: 1393 -->
        <article class="relative group">
          <div class="absolute -right-[23px] sm:-right-[49px] top-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white border-3 sm:border-4 border-najmgreen flex items-center justify-center shadow-xs">
            <div class="w-1.5 h-1.5 rounded-full bg-najmgreen"></div>
          </div>
          <div class="space-y-2.5 text-right">
            <div class="flex items-center gap-2 sm:gap-3 flex-wrap">
              <span class="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-lg sm:rounded-xl bg-najmgreen text-white text-[11px] sm:text-xs font-bold font-mono">۱۳۹۳</span>
              <span class="text-[11px] sm:text-xs text-gray-500 font-bold text-d4">شروع فعالیت</span>
            </div>
            <h2 class="text-base sm:text-2xl font-bold text-gray-900 text-d4">تأسیس با یک دستگاه دو ورقی و دستگاه صحافی</h2>
            <p class="text-xs sm:text-sm text-gray-600 leading-relaxed max-w-3xl">آغاز فعالیت رسمی مجتمع چاپ نجم با یک دستگاه چاپ افست دو ورقی و دستگاه صحافی.</p>
          </div>
        </article>

        <!-- Milestone 2: 1395 -->
        <article class="relative group">
          <div class="absolute -right-[23px] sm:-right-[49px] top-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white border-3 sm:border-4 border-najmgreen flex items-center justify-center shadow-xs">
            <div class="w-1.5 h-1.5 rounded-full bg-najmgreen"></div>
          </div>
          <div class="space-y-2.5 text-right">
            <div class="flex items-center gap-2 sm:gap-3 flex-wrap">
              <span class="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-lg sm:rounded-xl bg-najmgreen text-white text-[11px] sm:text-xs font-bold font-mono">۱۳۹۵</span>
              <span class="text-[11px] sm:text-xs text-gray-500 font-bold text-d4">توسعه خط چاپ</span>
            </div>
            <h2 class="text-base sm:text-2xl font-bold text-gray-900 text-d4">افزودن دستگاه دو ورقی دوم</h2>
            <p class="text-xs sm:text-sm text-gray-600 leading-relaxed max-w-3xl">افزایش ظرفیت تولید چاپ افست ورقی با نصب دستگاه دو ورقی دوم.</p>
          </div>
        </article>

        <!-- Milestone 3: 1396 -->
        <article class="relative group">
          <div class="absolute -right-[23px] sm:-right-[49px] top-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white border-3 sm:border-4 border-najmgreen flex items-center justify-center shadow-xs">
            <div class="w-1.5 h-1.5 rounded-full bg-najmgreen"></div>
          </div>
          <div class="space-y-2.5 text-right">
            <div class="flex items-center gap-2 sm:gap-3 flex-wrap">
              <span class="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-lg sm:rounded-xl bg-najmgreen text-white text-[11px] sm:text-xs font-bold font-mono">۱۳۹۶</span>
              <span class="text-[11px] sm:text-xs text-gray-500 font-bold text-d4">خدمات تکمیلی</span>
            </div>
            <h2 class="text-base sm:text-2xl font-bold text-gray-900 text-d4">راه‌اندازی دستگاه سلفون</h2>
            <p class="text-xs sm:text-sm text-gray-600 leading-relaxed max-w-3xl">تکمیل زنجیره پس از چاپ با افزودن دستگاه سلفون‌کشی داخل مجتمع.</p>
          </div>
        </article>

        <!-- Milestone 4: 1397 -->
        <article class="relative group">
          <div class="absolute -right-[23px] sm:-right-[49px] top-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white border-3 sm:border-4 border-najmgreen flex items-center justify-center shadow-xs">
            <div class="w-1.5 h-1.5 rounded-full bg-najmgreen"></div>
          </div>
          <div class="space-y-2.5 text-right">
            <div class="flex items-center gap-2 sm:gap-3 flex-wrap">
              <span class="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-lg sm:rounded-xl bg-najmgreen text-white text-[11px] sm:text-xs font-bold font-mono">۱۳۹۷</span>
              <span class="text-[11px] sm:text-xs text-gray-500 font-bold text-d4">افزایش مقیاس</span>
            </div>
            <h2 class="text-base sm:text-2xl font-bold text-gray-900 text-d4">افزودن دستگاه چهار و نیم ورقی</h2>
            <p class="text-xs sm:text-sm text-gray-600 leading-relaxed max-w-3xl">تجهیز مجتمع به دستگاه چاپ افست چهار و نیم ورقی برای پروژه‌های با ابعاد و تیراژ بالاتر.</p>
          </div>
        </article>

        <!-- Milestone 5: 1405 -->
        <article class="relative group">
          <div class="absolute -right-[23px] sm:-right-[49px] top-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-najmgreen border-3 sm:border-4 border-emerald-200 flex items-center justify-center shadow-md">
            <div class="w-2 h-2 rounded-full bg-white animate-ping"></div>
          </div>
          <div class="space-y-2.5 text-right">
            <div class="flex items-center gap-2 sm:gap-3 flex-wrap">
              <span class="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-lg sm:rounded-xl bg-emerald-600 text-white text-[11px] sm:text-xs font-bold font-mono">۱۴۰۵</span>
              <span class="text-[11px] sm:text-xs text-emerald-800 font-bold text-d4">امروز</span>
            </div>
            <h2 class="text-base sm:text-2xl font-bold text-gray-900 text-d4">ادامه کار با بهترین کیفیت چاپ</h2>
            <p class="text-xs sm:text-sm text-gray-600 leading-relaxed max-w-3xl">ادامه فعالیت مجتمع چاپ و بسته‌بندی نجم با تمرکز بر کیفیت، نظارت دقیق و پاسخگویی مستمر به مشتریان.</p>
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

useAppSeo({
  title: computed(() => ui.value?.title || 'تاریخچه و مسیر تکامل چاپ و بسته‌بندی نجم'),
  description: computed(() => ui.value?.subtitle || 'داستان تبدیل یک کارگاه لیتوگرافی دقیق به یکی از مجهزترین مجتمع‌های چاپ افست و بسته‌بندی تخصصی کشور.'),
  type: 'about',
  slug: 'history'
})
</script>
