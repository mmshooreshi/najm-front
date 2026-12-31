<!-- pages/facilities/index.vue -->
<template>
  <div class="facilities-page min-h-[100svh] bg-[#FBFBFA] pt-6 sm:pt-12 pb-16 sm:pb-20 px-4 sm:px-6 lg:px-8" :dir="isRTL ? 'rtl' : 'ltr'">
    <div class="max-w-7xl mx-auto space-y-10 sm:space-y-14">
      
      <!-- Hero Header Section -->
      <div class="text-center max-w-4xl mx-auto space-y-4 sm:space-y-5">
        <span
          class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-najmgreen/10 text-najmgreen border border-najmgreen/20"
          v-editable="'badge'"
        >
          <Icon name="mdi:cog-outline" class="w-4 h-4 animate-spin shrink-0" />
          {{ ui.badge || tr('زیرساخت صنعتی و خطوط تولید چاپ نجم', 'Industrial Infrastructure & Production Lines', 'البنية التحتية الصناعية وخطوط الإنتاج') }}
        </span>
        <h1
          class="text-2xl sm:text-5xl font-black text-gray-900 text-d4 tracking-tight leading-[1.45] sm:leading-snug"
          v-editable="'title'"
        >
          {{ ui.title || tr('امکانات، تجهیزات و ماشین‌آلات مدرن چاپ و بسته‌بندی', 'Modern Printing & Packaging Machinery and Facilities', 'الآلات والتجهيزات الحديثة للطباعة والتغليف') }}
        </h1>
        <p
          class="text-sm sm:text-base text-gray-600 leading-relaxed max-w-3xl mx-auto"
          v-editable="'description'"
        >
          {{ ui.description || tr('فهرست ماشین‌آلات فعال چاپ افست، لیتوگرافی کامپیوتر به زینک (CtP) و سلفون حرارتی در کارخانه چاپ و بسته‌بندی نجم.', 'Active sheetfed offset presses, thermal CtP platesetters, and automated thermal lamination lines at Najm Printing & Packaging plant.', 'قائمة ماكينات طباعة الأوفست النشطة، وأجهزة الليثوغرافيا الحرارية (CtP)، وخطوط السلفنة الحرارية في مصنع نجم.') }}
        </p>

        <!-- Stats Bar (hidden when empty until client approval) -->
        <div v-if="statsList.length > 0" class="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6">
          <div
            v-for="(st, idx) in statsList"
            :key="idx"
            class="bg-white rounded-2xl p-4 border border-gray-200/80 shadow-xs flex flex-col items-center justify-center text-center"
          >
            <div class="text-2xl sm:text-3xl font-black text-najmgreen font-mono text-d4" v-editable="`stats.${idx}.value`">
              {{ st.value }}
            </div>
            <div class="text-[11px] sm:text-xs text-gray-600 font-semibold mt-1" v-editable="`stats.${idx}.label`">
              {{ st.label }}
            </div>
          </div>
        </div>
      </div>

      <!-- Category Filter Tabs (Cleanly wrapped on mobile so no pill label is ever trimmed) -->
      <div class="w-full max-w-full py-1">
        <div class="flex flex-wrap items-center justify-center gap-2 mx-auto">
          <button
            v-for="cat in categoriesList"
            :key="cat.key"
            :id="`fac-cat-${cat.key}`"
            type="button"
            @click="selectCategory(cat.key)"
            class="px-4 sm:px-5 py-2.5 rounded-2xl text-xs font-bold transition-all duration-200 cursor-pointer whitespace-nowrap select-none active:scale-95"
            :class="[
              activeCategory === cat.key
                ? 'bg-najmgreen text-white shadow-xs'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
            ]"
          >
            {{ cat.label }}
          </button>
        </div>
      </div>

      <!-- Machinery & Facilities Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
        <article
          v-for="(m, idx) in filteredMachines"
          :key="m.id || idx"
          class="relative bg-white rounded-3xl overflow-hidden border border-gray-200/80 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
        >
          <!-- In-place Card Actions (+ / -) -->
          <AdminArrayItemActions path="machines" :index="idx" />

          <div>
            <!-- Image / Media Container (with lightweight slider when multiple photos exist) -->
            <div class="relative h-56 sm:h-64 bg-gray-100 overflow-hidden select-none">
              <img
                v-if="getActiveMachineImage(m, idx)"
                :src="getActiveMachineImage(m, idx)"
                :alt="m.title"
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                loading="lazy"
                decoding="async"
              />
              <div
                v-else
                class="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-emerald-950/5 via-gray-100 to-emerald-900/10 text-gray-400 px-6 text-center"
              >
                <Icon name="mdi:factory" class="w-10 h-10 text-najmgreen/35" />
                <span class="text-xs font-bold text-gray-500 font-d4">
                  {{ tr('تصویر واقعی دستگاه به‌زودی بارگذاری می‌شود', 'Verified equipment photo coming soon', 'سيتم رفع الصورة الحقيقية للمعدة قريباً') }}
                </span>
              </div>
              <span class="absolute top-4 right-4 px-3 py-1 rounded-full text-[10px] font-bold bg-black/70 text-white backdrop-blur-xs">
                {{ m.tag || tr('صنعتی', 'Industrial', 'صناعي') }}
              </span>

              <!-- Slider Controls -->
              <template v-if="getMachineImages(m).length > 1">
                <button
                  type="button"
                  :aria-label="tr('تصویر قبلی', 'Previous photo', 'الصورة السابقة')"
                  @click.stop.prevent="stepMachineSlide(m, idx, -1)"
                  class="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-xs transition cursor-pointer active:scale-95"
                >
                  <Icon name="mdi:chevron-left" class="w-5 h-5" />
                </button>
                <button
                  type="button"
                  :aria-label="tr('تصویر بعدی', 'Next photo', 'الصورة التالية')"
                  @click.stop.prevent="stepMachineSlide(m, idx, 1)"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-xs transition cursor-pointer active:scale-95"
                >
                  <Icon name="mdi:chevron-right" class="w-5 h-5" />
                </button>
                <div class="absolute bottom-3 inset-x-0 flex items-center justify-center gap-1.5">
                  <button
                    v-for="(_, sIdx) in getMachineImages(m)"
                    :key="sIdx"
                    type="button"
                    :aria-label="`${sIdx + 1}`"
                    @click.stop.prevent="setMachineSlide(m, idx, sIdx)"
                    class="h-1.5 rounded-full transition-all cursor-pointer"
                    :class="getMachineSlideIndex(m, idx) === sIdx ? 'w-5 bg-white shadow-xs' : 'w-1.5 bg-white/55 hover:bg-white/85'"
                  />
                </div>
              </template>
            </div>

            <!-- Content Details -->
            <div class="p-6 space-y-3.5 text-start">
              <h3 class="text-base sm:text-lg font-bold text-gray-900 group-hover:text-najmgreen transition-colors text-d4" v-editable="`machines.${idx}.title`">
                {{ m.title }}
              </h3>
              
              <div class="space-y-1.5 text-xs text-gray-600">
                <div class="flex items-center gap-1.5 text-emerald-800 font-semibold">
                  <Icon name="mdi:tune-variant" class="w-4 h-4 text-najmgreen shrink-0" />
                  <span v-editable="`machines.${idx}.spec`">{{ m.spec }}</span>
                </div>
                <div class="flex items-center gap-1.5 text-gray-500">
                  <Icon name="mdi:speedometer" class="w-4 h-4 text-gray-400 shrink-0" />
                  <span v-editable="`machines.${idx}.speed`">{{ m.speed }}</span>
                </div>
              </div>

              <p class="text-xs text-gray-600 leading-relaxed pt-1" v-editable="`machines.${idx}.description`">
                {{ m.description }}
              </p>
            </div>
          </div>

          <!-- Bottom Action -->
          <div class="p-5 sm:p-6 pt-0">
            <button
              type="button"
              @click="openCapacityModal(m)"
              class="w-full py-3 rounded-2xl bg-najmback hover:bg-emerald-50 hover:text-najmgreen text-gray-700 text-xs font-bold transition flex items-center justify-center gap-2 border border-gray-200 cursor-pointer active:scale-[0.98]"
            >
              <Icon name="mdi:calendar-clock" class="w-4 h-4 shrink-0" />
              <span>{{ tr('استعلام ظرفیت این خط', 'Inquire Line Capacity', 'استعلام سعة هذا الخط') }}</span>
            </button>
          </div>
        </article>

        <!-- Placeholder Add Card -->
        <AdminAddCardPlaceholder path="machines" :label="isRTL ? 'افزودن دستگاه / خط تولید جدید' : 'Add New Machine / Line'" />
      </div>

      <!-- Factory Consultation & Tour CTA -->
      <div class="bg-najmgreen text-white rounded-3xl sm:rounded-[36px] p-6 sm:p-10 md:p-12 shadow-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-6 sm:gap-8 text-start">
        <div class="space-y-3 max-w-2xl">
          <span class="inline-block px-3.5 py-1 rounded-full text-xs font-bold bg-white/15 text-emerald-100 border border-white/20">
            {{ tr('بازدید حضوری و جلسه فنی', 'Factory Tour & Technical Review', 'زيارة ميدانية ومراجعة فنية') }}
          </span>
          <h2 class="text-xl sm:text-3xl font-extrabold text-d4 leading-[1.45] sm:leading-snug">
            {{ ui.consultationCta?.title || tr('نیاز به بررسی فنی پروژه یا بازدید از کارخانه دارید؟', 'Need a Technical Project Review or Factory Tour?', 'هل تحتاج إلى استشارة فنية أو زيارة للمصنع؟') }}
          </h2>
          <p class="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
            {{ ui.consultationCta?.subtitle || tr('کارشناسان فنی و مهندسی بسته‌بندی نجم آماده پاسخگویی و هماهنگی جلسه حضوری هستند.', 'Najm packaging engineers are ready to review your project and schedule an on-site visit.', 'فريق نجم الفني مستعد للرد وتنسيق اجتماع حضوري لمشروعك.') }}
          </p>
        </div>

        <div class="shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 w-full md:w-auto">
          <button
            type="button"
            @click="openModal()"
            class="w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 rounded-2xl bg-white text-najmgreen font-bold text-xs sm:text-sm shadow-md hover:bg-emerald-50 transition cursor-pointer text-d4 whitespace-nowrap text-center"
          >
            {{ ui.consultationCta?.button || tr('درخواست مشاوره و استعلام فنی', 'Request Technical Consultation', 'طلب استشارة فنية') }}
          </button>
          <a
            href="tel:02166797911"
            dir="ltr"
            class="w-full sm:w-auto px-6 py-3.5 sm:py-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm transition text-center font-mono border border-white/20 whitespace-nowrap"
          >
            {{ tr('۰۲۱ - ۶۶ ۷۹ ۷۹ ۱۱', '+98 21 6679 7911', '٠٢١ - ٦٦ ٧٩ ٧٩ ١١') }}
          </a>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { usePageUI } from '~/composables/ui/usePageUI'
