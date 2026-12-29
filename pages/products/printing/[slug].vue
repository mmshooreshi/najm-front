<!-- pages/products/printing/[slug].vue -->
<template>
  <div :dir="isRTL ? 'rtl' : 'ltr'" class="min-h-[100svh] pt-6 sm:pt-12 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8 sm:space-y-12">
    <!-- Breadcrumbs -->
    <nav class="flex items-center gap-2 text-xs text-gray-500 flex-wrap" :class="isRTL ? 'text-right' : 'text-left'">
      <NuxtLink :to="localePath('/')" class="hover:text-najmgreen transition">{{ tr('خانه', 'Home', 'الرئيسية') }}</NuxtLink>
      <span>/</span>
      <NuxtLink :to="localePath('/products')" class="hover:text-najmgreen transition">{{ tr('محصولات', 'Products', 'المنتجات') }}</NuxtLink>
      <span>/</span>
      <span class="text-gray-400">{{ tr('چاپ تجاری و اداری', 'Commercial & Office Printing', 'الطباعة التجارية والإدارية') }}</span>
      <span>/</span>
      <span class="text-gray-900 font-semibold break-words" v-editable="'name'">{{ product.name }}</span>
    </nav>

    <!-- Product Hero Section -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 bg-white rounded-3xl p-5 sm:p-10 shadow-xs border border-najmborder/40 items-start">
      <!-- Media Gallery -->
      <div class="lg:col-span-6 space-y-4">
        <div class="rounded-3xl overflow-hidden bg-[#F7F9FA] border border-najmborder/40 aspect-square flex items-center justify-center relative group p-4 sm:p-6">
          <img
            :src="selectedImage || product.image || '/videos/07.webp'"
            :alt="product.name"
            class="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
          />
          <span class="absolute top-4 right-4 px-3 py-1 rounded-full bg-najmgreen text-white text-xs font-bold text-d4 shadow-2xs">
            {{ tr('چاپ افست هایدلبرگ', 'Heidelberg Offset', 'أوفست هايدلبرغ') }}
          </span>
        </div>

        <div v-if="product.gallery?.length" class="flex gap-2.5 overflow-x-auto pb-2">
          <button
            v-for="(img, idx) in product.gallery"
            :key="idx"
            @click="selectedImage = img"
            class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 flex-shrink-0 transition-all bg-[#F7F9FA] p-1 cursor-pointer"
            :class="(selectedImage || product.image) === img ? 'border-najmgreen ring-2 ring-najmgreen/20 opacity-100' : 'border-gray-200 opacity-75 hover:opacity-100'"
          >
            <img :src="img" :alt="product.name" class="w-full h-full object-contain" />
          </button>
        </div>
      </div>

      <!-- Product Meta & Highlights -->
      <div class="lg:col-span-6 space-y-6" :class="isRTL ? 'text-right' : 'text-left'">
        <div>
          <span
            class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-najmgreen/10 text-najmgreen border border-najmgreen/20 mb-2 break-words"
            v-editable="'badge'"
          >
            {{ product.badge || tr('خدمات چاپ تجاری، اداری و کاتالوگ', 'Commercial, Office & Catalog Printing', 'خدمات الطباعة التجارية والإدارية والكتالوجات') }}
          </span>
          <h1
            class="text-2xl sm:text-4xl font-extrabold text-gray-900 mb-3 text-d4 leading-[1.45] sm:leading-snug break-words"
            v-editable="'name'"
          >
            {{ product.name }}
          </h1>
          <p
            class="text-xs sm:text-base text-gray-600 leading-relaxed break-words"
            v-editable="'description'"
          >
            {{ product.description }}
          </p>
        </div>

        <!-- Badges / Key Specs -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
          <div class="p-3.5 rounded-2xl bg-najmgrey/50 border border-najmborder/40">
            <span class="block text-[11px] text-gray-500 mb-0.5">{{ tr('تیراژ:', 'Run Size:', 'الكمية:') }}</span>
            <span class="text-xs sm:text-sm font-bold text-gray-900 break-words leading-snug" v-editable="'minOrder'">{{ tr('هر تعداد. در تیراژ بالاتر، قیمت هر عدد کمتر می‌شود.', 'Any quantity. Higher runs lower unit price.', 'أي كمية. الكميات الأعلى تقلل سعر الوحدة.') }}</span>
          </div>
          <div class="p-3.5 rounded-2xl bg-najmgrey/50 border border-najmborder/40">
            <span class="block text-[11px] text-gray-500 mb-0.5">{{ tr('زمان تحویل:', 'Lead Time:', 'مدة التسليم:') }}</span>
            <span class="text-xs sm:text-sm font-bold text-gray-900 break-words" v-editable="'leadTime'">{{ product.leadTime }}</span>
          </div>
          <div class="p-3.5 rounded-2xl bg-najmgrey/50 border border-najmborder/40">
            <span class="block text-[11px] text-gray-500 mb-0.5">{{ tr('نوع چاپ:', 'Press / Method:', 'نوع الطباعة:') }}</span>
            <span class="text-xs sm:text-sm font-bold text-gray-900 break-words" v-editable="'printType'">{{ product.printType || tr('افست ۵ رنگ هایدلبرگ', 'Heidelberg 5-Color Offset', 'أوفست هايدلبرغ ۵ ألوان') }}</span>
          </div>
        </div>

        <!-- Paper Types -->
        <div class="space-y-2.5 pt-2">
          <h3 class="text-xs font-bold text-gray-900 uppercase tracking-wider text-d4 break-words" v-editable="'papersTitle'">
            {{ product.papersTitle || tr('انواع کاغذ و گرماژ قابل سفارش:', 'Paper Grades & Weights:', 'أنواع الورق والأوزان المتوفرة:') }}
          </h3>
          <div class="flex flex-wrap gap-2">
            <span
              v-for="(paper, i) in (product.papers || [])"
              :key="i"
              class="px-3 py-1.5 rounded-xl bg-najmgrey text-gray-800 text-xs font-medium border border-najmborder/40 break-words"
              v-editable="`papers.${i}`"
            >
              {{ paper }}
            </span>
          </div>
        </div>

        <!-- Finishing -->
        <div class="space-y-2.5">
          <h3 class="text-xs font-bold text-gray-900 uppercase tracking-wider text-d4 break-words" v-editable="'finishesTitle'">
            {{ product.finishesTitle || tr('پوشش‌ها و صحافی:', 'Finishing & Binding:', 'التشطيب والتجليد:') }}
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
            class="flex-1 py-3 px-5 rounded-2xl bg-najmgreen hover:bg-emerald-800 text-white font-bold text-xs text-center shadow-xs transition"
          >
            <span v-editable="'inquiryBtn'">{{ product.inquiryBtn || tr('استعلام تیراژ و قیمت چاپ', 'Request Print Quote', 'طلب تسعير الكمية والطباعة') }}</span>
          </NuxtLink>
          <NuxtLink
            :to="localePath('/resources/guide-cmyk-color-profile')"
            class="py-3 px-5 rounded-2xl bg-najmgrey hover:bg-gray-200 text-gray-800 font-bold text-xs text-center transition flex items-center justify-center gap-2"
          >
            <Icon name="mdi:palette-swatch-outline" class="w-4 h-4" />
            <span v-editable="'guideBtn'">{{ product.guideBtn || tr('راهنمای تنظیم رنگ CMYK', 'CMYK Color Guide', 'دليل ضبط ألوان CMYK') }}</span>
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Contextual Industrial Workflow Links -->
    <ContextualFlowLinks :current-slug="slug" type="product-printing" />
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
const slug = computed(() => (route.params.slug as string) || 'letterhead')
const pageSlug = computed(() => `products-printing-${slug.value}`)

const { ui, allUi } = usePageUI(pageSlug.value)
useAdminEditable(pageSlug.value, allUi)

const selectedImage = ref<string | null>(null)
watch(slug, () => {
  selectedImage.value = null
})

interface PrintingPreset {
  name: string
  badge: string
  description: string
  minOrder: string
  leadTime: string
  printType: string
  papersTitle: string
  papers: string[]
  finishesTitle: string
  finishes: string[]
  inquiryBtn: string
  guideBtn: string
}

const printingMediaBySlug: Record<string, { image: string; gallery: string[] }> = {
  letterhead: {
    image: '/images/sections/printing/Scene_Creator_Business_Stationery.jpg',
    gallery: ['/images/sections/printing/Scene_Creator_Business_Stationery.jpg', '/videos/27.webp', '/videos/20.webp']
  },
  envelopes: {
    image: '/images/portfolio/gold-foil-envelope-20/najm-gold-foil-envelope-01-800w.webp',
    gallery: [
      '/images/portfolio/gold-foil-envelope-20/najm-gold-foil-envelope-01-800w.webp',
      '/videos/20.webp',
      '/videos/27.webp'
    ]
  },
  'business-cards': {
    image: '/videos/12.webp',
    gallery: ['/videos/12.webp', '/videos/21.webp', '/videos/19.webp']
  },
  'brochures-catalogs': {
    image: '/images/portfolio/luxury-corporate-catalog-brochure-07/najm-luxury-corporate-catalog-brochure-01-800w.webp',
    gallery: [
      '/images/portfolio/luxury-corporate-catalog-brochure-07/najm-luxury-corporate-catalog-brochure-01-800w.webp',
      '/videos/07.webp',
      '/videos/18.webp'
    ]
  },
  'books-magazines': {
    image: '/videos/18.webp',
    gallery: ['/videos/18.webp', '/videos/07.webp', '/videos/32.webp']
  },
  'calendars-planners': {
    image: '/images/portfolio/corporate-desk-calendar-1404-34/najm-corporate-desk-calendar-1404-01-800w.webp',
    gallery: [
      '/images/portfolio/corporate-desk-calendar-1404-34/najm-corporate-desk-calendar-1404-01-800w.webp',
      '/images/portfolio/office-desk-calendar-sticky-notes-04/najm-office-desk-calendar-sticky-notes-01-800w.webp',
      '/videos/34.webp',
      '/videos/04.webp'
    ]
  },
  'posters-flyers': {
    image: '/videos/25.webp',
    gallery: ['/videos/25.webp', '/videos/26.webp', '/videos/18.webp']
  },
  'labels-stickers': {
    image: '/videos/03.webp',
    gallery: ['/videos/03.webp', '/videos/25.webp', '/videos/26.webp']
  },
  'letterhead-calendars': {
    image: '/videos/27.webp',
    gallery: ['/videos/27.webp', '/videos/04.webp', '/images/sections/printing/Scene_Creator_Business_Stationery.jpg']
  },
  'banners-stands': {
    image: '/videos/26.webp',
    gallery: ['/videos/26.webp', '/videos/25.webp', '/videos/07.webp']
  },
  'invitations-souvenirs': {
    image: '/videos/17.webp',
    gallery: ['/videos/17.webp', '/videos/20.webp', '/videos/02.webp']
  },
  folders: {
    image: '/images/portfolio/corporate-folder-stationery-19/najm-corporate-folder-stationery-01-800w.webp',
    gallery: [
      '/images/portfolio/corporate-folder-stationery-19/najm-corporate-folder-stationery-01-800w.webp',
      '/videos/19.webp',
      '/videos/18.webp'
    ]
  },
  'financial-documents': {
    image: '/videos/27.webp',
    gallery: ['/videos/27.webp', '/videos/20.webp', '/images/sections/printing/Scene_Creator_Business_Stationery.jpg']
  },
  manuals: {
    image: '/videos/18.webp',
    gallery: ['/videos/18.webp', '/videos/07.webp', '/videos/19.webp']
  },
  'warranty-cards': {
    image: '/videos/19.webp',
    gallery: ['/videos/19.webp', '/videos/12.webp', '/videos/21.webp']
  },
  'cd-dvd-cases': {
    image: '/videos/21.webp',
    gallery: ['/videos/21.webp', '/videos/01.webp', '/videos/12.webp']
  }
}

const printingTitlesByLang: Record<string, Record<string, { name: string; badge: string; desc: string }>> = {
  FA: {
    letterhead: { name: 'سربرگ و ست اداری اختصاصی', badge: 'چاپ تجاری و اداری', desc: 'چاپ سربرگ A4 و A5 روی کاغذ تحریر ۸۰ و ۱۰۰ گرم خارجی و کتان فابریانو با ثبات رنگی دقیق سازمانی.' },
    envelopes: { name: 'چاپ پاکت‌نامه ملخی و A4 سازمانی', badge: 'دایکات و چسب درب پاکت', desc: 'تولید پاکت‌نامه‌های رسمی با کاغذ تحریر، گلاسه، کرافت یا متالایز همراه با پنجره شفاف و نوار چسب دوطرفه.' },
    'business-cards': { name: 'کارت ویزیت و کارت آویز اختصاصی', badge: 'گلاسه ۳۰۰، کتان و لمینت', desc: 'چاپ کارت ویزیت و تگ آویز برند با سلفون مخملی، یووی موضعی برجسته، طلاکوب و برش دایکات خاص.' },
    'brochures-catalogs': { name: 'چاپ کاتالوگ و بروشور صنعتی', badge: 'افست ۵ رنگ هایدلبرگ', desc: 'چاپ کاتالوگ شرکتی و بروشورهای چندلت با دقت رنگ CMYK اروپایی، صحافی منگنه، چسب گرم PUR یا سیمی.' },
    'books-magazines': { name: 'چاپ کتاب، مجله و نشریات سازمانی', badge: 'صحافی تمیز و تیراژ صنعتی', desc: 'چاپ نشریات، سالنامه‌های گزارش فعالیت و کتابچه‌های برند با کاغذ گلاسه و تحریر درجه یک.' },
    'calendars-planners': { name: 'سررسید و تقویم رومیزی سازمانی', badge: 'هدیه تبلیغاتی اختصاصی', desc: 'طراحی و چاپ تقویم رومیزی پایه چوبی یا گالینگور و سررسیدهای اروپایی و وزیری با صفحات اختصاصی برند.' },
    'posters-flyers': { name: 'چاپ پوستر، تراکت و آویز تبلیغاتی', badge: 'چاپ فوری افست', desc: 'چاپ تراکت و پوستر در ابعاد A5 تا ۵۰×۷۰ و آویزهای شلف‌تاکر فروشگاهی با رنگ‌های زنده و درخشان.' },
    'labels-stickers': { name: 'لیبل، استیکر و برچسب تبلیغاتی', badge: 'برش دقیق و ضدآب', desc: 'چاپ استیکر و لیبل محصول روی کاغذ پشت‌چسب‌دار، شیشه‌ای و PVC همراه با نیم‌تیغ اختصاصی.' },
    folders: { name: 'فولدر و پوشه مدیریتی جیب‌دار', badge: 'ایندربرد ۳۵۰ و گلاسه ۳۰۰', desc: 'تولید فولدرهای نمایشگاهی و اسناد قرارداد با جیب داخلی، جای کارت ویزیت و روکش سلفون مخملی.' },
    'warranty-cards': { name: 'کارت گارانتی، ضمانت‌نامه و تگ امنیتی', badge: 'چاپ اسناد معتبر برند', desc: 'چاپ کارت ضمانت کالا با شماره‌زنی متغیر (بارکد/سریال)، لیبل اسکرچ و هولوگرام اصالت.' },
    manuals: { name: 'چاپ دفترچه راهنمای محصول', badge: 'تا کردن و صحافی دقیق', desc: 'دفترچه راهنمای مصرف‌کننده لوازم خانگی، دارو و تجهیزات صنعتی روی کاغذ تحریر و گلاسه سبک.' },
    'invitations-souvenirs': { name: 'کارت دعوت و یادبود رویدادهای شرکتی', badge: 'طلاکوب و برجسته‌سازی', desc: 'چاپ کارت‌های یادبود و دعوت رسمی روی مقوای فانتزی همراه با خدمات ویژه تکمیلی.' },
    'financial-documents': { name: 'اوراق، فاکتور و اسناد مالی رسمی', badge: 'شماره‌زنی و پرفراژ اتوماتیک', desc: 'چاپ فرم‌های اداری، اسناد کاربن‌لس (NCR) دو یا چندنسخه‌ای با شماره‌گذاری سریال دقیق.' },
    'banners-stands': { name: 'سازه و اقلام تبلیغاتی فروشگاهی', badge: 'پاپ‌آپ و دیسپلی رومیزی', desc: 'چاپ و لمینت استندهای رومیزی، شلف‌تاکر و استاپرهای فروشگاهی مقوایی.' },
    'cd-dvd-cases': { name: 'پکیج و کاور اختصاصی مدیا و لوح فشرده', badge: 'دایکات و قفل کاور', desc: 'کاور و جعبه دی‌جی‌پک مقوایی جهت ارائه کاتالوگ‌های دیجیتال، نرم‌افزار و پکیج آموزشی.' },
    'letterhead-calendars': { name: 'ست اداری کامل، سربرگ و تقویم', badge: 'پکیج هویت سازمانی', desc: 'طراحی و چاپ یکپارچه سربرگ، پاکت‌نامه، کارت ویزیت، فولدر و تقویم رومیزی با تطابق کامل رنگ برند.' }
  },
  EN: {
    letterhead: { name: 'Custom Letterhead & Corporate Stationery', badge: 'Commercial & Office Print', desc: 'Precision A4 and A5 letterhead offset printing on 80–120gsm uncoated and cotton stocks with strict brand color consistency.' },
    envelopes: { name: 'Corporate & DL Window Envelopes', badge: 'Die-Cut & Peel-and-Seal', desc: 'Custom business envelopes with die-cut windows, metallic interior security tint, and hot foil accents.' },
    'business-cards': { name: 'Business Cards & Hang Tags', badge: '300–400gsm Stocks', desc: 'Luxury business cards and brand hang tags finished with soft-touch lamination, raised spot UV, and metallic foil.' },
    'brochures-catalogs': { name: 'Industrial Catalogs & Brochures', badge: '5-Color Heidelberg Offset', desc: 'Sharp CMYK product catalogs and tri-fold brochures with saddle-stitch, PUR binding, or wire-o finishing.' },
    'books-magazines': { name: 'Corporate Books & Magazines', badge: 'Industrial Binding Runs', desc: 'Annual reports, company magazines, and lookbooks printed on premium coated matte or uncoated stocks.' },
    'calendars-planners': { name: 'Executive Planners & Desk Calendars', badge: 'Bespoke Corporate Gifts', desc: 'Custom hardcover notebooks, leatherette planners, and wooden/hardboard desk calendars.' },
    'posters-flyers': { name: 'Posters, Flyers & Shelf Talkers', badge: 'Fast Commercial Offset', desc: 'High-impact promotional posters, flyers, and retail shelf wobblers in vivid calibrated inks.' },
    'labels-stickers': { name: 'Promotional Labels & Stickers', badge: 'Waterproof & Kiss-Cut', desc: 'Adhesive stickers on paper, transparent vinyl, and metallized films tailored for retail branding.' },
    folders: { name: 'Die-Cut Presentation Folders', badge: '350gsm SBS / 300gsm Coated', desc: 'Interlocking document folders with integrated business card slits and tactile matte lamination.' },
    'warranty-cards': { name: 'Warranty Cards & Authenticity Tags', badge: 'Serialized Security Print', desc: 'Product guarantee cards supporting variable QR/serial numbering, scratch-off panels, and holograms.' },
    manuals: { name: 'Product User Manuals & Guides', badge: 'Precision Folding & Binding', desc: 'Multi-language product inserts and instruction booklets folded cleanly for packaging lines.' },
    'invitations-souvenirs': { name: 'Corporate Invitations & Event Cards', badge: 'Foil & Blind Embossing', desc: 'Exhibition and gala invitations on textured cotton cards paired with matching custom envelopes.' },
    'financial-documents': { name: 'NCR Forms & Financial Stationery', badge: 'Serial Numbering & Perforation', desc: 'Multi-part carbonless forms, receipts, and corporate invoices printed with precision perforation.' },
    'banners-stands': { name: 'POS Displays & Shelf Stoppers', badge: 'Laminated Board Displays', desc: 'Point-of-sale counter displays, hang tags, and rigid promotional signage.' },
    'cd-dvd-cases': { name: 'Digipak & Media Sleeves', badge: 'Custom Folding Sleeves', desc: 'Cardboard sleeves and multi-panel digipaks for software kits and digital archives.' },
    'letterhead-calendars': { name: 'Complete Stationery & Calendar Suite', badge: 'Unified Brand Kit', desc: 'Color-matched letterheads, envelopes, folders, cards, and desk calendars produced in one run.' }
  },
  AR: {
    letterhead: { name: 'ورق مراسلات ومطبوعات مكتبية مخصصة', badge: 'طباعة تجارية وإدارية', desc: 'طباعة أوراق المراسلات A4 وA5 على ورق تحرير ٨٠–١٢٠ جم وورق قطني بثبات لوني عالٍ لهوية شركتك.' },
    envelopes: { name: 'مظاريف رسمية ومراسلات الشركات', badge: 'قص خاص وشريط لاصق', desc: 'مظاريف شركات مطبوعة بالكامل بمقاسات أمريكية وA4 مع نوافذ شفافة وبصمة ذهبية.' },
    'business-cards': { name: 'بطاقات العمل والتعليقات المخصصة', badge: 'ورق مقوى ٣٠٠–٤٠٠ جم', desc: 'بطاقات عمل فاخرة وتاج ملابس مع سلفون مخملي ويو في بارز وبصمة حرارية.' },
    'brochures-catalogs': { name: 'طباعة الكتالوجات والبروشورات الصناعية', badge: 'أوفست هايدلبرغ ٥ ألوان', desc: 'كتالوجات شركات وبروشورات طي ثلاثي بدقة ألوان عالية وتجليد حراري أو دبوس.' },
    'books-magazines': { name: 'طباعة الكتب والمجلات المؤسسية', badge: 'تجليد احترافي وكميات تجارية', desc: 'تقارير سنوية ومجلات ومنشورات مطبوعة على أجود أنواع ورق الكوشيه والتحرير.' },
    'calendars-planners': { name: 'أجندات ومفكرات وتقاويم مكتبية', badge: 'هدايا دعائية للشركات', desc: 'تقاويم مكتبية ومفكرات سنوية بغلاف فاخر وتصميم مخصص لشعار شركتك.' },
    'posters-flyers': { name: 'طباعة البوسترات والفلاير الإعلانية', badge: 'أوفست تجاري سريع', desc: 'بوسترات ومطويات وفواصل رفوف بألوان زاهية وورق كوشيه لامع ومطفي.' },
    'labels-stickers': { name: 'طباعة الملصقات والستيكر الإعلاني', badge: 'مقاوم للماء وقص مخصص', desc: 'ملصقات ورقية وبلاستيكية شفافة ومعدنية مقصوصة بدقة لتغليف المنتجات.' },
    folders: { name: 'ملفات وفولدرات تقديمية بجيب داخلي', badge: 'إندربرد ٣٥٠ جم', desc: 'حافظات عقود وملفات شركات مع جيب للبطاقات وسلفون مخملي ناعم الملمس.' },
    'warranty-cards': { name: 'بطاقات الضمان وشهادات الأصالة', badge: 'طباعة برقم تسلسلي', desc: 'بطاقات ضمان مع طباعة رموز QR وأرقام متسلسلة وهولوغرام حماية.' },
    manuals: { name: 'طباعة كتيبات الاستخدام والدليل الفني', badge: 'طي وتجليد دقيق', desc: 'كتيبات إرشادات للأجهزة والأدوية بمقاسات متعددة تناسب خطوط التعبئة.' },
    'invitations-souvenirs': { name: 'بطاقات الدعوة والمناسبات الرسمية', badge: 'بصمة ذهبية ونقش بارز', desc: 'بطاقات دعوة للمعارض والفعاليات على ورق قطني فاخر مع مظاريف مطابقة.' },
    'financial-documents': { name: 'فواتير وسندات ومستندات مالية', badge: 'ترقيم متسلسل وتخريم', desc: 'نماذج مالية وفواتير مكربنة متعددة النسخ بدقة طباعة وترقيم عالية.' },
    'banners-stands': { name: 'ستاندات وعروض نقاط البيع الورقية', badge: 'مقوى مع سلفون حماية', desc: 'ستاندات عرض مكتبية ولوحات دعائية مقواة للمتاجر والمعارض.' },
    'cd-dvd-cases': { name: 'أغلفة وأكياس الأقراص والميديا', badge: 'قص داي-كت خاص', desc: 'أغلفة كرتونية مخصصة للبرامج والكتالوجات الرقمية.' },
    'letterhead-calendars': { name: 'طقم المطبوعات الإدارية والتقويم المتكامل', badge: 'هوية مؤسسية موحدة', desc: 'طباعة ورق المراسلات والمظاريف والفولدرات والتقويم الموحد بألوان مطابقة تماماً.' }
  }
}

const fallbackPrintingByLang: Record<string, Omit<PrintingPreset, 'name' | 'badge' | 'description'>> = {
  FA: {
    minOrder: '۱,۰۰۰ عدد / برگ',
    leadTime: 'زمان تحویل با توجه به تیراژ و نوع کار متغیر است، ولی سفارش شما در اسرع وقت تحویل می‌شود.',
    printType: 'افست ۵ رنگ هایدلبرگ',
    papersTitle: 'انواع کاغذ و گرماژ قابل سفارش:',
    papers: ['تحریر ۸۰ و ۱۰۰ گرم اندونزی', 'گلاسه ۱۳۵ تا ۳۰۰ گرم براق و مات', 'کاغذ کتان آلمانی ۱۲۰ تا ۲۵۰ گرم', 'مقوای ایندربرد ۳۰۰ تا ۳۵۰ گرم'],
    finishesTitle: 'پوشش‌ها و صحافی:',
    finishes: ['چاپ پنتون اختصاصی', 'سلفون مخملی، مات و براق', 'طلاکوب / نقره‌کوب لوگو', 'یووی موضعی و صحافی چسب گرم PUR'],
    inquiryBtn: 'استعلام تیراژ و قیمت چاپ',
    guideBtn: 'راهنمای تنظیم رنگ CMYK'
  },
  EN: {
    minOrder: '1,000+ pcs',
    leadTime: 'Delivery time varies depending on run volume and job type, and your order is delivered as quickly as possible.',
    printType: '5-Color Heidelberg Offset',
    papersTitle: 'Paper Grades & Weights:',
    papers: ['80–120gsm Uncoated Woodfree', '135–300gsm Matte/Gloss Art Paper', '120–250gsm Cotton & Textured Stock', '300–350gsm SBS Paperboard'],
    finishesTitle: 'Finishing & Binding:',
    finishes: ['Exact Pantone Spot Color', 'Velvet, Matte & Gloss Lamination', 'Hot Gold/Silver Foil Stamping', 'Spot UV & PUR Perfect Binding'],
    inquiryBtn: 'Request Print Quote',
    guideBtn: 'CMYK Color Guide'
  },
  AR: {
    minOrder: '١,٠٠٠+ نسخة',
    leadTime: 'تختلف مدة التسليم حسب الكمية ونوع العمل، ويتم تسليم طلبك في أسرع وقت ممكن.',
    printType: 'أوفست هايدلبرغ ٥ ألوان',
    papersTitle: 'أنواع الورق والأوزان المتوفرة:',
    papers: ['ورق تحرير ٨٠–١٢٠ جم', 'ورق كوشيه ١٣٥–٣٠٠ جم', 'ورق قطني فاخر ١٢٠–٢٥٠ جم', 'كرتون إندربرد ٣٠٠–٣٥٠ جم'],
    finishesTitle: 'التشطيب والتجليد:',
    finishes: ['ألوان بانتون مخصصة', 'سلفون مخملي ومطفي ولامع', 'بصمة ذهبية وفضية', 'يو في موضعي وتجليد PUR'],
    inquiryBtn: 'طلب تسعير الكمية والطباعة',
    guideBtn: 'دليل ضبط ألوان CMYK'
  }
}

const PRINTING_SLUG_ALIASES: Record<string, string> = {
  catalogs: 'brochures-catalogs'
}

const resolvedSlug = computed(() => PRINTING_SLUG_ALIASES[slug.value] || slug.value)

if (!printingTitlesByLang.FA[resolvedSlug.value]) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Printing Product Not Found',
    fatal: true
  })
}

const product = computed(() => {
  const lang = (language.value || 'FA').toUpperCase()
  const base = fallbackPrintingByLang[lang] || fallbackPrintingByLang.FA
  const targetSlug = resolvedSlug.value
  const titleEntry = printingTitlesByLang[lang]?.[targetSlug]
    || printingTitlesByLang.FA[targetSlug]
    || printingTitlesByLang[lang]?.letterhead
    || printingTitlesByLang.FA.letterhead
  const media = printingMediaBySlug[targetSlug] || printingMediaBySlug.letterhead
  const remote = language.value === 'FA' && ui.value ? ui.value : {}

  return {
    ...base,
    name: titleEntry.name,
    badge: titleEntry.badge,
    description: titleEntry.desc,
    ...media,
    ...remote,
    image: remote.image && !String(remote.image).includes('/images/products/') ? remote.image : media.image,
    gallery: Array.isArray(remote.gallery) && remote.gallery.length ? remote.gallery : media.gallery
  }
})

useAppSeo({
  title: computed(() => product.value.name || (product.value as any).title),
  description: computed(() => product.value.description),
  image: computed(() => product.value.image),
  type: 'product',
  slug: computed(() => `products/printing/${slug.value}`)
})
</script>