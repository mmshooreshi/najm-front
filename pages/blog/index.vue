<!-- pages/blog/index.vue -->
<template>
  <div :dir="isRTL ? 'rtl' : 'ltr'" class="min-h-[100svh] bg-najmback pb-20 sm:pb-28 text-gray-800">
    <!-- Header -->
    <header class="pt-6 sm:pt-12 pb-8 sm:pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center space-y-3 sm:space-y-4">
      <span class="inline-block px-3.5 py-1 sm:px-4 sm:py-1.5 rounded-full text-xs font-bold bg-najmgreen/10 text-najmgreen border border-najmgreen/20 text-d4">
        {{ ui?.badge || tr('دانشنامه و مقالات تخصصی چاپ و بسته‌بندی', 'Printing & Packaging Knowledge Hub', 'موسوعة ومقالات الطباعة والتغليف التخصصية') }}
      </span>
      <h1 class="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 leading-[1.45] sm:leading-snug text-d4">
        {{ ui?.title || tr('وبلاگ تخصصی مجتمع چاپ نجم', 'Najm Printing & Packaging Technical Blog', 'المدونة التخصصية لمجمع نجم للطباعة') }}
      </h1>
      <p class="text-xs sm:text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">
        {{ ui?.subtitle || tr('جدیدترین مقالات، راهنماهای انتخاب متریال مقوا، تکنیک‌های پیشرفته پس از چاپ، مقایسه‌های فنی و استانداردهای طراحی بسته‌بندی صادراتی.', 'Guides on paperboard selection, post-press finishing, technical comparisons, and export packaging engineering standards.', 'أحدث المقالات وأدلة اختيار الكرتون وتقنيات التشطيب بعد الطباعة ومعايير تصميم التغليف التصديري.') }}
      </p>

      <!-- Category Filter Pills (Swipeable on mobile) -->
      <div class="flex items-center justify-center gap-1.5 sm:gap-2 pt-3 sm:pt-4 flex-wrap">
        <button
          v-for="cat in categories"
          :key="cat.id"
          @click="selectedCategory = cat.id"
          class="px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer text-d4"
          :class="[
            selectedCategory === cat.id
              ? 'bg-najmgreen text-white shadow-xs'
              : 'bg-white text-gray-700 hover:bg-gray-100 border border-najmborder/60'
          ]"
        >
          {{ cat.label }}
        </button>
      </div>
    </header>

    <!-- Articles Grid (Mobile-First Responsive Layout) -->
    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
        <article
          v-for="(post, pIdx) in filteredPosts"
          :key="post.id || pIdx"
          class="relative bg-white rounded-3xl overflow-hidden shadow-xs border border-najmborder/40 hover:shadow-md hover:border-najmgreen transition-all duration-300 flex flex-col justify-between group"
        >
          <!-- Article Action [+] / [-] -->
          <AdminArrayItemActions path="posts" :index="pIdx" />

          <div class="space-y-4">
            <!-- Article Image -->
            <NuxtLink :to="localePath(`/blog/${post.slug}`)" class="block aspect-[16/10] overflow-hidden bg-gray-100 relative">
              <img
                :src="post.image"
                :alt="post.title"
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
              <span class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-najmgreen text-white text-[10px] font-bold text-d4 shadow-xs" v-editable="`posts.${pIdx}.categoryLabel`">
                {{ post.categoryLabel }}
              </span>
            </NuxtLink>

            <!-- Content Details -->
            <div class="p-5 sm:p-6 pt-0 space-y-2.5 sm:space-y-3" :class="isRTL ? 'text-right' : 'text-left'">
              <div class="flex items-center gap-2 text-[11px] text-gray-400">
                <span v-editable="`posts.${pIdx}.date`">{{ post.date }}</span>
                <span>•</span>
                <span>{{ tr('زمان مطالعه:', 'Read Time:', 'وقت القراءة:') }} <span v-editable="`posts.${pIdx}.readTime`">{{ post.readTime }}</span></span>
              </div>

              <h2 class="text-sm sm:text-base lg:text-lg font-bold text-gray-900 text-d4 group-hover:text-najmgreen transition-colors leading-snug break-words" v-editable="`posts.${pIdx}.title`">
                <NuxtLink :to="localePath(`/blog/${post.slug}`)">
                  {{ post.title }}
                </NuxtLink>
              </h2>

              <p class="text-xs text-gray-500 line-clamp-3 leading-relaxed break-words" v-editable="`posts.${pIdx}.excerpt`">
                {{ post.excerpt }}
              </p>
            </div>
          </div>

          <!-- Card Footer -->
          <div class="px-5 sm:px-6 pb-5 sm:pb-6 pt-2 flex items-center justify-between border-t border-gray-100 text-xs font-bold text-najmgreen text-d4">
            <NuxtLink :to="localePath(`/blog/${post.slug}`)" class="hover:underline flex items-center gap-1">
              <span>{{ tr('مطالعه کامل مقاله', 'Read Full Article', 'قراءة المقال كاملاً') }}</span>
              <Icon :name="isRTL ? 'mdi:arrow-left' : 'mdi:arrow-right'" class="w-4 h-4" />
            </NuxtLink>
            <span class="text-gray-400 font-normal text-[11px]">{{ tr('نویسنده:', 'Author:', 'الكاتب:') }} <span v-editable="`posts.${pIdx}.author`">{{ post.author }}</span></span>
          </div>
        </article>

        <AdminAddCardPlaceholder path="posts" :label="isRTL ? 'افزودن مقاله وبلاگ جدید' : 'Add New Blog Post'" />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { usePageUI } from '~/composables/ui/usePageUI'