import { useAdminEditable } from '~/composables/useAdminEditable'
import { useLocale } from '~/composables/useLocale'
import { useConsultation } from '~/composables/useConsultation'

definePageMeta({
  name: 'امکانات و تجهیزات کارخانه - چاپ نجم',
  layout: 'default',
})

const { ui, allUi } = usePageUI('facilities')
useAdminEditable('facilities', allUi)
const { language, tr } = useLocale()
const isRTL = computed(() => language.value === 'FA' || language.value === 'AR')
const { openModal, openCapacityModal } = useConsultation()

useAppSeo({
  title: {
    fa: 'خطوط تولید و ماشین‌آلات چاپ | مجتمع چاپ و بسته‌بندی نجم',
    en: 'Printing Machinery & Facilities | Najm Printing & Packaging',
    ar: 'الماكينات والتجهيزات | مجمع نجم للطباعة والتغليف'
  },
  description: {
    fa: 'معرفی خطوط پیشرفته چاپ افست چندرنگ هایدلبرگ، لیتوگرافی مدرن CTP و ماشین‌آلات تکمیلی پس از چاپ و جعبه‌سازی مجتمع چاپ و بسته‌بندی نجم.',
    en: 'Overview of modern multi-color Heidelberg offset presses, pre-press CTP, and automated finishing lines at Najm Printing & Packaging Complex.',
    ar: 'استعراض خطوط طباعة الأوفست هايدلبرغ متعددة الألوان، الليثوغرافيا الحديثة CTP، وماكينات التشطيب وتصنيع العلب في مجمع نجم للطباعة والتغليف.'
  },
  slug: '/facilities',
  breadcrumbs: [
    { name: 'خانه', url: 'https://chapenajm.com' },
    { name: 'خطوط تولید و ماشین‌آلات', url: 'https://chapenajm.com/facilities' }
  ]
})

