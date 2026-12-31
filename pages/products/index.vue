<!-- pages/products/index.vue -->
<template>
  <div :dir="isRTL ? 'rtl' : 'ltr'" class="min-h-[100svh] bg-najmback pb-24">
    <!-- Hero Section -->
    <section class="pt-6 sm:pt-12 pb-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      <div class="bg-white rounded-3xl p-5 sm:p-12 shadow-xs border border-najmborder/40 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 sm:gap-8">
        <div class="space-y-3 max-w-2xl" :class="isRTL ? 'text-right' : 'text-left'">
          <span
            class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-najmgreen/10 text-najmgreen border border-najmgreen/20 text-d4 break-words"
            v-editable="'badge'"
          >
            {{ uiContent.badge }}
          </span>
          <h1
            class="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 leading-[1.45] sm:leading-snug text-d4 break-words"
            v-editable="'title'"
          >
            {{ uiContent.title }}
          </h1>
          <p
            class="text-xs sm:text-sm text-gray-600 leading-relaxed break-words"
            v-editable="'description'"
          >
            {{ uiContent.description }}
          </p>
        </div>

        <!-- Quick Search & Actions -->
        <div class="w-full lg:w-96 space-y-3 shrink-0">
          <div class="relative">
            <input
              v-model="searchQuery"
              type="text"
              :placeholder="uiContent.searchPlaceholder || tr('جستجوی نام محصول، متریال یا نوع جعبه...', 'Search product, material, or box type...', 'ابحث عن اسم المنتج، الخامة أو نوع العلبة...')"
              class="w-full h-12 rounded-2xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-gray-900 focus:bg-white focus:border-najmgreen focus:outline-none transition"
              :class="isRTL ? 'pl-11 pr-4' : 'pr-11 pl-4'"
            />
            <Icon name="mdi:magnify" class="w-5 h-5 text-gray-400 absolute top-3.5" :class="isRTL ? 'left-3.5' : 'right-3.5'" />
          </div>

          <div class="flex items-center gap-2.5 text-sm">
            <NuxtLink
              :to="localePath('/catalog')"
              class="flex-1 h-11 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-gray-800 flex items-center justify-center font-bold text-d4 transition"
            >
              <span v-editable="'downloadCatalogBtn'">{{ uiContent.downloadCatalogBtn || tr('دانلود کاتالوگ PDF', 'Download PDF Catalog', 'تحميل كتالوج PDF') }}</span>
            </NuxtLink>
            <NuxtLink
              :to="localePath('/contact')"
              class="flex-1 h-11 px-4 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white flex items-center justify-center font-bold text-d4 transition shadow-xs"
            >
              <span v-editable="'quoteBtn'">{{ uiContent.quoteBtn || tr('استعلام تیراژ', 'Request Quote', 'طلب تسعير') }}</span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- Filter Toolbar & View Mode Switcher -->
    <section
      class="sticky z-30 bg-white/95 backdrop-blur-md border-y border-slate-200/80 shadow-xs py-3.5 px-4 sm:px-6 lg:px-8 transition-[top] duration-300 ease-out"
      :class="isHeaderHidden ? 'top-0' : 'top-16 sm:top-20'"
    >
      <div class="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <!-- Category Tabs -->
        <div class="flex items-center gap-2 overflow-x-auto md:overflow-visible md:flex-wrap whitespace-nowrap md:whitespace-normal min-w-0 flex-1 pb-1 md:pb-0 no-scrollbar">
          <button
            v-for="cat in categories"
            :key="cat.id"
            @click="selectedCategory = cat.id"
            class="px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer text-d4 shrink-0"
            :class="[
              selectedCategory === cat.id
                ? 'bg-najmgreen text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            ]"
          >
            {{ cat.label }}
          </button>
        </div>

        <!-- Controls: Sorter & Grid/List View -->
        <div class="flex items-center justify-between lg:justify-end gap-3 shrink-0 pt-1 lg:pt-0 border-t lg:border-t-0 border-slate-100">
          <!-- Sort Dropdown -->
          <div class="flex items-center gap-2 text-xs text-slate-600">
            <span class="text-d4 font-bold whitespace-nowrap">{{ tr('مرتب‌سازی:', 'Sort by:', 'الترتيب حسب:') }}</span>
            <div class="w-48">
              <DashSelect
                v-model="sortBy"
                size="sm"
                :dir="isRTL ? 'rtl' : 'ltr'"
                :options="[
                  { value: 'popular', label: tr('محبوب‌ترین و پرفروش', 'Most Popular', 'الأكثر طلباً') },
                  { value: 'minQtyAsc', label: tr('حداقل تیراژ (کم به زیاد)', 'Min Run (Low to High)', 'الحد الأدنى للطلب (تصاعدي)') },
                  { value: 'leadTime', label: tr('سریع‌ترین زمان تولید', 'Fastest Turnaround', 'أسرع وقت للتسليم') }
                ]"
              />
            </div>
          </div>

          <!-- View Mode -->
          <div class="flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0">
            <button
              @click="viewMode = 'grid'"
              class="p-1.5 rounded-lg transition cursor-pointer"
              :class="viewMode === 'grid' ? 'bg-white text-najmgreen shadow-xs' : 'text-gray-500 hover:text-gray-900'"
                :title="tr('نمای شبکه‌ای', 'Grid View', 'عرض شبكي')"
            >
              <Icon name="mdi:view-grid" class="w-4 h-4" />
            </button>
            <button
              @click="viewMode = 'list'"
              class="p-1.5 rounded-lg transition cursor-pointer"
              :class="viewMode === 'list' ? 'bg-white text-najmgreen shadow-xs' : 'text-gray-500 hover:text-gray-900'"
              :title="tr('نمای لیست و مقایسه', 'List View', 'عرض قائمة')"
            >
              <Icon name="mdi:view-list" class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Main Products Grid / List View Container -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
      <!-- Active Results Count -->
      <div class="flex items-center justify-between mb-6 text-xs text-gray-500" :class="isRTL ? 'text-right' : 'text-left'">
        <span>{{ tr('نمایش', 'Showing', 'عرض') }} <strong class="text-gray-900 font-bold font-mono">{{ filteredProducts.length }}</strong> {{ tr('محصول تخصصی', 'products', 'منتجاً متخصصاً') }}</span>
        <span v-if="searchQuery" class="text-najmgreen">
          {{ tr(`فیلتر شده بر اساس عبارت «${searchQuery}»`, `Filtered by "${searchQuery}"`, `تمت التصفية حسب «${searchQuery}»`) }}
          <button @click="searchQuery = ''" class="mx-1 text-red-500 hover:underline">{{ tr('× پاکسازی', '× Clear', '× مسح') }}</button>
        </span>
      </div>

      <!-- GRID VIEW -->
      <div v-if="viewMode === 'grid'" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <div
          v-for="prod in filteredProducts"
          :key="prod.id"
          class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs hover:shadow-lg hover:border-najmgreen/60 transition-all duration-300 flex flex-col justify-between group"
        >
          <div class="space-y-4">
            <!-- Product Mockup Visual with Badges -->
            <div class="relative aspect-square rounded-2xl bg-[#F7F9FA] border border-slate-100 overflow-hidden flex items-center justify-center p-5">
              <img
                :src="prod.image"
                :alt="prod.title"
                class="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
              <span class="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-white/95 backdrop-blur-md text-[11px] font-bold text-slate-800 border border-slate-200/80 text-d4 shadow-2xs">
                {{ prod.categoryLabel }}
              </span>
              <span v-if="prod.badge" class="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-najmgreen text-white text-[11px] font-bold text-d4 shadow-2xs">
                {{ prod.badge }}
              </span>
            </div>

            <!-- Product Title & Details -->
            <div class="space-y-1.5" :class="isRTL ? 'text-right' : 'text-left'">
              <h3 class="text-base font-bold text-slate-900 text-d4 group-hover:text-najmgreen transition-colors leading-snug">
                {{ prod.title }}
              </h3>
              <p class="text-xs sm:text-sm text-slate-500 line-clamp-2 leading-relaxed">
                {{ prod.description }}
              </p>
            </div>

            <!-- Technical Specifications Tags -->
            <div class="p-3 rounded-2xl bg-slate-50/90 border border-slate-100 space-y-2 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="text-slate-400">{{ tr('متریال:', 'Material:', 'الخامة:') }}</span>
                <span class="font-bold text-slate-800 truncate">{{ prod.material }}</span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-slate-400">{{ tr('تیراژ:', 'Run Volume:', 'الكمية:') }}</span>
                <span class="font-bold text-najmgreen">{{ tr('بدون حداقل تیراژ', 'No minimum order', 'بدون حد أدنى') }}</span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-slate-400">{{ tr('زمان تحویل:', 'Lead Time:', 'وقت التسليم:') }}</span>
                <span class="font-medium text-slate-700">{{ prod.leadTime }}</span>
              </div>
            </div>
          </div>

          <!-- Bottom Action Buttons -->
          <div class="mt-4 pt-3 flex items-center gap-2">
            <NuxtLink
              :to="localePath(prod.to || '/contact')"
              class="flex-1 h-10 px-4 rounded-xl bg-slate-100 hover:bg-najmgreen hover:text-white text-slate-800 text-xs sm:text-sm font-bold flex items-center justify-center transition text-d4"
            >
              {{ tr('مشاهده و سفارش', 'View & Order', 'عرض وطلب') }}
            </NuxtLink>
            <NuxtLink
              :to="localePath('/contact')"
              class="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition shrink-0"
              :title="tr('درخواست استعلام قیمت', 'Request Quote', 'طلب تسعير')"
            >
              <Icon name="mdi:phone-outline" class="w-4 h-4" />
            </NuxtLink>
          </div>
        </div>
      </div>

      <!-- LIST VIEW -->
      <div v-else class="space-y-4">
        <div
          v-for="prod in filteredProducts"
          :key="prod.id"
          class="bg-white rounded-3xl p-5 border border-najmborder/40 shadow-xs hover:border-najmgreen transition-all flex flex-col md:flex-row items-center justify-between gap-6 group"
        >
          <!-- Left Visual & Basic Info -->
          <div class="flex items-center gap-5 w-full md:w-auto">
            <div class="w-24 h-24 rounded-2xl bg-[#F7F9FA] border border-gray-100 overflow-hidden flex items-center justify-center p-2 shrink-0">
              <img :src="prod.image" :alt="prod.title" class="w-full h-full object-contain group-hover:scale-105 transition-transform" />
            </div>
            <div class="space-y-1" :class="isRTL ? 'text-right' : 'text-left'">
              <span class="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-600 text-d4">
                {{ prod.categoryLabel }}
              </span>
              <h3 class="text-base font-bold text-gray-900 text-d4 group-hover:text-najmgreen transition">
                {{ prod.title }}
              </h3>
              <p class="text-xs text-gray-500 max-w-md line-clamp-1">
                {{ prod.description }}
              </p>
            </div>
          </div>

          <!-- Middle Technical Details -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 text-xs w-full md:w-auto text-center border-t md:border-t-0 md:border-r border-gray-100 pt-3 md:pt-0 pr-0 md:pr-6">
            <div class="flex sm:block items-center justify-between px-2 sm:px-0">
              <div class="text-[11px] sm:text-[10px] text-gray-400">{{ tr('متریال پایه', 'Base Material', 'الخامة الأساسية') }}</div>
              <div class="font-bold text-gray-800 text-d4">{{ prod.material }}</div>
            </div>
            <div class="flex sm:block items-center justify-between px-2 sm:px-0">
              <div class="text-[11px] sm:text-[10px] text-gray-400">{{ tr('تیراژ سفارش', 'Run Volume', 'الكمية') }}</div>
              <div class="font-bold text-najmgreen text-d4">{{ tr('بدون حداقل تیراژ', 'No minimum order', 'بدون حد أدنى') }}</div>
            </div>
            <div class="flex sm:block items-center justify-between px-2 sm:px-0">
              <div class="text-[11px] sm:text-[10px] text-gray-400">{{ tr('زمان تحویل', 'Lead Time', 'مدة التسليم') }}</div>
              <div class="font-bold text-gray-800 text-d4">{{ prod.leadTime }}</div>
            </div>
          </div>

          <!-- Right Action CTA -->
          <div class="flex items-center gap-2 w-full md:w-auto shrink-0">
            <NuxtLink
              :to="localePath(prod.to || '/contact')"
              class="flex-1 md:flex-initial py-2.5 px-5 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold text-center transition text-d4 shadow-xs"
            >
              {{ tr('مشاهده و استعلام', 'View & Inquire', 'عرض واستعلام') }}
            </NuxtLink>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-if="filteredProducts.length === 0" class="bg-white rounded-3xl p-16 text-center space-y-4 border border-najmborder/40">
        <Icon name="mdi:package-variant-closed-remove" class="w-12 h-12 text-gray-300 mx-auto" />
        <h3 class="text-base font-bold text-gray-900 text-d4">{{ tr('محصولی با این مشخصات یافت نشد', 'No products found', 'لم يتم العثور على منتجات') }}</h3>
        <p class="text-xs text-gray-500">{{ tr('لطفاً فیلترها را تغییر داده یا از کلمات کلیدی دیگری در جستجو استفاده نمایید.', 'Try adjusting your search or filters.', 'يرجى تغيير عوامل التصفية أو استخدام كلمات بحث أخرى.') }}</p>
        <button
          @click="selectedCategory = 'all'; searchQuery = ''"
          class="px-5 py-2 rounded-xl bg-najmgrey hover:bg-gray-200 text-xs font-bold text-gray-800 text-d4 transition"
        >
          {{ tr('مشاهده همه محصولات', 'Show All Products', 'عرض جميع المنتجات') }}
        </button>
      </div>
    </section>

    <!-- Selected Packaging Portfolio Showcase (2026 Approved Batches) -->
    <PortfolioShowcase2026 />

    <!-- Bottom Advisory Banner -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
      <div class="bg-najmgreen text-white rounded-3xl p-8 sm:p-12 shadow-xs flex flex-col lg:flex-row items-center justify-between gap-8">
        <div class="space-y-3 max-w-2xl" :class="isRTL ? 'text-right' : 'text-left'">
          <span class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-white border border-white/20 text-d4">
            {{ tr('سفارشات ابعاد و قالب اختصاصی', 'Custom Die-Cut & Sizing', 'طلبات القوالب والمقاسات الخاصة') }}
          </span>
          <h2 class="text-2xl sm:text-3xl font-extrabold text-d4 leading-tight">
            {{ tr('نیاز به طراحی قالب اختصاصی و متریال خاص دارید؟', 'Need a Custom Structural Die-Line & Specialty Board?', 'هل تحتاج إلى تصميم قالب خاص وخامات مخصصة؟') }}
          </h2>
          <p class="text-xs sm:text-sm text-emerald-100 leading-relaxed">
            {{ tr('تیم مهندسی بسته‌بندی نجم آماده است تا بر اساس ابعاد دقیق محصول شما، ماکت سه‌بعدی و نمونه اولیه فیزیکی (Mockup) را پیش از آغاز چاپ تولید نماید.', 'Najm Packaging Engineers can build a 3D CAD mockup and physical white dummy tailored to your exact product dimensions before mass offset printing.', 'فريق هندسة التغليف في نجم جاهز لإنتاج ماكيت ثلاثي الأبعاد ونموذج فيزيائي أولي حسب أبعاد منتجك الدقيقة قبل بدء الطباعة.') }}
          </p>
        </div>
        <div class="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
          <NuxtLink
            :to="localePath('/contact')"
            class="px-7 py-3.5 rounded-2xl bg-white text-najmgreen font-bold text-xs hover:bg-emerald-50 transition text-center shadow-xs whitespace-nowrap text-d4"
          >
            {{ tr('مشاوره مهندسی بسته‌بندی', 'Packaging Engineering Consult', 'استشارة هندسة التغليف') }}
          </NuxtLink>
          <NuxtLink
            :to="localePath('/catalog')"
            class="px-7 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition text-center border border-white/20 whitespace-nowrap text-d4"
          >
            {{ tr('دریافت سمپل‌باکس', 'Request Sample Box', 'طلب صندوق عينات') }}
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useDynamicProducts } from '~/composables/useDynamicData'
import { usePageUI } from '~/composables/ui/usePageUI'
import { PRODUCTS_EN_AR } from '~/utils/productsCatalogLocalized'
import PortfolioShowcase2026 from '~/components/products/PortfolioShowcase2026.vue'
import { useAdminEditable } from '~/composables/useAdminEditable'
import { useLocale } from '~/composables/useLocale'
import DashSelect from '~/components/dash/DashSelect.vue'

