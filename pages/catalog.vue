<!-- pages/catalog.vue -->
<template>
  <div :dir="isRTL ? 'rtl' : 'ltr'" class="min-h-[100svh] pt-6 sm:pt-12 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8 sm:space-y-12">
    <!-- Header -->
    <div class="text-center max-w-3xl mx-auto space-y-4">
      <span
        class="inline-block px-4 py-1.5 rounded-full text-xs font-bold bg-najmgreen/10 text-najmgreen border border-najmgreen/20 text-d4 break-words"
        v-editable="'badge'"
      >
        {{ uiContent.badge }}
      </span>
      <h1
        class="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 tracking-tight text-d4 leading-[1.45] sm:leading-snug break-words"
        v-editable="'title'"
      >
        {{ uiContent.title }}
      </h1>
      <p
        class="text-xs sm:text-base text-gray-600 leading-relaxed max-w-2xl mx-auto break-words"
        v-editable="'description'"
      >
        {{ uiContent.description }}
      </p>
    </div>

    <!-- Featured Catalog Hero Card -->
    <div class="bg-white rounded-3xl p-5 sm:p-10 shadow-xs border border-najmborder/40 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      <div class="lg:col-span-5 rounded-2xl bg-najmgrey/60 border border-najmborder/40 p-6 flex flex-col items-center justify-center text-center space-y-4 relative group">
        <div class="w-44 sm:w-48 h-60 sm:h-64 rounded-xl bg-white shadow-md border border-gray-200 overflow-hidden flex flex-col justify-between p-4 group-hover:scale-105 transition-transform duration-300">
          <div class="space-y-1" :class="isRTL ? 'text-right' : 'text-left'">
            <span class="text-[10px] font-bold text-najmgreen" v-editable="'featured.tag'">{{ uiContent.featured.tag }}</span>
            <h3 class="text-xs font-extrabold text-gray-900 text-d4" v-editable="'featured.coverTitle'">{{ uiContent.featured.coverTitle }}</h3>
          </div>
          <div class="w-12 h-12 rounded-xl bg-najmgrey text-najmgreen flex items-center justify-center mx-auto">
            <Icon name="mdi:book-open-page-variant-outline" class="w-6 h-6" />
          </div>
          <div class="text-[9px] text-gray-400 font-mono">NAJM PACKAGING & PRINTING</div>
        </div>
        <span class="text-xs text-gray-500 font-mono break-words">
          {{ uiContent.featured.fileSize }} • {{ uiContent.featured.fileFormat }}
        </span>
      </div>

      <div class="lg:col-span-7 space-y-5" :class="isRTL ? 'text-right' : 'text-left'">
        <div>
          <span
            class="inline-block px-2.5 py-1 rounded-lg text-xs font-bold bg-najmgrey text-gray-800 mb-2"
            v-editable="'featured.badge'"
          >
            {{ uiContent.featured.badge }}
          </span>
          <h2
            class="text-xl sm:text-2xl font-bold text-gray-900 text-d4 mb-2 leading-snug break-words"
            v-editable="'featured.title'"
          >
            {{ uiContent.featured.title }}
          </h2>
          <p
            class="text-xs sm:text-sm text-gray-600 leading-relaxed break-words"
            v-editable="'featured.description'"
          >
            {{ uiContent.featured.description }}
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 text-xs">
          <div class="p-3 bg-najmgrey/50 rounded-xl border border-najmborder/40 flex sm:block items-center justify-between">
            <span class="block text-gray-400 text-[10px]">{{ tr('تعداد صفحات:', 'Pages Count:', 'عدد الصفحات:') }}</span>
            <span class="font-bold text-gray-800 break-words" v-editable="'featured.pagesCount'">{{ uiContent.featured.pagesCount }}</span>
          </div>
          <div class="p-3 bg-najmgrey/50 rounded-xl border border-najmborder/40 flex sm:block items-center justify-between">
            <span class="block text-gray-400 text-[10px]">{{ tr('ویرایش و انتشار:', 'Edition / Year:', 'الإصدار والنشر:') }}</span>
            <span class="font-bold text-gray-800 break-words" v-editable="'featured.lastUpdate'">{{ uiContent.featured.lastUpdate }}</span>
          </div>
          <div class="p-3 bg-najmgrey/50 rounded-xl border border-najmborder/40 flex sm:block items-center justify-between">
            <span class="block text-gray-400 text-[10px]">{{ tr('کیفیت و رزولوشن:', 'Print Resolution:', 'الدقة والجودة:') }}</span>
            <span class="font-bold text-gray-800 break-words" v-editable="'featured.resolution'">{{ uiContent.featured.resolution }}</span>
          </div>
        </div>

        <div class="flex flex-col sm:flex-row gap-3 pt-2">
          <a
            v-if="hasValidDownloadUrl(uiContent.featured.downloadUrl)"
            :href="uiContent.featured.downloadUrl"
            download
            data-track="catalog-featured-download"
            class="flex-1 py-3 px-5 rounded-2xl bg-najmgreen hover:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition text-center"
          >
            <Icon name="mdi:download" class="w-4 h-4" />
            <span v-editable="'featured.downloadBtn'">{{ uiContent.featured.downloadBtn }}</span>
          </a>
          <NuxtLink
            :to="localePath('/contact')"
            data-track="catalog-featured-sample"
            class="py-3 px-5 rounded-2xl bg-najmgrey hover:bg-gray-200 text-gray-800 font-bold text-xs flex items-center justify-center gap-1.5 transition text-center"
          >
            <span v-editable="'featured.sampleBtn'">{{ uiContent.featured.sampleBtn }}</span>
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Specialized Catalogs Grid -->
    <div class="space-y-6">
      <h2
        class="text-xl sm:text-2xl font-bold text-gray-900 text-d4 break-words"
        :class="isRTL ? 'text-right' : 'text-left'"
        v-editable="'gridTitle'"
      >
        {{ uiContent.gridTitle }}
      </h2>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
        <div
          v-for="(cat, idx) in uiContent.catalogs"
          :key="cat.id || idx"
          class="relative bg-white rounded-3xl p-6 shadow-xs border border-najmborder/40 flex flex-col justify-between hover:shadow-md transition-all duration-300 group"
          :class="isRTL ? 'text-right' : 'text-left'"
        >
          <!-- In-place Card Array Actions (+ / -) -->
          <AdminArrayItemActions path="catalogs" :index="idx" />

          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-najmgrey text-gray-700 break-words" v-editable="`catalogs.${idx}.badge`">
                {{ cat.badge }}
              </span>
              <span class="text-xs text-gray-400 font-mono" v-editable="`catalogs.${idx}.size`">{{ cat.size }}</span>
            </div>

            <div class="w-12 h-12 rounded-2xl bg-najmgrey text-najmgreen flex items-center justify-center mb-4 group-hover:scale-105 transition-transform" :class="isRTL ? 'mr-0' : 'ml-0'">
              <Icon :name="cat.icon || 'mdi:book-outline'" class="w-6 h-6" />
            </div>

            <h3 class="text-base font-bold text-gray-900 mb-2 group-hover:text-najmgreen transition-colors text-d4 break-words" v-editable="`catalogs.${idx}.title`">
              {{ cat.title }}
            </h3>
            <p class="text-xs text-gray-600 leading-relaxed mb-6 break-words" v-editable="`catalogs.${idx}.desc`">
              {{ cat.desc }}
            </p>
          </div>

          <div v-if="hasValidDownloadUrl(cat.downloadUrl)" class="pt-4 border-t border-gray-100 flex items-center gap-3">
            <a
              :href="cat.downloadUrl"
              download
              class="w-full py-2.5 rounded-xl bg-najmgrey hover:bg-najmgreen hover:text-white text-gray-800 text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              <Icon name="mdi:download" class="w-3.5 h-3.5" />
              <span v-editable="`catalogs.${idx}.downloadBtn`">{{ cat.downloadBtn || uiContent.downloadPdfBtn || (isArabic ? 'تحميل نسخة PDF' : (isRTL ? 'دانلود نسخه PDF' : 'Download PDF Version')) }}</span>
            </a>
          </div>
        </div>

        <!-- Add New Catalog Card Placeholder -->
        <AdminAddCardPlaceholder path="catalogs" :label="isArabic ? 'إضافة كتالوج جديد' : (isRTL ? 'افزودن کاتالوگ جدید' : 'Add New Catalog')" />
      </div>
    </div>

    <!-- Request Sample Box CTA -->
    <div class="bg-najmgreen text-white rounded-3xl p-6 sm:p-12 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xs">
      <div class="space-y-2 max-w-xl" :class="isRTL ? 'text-right' : 'text-left'">
        <h3 class="text-xl sm:text-2xl font-bold text-d4 break-words" v-editable="'cta.title'">
          {{ uiContent.cta.title }}
        </h3>
        <p class="text-xs sm:text-sm text-emerald-100 leading-relaxed break-words" v-editable="'cta.description'">
          {{ uiContent.cta.description }}
        </p>
      </div>
      <NuxtLink
        :to="localePath('/contact')"
        data-track="catalog-sample-cta"
        class="px-7 py-3 rounded-2xl bg-white text-najmgreen font-bold text-xs hover:bg-emerald-50 transition shadow-xs whitespace-nowrap"
      >
        <span v-editable="'cta.button'">{{ uiContent.cta.button }}</span>
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { usePageUI } from '~/composables/ui/usePageUI'
import { useAdminEditable } from '~/composables/useAdminEditable'
import { useLocale } from '~/composables/useLocale'
import catalogSchema from '@/schemas/catalog-ui.json'

