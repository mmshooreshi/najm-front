<!-- pages/services/box-mockup.vue -->
<template>
  <div :dir="isRTL ? 'rtl' : 'ltr'" class="min-h-[100svh] pt-6 sm:pt-12 pb-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-8 sm:space-y-10 bg-najmback">
    <!-- Breadcrumbs -->
    <nav class="flex items-center gap-2 text-xs text-gray-500" :class="isRTL ? 'text-right' : 'text-left'">
      <NuxtLink :to="localePath('/')" class="hover:text-najmgreen transition">{{ tr('خانه', 'Home', 'الرئيسية') }}</NuxtLink>
      <span>/</span>
      <NuxtLink :to="localePath('/services')" class="hover:text-najmgreen transition">{{ tr('خدمات', 'Services', 'الخدمات') }}</NuxtLink>
      <span>/</span>
      <span class="text-gray-800 font-medium">{{ pageData.heroTitle }}</span>
    </nav>

    <!-- Hero Card -->
    <section class="bg-white rounded-3xl p-6 sm:p-10 shadow-xs border border-najmborder/40 space-y-6" :class="isRTL ? 'text-right' : 'text-left'">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div class="lg:col-span-7 space-y-3">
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
        <figure class="lg:col-span-5 rounded-2xl overflow-hidden border border-najmborder/40 bg-[#bfb8ac]/30 shadow-xs">
          <img
            src="/images/services/box-mockup/white-mockups-trio.avif"
            :alt="heroMockupAlt"
            class="w-full h-full object-cover aspect-[2/1]"
            loading="eager"
            decoding="async"
          />
        </figure>
      </div>

      <!-- Turnaround & E-flute Highlight Boxes -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-1.5">
          <div class="text-xs font-extrabold text-najmgreen flex items-center gap-1.5">
            <Icon name="mdi:clock-fast" class="w-4 h-4" />
            <span>{{ tr('زمان ساخت ماکت', 'Mockup Turnaround', 'مدة تجهيز الماكيت') }}</span>
          </div>
          <p class="text-xs sm:text-sm text-gray-800 leading-relaxed font-medium" v-editable="'turnaround'">
            {{ pageData.turnaround }}
          </p>
        </div>

        <div class="p-4 sm:p-5 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-1.5">
          <div class="text-xs font-extrabold text-amber-800 flex items-center gap-1.5">
            <Icon name="mdi:information-outline" class="w-4 h-4" />
            <span>{{ tr('نکته دربارهٔ ماکت ای‌فلوت و بدون چاپ', 'E-Flute & Unprinted Note', 'ملاحظة حول ماكيت E-Flute وغير المطبوع') }}</span>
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
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div class="lg:col-span-8 space-y-5">
          <h2 class="text-lg sm:text-xl font-extrabold text-gray-900 text-d4" v-editable="'stepsTitle'">
            {{ pageData.stepsTitle }}
          </h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
        </div>
        <figure class="lg:col-span-4 rounded-2xl overflow-hidden border border-najmborder/40 bg-[#bfb8ac]/30 flex flex-col">
          <img
            src="/images/services/box-mockup/white-mockup-window-box.avif"
            :alt="windowBoxCaption"
            class="w-full aspect-square object-cover"
            loading="lazy"
            decoding="async"
          />
          <figcaption class="px-3.5 py-2.5 bg-white border-t border-najmborder/30 text-xs font-bold text-gray-800 text-center">
            {{ windowBoxCaption }}
          </figcaption>
        </figure>
      </div>
    </section>

    <!-- Real Box Mockup & Die-Cut Portfolio -->
    <section class="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-najmborder/40 space-y-5" :class="isRTL ? 'text-right' : 'text-left'">
      <div class="flex items-center justify-between gap-4 flex-wrap">
        <div class="space-y-1">
          <h2 class="text-lg sm:text-xl font-extrabold text-gray-900 text-d4">
            {{ isRTL ? 'نمونه‌های واقعی ماکت و گسترده دایکات در چاپ نجم' : 'Real Box Mockups & Flat Die-Cuts' }}
          </h2>
          <p class="text-xs sm:text-sm text-gray-500">
            {{ isRTL ? 'تبدیل خط تیغ و گسترده دوبعدی به جعبه واقعی پیش از چاپ انبوه' : 'Real structural samples from flat die-cut layout to folded 3D carton' }}
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <figure
          v-for="whiteItem in whiteMockupSamples"
          :key="whiteItem.id"
          class="rounded-2xl border border-najmborder/40 bg-[#F7F9FA] overflow-hidden flex flex-col"
        >
          <div class="aspect-square relative overflow-hidden">
            <img
              :src="whiteItem.src"
              :alt="whiteItem.alt[langKey]"
              class="w-full h-full object-cover"
              loading="lazy"
              decoding="async"
            />
          </div>
          <figcaption class="p-3.5 bg-white border-t border-najmborder/30 flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-gray-800 truncate">{{ whiteItem.caption[langKey] }}</span>
          </figcaption>
        </figure>
        <div
          v-for="item in mockupSamples"
          :key="item.id"
          class="rounded-2xl border border-najmborder/40 bg-[#F7F9FA] overflow-hidden flex flex-col"
        >
          <div class="aspect-square p-3 relative">
            <ResponsivePortfolioImage
              :folder="item.folder"
              :prefix="item.prefix"
              :frame="activeFrames[item.id] || item.frames[0]"
              :alt="item.alt[langKey]"
              sizes="(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 340px"
            />
          </div>
          <div class="p-3.5 bg-white border-t border-najmborder/30 flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-gray-800 truncate">{{ item.title[langKey] }}</span>
            <div v-if="item.frames.length > 1" class="flex items-center gap-1 shrink-0">
              <button
                v-for="(fr, fIdx) in item.frames"
                :key="fr"
                type="button"
                @click="activeFrames[item.id] = fr"
                class="px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer"
                :class="(activeFrames[item.id] || item.frames[0]) === fr ? 'bg-najmgreen text-white' : 'bg-najmgrey text-gray-600 hover:bg-gray-200'"
              >
                {{ toFa(fIdx + 1) }}
              </button>
            </div>
          </div>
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
import { computed, reactive } from 'vue'
import { usePageUI } from '~/composables/ui/usePageUI'
import { useAdminEditable } from '~/composables/useAdminEditable'
import { useLocale } from '~/composables/useLocale'
import { useAppSeo } from '~/composables/useAppSeo'
import ContextualFlowLinks from '~/components/seo/ContextualFlowLinks.vue'
import ResponsivePortfolioImage from '~/components/ResponsivePortfolioImage.vue'
import defaultSchema from '~/schemas/services-box-mockup-ui.json'

