<!-- components/products/PortfolioShowcase2026.vue -->
<template>
  <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 space-y-6" :dir="isRTL ? 'rtl' : 'ltr'">
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div class="space-y-1.5" :class="isRTL ? 'text-right' : 'text-left'">
        <span class="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-najmgreen border border-najmgreen/20 font-d4">
          {{ tr('گالری نمونه‌کارهای منتخب (پیش‌نمایش)', 'Selected Packaging Portfolio (Preview)', 'معرض نماذج التغليف المختارة') }}
        </span>
        <h2 class="text-xl sm:text-2xl font-extrabold text-gray-900 font-d4">
          {{ tr('نمونه‌های تصویری طراحی و ساخت بسته‌بندی', 'Packaging Design & Production Visual Samples', 'نماذج مرئية لتصميم وتصنيع التغليف') }}
        </h2>
      </div>

      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer font-d4"
          :class="activeTab === tab.key ? 'bg-najmgreen text-white shadow-xs' : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'"
          @click="activeTab = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      <figure
        v-for="item in filteredItems"
        :key="item.id"
        class="bg-white rounded-2xl overflow-hidden border border-gray-200/80 shadow-xs hover:shadow-md transition flex flex-col justify-between group cursor-pointer"
        @click="activeLightbox = item"
      >
        <div class="relative bg-gray-50/70 p-3 aspect-[4/3] flex items-center justify-center overflow-hidden">
          <img
            :src="item.src.replace(/\.avif$/, '-thumb.avif')"
            :alt="itemTitle(item)"
            class="max-w-full max-h-full w-auto h-auto object-contain group-hover:scale-[1.03] transition-transform duration-300"
            loading="lazy"
            decoding="async"
          />
          <span class="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-najmgreen border border-emerald-200/70 shadow-2xs">
            {{ itemTag(item) }}
          </span>
        </div>
        <figcaption class="px-3.5 py-2.5 text-xs font-bold text-gray-800 border-t border-gray-100 leading-snug font-d4">
          {{ itemTitle(item) }}
        </figcaption>
      </figure>
    </div>

    <!-- Clean Lightbox Modal -->
    <div
      v-if="activeLightbox"
      class="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
      @click.self="activeLightbox = null"
    >
      <div class="relative max-w-4xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl">
        <button
          type="button"
          class="absolute top-3 left-3 z-10 w-9 h-9 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center cursor-pointer"
          @click="activeLightbox = null"
        >
          <Icon name="mdi:close" class="w-5 h-5" />
        </button>
        <div class="bg-gray-50 p-4 sm:p-6 flex items-center justify-center max-h-[75vh]">
          <img
            :src="activeLightbox.src"
            :alt="itemTitle(activeLightbox)"
            class="max-w-full max-h-[68vh] w-auto h-auto object-contain"
          />
        </div>
        <div class="px-5 py-3.5 bg-white border-t border-gray-100 flex items-center justify-between gap-3">
          <span class="text-xs sm:text-sm font-extrabold text-gray-900 font-d4">{{ itemTitle(activeLightbox) }}</span>
          <span class="text-[11px] font-bold text-najmgreen bg-emerald-50 px-2.5 py-1 rounded-lg shrink-0">{{ itemTag(activeLightbox) }}</span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useLocale } from '~/composables/useLocale'
import { PORTFOLIO_SAMPLES_2026, type PortfolioSampleItem } from '~/utils/portfolioShowcase2026'

const { language, isRTL, tr } = useLocale()
const activeTab = ref<'all' | PortfolioSampleItem['category']>('all')
const activeLightbox = ref<PortfolioSampleItem | null>(null)

const tabs = computed(() => [
  { key: 'all' as const, label: tr('همه نمونه‌ها', 'All Samples', 'الكل') },
  { key: 'hardbox' as const, label: tr('هاردباکس و کیبوردی', 'Hardbox & Gift', 'هاردبوكس') },
  { key: 'cosmetics' as const, label: tr('عطر و آرایشی', 'Perfume & Cosmetics', 'عطور وتجميل') },
  { key: 'food' as const, label: tr('غذایی و میوه', 'Food & Fruit', 'غذائي وفواكه') },
  { key: 'industrial' as const, label: tr('خودرو و صنعتی', 'Auto & Industrial', 'سيارات وصناعي') },
  { key: 'coffee' as const, label: tr('کافه و قهوه', 'Cafe & Coffee', 'مقاهي وقهوة') }
])

const filteredItems = computed(() =>
  activeTab.value === 'all'
    ? PORTFOLIO_SAMPLES_2026
    : PORTFOLIO_SAMPLES_2026.filter((i) => i.category === activeTab.value)
)

const itemTitle = (i: PortfolioSampleItem) =>
  language.value === 'EN' ? i.titleEn : language.value === 'AR' ? i.titleAr : i.titleFa

const itemTag = (i: PortfolioSampleItem) =>
  language.value === 'EN' ? i.tagEn : language.value === 'AR' ? i.tagAr : i.tagFa
</script>