import { useAdminEditable } from '~/composables/useAdminEditable'
import { useDynamicPosts } from '~/composables/useDynamicData'
import { useLocale } from '~/composables/useLocale'
import { useAppSeo } from '~/composables/useAppSeo'

const { language, isRTL, localePath, tr } = useLocale()

definePageMeta({
  name: 'وبلاگ و مقالات آموزشی - چاپ نجم',
  layout: 'default'
})

const { ui, allUi } = usePageUI('blog')
useAdminEditable('blog', allUi)

useAppSeo({
  title: computed(() => tr('وبلاگ تخصصی و دانشنامه چاپ و بسته‌بندی نجم', 'Najm Printing & Packaging Technical Blog', 'المدونة التخصصية لمجمع نجم للطباعة والتغليف')),
  description: computed(() => tr('جدیدترین مقالات، راهنماهای انتخاب متریال مقوا، تکنیک‌های پیشرفته پس از چاپ، مقایسه‌های فنی و استانداردهای طراحی بسته‌بندی صادراتی.', 'Technical guides on paperboard selection, offset printing, post-press finishing, and structural packaging engineering.', 'مقالات وأدلة فنية حول اختيار الكرتون والطباعة الأوفست والتشطيب بعد الطباعة وهندسة التغليف.')),
  type: 'website',
  slug: 'blog'
})

const selectedCategory = ref('all')
const { posts: remotePosts } = useDynamicPosts(selectedCategory)

const categories = computed(() => ui.value?.categories || [
  { id: 'all', label: tr('همه مقالات', 'All Articles', 'جميع المقالات') },
  { id: 'materials', label: tr('متریال و انواع مقوا', 'Paperboard & Materials', 'الخامات وأنواع الكرتون') },
  { id: 'packaging', label: tr('طراحی ساختار بسته‌بندی', 'Structural Packaging', 'التصميم الهيكلي للتغليف') },
  { id: 'finishing', label: tr('تکنیک‌های چاپ و پس از چاپ', 'Print & Post-Press', 'تقنيات الطباعة والتشطيب') },
  { id: 'export', label: tr('استانداردهای صادراتی', 'Export Standards', 'معايير التصدير') }
])

const fallbackPosts = [
  {
    id: 1,
    slug: 'inboard-vs-greyboard-packaging',
    title: 'مقایسه جامع مقوای ایندربرد و پشت طوسی در بسته‌بندی دارویی و بهداشتی',
    excerpt: 'کدام مقوا برای بسته‌بندی محصولات شما مناسب‌تر است؟ بررسی تفاوت‌های بهداشتی، گرماژ، سفتی و رفتار مقوا در برابر رطوبت و تیغ دایکات.',
    category: 'materials',
    categoryLabel: 'متریال و مقوا',
    image: '/videos/09.webp',
    date: '۲۵ اردیبهشت ۱۴۰۴',
    readTime: '۶ دقیقه',
    author: 'مهندسی متریال نجم'
  },
  {
    id: 2,
    slug: 'luxury-hardbox-finishing-guide',
    title: 'راهنمای انتخاب سلفون مخملی، یووی موضعی و طلاکوب در ساخت هاردباکس',
    excerpt: 'چگونه با ترکیب جلوه‌های ویژه پس از چاپ، ارزش ادراک‌شده برند را ارتقا دهیم؟ نکات کلیدی برای جلوگیری از خطای هم‌پوشانی طلا و سلفون.',
    category: 'finishing',
    categoryLabel: 'تکنیک‌های چاپ',
    image: '/videos/01.webp',
    date: '۱۸ اردیبهشت ۱۴۰۴',
    readTime: '۸ دقیقه',
    author: 'تیم تحقیق و توسعه'
  },
  {
    id: 3,
    slug: 'offset-vs-digital-printing-guide',
    title: 'تفاوت چاپ افست ورقی و چاپ دیجیتال در تیراژهای صنعتی و تجاری',
    excerpt: 'تحلیل دقیق نقطه سربی (Break-even Point) اقتصادی در انتخاب میان افست و دیجیتال بر اساس تیراژ، سرعت، ثبات رنگ و سایز فرم.',
    category: 'finishing',
    categoryLabel: 'تکنیک‌های چاپ',
    image: '/images/sections/printing/Free_Stationery_Mockup_psd-960x640.jpg',
    date: '۱۰ اردیبهشت ۱۴۰۴',
    readTime: '۵ دقیقه',
    author: 'سرپرست خطوط افست'
  }
]

