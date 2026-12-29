<!-- pages/products/packaging/[slug].vue -->
<template>
  <div :dir="isRTL ? 'rtl' : 'ltr'" class="min-h-[100svh] pt-6 sm:pt-12 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8 sm:space-y-12 bg-najmback">
    <!-- Breadcrumbs -->
    <nav class="flex items-center gap-2 text-xs text-gray-500 mb-6" :class="isRTL ? 'text-right' : 'text-left'">
      <NuxtLink :to="localePath('/')" class="hover:text-najmgreen transition">{{ tr('خانه', 'Home', 'الرئيسية') }}</NuxtLink>
      <span>/</span>
      <NuxtLink :to="localePath('/products')" class="hover:text-najmgreen transition">{{ tr('محصولات', 'Products', 'المنتجات') }}</NuxtLink>
      <span>/</span>
      <span class="text-gray-800 font-medium">{{ tr('بسته‌بندی و جعبه‌سازی', 'Packaging & Boxes', 'التغليف والعلب') }}</span>
    </nav>

    <!-- Main Product Card / Hero -->
    <div class="bg-white rounded-3xl p-5 sm:p-10 shadow-xs border border-najmborder/40 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
      <!-- Media Gallery -->
      <div class="space-y-4">
        <div class="aspect-4/3 rounded-2xl overflow-hidden bg-[#F7F9FA] relative group border border-najmborder/30 flex items-center justify-center p-3 sm:p-5">
          <img
            :src="selectedImage || product.image || '/videos/09.webp'"
            :alt="product.title"
            class="w-full h-full object-contain group-hover:scale-103 transition-transform duration-500"
          />
          <div class="absolute top-3 right-3">
            <span class="px-3 py-1 rounded-full text-[11px] font-bold bg-white/95 backdrop-blur-md text-najmgreen shadow-xs border border-gray-100" v-editable="'badge'">
              {{ product.badge || tr('تولید صنعتی', 'Industrial Run', 'إنتاج صناعي') }}
            </span>
          </div>
        </div>

        <div v-if="product.gallery?.length" class="flex gap-2 overflow-x-auto pb-2">
          <button
            v-for="(img, idx) in product.gallery"
            :key="idx"
            @click="selectedImage = img"
            class="w-16 h-16 rounded-xl overflow-hidden border-2 bg-[#F7F9FA] p-1 transition shrink-0 cursor-pointer"
            :class="(selectedImage || product.image) === img ? 'border-najmgreen opacity-100' : 'border-gray-200/70 opacity-70 hover:opacity-100'"
          >
            <img :src="img" :alt="product.title" class="w-full h-full object-contain" />
          </button>
        </div>
      </div>

      <!-- Info & Details -->
      <div class="space-y-6" :class="isRTL ? 'text-right' : 'text-left'">
        <div class="space-y-2">
          <span class="text-xs font-bold text-najmgreen tracking-wide text-d4" v-editable="'category'">{{ product.category }}</span>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-gray-900 text-d4 leading-[1.45] sm:leading-snug break-words" v-editable="'title'">{{ product.title }}</h1>
          <p
            class="text-xs sm:text-sm text-gray-600 leading-relaxed break-words"
            v-editable="'description'"
          >
            {{ product.description }}
          </p>
        </div>

        <!-- Badges / Key Specs -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
          <div class="p-3.5 rounded-2xl bg-najmgrey/60 border border-najmborder/40">
            <span class="block text-[11px] text-gray-500 mb-0.5">{{ tr('تیراژ:', 'Run Size:', 'الكمية:') }}</span>
            <span class="text-xs sm:text-sm font-bold text-gray-900 text-d4 break-words leading-snug" v-editable="'minOrder'">{{ tr('هر تعداد. در تیراژ بالاتر، قیمت هر عدد کمتر می‌شود.', 'Any quantity. Higher runs lower unit price.', 'أي كمية. الكميات الأعلى تقلل سعر الوحدة.') }}</span>
          </div>
          <div class="p-3.5 rounded-2xl bg-najmgrey/60 border border-najmborder/40">
            <span class="block text-[11px] text-gray-500 mb-0.5">{{ tr('زمان تحویل:', 'Lead Time:', 'مدة التسليم:') }}</span>
            <span class="text-xs sm:text-sm font-bold text-gray-900 text-d4 break-words" v-editable="'leadTime'">{{ product.leadTime }}</span>
          </div>
          <div class="p-3.5 rounded-2xl bg-najmgrey/60 border border-najmborder/40">
            <span class="block text-[11px] text-gray-500 mb-0.5">{{ tr('نوع چاپ:', 'Press / Method:', 'نوع الطباعة:') }}</span>
            <span class="text-xs sm:text-sm font-bold text-najmgreen text-d4 break-words" v-editable="'printType'">{{ product.printType || tr('افست ۵ رنگ هایدلبرگ', 'Heidelberg 5-Color Offset', 'أوفست هايدلبرغ ۵ ألوان') }}</span>
          </div>
        </div>

        <!-- Material & Finishing options -->
        <div class="space-y-2.5 pt-2">
          <h3 class="text-xs font-bold text-gray-900 tracking-wider text-d4 break-words" v-editable="'materialsTitle'">
            {{ product.materialsTitle || tr('متریال و گرماژهای قابل سفارش:', 'Available Materials & Calipers:', 'الخامات والأوزان المتوفرة:') }}
          </h3>
          <div class="flex flex-wrap gap-2">
            <span
              v-for="(mat, i) in (product.materials || [])"
              :key="i"
              class="px-3 py-1.5 rounded-xl bg-najmgrey text-gray-800 text-xs font-medium border border-najmborder/40 break-words"
              v-editable="`materials.${i}`"
            >
              {{ mat }}
            </span>
          </div>
        </div>

        <div class="space-y-2.5">
          <h3 class="text-xs font-bold text-gray-900 tracking-wider text-d4 break-words" v-editable="'finishesTitle'">
            {{ product.finishesTitle || tr('خدمات تکمیلی پس از چاپ:', 'Post-Press Finishing Options:', 'خدمات التشطيب ما بعد الطباعة:') }}
          </h3>
          <div class="flex flex-wrap gap-2">
            <span
              v-for="(finish, i) in (product.finishes || [])"
              :key="i"
              class="px-3 py-1.5 rounded-xl bg-najmgrey text-gray-800 text-xs font-medium border border-najmborder/40 break-words"
              v-editable="`finishes.${i}`"
            >
              {{ finish }}
            </span>
          </div>
        </div>

        <!-- Action CTA -->
        <div class="pt-4 flex flex-col sm:flex-row gap-3">
          <NuxtLink
            :to="localePath('/consultation')"
            data-track="packaging-box-cta-quote"
            data-telemetry-label="استعلام قیمت جعبه مقوایی"
            data-telemetry-cat="conversion"
            class="flex-1 py-3 px-5 rounded-2xl bg-najmgreen hover:bg-emerald-800 text-white font-bold text-xs text-center shadow-xs transition text-d4"
          >
            <span v-editable="'inquiryBtn'">{{ product.inquiryBtn || tr('درخواست استعلام قیمت و ابعاد', 'Request Quote & Custom Sizing', 'طلب عرض سعر وتحديد المقاسات') }}</span>
          </NuxtLink>
          <NuxtLink
            :to="localePath('/services/box-mockup')"
            data-track="packaging-box-link-mockup"
            data-telemetry-label="لینک به ساخت ماکت جعبه"
            data-telemetry-cat="conversion"
            class="py-3 px-5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-najmgreen border border-najmgreen/20 font-bold text-xs text-center transition flex items-center justify-center gap-2 text-d4"
          >
            <Icon name="mdi:cube-outline" class="w-4 h-4 text-najmgreen" />
            <span>{{ language === 'EN' ? 'Pre-Press Box Mockup' : language === 'AR' ? 'نموذج أولي للعلبة قبل الطباعة' : 'ساخت ماکت جعبه پیش از چاپ' }}</span>
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Technical Specs & Features Detail -->
    <div class="bg-white rounded-3xl p-5 sm:p-10 shadow-xs border border-najmborder/40 space-y-6" :class="isRTL ? 'text-right' : 'text-left'">
      <h2 class="text-lg font-bold text-gray-900 text-d4 break-words">{{ tr('مشخصات فنی و استانداردهای تولید', 'Technical Specifications & Production Standards', 'المواصفات الفنية ومعايير الإنتاج') }}</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
        <div class="flex justify-between py-3 border-b border-gray-100 flex-wrap gap-2">
          <span class="text-gray-500">{{ tr('قابلیت سفارشی‌سازی ابعاد:', 'Custom Dimensions:', 'تخصيص المقاسات:') }}</span>
          <span class="font-semibold text-gray-800 break-words" v-editable="'specs.dimensions'">{{ product.specs?.dimensions || tr('کاملاً نامحدود بر اساس ساختار محصول شما', 'Customizable to exact product dimensions', 'تخصيص كامل حسب أبعاد منتجك') }}</span>
        </div>
        <div class="flex justify-between py-3 border-b border-gray-100 flex-wrap gap-2">
          <span class="text-gray-500">{{ tr('تست استحکام و مقاومت:', 'Strength & Crush Testing:', 'اختبار المتانة والضغط:') }}</span>
          <span class="font-semibold text-gray-800 break-words" v-editable="'specs.strength'">{{ product.specs?.strength || tr('تست فشار و خمش استاندارد (BCT / ECT)', 'Standard ECT/BCT compression & crush certified', 'معتمد لاختبارات الضغط والانحناء القياسية (BCT / ECT)') }}</span>
        </div>
        <div class="flex justify-between py-3 border-b border-gray-100 flex-wrap gap-2">
          <span class="text-gray-500">{{ tr('نوع چسب و اتصال:', 'Adhesion & Joint:', 'نوع اللصق والتجميع:') }}</span>
          <span class="font-semibold text-gray-800 break-words" v-editable="'specs.glue'">{{ product.specs?.glue || tr('چسب گرم و سرد خطی / لاک‌باتم اتوماتیک', 'Automated Hot/Cold Melt & Crash-Lock Gluing', 'لصق حراري وبارد خطي / قفل سفلي أوتوماتيكي') }}</span>
        </div>
        <div class="flex justify-between py-3 border-b border-gray-100 flex-wrap gap-2">
          <span class="text-gray-500">{{ tr('پوشش‌های محافظتی:', 'Protective Coatings:', 'طلاءات الحماية:') }}</span>
          <span class="font-semibold text-gray-800 break-words" v-editable="'specs.coating'">{{ product.specs?.coating || tr('سلفون مات، براق، ضدخش و واتربیس', 'Thermal Matte/Gloss/Anti-scratch Lamination & Aqueous', 'سلفان مطفي ولامع ومضاد للخدش وطلاء مائي') }}</span>
        </div>
      </div>
    </div>

    <!-- Contextual Industrial Workflow Links -->
    <ContextualFlowLinks :current-slug="slug" type="product-packaging" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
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
const slug = computed(() => (route.params.slug as string) || 'boxes')
const pageSlug = computed(() => `products-packaging-${slug.value}`)

