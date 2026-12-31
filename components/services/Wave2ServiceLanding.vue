<!-- components/services/Wave2ServiceLanding.vue -->
<template>
  <div :dir="isRTL ? 'rtl' : 'ltr'" class="min-h-[100svh] pt-6 sm:pt-12 pb-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-8 sm:space-y-10 bg-najmback">
    <!-- Breadcrumbs -->
    <nav class="flex items-center gap-2 text-xs text-gray-500" :class="isRTL ? 'text-right' : 'text-left'">
      <NuxtLink :to="localePath('/')" class="hover:text-najmgreen transition">{{ tr('خانه', 'Home', 'الرئيسية') }}</NuxtLink>
      <span>/</span>
      <NuxtLink :to="localePath('/services')" class="hover:text-najmgreen transition">{{ tr('خدمات', 'Services', 'الخدمات') }}</NuxtLink>
      <span>/</span>
      <span class="text-gray-800 font-medium">{{ content.h1 }}</span>
    </nav>

    <!-- Hero Section -->
    <section class="bg-white rounded-3xl p-6 sm:p-10 shadow-xs border border-najmborder/40 space-y-5" :class="isRTL ? 'text-right' : 'text-left'">
      <span class="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-najmgreen border border-najmgreen/20">
        <Icon :name="icon" class="w-4 h-4" />
        <span>{{ content.eyebrow }}</span>
      </span>

      <h1 class="text-2xl sm:text-4xl font-black text-gray-900 text-d4 leading-tight">
        {{ content.h1 }}
      </h1>

      <div class="space-y-3 text-sm sm:text-base text-gray-600 leading-relaxed max-w-3xl">
        <p v-for="(p, i) in content.introParagraphs" :key="i">{{ p }}</p>
      </div>

      <div class="flex flex-wrap items-center gap-3 pt-2">
        <NuxtLink
          :to="localePath('/consultation')"
          :data-track="`${trackPrefix}-cta-primary`"
          data-telemetry-cat="conversion"
          class="px-6 py-3.5 rounded-2xl bg-najmgreen hover:bg-emerald-800 text-white font-bold text-sm shadow-sm transition inline-flex items-center gap-2 text-d4"
        >
          <Icon name="mdi:file-document-edit-outline" class="w-4 h-4" />
          <span>{{ content.ctaLabel }}</span>
        </NuxtLink>
        <NuxtLink
          :to="localePath('/services/box-mockup')"
          class="px-5 py-3.5 rounded-2xl bg-najmgrey hover:bg-gray-200 text-gray-800 font-bold text-xs sm:text-sm transition inline-flex items-center gap-2 text-d4"
        >
          <Icon name="mdi:cube-outline" class="w-4 h-4 text-najmgreen" />
          <span>{{ tr('ماکت جعبه پیش از چاپ', 'Pre-Print Box Mockup', 'ماكيت العلبة قبل الطباعة') }}</span>
        </NuxtLink>
      </div>
    </section>

    <!-- Structured Content Sections -->
    <section class="grid grid-cols-1 md:grid-cols-3 gap-5" :class="isRTL ? 'text-right' : 'text-left'">
      <article
        v-for="(sec, idx) in content.sections"
        :key="idx"
        class="bg-white rounded-3xl p-6 shadow-xs border border-najmborder/40 space-y-3 flex flex-col"
      >
        <div class="w-10 h-10 rounded-2xl bg-emerald-50 text-najmgreen flex items-center justify-center">
          <Icon :name="sec.icon" class="w-5 h-5" />
        </div>
        <h2 class="text-base sm:text-lg font-extrabold text-gray-900 text-d4 leading-snug">
          {{ sec.title }}
        </h2>
        <div class="space-y-2.5 text-xs sm:text-sm text-gray-600 leading-relaxed">
          <p v-for="(p, pi) in sec.paragraphs" :key="pi">{{ p }}</p>
        </div>
      </article>
    </section>

    <!-- FAQ Section -->
    <section class="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-najmborder/40 space-y-5" :class="isRTL ? 'text-right' : 'text-left'">
      <h2 class="text-lg sm:text-xl font-extrabold text-gray-900 text-d4">
        {{ tr('پرسش‌های متداول', 'Frequently Asked Questions', 'الأسئلة الشائعة') }}
      </h2>
      <div class="divide-y divide-gray-100">
        <div v-for="(faq, fIdx) in content.faqs" :key="fIdx" class="py-4 first:pt-0 last:pb-0 space-y-1.5">
          <h3 class="text-sm sm:text-base font-bold text-gray-900 text-d4">{{ faq.q }}</h3>
          <p class="text-xs sm:text-sm text-gray-600 leading-relaxed">{{ faq.a }}</p>
        </div>
      </div>
    </section>

    <!-- Bottom CTA Banner -->
    <section class="rounded-3xl bg-najmgreen text-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm" :class="isRTL ? 'text-right' : 'text-left'">
      <div class="space-y-1">
        <h2 class="text-lg sm:text-xl font-extrabold text-d4">{{ content.h1 }}</h2>
        <p class="text-xs sm:text-sm text-emerald-100/90">
          {{ tr('مشخصات، ابعاد و تعداد تقریبی را ارسال کنید تا ساختار و برآورد دقیق بررسی شود.', 'Send your specs, dimensions, and approximate quantity for structure & quote review.', 'أرسل المواصفات والأبعاد والكمية التقريبية لدراسة الهيكل والتسعير.') }}
        </p>
      </div>
      <NuxtLink
        :to="localePath('/consultation')"
        :data-track="`${trackPrefix}-cta-bottom`"
        data-telemetry-cat="conversion"
        class="shrink-0 px-6 py-3.5 rounded-2xl bg-white hover:bg-emerald-50 text-najmgreen font-extrabold text-xs sm:text-sm transition text-d4"
      >
        {{ content.ctaLabel }}
      </NuxtLink>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useLocale } from '~/composables/useLocale'

export interface Wave2ServiceContent {
  eyebrow: string
  h1: string
  introParagraphs: string[]
  sections: Array<{ title: string; icon: string; paragraphs: string[] }>
  faqs: Array<{ q: string; a: string }>
  ctaLabel: string
}

defineProps<{
  content: Wave2ServiceContent
  icon: string
  trackPrefix: string
}>()

const { isRTL, localePath, tr } = useLocale()
</script>