definePageMeta({
  layout: 'default'
})

const { language, localePath, tr } = useLocale()
const isRTL = computed(() => language.value === 'FA' || language.value === 'AR')

import { useScrollDirection } from '~/composables/useScrollDirection'
const { direction } = useScrollDirection()
const isHeaderHidden = computed(() => direction.value === 'down')

const searchQuery = ref('')
const selectedCategory = ref('all')
const sortBy = ref('popular')
const viewMode = ref<'grid' | 'list'>('grid')

const { ui, allUi } = usePageUI('products')
useAdminEditable('products', allUi)

useAppSeo({
  title: {
    fa: 'محصولات و بسته‌بندی | مجتمع چاپ و بسته‌بندی نجم',
    en: 'Packaging Products | Najm Printing & Packaging',
    ar: 'المنتجات والتغليف | مجمع نجم للطباعة والتغليف'
  },
  description: {
    fa: 'تولید تخصصی انواع جعبه‌های مقوایی، دارویی و بهداشتی، بگ‌های خرید و هاردباکس‌های لوکس با بالاترین استانداردهای چاپ و بسته‌بندی در تهران.',
    en: 'Custom cardboard boxes, pharmaceutical cartons, food packaging, and luxury rigid boxes manufactured with highest printing standards at Najm Complex.',
    ar: 'تصنيع علب الكرتون الدوائية والغذائية، أكياس التسوق، وعلب هاردبوكس الفاخرة بأعلى معايير الجودة والطباعة في طهران.'
  },
  slug: '/products',
  breadcrumbs: [
    { name: 'خانه', url: 'https://chapenajm.com' },
    { name: 'محصولات و بسته‌بندی', url: 'https://chapenajm.com/products' }
  ]
})