const { ui, allUi } = usePageUI(pageSlug.value)
useAdminEditable(pageSlug.value, allUi)

const selectedImage = ref<string | null>(null)
watch(slug, () => {
  selectedImage.value = null
})

interface PackagingPreset {
  category: string
  badge: string
  title: string
  description: string
  minOrder: string
  leadTime: string
  printType: string
  materialsTitle: string
  materials: string[]
  finishesTitle: string
  finishes: string[]
  inquiryBtn: string
  specs: { dimensions: string; strength: string; glue: string; coating: string }
}

const packagingMediaBySlug: Record<string, { image: string; gallery: string[] }> = {
  boxes: {
    image: '/images/portfolio/luxury-perfume-box-diecut-35/najm-luxury-perfume-box-diecut-01-800w.webp',
    gallery: [
      '/images/portfolio/luxury-perfume-box-diecut-35/najm-luxury-perfume-box-diecut-01-800w.webp',
      '/images/portfolio/luxury-perfume-box-diecut-35/najm-luxury-perfume-box-diecut-06-800w.webp',
      '/images/portfolio/instant-coffee-dispenser-box-36/najm-instant-coffee-dispenser-box-01-800w.webp',
      '/images/portfolio/kids-carry-handle-box-33/najm-kids-carry-handle-box-01-800w.webp',
      '/images/portfolio/pharma-folding-carton-diecut-09/najm-pharma-folding-carton-diecut-01-800w.webp',
      '/images/portfolio/custom-printed-ecommerce-mailer-box-14/najm-custom-printed-ecommerce-mailer-box-01-800w.webp',
      '/images/portfolio/food-dessert-packaging-box-diecut-22/najm-food-dessert-packaging-box-diecut-01-800w.webp'
    ]
  },
  'hard-box': {
    image: '/videos/01.webp',
    gallery: [
      '/videos/01.webp',
      '/videos/02.webp',
      '/images/portfolio/cylindrical-paper-tube-packaging-28/najm-cylindrical-paper-tube-packaging-01-800w.webp',
      '/images/portfolio/luxury-perfume-box-diecut-35/najm-luxury-perfume-box-diecut-03-800w.webp',
      '/videos/30.webp'
    ]
  },
  'shopping-bags': {
    image: '/videos/16.webp',
    gallery: ['/videos/16.webp', '/videos/30.webp', '/videos/06.webp', '/videos/27.webp']
  },
  labels: {
    image: '/images/portfolio/kids-shampoo-carton-03/najm-kids-shampoo-carton-01-800w.webp',
    gallery: [
      '/images/portfolio/kids-shampoo-carton-03/najm-kids-shampoo-carton-01-800w.webp',
      '/images/portfolio/diecut-bottle-neck-hanger-25/najm-diecut-bottle-neck-hanger-01-800w.webp',
      '/images/portfolio/detergent-bottle-neck-tag-26/najm-detergent-bottle-neck-tag-01-800w.webp',
      '/videos/12.webp'
    ]
  },
  'business-card-packaging': {
    image: '/images/portfolio/cosmetic-tuck-end-box-diecut-21/najm-cosmetic-tuck-end-box-diecut-01-800w.webp',
    gallery: [
      '/images/portfolio/cosmetic-tuck-end-box-diecut-21/najm-cosmetic-tuck-end-box-diecut-01-800w.webp',
      '/videos/12.webp',
      '/videos/02.webp'
    ]
  },
  'brochure-catalog-packaging': {
    image: '/images/portfolio/luxury-corporate-catalog-brochure-07/najm-luxury-corporate-catalog-brochure-01-800w.webp',
    gallery: [
      '/images/portfolio/luxury-corporate-catalog-brochure-07/najm-luxury-corporate-catalog-brochure-01-800w.webp',
      '/videos/18.webp',
      '/videos/27.webp'
    ]
  },
  'book-magazine-packaging': {
    image: '/videos/18.webp',
    gallery: ['/videos/18.webp', '/images/portfolio/luxury-corporate-catalog-brochure-07/najm-luxury-corporate-catalog-brochure-01-800w.webp', '/videos/01.webp']
  },
  'calendar-planner-packaging': {
    image: '/images/portfolio/corporate-desk-calendar-1404-34/najm-corporate-desk-calendar-1404-01-800w.webp',
    gallery: [
      '/images/portfolio/corporate-desk-calendar-1404-34/najm-corporate-desk-calendar-1404-01-800w.webp',
      '/images/portfolio/office-desk-calendar-sticky-notes-04/najm-office-desk-calendar-sticky-notes-01-800w.webp',
      '/videos/27.webp'
    ]
  },
  'poster-flyer-packaging': {
    image: '/images/portfolio/diecut-bottle-neck-hanger-25/najm-diecut-bottle-neck-hanger-01-800w.webp',
    gallery: [
      '/images/portfolio/diecut-bottle-neck-hanger-25/najm-diecut-bottle-neck-hanger-01-800w.webp',
      '/images/portfolio/detergent-bottle-neck-tag-26/najm-detergent-bottle-neck-tag-01-800w.webp',
      '/images/portfolio/promotional-pos-counter-standee-11/najm-promotional-pos-counter-standee-01-800w.webp'
    ]
  }
}