definePageMeta({
  layout: 'default'
})

const { language, localePath, tr } = useLocale()
const isArabic = computed(() => (language.value || '').toUpperCase() === 'AR')
const isFarsi = computed(() => (language.value || '').toUpperCase() === 'FA')
const isRTL = computed(() => isFarsi.value || isArabic.value)

function hasValidDownloadUrl(url?: string): boolean {
  if (!url) return false
  const clean = String(url).trim()
  return Boolean(clean && clean !== '#' && !clean.startsWith('#'))
}

const { ui, allUi } = usePageUI('catalog')
useAdminEditable('catalog')

const uiContent = computed(() => {
  const langKey = (language.value || 'fa').toLowerCase()
  const base = (catalogSchema as any)[langKey] || (catalogSchema as any).fa
  return {
    ...base,
    ...(ui.value || {})
  }
})

useAppSeo({
  title: {
    fa: 'کاتالوگ جامع محصولات و بسته‌بندی',
    en: 'Industrial Packaging Catalogs',
    ar: 'كتالوج المنتجات والتغليف الشامل'
  },
  description: {
    fa: 'مشاهده و دانلود کاتالوگ‌های رسمی مجتمع چاپ و بسته‌بندی نجم شامل جعبه‌های مقوایی، هاردباکس لوکس، بسته‌بندی دارویی و مشخصات فنی گرماژ.',
    en: 'Download official high-resolution PDF catalogs from Najm Printing & Packaging Complex: Master production catalog, luxury rigid boxes, and packaging specs.',
    ar: 'تحميل مباشر للكتالوجات الرسمية لمجمع نجم للطباعة والتغليف: كتالوج المنتجات، علب الكرتون الفاخرة، وهاردبوكس مع المواصفات الفنية.'
  },
  slug: '/catalog',
  breadcrumbs: [
    { name: 'خانه', url: 'https://chapenajm.com' },
    { name: 'کاتالوگ جامع', url: 'https://chapenajm.com/catalog' }
  ],
  extraSchemas: [
    {
      '@type': 'CollectionPage',
      '@id': 'https://chapenajm.com/catalog#collection',
      name: 'کاتالوگ‌های رسمی مجتمع چاپ و بسته‌بندی نجم',
      description: 'مجموعه کاتالوگ‌های تخصصی چاپ افست، جعبه‌سازی و هاردباکس به همراه ابعاد، گرماژ و خطوط تیغ استاندارد',
      hasPart: [
        {
          '@type': 'DigitalDocument',
          name: 'کاتالوگ جامع محصولات و تجهیزات چاپ نجم ۲۰۲۶',
          fileFormat: 'application/pdf',
          contentSize: '14.2 MB',
          url: 'https://chapenajm.com/catalogs/najm-general-2026.pdf'
        },
        {
          '@type': 'DigitalDocument',
          name: 'کاتالوگ بسته‌بندی لوکس و هاردباکس مگنتی',
          fileFormat: 'application/pdf',
          contentSize: '18.5 MB',
          url: 'https://chapenajm.com/catalogs/najm-luxury-packaging.pdf'
        }
      ]
    }
  ]
})
</script>