const fallbackProductsUI = computed(() => {
  const lang = (language.value || 'FA').toLowerCase()
  if (lang === 'en') {
    return {
      badge: 'Industrial Printing & Packaging Catalog',
      title: 'Custom Boxes, Rigid Packaging & Offset Print',
      description: 'From pharmaceutical and retail folding cartons to luxury magnetic rigid boxes, carrier bags, and commercial print — engineered and produced in-house at Najm Printing.',
      searchPlaceholder: 'Search product, material, or box type...',
      downloadCatalogBtn: 'View Catalog',
      quoteBtn: 'Request Quote'
    }
  }
  if (lang === 'ar') {
    return {
      badge: 'كتالوج منتجات الطباعة والتغليف',
      title: 'منتجات الطباعة وصناعة العلب والتغليف',
      description: 'من العلب الكرتونية الدوائية والغذائية إلى علب الهاردبوكس الفاخرة وأكياس التسوق والمطبوعات التجارية بدقة الأوفست في مجمع نجم.',
      searchPlaceholder: 'ابحث عن اسم المنتج، الخامة أو نوع العلبة...',
      downloadCatalogBtn: 'عرض الكتالوج',
      quoteBtn: 'طلب تسعير'
    }
  }
  return {
    badge: 'کاتالوگ محصولات و خدمات اختصاصی',
    title: 'محصولات چاپ، ساخت جعبه و بسته‌بندی',
    description: 'از جعبه‌های دارویی و بهداشتی استاندارد تا هاردباکس‌های لوکس مگنتی، ساک‌های دستی و اوراق تجاری؛ تمامی محصولات با دقت رنگی بالا و متریال درجه‌یک تولید می‌شوند.',
    searchPlaceholder: 'جستجوی نام محصول، متریال یا نوع جعبه...',
    downloadCatalogBtn: 'مشاهده کاتالوگ',
    quoteBtn: 'استعلام تیراژ'
  }
})