definePageMeta({
  layout: 'default'
})

const { language, localePath, tr } = useLocale()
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

const activeFrames = reactive<Record<string, string>>({})

const heroMockupAlt = computed(() =>
  tr(
    'ماکت‌های سفید جعبه، ساخت چاپ نجم',
    'White box mockups crafted by Najm Printing',
    'نماذج بيضاء للعلب من تصنيع مطبعة نجم'
  )
)

const windowBoxCaption = computed(() =>
  tr(
    'ماکت دست‌ساز جعبهٔ پنجره‌دار',
    'Handmade white window box mockup',
    'نموذج أبيض يدوي لعلبة ذات نافذة'
  )
)

const whiteMockupSamples = [
  {
    id: 'white-keyboard',
    src: '/images/services/box-mockup/white-mockup-keyboard-box.avif',
    caption: {
      FA: 'ماکت سفید جعبهٔ کیبوردی',
      EN: 'White mailer (roll-end tuck front) box mockup',
      AR: 'نموذج أبيض لعلبة كيبوردية (قابلة للطي)'
    },
    alt: {
      FA: 'ماکت سفید جعبهٔ کیبوردی — ساخت چاپ نجم',
      EN: 'White mailer box mockup crafted by Najm Printing',
      AR: 'نموذج أبيض لعلبة كيبوردية — مطبعة نجم'
    }
  },
  {
    id: 'white-lid-base',
    src: '/images/services/box-mockup/white-mockup-lid-base-box.avif',
    caption: {
      FA: 'ماکت سفید جعبهٔ کف و در',
      EN: 'White two-piece lid and base box mockup',
      AR: 'نموذج أبيض لعلبة بغطاء وقاعدة'
    },
    alt: {
      FA: 'ماکت سفید جعبهٔ کف و در — ساخت چاپ نجم',
      EN: 'White two-piece lid and base box mockup crafted by Najm Printing',
      AR: 'نموذج أبيض لعلبة بغطاء وقاعدة — مطبعة نجم'
    }
  }
]