const FA_ONLY_BLOG_SLUGS = new Set([
  'cardboard-box-production-price',
  'why-build-box-mockup-before-printing'
])

const localizedPostMeta: Record<string, { en: any; ar: any }> = {
  'inboard-vs-greyboard-packaging': {
    en: {
      title: 'FBB (Inderboard) vs. Greyboard in Pharmaceutical & Cosmetic Packaging',
      excerpt: 'Which paperboard fits your product best? A practical comparison of hygiene, stiffness, grammage, moisture behavior, and die-cutting accuracy.',
      categoryLabel: 'Paperboard & Materials',
      date: 'May 2025',
      readTime: '6 min',
      author: 'Najm Materials Team'
    },
    ar: {
      title: 'مقارنة شاملة بين كرتون الإندربورد وذو الظهر الرمادي في التغليف الدوائي والتجميلي',
      excerpt: 'أي نوع كرتون يناسب منتجك؟ مقارنة عملية في السلامة الصحية، الجراماج، الصلابة، وسلوك الكرتون أمام الرطوبة والتكسير.',
      categoryLabel: 'الخامات والكرتون',
      date: 'مايو ٢٠٢٥',
      readTime: '٦ دقائق',
      author: 'فريق خامات نجم'
    }
  },
  'luxury-hardbox-finishing-guide': {
    en: {
      title: 'Guide to Soft-Touch Lamination, Spot UV & Hot Foil on Rigid Boxes',
      excerpt: 'How to combine post-press finishes effectively on luxury hardboxes while avoiding foil-to-lamination registration issues.',
      categoryLabel: 'Print & Finishing',
      date: 'May 2025',
      readTime: '8 min',
      author: 'Najm R&D Team'
    },
    ar: {
      title: 'دليل اختيار السلوفان المخملي واليوفي الموضعي والبصمة الحرارية للهاردبوكس',
      excerpt: 'كيف نجمع بين لمسات ما بعد الطباعة لرفع قيمة العلامة التجارية مع تجنب أخطاء تطابق البصمة والسلوفان.',
      categoryLabel: 'تقنيات الطباعة',
      date: 'مايو ٢٠٢٥',
      readTime: '٨ دقائق',
      author: 'فريق البحث والتطوير'
    }
  },
  'offset-vs-digital-printing-guide': {
    en: {
      title: 'Sheetfed Offset vs. Digital Printing for Commercial & Industrial Runs',
      excerpt: 'Understanding the economic break-even point between offset and digital printing across volume, color consistency, and sheet size.',
      categoryLabel: 'Print & Finishing',
      date: 'April 2025',
      readTime: '5 min',
      author: 'Najm Offset Press Team'
    },
    ar: {
      title: 'الفرق بين طباعة الأوفست والطباعة الرقمية في الكميات التجارية والصناعية',
      excerpt: 'تحليل نقطة التعادل الاقتصادي بين الأوفست والرقمي بناءً على الكمية وثبات اللون ومقاس الورق.',
      categoryLabel: 'تقنيات الطباعة',
      date: 'أبريل ٢٠٢٥',
      readTime: '٥ دقائق',
      author: 'فريق خطوط الأوفست'
    }
  }
}

const postsList = computed(() => {
  const raw = ui.value?.posts?.length
    ? ui.value.posts
    : (remotePosts.value?.length ? remotePosts.value : fallbackPosts)
  const lang = (language.value || 'FA').toLowerCase() as 'fa' | 'en' | 'ar'
  const isNonFa = lang === 'en' || lang === 'ar'
  return raw
    .filter((p: any) =>
      p &&
      p.published !== false &&
      !(isNonFa && FA_ONLY_BLOG_SLUGS.has(p.slug)) &&
      !/^(test|sample|demo)\b/i.test(p.title || '') &&
      !/آزمایشی/.test(p.title || '')
    )
    .map((p: any) => {
      if (!isNonFa) return p
      const locOverride = p.locales?.[lang]?.title ? p.locales[lang] : localizedPostMeta[p.slug]?.[lang]
      return locOverride ? { ...p, ...locOverride } : p
    })
})

const filteredPosts = computed(() => {
  if (selectedCategory.value === 'all') return postsList.value
  return postsList.value.filter((p: any) => p.category === selectedCategory.value)
})
</script>
