<!-- pages/services/box-mockup.vue -->
<template>
  <div :dir="isRTL ? 'rtl' : 'ltr'" class="min-h-screen pt-24 pb-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-10 bg-najmback">
    <!-- Breadcrumbs -->
    <nav class="flex items-center gap-2 text-xs text-gray-500" :class="isRTL ? 'text-right' : 'text-left'">
      <NuxtLink :to="localePath('/')" class="hover:text-najmgreen transition">{{ isRTL ? 'خانه' : 'Home' }}</NuxtLink>
      <span>/</span>
      <NuxtLink :to="localePath('/services')" class="hover:text-najmgreen transition">{{ isRTL ? 'خدمات' : 'Services' }}</NuxtLink>
      <span>/</span>
      <span class="text-gray-800 font-medium">{{ pageData.heroTitle }}</span>
    </nav>

    <!-- Hero Card -->
    <section class="bg-white rounded-3xl p-6 sm:p-10 shadow-xs border border-najmborder/40 space-y-6" :class="isRTL ? 'text-right' : 'text-left'">
      <div class="space-y-3">
        <span class="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-najmgreen border border-najmgreen/20">
          <Icon name="mdi:cube-outline" class="w-4 h-4" />
          <span v-editable="'eyebrow'">{{ pageData.eyebrow }}</span>
        </span>
        <h1 class="text-2xl sm:text-4xl font-black text-gray-900 text-d4 leading-tight" v-editable="'heroTitle'">
          {{ pageData.heroTitle }}
        </h1>
        <p class="text-sm sm:text-base text-gray-600 leading-relaxed max-w-3xl" v-editable="'intro'">
          {{ pageData.intro }}
        </p>
      </div>

      <!-- Turnaround & E-flute Highlight Boxes -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-1.5">
          <div class="text-xs font-extrabold text-najmgreen flex items-center gap-1.5">
            <Icon name="mdi:clock-fast" class="w-4 h-4" />
            <span>{{ isRTL ? 'زمان ساخت ماکت' : 'Mockup Turnaround' }}</span>
          </div>
          <p class="text-xs sm:text-sm text-gray-800 leading-relaxed font-medium" v-editable="'turnaround'">
            {{ pageData.turnaround }}
          </p>
        </div>

        <div class="p-4 sm:p-5 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-1.5">
          <div class="text-xs font-extrabold text-amber-800 flex items-center gap-1.5">
            <Icon name="mdi:information-outline" class="w-4 h-4" />
            <span>{{ isRTL ? 'نکته دربارهٔ ماکت ای‌فلوت و بدون چاپ' : 'E-Flute & Unprinted Note' }}</span>
          </div>
          <p class="text-xs sm:text-sm text-gray-700 leading-relaxed" v-editable="'efluteNote'">
            {{ pageData.efluteNote }}
          </p>
        </div>
      </div>

      <!-- Primary CTA -->
      <div class="flex flex-wrap items-center gap-3 pt-1">
        <NuxtLink
          :to="localePath('/consultation')"
          data-track="box-mockup-cta-request"
          data-telemetry-label="درخواست ماکت جعبه"
          data-telemetry-cat="conversion"
          class="px-6 py-3.5 rounded-2xl bg-najmgreen hover:bg-emerald-800 text-white font-bold text-sm shadow-sm transition inline-flex items-center gap-2 text-d4"
        >
          <Icon name="mdi:cube-send" class="w-4 h-4" />
          <span v-editable="'ctaLabel'">{{ pageData.ctaLabel }}</span>
        </NuxtLink>
        <NuxtLink
          :to="localePath('/products/packaging/boxes')"
          data-track="box-mockup-link-boxes"
          data-telemetry-label="لینک به چاپ جعبه مقوایی"
          data-telemetry-cat="navigation"
          class="px-5 py-3.5 rounded-2xl bg-najmgrey hover:bg-gray-200 text-gray-800 font-bold text-xs sm:text-sm transition inline-flex items-center gap-2 text-d4"
        >
          <span>{{ boxesLinkLabel }}</span>
        </NuxtLink>
      </div>
    </section>

    <!-- Why Mockup + Real Case Study -->
    <section class="grid grid-cols-1 md:grid-cols-2 gap-6" :class="isRTL ? 'text-right' : 'text-left'">
      <div class="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-najmborder/40 space-y-4">
        <h2 class="text-lg sm:text-xl font-extrabold text-gray-900 text-d4" v-editable="'whyTitle'">
          {{ pageData.whyTitle }}
        </h2>
        <ul class="space-y-3">
          <li
            v-for="(item, idx) in pageData.whyItems"
            :key="idx"
            class="flex items-start gap-2.5 text-sm text-gray-700 leading-relaxed"
          >
            <Icon name="mdi:check-circle-outline" class="w-5 h-5 text-najmgreen shrink-0 mt-0.5" />
            <span v-editable="`whyItems.${idx}`">{{ item }}</span>
          </li>
        </ul>
      </div>

      <div class="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-najmborder/40 space-y-4 flex flex-col justify-between">
        <div class="space-y-3">
          <span class="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-najmgrey text-gray-700">
            {{ isRTL ? 'تجربهٔ واقعی در چاپ نجم' : 'Real Case Study' }}
          </span>
          <h2 class="text-lg sm:text-xl font-extrabold text-gray-900 text-d4" v-editable="'caseTitle'">
            {{ pageData.caseTitle }}
          </h2>
          <p class="text-sm text-gray-700 leading-relaxed" v-editable="'caseBody'">
            {{ pageData.caseBody }}
          </p>
        </div>

        <div class="p-4 rounded-2xl bg-najmgrey/60 border border-najmborder/40 text-xs text-gray-600 leading-relaxed" v-editable="'whiteDisclaimer'">
          {{ pageData.whiteDisclaimer }}
        </div>
      </div>
    </section>

    <!-- 5-Step Process -->
    <section class="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-najmborder/40 space-y-5" :class="isRTL ? 'text-right' : 'text-left'">
      <h2 class="text-lg sm:text-xl font-extrabold text-gray-900 text-d4" v-editable="'stepsTitle'">
        {{ pageData.stepsTitle }}
      </h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div
          v-for="(step, idx) in pageData.steps"
          :key="idx"
          class="p-4 rounded-2xl bg-najmgrey/50 border border-najmborder/40 space-y-2"
        >
          <span class="w-7 h-7 rounded-xl bg-najmgreen text-white font-bold text-xs flex items-center justify-center font-mono">
            {{ toFa(idx + 1) }}
          </span>
          <p class="text-xs sm:text-sm text-gray-800 leading-relaxed font-medium" v-editable="`steps.${idx}`">
            {{ step }}
          </p>
        </div>
      </div>
    </section>

    <!-- Visible FAQs (SEO + User Clarity) -->
    <section class="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-najmborder/40 space-y-5" :class="isRTL ? 'text-right' : 'text-left'">
      <div class="flex items-center justify-between gap-4 flex-wrap">
        <h2 class="text-lg sm:text-xl font-extrabold text-gray-900 text-d4">
          {{ isRTL ? 'پرسش‌های متداول دربارهٔ ساخت ماکت جعبه' : 'Box Mockup FAQs' }}
        </h2>
        <NuxtLink :to="localePath('/faq')" class="text-xs font-bold text-najmgreen hover:underline">
          {{ isRTL ? 'همهٔ پرسش‌های متداول ←' : 'All FAQs →' }}
        </NuxtLink>
      </div>

      <div class="divide-y divide-gray-100">
        <div v-for="(faq, fIdx) in pageData.faqs" :key="fIdx" class="py-4 space-y-1.5">
          <h3 class="text-sm sm:text-base font-bold text-gray-900 text-d4" v-editable="`faqs.${fIdx}.question`">
            {{ faq.question }}
          </h3>
          <p class="text-xs sm:text-sm text-gray-600 leading-relaxed" v-editable="`faqs.${fIdx}.answer`">
            {{ faq.answer }}
          </p>
        </div>
      </div>
    </section>

    <!-- Contextual Links -->
    <ContextualFlowLinks current-slug="box-mockup" type="service" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { usePageUI } from '~/composables/ui/usePageUI'
