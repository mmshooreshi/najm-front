<!-- pages/products/applications/[slug].vue -->
<template>
  <div :dir="isRTL ? 'rtl' : 'ltr'" class="min-h-[100svh] pt-6 sm:pt-12 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8 sm:space-y-12">
    <!-- Breadcrumb -->
    <nav class="flex items-center gap-2 text-xs text-gray-500 flex-wrap">
      <NuxtLink :to="localePath('/')" class="hover:text-najmgreen">{{ tr('خانه', 'Home', 'الرئيسية') }}</NuxtLink>
      <span>/</span>
      <NuxtLink :to="localePath('/products')" class="hover:text-najmgreen">{{ tr('محصولات', 'Products', 'المنتجات') }}</NuxtLink>
      <span>/</span>
      <span class="text-gray-400">{{ tr('کاربردها و پکیج‌ها', 'Applications & Packages', 'التطبيقات والباقات') }}</span>
      <span>/</span>
      <span class="text-gray-900 font-semibold break-words" v-editable="'title'">{{ appData.title }}</span>
    </nav>

    <!-- App Hero -->
    <div class="bg-white rounded-3xl p-6 sm:p-12 shadow-xs border border-najmborder/40">
      <div class="max-w-3xl space-y-4" :class="isRTL ? 'text-right' : 'text-left'">
        <span
          class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-najmgreen/10 text-najmgreen border border-najmgreen/20 text-d4 break-words"
          v-editable="'badge'"
        >
          {{ appData.badge }}
        </span>
        <h1
          class="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 tracking-tight text-d4 leading-tight break-words"
          v-editable="'title'"
        >
          {{ appData.title }}
        </h1>
        <p
          class="text-xs sm:text-base text-gray-600 leading-relaxed break-words"
          v-editable="'description'"
        >
          {{ appData.description }}
        </p>
      </div>
    </div>

    <!-- Items in package -->
    <div class="space-y-6">
      <h2
        class="text-xl sm:text-2xl font-bold text-gray-900 text-d4 break-words"
        :class="isRTL ? 'text-right' : 'text-left'"
        v-editable="'itemsTitle'"
      >
        {{ appData.itemsTitle }}
      </h2>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
        <div
          v-for="(item, idx) in (appData.items || [])"
          :key="idx"
          class="bg-white rounded-3xl p-6 shadow-xs border border-najmborder/40 flex flex-col justify-between hover:shadow-md transition-all duration-300"
          :class="isRTL ? 'text-right' : 'text-left'"
        >
          <div>
            <div class="w-10 h-10 rounded-xl bg-najmgrey text-najmgreen flex items-center justify-center mb-4">
              <Icon name="mdi:check-decagram-outline" class="w-5 h-5" />
            </div>
            <h3 class="text-base font-bold text-gray-900 mb-2 text-d4 break-words" v-editable="`items.${idx}.name`">
              {{ item.name }}
            </h3>
            <p class="text-xs sm:text-sm text-gray-600 leading-relaxed mb-4 break-words" v-editable="`items.${idx}.desc`">
              {{ item.desc }}
            </p>
            <div class="p-3 bg-najmgrey/50 border border-najmborder/40 rounded-xl text-xs text-gray-700 font-medium break-words" v-editable="`items.${idx}.feature`">
              {{ tr('ویژگی:', 'Spec:', 'المواصفة:') }} {{ item.feature }}
            </div>
          </div>
          <div class="pt-6 mt-4 border-t border-gray-100">
            <NuxtLink
              :to="localePath('/contact')"
              class="w-full block py-2.5 rounded-xl bg-najmgrey hover:bg-najmgreen hover:text-white text-gray-800 text-xs font-bold text-center transition"
            >
              {{ tr('استعلام این آیتم', 'Inquire About This Item', 'استعلام عن هذا المنتج') }}
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <!-- Call to action -->
    <div class="bg-najmgreen text-white rounded-3xl p-6 sm:p-12 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xs">
      <div class="space-y-2 max-w-xl" :class="isRTL ? 'text-right' : 'text-left'">
        <h3 class="text-xl sm:text-2xl font-bold text-d4 break-words" v-editable="'cta.title'">
          {{ appData.cta?.title }}
        </h3>
        <p class="text-xs sm:text-sm text-emerald-100 leading-relaxed break-words" v-editable="'cta.description'">
          {{ appData.cta?.description }}
        </p>
      </div>
      <NuxtLink
        :to="localePath('/contact')"
        class="px-7 py-3 rounded-2xl bg-white text-najmgreen font-bold text-xs hover:bg-emerald-50 transition shadow-xs whitespace-nowrap"
      >
        <span v-editable="'cta.button'">{{ appData.cta?.button }}</span>
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { usePageUI } from '~/composables/ui/usePageUI'
import { useAdminEditable } from '~/composables/useAdminEditable'
import { useLocale } from '~/composables/useLocale'
import { useAppSeo } from '~/composables/useAppSeo'
import { APPLICATION_CATALOG } from '~/utils/applicationsCatalog'