const mockupSamples = [
  {
    id: '35',
    folder: 'luxury-perfume-box-diecut-35',
    prefix: 'najm-luxury-perfume-box-diecut',
    frames: ['01', '03', '06'],
    title: { FA: 'جعبه عطر لوکس + گسترده دایکات', EN: 'Luxury Perfume Carton & Die-Cut', AR: 'علبة عطر فاخرة ومخطط التقطيع' },
    alt: {
      FA: 'جعبه لوکس عطر و ادکلن به همراه گسترده دایکات و ماکت بسته‌بندی — چاپ نجم',
      EN: 'Luxury perfume folding carton with flat die-cut layout by Najm Printing',
      AR: 'علبة عطر فاخرة مع مخطط التقطيع المسطح — مطبعة نجم'
    }
  },
  {
    id: '05',
    folder: 'pencil-shaped-folding-box-05',
    prefix: 'najm-pencil-shaped-folding-box',
    frames: ['01', '02', '05'],
    title: { FA: 'ماکت سفید تا فرم فانتزی مدادی', EN: 'White Mockup to 3D Pencil Box', AR: 'ماكيت أبيض إلى علبة قلم رصاص' },
    alt: {
      FA: 'جعبه فانتزی مدادی شکل از گسترده دایکات تا فرم نهایی — چاپ نجم',
      EN: 'Creative pencil-shaped die-cut folding box from flat sheet to 3D by Najm Printing',
      AR: 'علبة مبتكرة على شكل قلم رصاص من التقطيع المسطح إلى الشكل النهائي — مطبعة نجم'
    }
  },
  {
    id: '36',
    folder: 'instant-coffee-dispenser-box-36',
    prefix: 'najm-instant-coffee-dispenser-box',
    frames: ['01', '03', '05'],
    title: { FA: 'جعبه استند ساشه قهوه + دایکات', EN: 'Coffee Dispenser Carton & Die-Cut', AR: 'علبة موزّع قهوة ومخطط التقطيع' },
    alt: {
      FA: 'جعبه بسته‌بندی ساشه قهوه فوری با چاپ مشکی و نارنجی و گسترده دایکات — چاپ نجم',
      EN: 'Instant coffee sachet dispenser packaging box and flat die-cut by Najm Printing',
      AR: 'علبة تغليف قهوة سريعة التحضير مع مخطط التقطيع — مطبعة نجم'
    }
  },
  {
    id: '33',
    folder: 'kids-carry-handle-box-33',
    prefix: 'najm-kids-carry-handle-box',
    frames: ['01', '03', '07'],
    title: { FA: 'جعبه دسته‌دار کودک (گسترده تا بسته)', EN: 'Kids Carry-Handle Structural Box', AR: 'علبة أطفال بمقبض حمل' },
    alt: {
      FA: 'جعبه آموزشی کودک با دسته حمل و چاپ افست رنگی — تولید چاپ نجم',
      EN: 'Custom die-cut kids educational carry-handle suitcase box by Najm Printing',
      AR: 'علبة تعليمية للأطفال بمقبض حمل وطباعة أوفست ملونة — مطبعة نجم'
    }
  },
  {
    id: '09',
    folder: 'pharma-folding-carton-diecut-09',
    prefix: 'najm-pharma-folding-carton-diecut',
    frames: ['01', '02'],
    title: { FA: 'جعبه دارویی ایندربرد + خط تیغ دقیق', EN: 'Pharma Carton + Precision Die-Cut', AR: 'علبة دوائية مع مخطط التقطيع' },
    alt: {
      FA: 'جعبه دارویی و بهداشتی به همراه گسترده دایکات استاندارد — چاپ نجم',
      EN: 'Pharmaceutical folding carton box with precision die-cut sheet by Najm Printing',
      AR: 'علبة أدوية قابلة للطي مع مخطط التقطيع الدقيق — مطبعة نجم'
    }
  },
  {
    id: '21',
    folder: 'cosmetic-tuck-end-box-diecut-21',
    prefix: 'najm-cosmetic-tuck-end-box-diecut',
    frames: ['01', '03'],
    title: { FA: 'گسترده دایکات جعبه‌های آرایشی', EN: 'Cosmetic Tuck-End Die-Cut Layouts', AR: 'مخططات تقطيع علب التجميل' },
    alt: {
      FA: 'گسترده دایکات جعبه آرایشی و بهداشتی در رنگ‌های پاستلی و مشکی مات — چاپ نجم',
      EN: 'Cosmetic tuck-end carton die-cut layouts in pastel and matte black by Najm Printing',
      AR: 'مخططات تقطيع علب مستحضرات التجميل بألوان باستيل وأسود مطفي — مطبعة نجم'
    }
  }
]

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
  faqItems: computed(() => pageData.value.faqs)
})
</script>