const packagingSlugPresets: Record<string, Record<string, PackagingPreset>> = {
  FA: {
    boxes: {
      category: 'بسته‌بندی و جعبه‌سازی صنعتی',
      badge: 'دایکات و خط‌تای دقیق',
      title: 'چاپ جعبه مقوایی اختصاصی',
      description: 'چاپ و ساخت جعبه مقوایی با ابعاد، دایکات و گرماژ اختصاصی همراه با ماکت سه‌بعدی پیش از چاپ برای خطوط بسته‌بندی دستی و اتوماتیک.',
      minOrder: '۱,۰۰۰ عدد به بالا',
      leadTime: 'زمان تحویل با توجه به تیراژ و نوع جعبه متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
      printType: 'افست ۵ رنگ هایدلبرگ',
      materialsTitle: 'متریال و گرماژهای قابل سفارش:',
      materials: ['ایندربرد بهداشتی ۲۵۰ تا ۳۵۰ گرم', 'پشت طوسی دوبلکس ۲۸۰ تا ۴۰۰ گرم', 'کرافت سنگین طبیعی ۲۳۰ تا ۳۰۰ گرم', 'مقوای متالایز نقره‌ای و طلایی'],
      finishesTitle: 'خدمات تکمیلی پس از چاپ:',
      finishes: ['سلفون حرارتی مات و براق', 'یووی موضعی و شنی', 'طلاکوب و نقره‌کوب دیجیتال', 'خطوط بریل دارویی (Braille)'],
      inquiryBtn: 'درخواست استعلام قیمت و ابعاد',
      specs: {
        dimensions: 'کاملاً سفارشی بر اساس ابعاد محصول',
        strength: 'تست فشار و خمش استاندارد (BCT / ECT)',
        glue: 'چسب گرم و سرد خطی / لاک‌باتم اتوماتیک',
        coating: 'سلفون مات، براق، مخملی و واتربیس'
      }
    },
    'hard-box': {
      category: 'بسته‌بندی لوکس و صادراتی',
      badge: 'مغزی ۲ تا ۳ میلی‌متر',
      title: 'ساخت هاردباکس لوکس و سخت',
      description: 'تولید انواع هاردباکس مگنتی، کشویی و تلسکوپی با روکش گلاسه، گالینگور و فوم یا مخمل داخلی اختصاصی برای محصولات لوکس و صادراتی.',
      minOrder: '۵۰۰ عدد به بالا',
      leadTime: 'زمان تحویل با توجه به تیراژ و نوع جعبه متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
      printType: 'افست + لمینت و صحافی سخت',
      materialsTitle: 'ساختار و متریال‌های قابل سفارش:',
      materials: ['مقوای کرجی فشرده ۲ و ۳ میل', 'روکش گالینگور و کاغذ بافت‌دار', 'گلاسه ۱۳۵ تا ۱۵۰ گرم با چاپ افست', 'فوم EVA و مخمل جیر داخلی'],
      finishesTitle: 'خدمات تکمیلی لوکس:',
      finishes: ['طلاکوب و نقره‌کوب گرم', 'برجسته‌سازی امباس و دِباس', 'قفل مگنتی مخفی نئودیمیوم', 'سلفون مخملی سافت‌تاچ'],
      inquiryBtn: 'استعلام قیمت هاردباکس',
      specs: {
        dimensions: 'سفارشی با جایگاه فوم و مقسم داخلی',
        strength: 'مقاومت بالا برای ارسال و صادرات',
        glue: 'لمینت و مونتاژ تمام‌اتوماتیک گوشه',
        coating: 'سلفون مخملی، مات و ضدخش'
      }
    },
    'shopping-bags': {
      category: 'بسته‌بندی فروشگاهی و تبلیغاتی',
      badge: 'تقویت کفی و لبه',
      title: 'چاپ ساک دستی تبلیغاتی و فروشگاهی',
      description: 'تولید ساک دستی گلاسه، ایندربرد و کرافت با چاپ اختصاصی برند، تقویت مقوای کفی و بندهای روبانی، کنفی یا پیچی مقاوم.',
      minOrder: '۱,۰۰۰ عدد به بالا',
      leadTime: 'زمان تحویل با توجه به تیراژ و نوع کار متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
      printType: 'افست ۵ رنگ هایدلبرگ',
      materialsTitle: 'کاغذ و متریال‌های قابل سفارش:',
      materials: ['گلاسه ۲۰۰ تا ۲۵۰ گرم', 'ایندربرد ۲۵۰ تا ۳۰۰ گرم', 'کرافت ۱۲۰ تا ۱۷۰ گرم وارداتی', 'مقوای کفی ۳۵۰ گرم دوبل'],
      finishesTitle: 'بند و خدمات تکمیلی:',
      finishes: ['بند روبان ساتن یا قیطانی', 'دسته دایکات موزی یا کاغذی پیچی', 'طلاکوب لوگو و یووی موضعی', 'سلفون مات و براق حرارتی'],
      inquiryBtn: 'استعلام قیمت ساک دستی',
      specs: {
        dimensions: 'ابعاد استاندارد و اختصاصی عمودی/افقی',
        strength: 'تحمل وزن بالا با تقویت کفی و عطف',
        glue: 'چسب گرم مقاوم درز بغل و کفی',
        coating: 'سلفون حرارتی مات، براق یا مخملی'
      }
    },
    labels: {
      category: 'لیبل و برچسب صنعتی',
      badge: 'مقاوم در برابر رطوبت و روغن',
      title: 'چاپ لیبل و برچسب صنعتی',
      description: 'چاپ لیبل پشت‌چسب‌دار، لیبل شیشه‌ای (Clear)، متالایز و امنیتی به صورت شیت و رول با دایکات دقیق برای خطوط تولید اتوماتیک.',
      minOrder: '۲,۰۰۰ عدد به بالا',
      leadTime: 'زمان تحویل با توجه به تیراژ و نوع کار متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
      printType: 'افست یووی / فلکسو روتاری',
      materialsTitle: 'جنس و لیبل‌های قابل سفارش:',
      materials: ['لیبل کاغذی گلاسه پشت‌چسب‌دار', 'لیبل PVC ضدآب سفید و شفاف', 'لیبل متالایز نقره‌ای و طلایی', 'لیبل هولوگرام و پلمپ امنیتی'],
      finishesTitle: 'برش و پوشش محافظ:',
      finishes: ['نیم‌تیغ اختصاصی هر شکل', 'سلفون محافظ مات و براق', 'یووی موضعی برجسته', 'طلاکوب گرم یا سرد'],
      inquiryBtn: 'استعلام قیمت لیبل و برچسب',
      specs: {
        dimensions: 'دایکات آزاد و قالب‌های صنعتی سفارشی',
        strength: 'چسبندگی قوی روی شیشه، PET و کارتن',
        glue: 'چسب اکریلیک و هات‌ملت صنعتی',
        coating: 'ورنی و سلفون ضدسایش و ضدآب'
      }
    }
  },
  EN: {
    boxes: {
      category: 'Industrial Packaging & Folding Cartons',
      badge: 'Precision Die-Cut',
      title: 'Custom Cardboard Box Printing',
      description: 'Custom folding cartons with exact dielines, structural engineering, and pre-press 3D mockups for manual and automated packing lines.',
      minOrder: '1,000+ pcs',
      leadTime: 'Delivery time varies depending on run volume and box type, and your order is delivered as quickly as possible.',
      printType: '5-Color Heidelberg Offset',
      materialsTitle: 'Available Materials & Calipers:',
      materials: ['300–350gsm Food/Pharma SBS Board', '280–400gsm Greyback Duplex Board', '250–300gsm Natural Virgin Kraft', 'Metallized Gold/Silver Board'],
      finishesTitle: 'Post-Press Finishing Options:',
      finishes: ['Matte / Gloss Thermal Lamination', 'Spot UV & Textured UV', 'Hot/Digital Foil Stamping', 'Pharma Braille Embossing'],
      inquiryBtn: 'Request Quote & Custom Sizing',
      specs: {
        dimensions: 'Fully custom to exact product dieline',
        strength: 'Standard ECT/BCT crush & fold tested',
        glue: 'Automated hot/cold melt & crash-lock base',
        coating: 'Matte, gloss, soft-touch & aqueous'
      }
    },
    'hard-box': {
      category: 'Luxury Rigid Packaging',
      badge: '2–3mm Rigid Greyboard',
      title: 'Luxury Rigid Hardboxes',
      description: 'Magnetic book-style, drawer, and two-piece telescopic rigid boxes wrapped with fine coated art paper or textured specialty wrap and custom foam inserts.',
      minOrder: '500+ pcs',
      leadTime: 'Delivery time varies depending on run volume and box type, and your order is delivered as quickly as possible.',
      printType: 'Offset + Rigid Wrapping',
      materialsTitle: 'Core & Wrap Materials:',
      materials: ['2mm–3mm High-Density Chipboard', 'Textured Specialty Bookcloth', '135–150gsm Art Paper Wrap', 'Custom Die-Cut EVA / Velvet Foam'],
      finishesTitle: 'Luxury Finishing:',
      finishes: ['Hot Foil Stamping', 'Deep Embossing / Debossing', 'Hidden Neodymium Magnets', 'Soft-Touch Velvet Lamination'],
      inquiryBtn: 'Request Rigid Box Quote',
      specs: {
        dimensions: 'Bespoke structure with custom trays',
        strength: 'Export-grade crush protection',
        glue: 'Precision automated rigid corner stay',
        coating: 'Soft-touch matte & anti-scuff film'
      }
    },
    'shopping-bags': {
      category: 'Retail & Event Packaging',
      badge: 'Reinforced Base & Top',
      title: 'Custom Retail Shopping Bags',
      description: 'Custom-printed art paper and virgin kraft boutique bags featuring reinforced turn-top collars, bottom board inserts, and satin ribbon or twisted cord handles.',
      minOrder: '1,000+ pcs',
      leadTime: 'Delivery time varies depending on run volume and job type, and your order is delivered as quickly as possible.',
      printType: '5-Color Heidelberg Offset',
      materialsTitle: 'Bag Paper Grades:',
      materials: ['200–250gsm Coated Art Paper', '250–300gsm SBS Paperboard', '120–170gsm Imported Kraft', '350gsm Reinforced Base Insert'],
      finishesTitle: 'Handles & Finishing:',
      finishes: ['Satin Ribbon / Rope Handles', 'Die-Cut or Twisted Paper Handles', 'Gold Foil Logo & Spot UV', 'Matte / Gloss Thermal Lamination'],
      inquiryBtn: 'Request Shopping Bag Quote',
      specs: {
        dimensions: 'Standard & custom portrait/landscape',
        strength: 'Heavy-duty gusset & base board',
        glue: 'Industrial hot-melt side & base bond',
        coating: 'Matte, gloss, or velvet lamination'
      }
    },
    labels: {
      category: 'Industrial Labels & Stickers',
      badge: 'Waterproof & Oil-Resistant',
      title: 'Industrial Label & Sticker Printing',
      description: 'Sheet and roll-fed adhesive labels across coated, clear BOPP, metallized, and tamper-evident stocks with kiss-cut precision.',
      minOrder: '2,000+ pcs',
      leadTime: 'Delivery time varies depending on run volume and job type, and your order is delivered as quickly as possible.',
      printType: 'UV Offset / Rotary Flexo',
      materialsTitle: 'Label Stocks:',
      materials: ['Gloss Coated Paper Sticker', 'Waterproof White / Clear PVC', 'Metallized Silver / Gold PP', 'Security Hologram & Tamper Seal'],
      finishesTitle: 'Die-Cut & Protection:',
      finishes: ['Custom Shape Kiss-Cut', 'Protective Matte/Gloss Film', 'Raised Spot UV', 'Hot / Cold Foil Accent'],
      inquiryBtn: 'Request Label Quote',
      specs: {
        dimensions: 'Custom roll or sheet die-cut shapes',
        strength: 'High-tack bond for glass, PET & board',
        glue: 'Industrial acrylic & hot-melt adhesive',
        coating: 'Abrasion & moisture-resistant varnish'
      }
    }
  },
  AR: {
    boxes: {
      category: 'التغليف وتصنيع العلب الصناعي',
      badge: 'قص داي-كت دقيق',
      title: 'طباعة وتصنيع علب الكرتون المخصصة',
      description: 'طباعة وتصنيع علب الكرتون بمقاسات وتصميم مخصص مع نموذج أولي قبل الطباعة لخطوط التعبئة اليدوية والأوتوماتيكية.',
      minOrder: '١,٠٠٠+ قطعة',
      leadTime: 'تختلف مدة التسليم حسب الكمية ونوع العلبة، ويتم تسليم طلبك في أسرع وقت ممكن.',
      printType: 'أوفست هايدلبرغ ٥ ألوان',
      materialsTitle: 'الخامات والأوزان المتوفرة:',
      materials: ['كرتون إندربرد صحي ٢٥٠–٣٥٠ جم', 'كرتون دوبلكس ٢٨٠–٤٠٠ جم', 'كرتون كرافت طبيعي ٢٣٠–٣٠٠ جم', 'ورق ميتالايز فضي وذهبي'],
      finishesTitle: 'خدمات ما بعد الطباعة:',
      finishes: ['سلفون حراري مطفي ولامع', 'يو في موضعي بارز', 'بصمة ذهبية وفضية', 'طباعة برايل للأدوية'],
      inquiryBtn: 'طلب تسعير ومقاسات مخصصة',
      specs: {
        dimensions: 'مقاسات مخصصة بالكامل حسب المنتج',
        strength: 'اختبار ضغط وصلابة قياسي',
        glue: 'لصق حراري وقفل أوتوماتيكي',
        coating: 'سلفون مطفي، لامع ومخملي'
      }
    },
    'hard-box': {
      category: 'علب الهاردبوكس الفاخرة',
      badge: 'كرتون صلب ٢–٣ مم',
      title: 'تصنيع علب الهاردبوكس الفاخرة',
      description: 'تصنيع علب صلبة مغناطيسية وسحب وقطعتين مع تغليف كوشيه أو ورق فاخر وبطانة إسفنج ومخمل داخلية.',
      minOrder: '٥٠٠+ قطعة',
      leadTime: 'تختلف مدة التسليم حسب الكمية ونوع العلبة، ويتم تسليم طلبك في أسرع وقت ممكن.',
      printType: 'أوفست + تجليد وتغليف صلب',
      materialsTitle: 'الخامات المتاحة:',
      materials: ['كرتون رمادي صلب ٢–٣ مم', 'ورق ملمس فاخر وتغليف خاص', 'كوشيه ١٣٥–١٥٠ جم', 'بطانة فوم EVA ومخمل'],
      finishesTitle: 'اللمسات الفاخرة:',
      finishes: ['بصمة ذهبية وفضية ساخنة', 'نقش بارز وغائر', 'قفل مغناطيسي مخفي', 'سلفون مخملي ناعم'],
      inquiryBtn: 'طلب تسعير الهاردبوكس',
      specs: {
        dimensions: 'تصميم داخلي مخصص للمنتج',
        strength: 'متانة عالية للشحن والتصدير',
        glue: 'تجليد وتثبيت زوايا أوتوماتيكي',
        coating: 'سلفون مخملي مقاوم للخدش'
      }
    },
    'shopping-bags': {
      category: 'أكياس المتاجر والعلامات التجارية',
      badge: 'قاعدة وحواف مقواة',
      title: 'طباعة الأكياس الورقية الفاخرة',
      description: 'أكياس تسوق ورقية فاخرة من الكوشيه والكرافت مع تقوية القاعدة ومقابض ساتان أو حبل مضفور متينة.',
      minOrder: '١,٠٠٠+ قطعة',
      leadTime: 'تختلف مدة التسليم حسب الكمية ونوع العمل، ويتم تسليم طلبك في أسرع وقت ممكن.',
      printType: 'أوفست هايدلبرغ ٥ ألوان',
      materialsTitle: 'خامات الأكياس:',
      materials: ['كوشيه ٢٠٠–٢٥٠ جم', 'كرتون إندربرد ٢٥٠–٣٠٠ جم', 'كرافت مستورد ١٢٠–١٧٠ جم', 'مقوى قاعدة ٣٥٠ جم'],
      finishesTitle: 'المقابض والتشطيب:',
      finishes: ['شرائط ساتان أو حبال مجدولة', 'مقبض مقصوص أو ورقي مبروم', 'بصمة ذهبية ويو في موضعي', 'سلفون مطفي ولامع'],
      inquiryBtn: 'طلب تسعير الأكياس الورقية',
      specs: {
        dimensions: 'مقاسات عمودية وأفقية مخصصة',
        strength: 'تحمل أوزان عالية مع تقوية القاعدة',
        glue: 'لصق حراري متين للجوانب والقاعدة',
        coating: 'سلفون حراري مطفي أو مخملي'
      }
    },
    labels: {
      category: 'الملصقات والليبل الصناعي',
      badge: 'مقاوم للماء والزيوت',
      title: 'طباعة الملصقات والليبل الصناعي',
      description: 'طباعة ملصقات لاصقة ورقية وشفافة PVC وميتالايز بنظام الفرخ والرول مع قص دقيق لخطوط الإنتاج.',
      minOrder: '٢,٠٠٠+ قطعة',
      leadTime: 'تختلف مدة التسليم حسب الكمية ونوع العمل، ويتم تسليم طلبك في أسرع وقت ممكن.',
      printType: 'أوفست يو في / فلكسو',
      materialsTitle: 'خامات الملصقات:',
      materials: ['ستيكر ورقي كوشيه', 'ليبل PVC شفاف وأبيض مقاوم للماء', 'ليبل ميتالايز فضي وذهبي', 'ملصقات أمان وهولوغرام'],
      finishesTitle: 'القص والحماية:',
      finishes: ['قص خاص بأي شكل', 'سلفون حماية مطفي ولامع', 'يو في موضعي بارز', 'بصمة ذهبية وفضية'],
      inquiryBtn: 'طلب تسعير الملصقات',
      specs: {
        dimensions: 'رول أو فرخ حسب الطلب',
        strength: 'لاصق قوي للزجاج والبلاستيك',
        glue: 'غراء صناعي عالي الثبات',
        coating: 'ورنيش وسلفون مقاوم للخدش'
      }
    }
  }
}