definePageMeta({
  layout: 'default'
})

const { language, currentLangCode, localePath, tr } = useLocale()
const isRTL = computed(() => language.value === 'FA' || language.value === 'AR')

const route = useRoute()
const slug = computed(() => (route.params.slug as string) || 'office-packaging')
const pageSlug = computed(() => `products-applications-${slug.value}`)

const { ui, allUi } = usePageUI(pageSlug.value)
useAdminEditable(pageSlug.value, allUi)

const applicationSlugTitles: Record<string, { fa: string; en: string; ar: string }> = {
  'office-packaging': {
    fa: 'پکیج سازمانی و ست اداری یکپارچه',
    en: 'Corporate Identity & Office Suite',
    ar: 'باقة الهوية المؤسسية والمكتبية'
  },
  'exhibition-bundle': {
    fa: 'پکیج نمایشگاهی و رویدادهای تجاری',
    en: 'Trade Show & Event Marketing Package',
    ar: 'باقة المعارض والفعاليات التسويقية'
  },
  'retail-launch': {
    fa: 'پکیج لانچ محصول در فروشگاه‌های زنجیره‌ای',
    en: 'Retail Store Product Launch Bundle',
    ar: 'باقة إطلاق المنتجات في منافذ البيع'
  },
  'luxury-packaging': {
    fa: 'بسته‌بندی لوکس و هاردباکس اختصاصی',
    en: 'Luxury Rigid & Presentation Packaging',
    ar: 'التغليف الفاخر والعلب الصلبة'
  },
  'shipping-cartons': {
    fa: 'کارتن‌های پستی، حمل و ارسال ایمن',
    en: 'Shipping & E-Commerce Cartons',
    ar: 'كراتين الشحن والتغليف البريدي'
  }
}

const appData = computed(() => {
  const lang = (currentLangCode.value === 'en' || currentLangCode.value === 'ar' ? currentLangCode.value : 'fa') as 'fa' | 'en' | 'ar'
  const catalogEntry = APPLICATION_CATALOG[slug.value]?.[lang] || APPLICATION_CATALOG['luxury-packaging'][lang]
  const mappedTitle = applicationSlugTitles[slug.value]?.[lang] || catalogEntry.title
  const u = ui.value || {}
  const hasPersian = (v: any) => typeof v === 'string' && /[\u0600-\u06FF]/.test(v)
  const hasPersianOnly = (v: any) => typeof v === 'string' && /[پچژگکی]|بسته‌بندی|پکیج|سربرگ|فولدر|سررسید|اداری/.test(v)
  const isWrongLang = (v: any) => (lang === 'en' && hasPersian(v)) || (lang === 'ar' && hasPersianOnly(v))
  const pickStr = (v: any, fallback: string) => (!v || typeof v !== 'string' || isWrongLang(v) ? fallback : v)
  const rawItems = Array.isArray(u.items) && u.items.length > 0 ? u.items : null
  const items = rawItems && !rawItems.some((it: any) => isWrongLang(it?.name) || isWrongLang(it?.desc))
    ? rawItems
    : catalogEntry.items
  const rawCta = u.cta && typeof u.cta === 'object' ? u.cta : {}
  return {
    badge: pickStr(u.badge, catalogEntry.badge),
    title: pickStr(u.title, mappedTitle),
    description: pickStr(u.description, catalogEntry.description),
    itemsTitle: pickStr(u.itemsTitle, catalogEntry.itemsTitle),
    items,
    cta: {
      title: pickStr(rawCta.title, catalogEntry.cta.title),
      description: pickStr(rawCta.description, catalogEntry.cta.description),
      button: pickStr(rawCta.button, catalogEntry.cta.button)
    }
  }
})

useAppSeo({
  title: computed(() => appData.value.title),
  description: computed(() => appData.value.description),
  type: 'website',
  slug: computed(() => `products/applications/${slug.value}`)
})
</script>