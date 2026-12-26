<!-- pages/facilities/index.vue -->
<template>
  <div class="facilities-page min-h-screen bg-[#FBFBFA] pt-24 pb-20 px-4 sm:px-6 lg:px-8" :dir="isRTL ? 'rtl' : 'ltr'">
    <div class="max-w-7xl mx-auto space-y-16">
      
      <!-- Hero Header Section -->
      <div class="text-center max-w-4xl mx-auto space-y-5">
        <span
          class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-najmgreen/10 text-najmgreen border border-najmgreen/20"
          v-editable="'badge'"
        >
          <Icon name="mdi:cog-outline" class="w-4 h-4 animate-spin" />
          {{ ui.badge || 'زیرساخت صنعتی و خطوط تولید چاپ نجم' }}
        </span>
        <h1
          class="text-3xl sm:text-5xl font-black text-gray-900 text-d4 tracking-tight leading-tight"
          v-editable="'title'"
        >
          {{ ui.title || 'امکانات، تجهیزات و ماشین‌آلات مدرن چاپ و بسته‌بندی' }}
        </h1>
        <p
          class="text-sm sm:text-base text-gray-600 leading-relaxed max-w-3xl mx-auto"
          v-editable="'description'"
        >
          {{ ui.description || 'فهرست واقعی ماشین‌آلات فعال چاپ افست، لیتوگرافی کامپیوتر به زینک (CtP) و سلفون حرارتی در کارخانه چاپ و بسته‌بندی نجم.' }}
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

      <!-- Category Filter Tabs (Full-width responsive with smooth auto-centering on click) -->
      <div class="w-full max-w-full overflow-x-auto py-2 px-1 sm:px-0 scroll-smooth no-scrollbar">
        <div class="flex items-center justify-start sm:justify-center gap-2 min-w-max mx-auto px-2">
          <button
            v-for="cat in categoriesList"
            :key="cat.key"
            :id="`fac-cat-${cat.key}`"
            @click="selectCategory(cat.key, $event)"
            class="px-5 py-2.5 rounded-2xl text-xs font-bold transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 select-none active:scale-95"
            :class="[
              activeCategory === cat.key
                ? 'bg-najmgreen text-white shadow-xs scale-[1.02]'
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
            <!-- Image / Media Container -->
            <div class="relative h-56 sm:h-64 bg-gray-100 overflow-hidden">
              <img
                :src="m.image"
                :alt="m.title"
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <span class="absolute top-4 right-4 px-3 py-1 rounded-full text-[10px] font-bold bg-black/70 text-white backdrop-blur-xs">
                {{ m.tag || 'صنعتی' }}
              </span>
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
          <div class="p-6 pt-0">
            <button
              @click="openModal()"
              class="w-full py-3 rounded-2xl bg-najmback hover:bg-emerald-50 hover:text-najmgreen text-gray-700 text-xs font-bold transition flex items-center justify-center gap-2 border border-gray-200 cursor-pointer"
            >
              <Icon name="mdi:calculator" class="w-4 h-4" />
              <span>{{ isRTL ? 'استعلام ظرفیت این خط' : 'Inquire Line Capacity' }}</span>
            </button>
          </div>
        </article>

        <!-- Placeholder Add Card -->
        <AdminAddCardPlaceholder path="machines" :label="isRTL ? 'افزودن دستگاه / خط تولید جدید' : 'Add New Machine / Line'" />
      </div>

      <!-- Factory Consultation & Tour CTA -->
      <div class="bg-najmgreen text-white rounded-3xl sm:rounded-[36px] p-8 sm:p-12 shadow-xl flex flex-col md:flex-row items-center justify-between gap-8 text-start">
        <div class="space-y-3 max-w-2xl">
          <span class="inline-block px-3.5 py-1 rounded-full text-xs font-bold bg-white/15 text-emerald-100 border border-white/20">
            بازدید حضوری و جلسه فنی
          </span>
          <h2 class="text-2xl sm:text-3xl font-extrabold text-d4 leading-tight">
            {{ ui.consultationCta?.title || 'نیاز به بررسی فنی پروژه یا بازدید از کارخانه دارید؟' }}
          </h2>
          <p class="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
            {{ ui.consultationCta?.subtitle || 'کارشناسان فنی و مهندسی بسته‌بندی نجم آماده پاسخگویی و هماهنگی جلسه حضوری هستند.' }}
          </p>
        </div>

        <div class="shrink-0 flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
          <button
            @click="openModal()"
            class="w-full sm:w-auto px-8 py-4 rounded-2xl bg-white text-najmgreen font-bold text-xs sm:text-sm shadow-md hover:bg-emerald-50 transition cursor-pointer text-d4"
          >
            {{ ui.consultationCta?.button || 'درخواست مشاوره و استعلام فنی' }}
          </button>
          <a
            href="tel:02166797911"
            class="w-full sm:w-auto px-6 py-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm transition text-center font-mono border border-white/20"
          >
            ۰۲۱ - ۶۶ ۷۹ ۷۹ ۱۱
          </a>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { usePageUI } from '~/composables/ui/usePageUI'
import { useLocale } from '~/composables/useLocale'
import { useConsultation } from '~/composables/useConsultation'

definePageMeta({
  name: 'امکانات و تجهیزات کارخانه - چاپ نجم',
  layout: 'default',
})

const { ui } = usePageUI('facilities')
const { language } = useLocale()
const isRTL = computed(() => language.value === 'FA' || language.value === 'AR')
const { openModal } = useConsultation()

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
  { key: 'all', label: 'همه دستگاه‌ها' },
  { key: 'printing', label: 'چاپ افست' },
  { key: 'prepress', label: 'لیتوگرافی (CtP)' },
  { key: 'finishing', label: 'سلفون حرارتی' }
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
  }
])

const filteredMachines = computed(() => {
  if (activeCategory.value === 'all') return machinesList.value
  return machinesList.value.filter(m => m.category === activeCategory.value)
})

function selectCategory(key: string, event?: Event) {
  activeCategory.value = key
  const btn = event?.currentTarget as HTMLElement | null
  btn?.scrollIntoView({
    behavior: 'smooth',
    inline: 'center',
    block: 'nearest'
  })
}
</script>