import { useAdminEditable } from '~/composables/useAdminEditable'
import { useLocale } from '~/composables/useLocale'
import { useAppSeo } from '~/composables/useAppSeo'
import ContextualFlowLinks from '~/components/seo/ContextualFlowLinks.vue'
import defaultSchema from '~/schemas/services-box-mockup-ui.json'

definePageMeta({
  layout: 'default'
})

const { language, localePath } = useLocale()
const langKey = computed<'FA' | 'EN' | 'AR'>(() => {
  const l = (language.value || 'FA').toUpperCase()
  return l === 'EN' ? 'EN' : l === 'AR' ? 'AR' : 'FA'
})
const isRTL = computed(() => langKey.value === 'FA' || langKey.value === 'AR')

const { ui, allUi } = usePageUI('services-box-mockup')
useAdminEditable('services-box-mockup', allUi)

function toFa(val: number | string) {
  if (langKey.value === 'EN') return String(val)
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

const boxesLinkLabel = computed(() => {
  if (langKey.value === 'EN') return 'View Custom Cardboard Boxes'
  if (langKey.value === 'AR') return 'عرض علب الكرتون المخصصة'
  return 'مشاهدهٔ چاپ جعبه مقوایی اختصاصی'
})

const pageData = computed(() => {
  const base = (defaultSchema as any)[langKey.value] || (defaultSchema as any).FA
  return {
    ...base,
    ...(ui.value || {})
  }
})

useAppSeo({
  title: computed(() => pageData.value.seo?.title || pageData.value.heroTitle),
  description: computed(() => pageData.value.seo?.description || pageData.value.intro),
  type: 'service',
  slug: '/services/box-mockup',
  faqs: computed(() => pageData.value.faqs)
})
</script>