const uiContent = computed(() => {
  const lang = (language.value || 'FA').toLowerCase()
  const fb = fallbackProductsUI.value
  const u = ui.value || {}
  const hasPersian = (v: any) => typeof v === 'string' && /[\u0600-\u06FF]/.test(v)
  const hasPersianOnly = (v: any) => typeof v === 'string' && /[پچژگکی]|بسته‌بندی|کاتالوگ محصولات|استعلام/.test(v)
  const isWrongLang = (v: any) => (lang === 'en' && hasPersian(v)) || (lang === 'ar' && hasPersianOnly(v))
  const pick = (v: any, f: string) => (!v || typeof v !== 'string' || isWrongLang(v) ? f : v)
  return {
    badge: pick(u.badge, fb.badge),
    title: pick(u.title, fb.title),
    description: pick(u.description, fb.description),
    searchPlaceholder: pick(u.searchPlaceholder, fb.searchPlaceholder),
    downloadCatalogBtn: pick(u.downloadCatalogBtn, fb.downloadCatalogBtn),
    quoteBtn: pick(u.quoteBtn, fb.quoteBtn)
  }
})

const { products: remoteProducts } = useDynamicProducts(selectedCategory, searchQuery, sortBy)

const categories = computed(() => [
  { id: 'all', label: tr('همه محصولات', 'All Products', 'جميع المنتجات') },
  { id: 'boxes', label: tr('جعبه و بسته‌بندی مقوایی', 'Folding Cartons', 'العلب الكرتونية') },
  { id: 'hardbox', label: tr('هاردباکس و جعبه لوکس', 'Luxury Rigid Boxes', 'الهاردبوكس والعلب الفاخرة') },
  { id: 'shopping-bags', label: tr('ساک دستی کاغذی', 'Paper Shopping Bags', 'أكياس التسوق الورقية') },
  { id: 'catalogs', label: tr('کاتالوگ و بروشور صنعتی', 'Catalogs & Brochures', 'الكتالوجات والبروشورات') },
  { id: 'stationery', label: tr('ست اداری و اوراق تجاری', 'Corporate Stationery', 'المطبوعات المكتبية') },
  { id: 'labels', label: tr('لیبل و بسته‌بندی خاص', 'Labels & Specialty', 'الملصقات والتغليف الخاص') }
])