const activeCategory = ref('all')

const statsList = computed<Array<{ value: string; label: string }>>(() => Array.isArray(ui.value?.stats) ? ui.value.stats : [])

const categoriesList = computed(() => ui.value?.categories || [
  { key: 'all', label: tr('همه دستگاه‌ها', 'All Machinery', 'جميع الماكينات') },
  { key: 'printing', label: tr('چاپ افست', 'Offset Printing', 'طباعة أوفست') },
  { key: 'prepress', label: tr('لیتوگرافی (CtP)', 'Prepress (CtP)', 'ليثوغرافيا (CtP)') },
  { key: 'finishing', label: tr('تکمیلی، برش و صحافی', 'Finishing, Cutting & Binding', 'التشطيب والقص والتجليد') }
])

const machinesList = computed(() => ui.value?.machines || [
  {
    id: 'heidelberg-speedmaster-5c-1',
    category: 'printing',
    title: 'ماشین چاپ افست دو ورقی هایدلبرگ اسپیدمستر، پنج رنگ',
    spec: 'دو ورقی، ۵ رنگ (رنگ پنجم برای رنگ اختصاصی برند)',
    speed: 'مناسب چاپ جعبه، کاتالوگ، بروشور و لیبل',
    description: 'مناسب جعبه‌های کوچک و متوسط، کاتالوگ، بروشور و لیبل. رنگ پنجم برای رنگ اختصاصی برند به کار می‌آید.',
    image: '/images/sections/facilities/do-varaghi-1.webp',
    tag: 'چاپ افست دو ورقی'
  },
  {
    id: 'heidelberg-speedmaster-74-5c',
    category: 'printing',
    title: 'ماشین چاپ افست دو ورقی هایدلبرگ اسپیدمستر ۷۴، پنج رنگ',
    spec: 'حداکثر ابعاد ورق: ۵۲ در ۷۴ سانتی‌متر',
    speed: '۵ رنگ، مناسب تیراژهای کوچک تا متوسط',
    description: 'ابعاد ورق حداکثر ۵۲ در ۷۴ سانتی‌متر. مناسب جعبه‌های کوچک و متوسط، کاتالوگ، بروشور و لیبل.',
    image: '/images/sections/facilities/do-varaghi-2.webp',
    tag: 'هایدلبرگ اسپیدمستر ۷۴'
  },
  {
    id: 'roland-700-4c',
    category: 'printing',
    title: 'ماشین چاپ افست چهار و نیم ورقی رولند ۷۰۰، چهار رنگ',
    spec: 'ساخت آلمان، سال ۲۰۰۶ | حداکثر ابعاد ورق: ۷۴ در ۱۰۴ سانتی‌متر',
    speed: '۴ رنگ، مناسب تیراژهای بالا',
    description: 'ساخت آلمان، سال ۲۰۰۶. ابعاد ورق حداکثر ۷۴ در ۱۰۴ سانتی‌متر. مناسب جعبه، کاتالوگ و تیراژهای بالا.',
    image: '/images/sections/facilities/roland-700.webp',
    tag: 'رولند ۷۰۰ آلمان'
  },
  {
    id: 'autobond-thermal-laminator',
    category: 'finishing',
    title: 'دستگاه سلفون حرارتی اتوماتیک اتوباند',
    spec: 'ساخت انگلستان، سال ۲۰۰۷ | ابعاد تا ۱۰۵ در ۷۶ سانتی‌متر',
    speed: 'سلفون حرارتی روی کاغذ و مقوا',
    description: 'ساخت انگلستان، سال ۲۰۰۷. روی کاغذ و مقوا تا ابعاد حدود ۱۰۵ در ۷۶ سانتی‌متر سلفون می‌کشد.',
    image: '/images/sections/facilities/selofon.webp',
    tag: 'سلفون حرارتی اتوباند'
  },
  {
    id: 'heidelberg-trendsetter-3244',
    category: 'prepress',
    title: 'دستگاه لیتوگرافی (کامپیوتر به زینک) هایدلبرگ ترندستر ۳۲۴۴',
    spec: 'پرتودهی لیزر حرارتی مستقیم بدون فیلم',
    speed: 'آماده‌سازی و ظهور مستقیم زینک چاپ',
    description: 'طرح تأییدشده را بدون فیلم و با لیزر حرارتی مستقیم روی زینک می‌زند و زینک همان‌جا ظاهر و آماده چاپ می‌شود.',
    image: '/images/sections/facilities/litografi.webp',
    tag: 'لیتوگرافی CtP'
  },
  {
    id: 'polar-mohr-115-emc',
    category: 'finishing',
    title: 'دستگاه برش صنعتی پلار ۱۱۵',
    spec: 'ساخت آلمان | عرض برش ۱۱۵ سانتی‌متر | سیستم کنترل دیجیتال برنامه‌پذیر',
    speed: 'نگهدارنده هیدرولیکی کاغذ | میز برش مجهز به سیستم هوا',
    description: 'دستگاه برش صنعتی پلار ۱۱۵، ساخت شرکت POLAR MOHR آلمان، از تجهیزات بخش تکمیلی چاپ نجم است که برای برش دقیق کاغذ، مقوا و محصولات چاپی در مراحل پیش و پس از چاپ مورد استفاده قرار می‌گیرد. سیستم کنترل دیجیتال برنامه‌پذیر، امکان اجرای برش‌های متوالی و تکرارشونده را فراهم می‌کند. این دستگاه در تولید انواع محصولات چاپی و بسته‌بندی کاربرد دارد.',
    image: '/images/sections/facilities/polar-115.avif',
    images: [
      '/images/sections/facilities/polar-115.avif',
      '/images/sections/facilities/polar-115-front.avif',
      '/images/sections/facilities/polar-115-angle.avif',
      '/images/sections/facilities/polar-115-panel.avif'
    ],
    tag: 'POLAR MOHR 115 EMC'
  },
  {
    id: 'muller-martini-saddle-stitcher',
    category: 'finishing',
    title: 'خط اتوماتیک صحافی و مفتول‌دوزی مولر مارتینی',
    spec: 'جمع‌آوری مکانیزه فرم‌های چاپی | صحافی مفتول‌دوزی از عطف | برش سه‌طرفه',
    speed: 'مناسب تولید کاتالوگ، مجله، کتابچه و بروشور چندصفحه‌ای',
    description: 'خط صحافی مولر مارتینی، ساخت سوئیس، از تجهیزات بخش تکمیلی چاپ نجم است که برای جمع‌آوری فرم‌های چاپی، صحافی مفتول‌دوزی از عطف و برش سه‌طرفه محصولات چاپی مورد استفاده قرار می‌گیرد. این دستگاه با برخورداری از ایستگاه‌های تغذیه فرم، سیستم انتقال زنجیری، واحد مفتول‌دوزی و واحد برش سه‌طرفه، امکان تولید و صحافی انواع کاتالوگ، مجله، کتابچه، بروشور چندصفحه‌ای و دفترچه راهنما را در داخل مجموعه چاپ نجم فراهم می‌کند.',
    image: '/images/sections/facilities/muller-martini-line.avif',
    images: [
      '/images/sections/facilities/muller-martini-line.avif',
      '/images/sections/facilities/muller-martini-emblem.avif'
    ],
    tag: 'ساخت سوئیس'
  }
])