const fallbackSlugAliases: Record<string, string> = {
  'business-card-packaging': 'hard-box',
  'brochure-catalog-packaging': 'boxes',
  'book-magazine-packaging': 'boxes',
  'calendar-planner-packaging': 'boxes',
  'poster-flyer-packaging': 'boxes'
}

const hasLocalizedRemoteOverride = computed(() => {
  const remoteKeys = Object.keys(ui.value || {}).filter(k => ui.value?.[k])
  return remoteKeys.length > 0 && language.value === 'FA'
})

const knownPackagingSlug = computed(() => {
  const s = slug.value
  if (!s) return false
  return Boolean(packagingSlugPresets.FA[s] || fallbackSlugAliases[s])
})

if (!knownPackagingSlug.value) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Packaging Product Not Found',
    fatal: true
  })
}

const product = computed(() => {
  const lang = (language.value || 'FA').toUpperCase()
  const presetKey = packagingSlugPresets[lang]?.[slug.value]
    ? slug.value
    : (fallbackSlugAliases[slug.value] || 'boxes')
  const langPreset = packagingSlugPresets[lang]?.[presetKey] || packagingSlugPresets.FA.boxes
  const media = packagingMediaBySlug[slug.value] || packagingMediaBySlug[presetKey] || packagingMediaBySlug.boxes
  const remote = hasLocalizedRemoteOverride.value ? (ui.value || {}) : {}

  return {
    ...langPreset,
    ...media,
    ...remote,
    image: remote.image && !String(remote.image).includes('/images/products/') ? remote.image : media.image,
    gallery: Array.isArray(remote.gallery) && remote.gallery.length ? remote.gallery : media.gallery
  }
})

useAppSeo({
  title: computed(() => {
    if (ui.value?.seo?.title) return ui.value.seo.title
    const lang = (language.value || 'FA').toUpperCase()
    if (slug.value === 'boxes' && lang === 'FA') return 'چاپ جعبه مقوایی اختصاصی در تهران'
    return product.value.title || product.value.name
  }),
  description: computed(() => ui.value?.seo?.description || product.value.description),
  image: computed(() => product.value.image),
  type: 'product',
  slug: computed(() => `products/packaging/${slug.value}`)
})
</script>