interface ProductItem {
  id: number
  category: string
  categoryLabel: string
  title: string
  description: string
  material: string
  minQty: string
  minQtyNum: number
  leadTime: string
  leadTimeDays: number
  image: string
  badge?: string
  to?: string
}

const productList: ProductItem[] = [
  {
    id: 1,
    category: 'boxes',
    categoryLabel: 'جعبه مقوایی',
    title: 'جعبه مقوایی دارویی و بهداشتی',
    description: 'تولید انواع جعبه‌های دارویی، آرایشی و غذایی با قفل لاک‌باتم اتوماتیک و خط‌برش میکرونی.',
    material: 'ایندربرد ۳۰۰ تا ۴۰۰ گرم',
    minQty: '۱,۰۰۰ عدد',
    minQtyNum: 1000,
    leadTime: 'زمان تحویل با توجه به تیراژ و نوع جعبه متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
    leadTimeDays: 7,
    image: '/videos/09.webp',
    badge: 'پرفروش‌ترین',
    to: '/products/packaging/boxes'
  },
  {
    id: 2,
    category: 'hardbox',
    categoryLabel: 'هاردباکس لوکس',
    title: 'هاردباکس مگنتی و دوتکه صادراتی',
    description: 'جعبه‌های سخت با مغزی مقوای کرجی فشرده و روکش‌های گلاسه طلاکوب، مخمل و چرم مصنوعی.',
    material: 'مقوای سخت ۲ میلی‌متر',
    minQty: '۵۰۰ عدد',
    minQtyNum: 500,
    leadTime: 'زمان تحویل با توجه به تیراژ و نوع جعبه متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
    leadTimeDays: 14,
    image: '/videos/01.webp',
    badge: 'کیفیت صادراتی',
    to: '/products/packaging/hard-box'
  },
  {
    id: 3,
    category: 'shopping-bags',
    categoryLabel: 'ساک دستی',
    title: 'ساک دستی کاغذی گلاسه و کرافت',
    description: 'بگ‌های خرید لوکس مجهز به تقویت کفی و لبه با دسته‌های روبانی، کنفی و پیچی مقاوم.',
    material: 'گلاسه ۲۰۰ گرم / کرافت',
    minQty: '۵۰۰ عدد',
    minQtyNum: 500,
    leadTime: 'زمان تحویل با توجه به تیراژ و نوع کار متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
    leadTimeDays: 10,
    image: '/videos/16.webp',
    to: '/products/packaging/shopping-bags'
  },
  {
    id: 4,
    category: 'boxes',
    categoryLabel: 'جعبه مواد غذایی و دارو',
    title: 'جعبه مقوایی شیرینی، قنادی و صنایع غذایی',
    description: 'مقواهای ایندربرد باکیفیت با امکان سلفون مات یا براق متناسب با بسته‌بندی بیرونی محصولات غذایی.',
    material: 'ایندربرد استاندارد',
    minQty: '۲,۰۰۰ عدد',
    minQtyNum: 2000,
    leadTime: 'زمان تحویل با توجه به تیراژ و نوع جعبه متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
    leadTimeDays: 8,
    image: '/videos/22.webp',
    to: '/products/packaging/boxes'
  },
  {
    id: 5,
    category: 'boxes',
    categoryLabel: 'کارتن پستی و لمینتی',
    title: 'جعبه کارتن پستی و ایفلوت ایکامرس',
    description: 'کارتن‌های سه لایه E-Flute با مقاومت فشاری بالا مناسب ارسال سفارشات آنلاین و پستی.',
    material: 'ایفلوت کرافت سه لایه',
    minQty: '۱,۰۰۰ عدد',
    minQtyNum: 1000,
    leadTime: 'زمان تحویل با توجه به تیراژ و نوع جعبه متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
    leadTimeDays: 7,
    image: '/videos/14.webp',
    to: '/products/packaging/boxes'
  },
  {
    id: 6,
    category: 'catalogs',
    categoryLabel: 'کاتالوگ و کتابچه',
    title: 'کاتالوگ لوکس جلد سخت و چسب گرم PUR',
    description: 'چاپ ۵ رنگ کاتالوگ صنعتی با صحافی چسب گرم PUR، سلفون مخملی و یووی موضعی برجسته.',
    material: 'گلاسه ۲۰۰ + جلد سخت',
    minQty: '۳۰۰ جلد',
    minQtyNum: 300,
    leadTime: 'زمان تحویل با توجه به تیراژ و نوع کار متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
    leadTimeDays: 10,
    image: '/videos/07.webp',
    badge: 'صحافی PUR',
    to: '/products/printing/brochures-catalogs'
  },
  {
    id: 7,
    category: 'stationery',
    categoryLabel: 'ست اداری',
    title: 'سربرگ، پاکت و ست اوراق تجاری',
    description: 'چاپ ست کامل اداری شامل سربرگ A4 و A5، پاکت‌نامه ملخی درب چسبی و فولدر جیب‌دار.',
    material: 'کاغذ تحریر ۱۰۰g و کتان',
    minQty: '۱,۰۰۰ برگ',
    minQtyNum: 1000,
    leadTime: 'زمان تحویل با توجه به تیراژ و نوع کار متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
    leadTimeDays: 6,
    image: '/images/sections/printing/Scene_Creator_Business_Stationery.jpg',
    to: '/products/printing/letterhead'
  },
  {
    id: 8,
    category: 'labels',
    categoryLabel: 'لیبل و برچسب صنعتی',
    title: 'لیبل رول و استیکر ضدآب بطری و دارو',
    description: 'لیبل‌های پشت‌چسب‌دار گلاسه، شفاف و متالایز با دایکات دقیق برای خطوط بسته‌بندی اتوماتیک.',
    material: 'فیلم PP / گلاسه پشت‌چسب‌دار',
    minQty: '۱,۰۰۰ عدد',
    minQtyNum: 1000,
    leadTime: 'زمان تحویل با توجه به تیراژ و نوع جعبه متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
    leadTimeDays: 7,
    image: '/videos/03.webp',
    to: '/products/packaging/labels'
  },
  {
    id: 9,
    category: 'boxes',
    categoryLabel: 'جعبه دسته‌دار',
    title: 'جعبه دسته‌دار فانتزی و هدایای تبلیغاتی',
    description: 'جعبه‌های دسته‌دار یکپارچه بدون نیاز به چسب با سیستم مونتاژ سریع و آسان.',
    material: 'ایندربرد ۳۵۰ گرم دوبلکس',
    minQty: '۱,۰۰۰ عدد',
    minQtyNum: 1000,
    leadTime: 'زمان تحویل با توجه به تیراژ و نوع جعبه متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
    leadTimeDays: 8,
    image: '/videos/15.webp',
    to: '/products/packaging/boxes'
  },
  {
    id: 10,
    category: 'hardbox',
    categoryLabel: 'جعبه عطر و هدیه خاص',
    title: 'جعبه هاردباکس کشویی و عطر اختصاصی',
    description: 'جعبه‌های سخت همراه با فوم و کاور داخلی دقیق برای بسته‌بندی طلا، عطر و هدایای مدیریتی.',
    material: 'مقوای کرجی ۲ میل + مخمل',
    minQty: '۱,۰۰۰ عدد',
    minQtyNum: 1000,
    leadTime: 'زمان تحویل با توجه به تیراژ و نوع جعبه متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
    leadTimeDays: 9,
    image: '/videos/02.webp',
    to: '/products/packaging/hard-box'
  },
  {
    id: 11,
    category: 'shopping-bags',
    categoryLabel: 'پکیج کامل برندینگ و بگ',
    title: 'ست بسته‌بندی و ساک دستی نمایشگاهی برند',
    description: 'تولید یکپارچه ساک دستی، جعبه، تقویم، کاتالوگ و پاکت با تطابق دقیق رنگ سازمانی.',
    material: 'کرافت و ایندربرد ۳۰۰ گرم',
    minQty: '۱,۰۰۰ عدد',
    minQtyNum: 1000,
    leadTime: 'زمان تحویل با توجه به تیراژ و نوع جعبه متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
    leadTimeDays: 7,
    image: '/videos/27.webp',
    to: '/products/packaging/shopping-bags'
  },
  {
    id: 12,
    category: 'stationery',
    categoryLabel: 'اوراق تبلیغاتی',
    title: 'فولدر اداری جیب‌دار و بروشور ۳ لتی',
    description: 'فولدرهای نگهدارنده اسناد با قالب قفل سرخود و جای کارت ویزیت اختصاصی.',
    material: 'گلاسه ۳۰۰ گرم + سلفون مات',
    minQty: '۵۰۰ عدد',
    minQtyNum: 500,
    leadTime: 'زمان تحویل با توجه به تیراژ و نوع جعبه متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
    leadTimeDays: 7,
    image: '/images/sections/printing/Free_Stationery_Mockup_psd-960x640.jpg',
    to: '/products/printing/folders'
  }
]

const filteredProducts = computed(() => {
  const lang = (language.value || 'FA').toLowerCase() as 'fa' | 'en' | 'ar'
  let list = productList.map((p) => {
    if (lang === 'en' || lang === 'ar') {
      const patch = PRODUCTS_EN_AR[p.id]?.[lang]
      if (patch) return { ...p, ...patch }
    }
    return p
  })

  // Category filter
  if (selectedCategory.value !== 'all') {
    list = list.filter((p) => p.category === selectedCategory.value)
  }

  // Search query
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase().trim()
    list = list.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q)
    )
  }

  // Sort
  if (sortBy.value === 'minQtyAsc') {
    list.sort((a, b) => a.minQtyNum - b.minQtyNum)
  } else if (sortBy.value === 'leadTime') {
    list.sort((a, b) => a.leadTimeDays - b.leadTimeDays)
  }

  return list
})
</script>

<style scoped>
.navcont {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
.navcont::-webkit-scrollbar {
  display: none;
}
</style>