const filteredMachines = computed(() => {
  if (activeCategory.value === 'all') return machinesList.value
  return machinesList.value.filter(m => m.category === activeCategory.value)
})

function selectCategory(key: string) {
  activeCategory.value = key
}

const activeSlides = reactive<Record<string, number>>({})

function machineKey(m: any, idx: number) {
  return String(m?.id || idx)
}

function getMachineImages(m: any): string[] {
  if (Array.isArray(m?.images) && m.images.length > 0) return m.images
  return m?.image ? [m.image] : []
}

function getMachineSlideIndex(m: any, idx: number): number {
  const imgs = getMachineImages(m)
  if (imgs.length <= 1) return 0
  return (activeSlides[machineKey(m, idx)] || 0) % imgs.length
}

function getActiveMachineImage(m: any, idx: number): string {
  const imgs = getMachineImages(m)
  if (imgs.length === 0) return ''
  return imgs[getMachineSlideIndex(m, idx)]
}

function setMachineSlide(m: any, idx: number, target: number) {
  const imgs = getMachineImages(m)
  if (imgs.length <= 1) return
  activeSlides[machineKey(m, idx)] = ((target % imgs.length) + imgs.length) % imgs.length
}

function stepMachineSlide(m: any, idx: number, delta: number) {
  setMachineSlide(m, idx, getMachineSlideIndex(m, idx) + delta)
}
</script>
