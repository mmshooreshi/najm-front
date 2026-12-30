<!-- pages/dash/blog.vue -->
<template>
  <div class="space-y-6">
    <!-- MODE 1: ARTICLES CATALOG & LIST -->
    <div v-if="!isEditingMode" class="space-y-6">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-lg sm:text-xl font-bold text-slate-900 font-d4">پایگاه دانش، مقالات و اخبار مجتمع نجم</h2>
          <p class="text-xs text-slate-500">مدیریت و انتشار مقالات فنی، راهنماهای طراحی قالب تیغ و اخبار توسعه کارخانه به ۳ زبان</p>
        </div>

        <button
          type="button"
          @click="openArticleStudio(null)"
          class="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-900/15 transition-all font-d4 cursor-pointer"
        >
          <AdminIcon name="plus" class="w-4 h-4" />
          <span>نگارش مقاله و خبر جدید</span>
        </button>
      </div>

      <!-- Honest SEO / E-E-A-T Health Banner -->
      <div class="p-3.5 sm:p-4 rounded-2xl bg-amber-50/80 border border-amber-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900 font-d4">
        <div class="space-y-0.5 leading-relaxed">
          <div class="font-bold">هشدار کیفیت محتوا و سئو (گوگل به محتوای تکراری و کم‌عمق حساس است)</div>
          <p class="text-[11px] text-amber-800/90">
            مقالات فعلی با تصویر موقت یا بدون متن کامل نمایش داده می‌شوند و دو مورد با برچسب <b class="font-mono">noindex</b> از ایندکس گوگل خارج شده‌اند. برای رتبه واقعی، از عکس واقعی کارخانه، داده فنی اختصاصی و متن کامل استفاده کنید.
          </p>
        </div>
      </div>

      <!-- Filters & Search Bar -->
      <div class="p-3.5 rounded-2xl bg-white border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3">
        <div class="relative w-full md:w-80">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="جستجو در عنوان، موضوع، متون..."
            class="w-full h-9 pr-8 pl-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
          />
          <AdminIcon name="search" class="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-3 pointer-events-none" />
        </div>

        <!-- Category Tabs -->
        <div class="flex items-center gap-1 overflow-x-auto w-full md:w-auto p-1 rounded-xl bg-slate-50 border border-slate-200/80 custom-scrollbar text-xs font-d4">
          <button
            v-for="cat in categories"
            :key="cat.id"
            type="button"
            @click="activeCategory = cat.id"
            class="px-3 py-1.5 rounded-lg font-semibold transition-all shrink-0 cursor-pointer flex items-center gap-1.5"
            :class="activeCategory === cat.id ? 'bg-najmgreen text-white font-bold' : 'text-slate-500 hover:text-slate-900'"
          >
            <span>{{ cat.label }}</span>
            <span class="px-1 rounded-full text-[10px] bg-slate-900/10">{{ getCategoryCount(cat.id) }}</span>
          </button>
        </div>
      </div>

      <!-- Articles Grid -->
      <div v-if="loading" class="p-16 text-center text-slate-500 text-xs font-d4">
        در حال بارگذاری مقالات و اخبار...
      </div>

      <div v-else-if="filteredArticles.length === 0" class="p-16 text-center text-slate-500 text-xs font-d4">
        مقاله‌ای در این دسته‌بندی یافت نشد.
      </div>

      <div v-else class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        <div
          v-for="art in filteredArticles"
          :key="art.id"
          class="rounded-3xl bg-white border border-slate-200 overflow-hidden flex flex-col justify-between hover:border-emerald-300 hover:shadow-lg transition-all group"
        >
          <!-- Article Image -->
          <a
            :href="`/blog/${art.slug}`"
            target="_blank"
            rel="noopener"
            class="relative h-44 sm:h-48 bg-slate-100 flex items-center justify-center overflow-hidden block"
          >
            <img
              :src="art.image"
              :alt="art.title"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />

            <div class="absolute top-3 right-3 flex flex-wrap items-center gap-1.5">
              <span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/90 border border-slate-200 text-emerald-800 backdrop-blur-md font-d4">
                {{ art.categoryLabel || art.category }}
              </span>
              <span
                v-if="art.noindex"
                class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white font-mono"
                title="این مقاله در حال حاضر در گوگل ایندکس نمی‌شود"
              >
                noindex
              </span>
            </div>

            <!-- Status & Quality Badges -->
            <div class="absolute bottom-2 right-2 left-2 flex flex-wrap items-center justify-between gap-1">
              <span
                class="px-2 py-0.5 rounded-md text-[10px] font-bold font-d4 backdrop-blur-md"
                :class="art.published ? 'bg-emerald-100/95 text-emerald-800 border border-emerald-200' : 'bg-amber-100/95 text-amber-800 border border-amber-200'"
              >
                {{ art.published ? 'منتشر شده' : 'پیش‌نویس' }}
              </span>
              <span
                v-if="isPlaceholderImage(art.image)"
                class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-900/75 text-white font-d4"
              >
                تصویر موقت
              </span>
            </div>
          </a>

          <!-- Content -->
          <div class="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
            <div class="space-y-2">
              <div class="flex flex-wrap items-center gap-2 text-[10px] text-slate-500 font-mono">
                <span>{{ art.date }}</span>
                <span>&middot;</span>
                <span>{{ art.readTime || '۵ دقیقه' }}</span>
                <span v-if="!art.content || !art.content.trim()" class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-d4 font-bold">
                  بدون متن کامل
                </span>
              </div>

              <a
                :href="`/blog/${art.slug}`"
                target="_blank"
                rel="noopener"
                class="block text-sm font-bold text-slate-900 hover:text-najmgreen font-d4 leading-relaxed line-clamp-2 transition-colors"
              >
                {{ art.title }}
              </a>

              <p class="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                {{ art.excerpt }}
              </p>
            </div>

            <!-- Actions (Mobile-Friendly Touch Targets) -->
            <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
              <button
                type="button"
                @click="openArticleStudio(art)"
                class="h-9 px-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold font-d4 flex items-center gap-1.5 transition cursor-pointer"
              >
                <AdminIcon name="edit" class="w-3.5 h-3.5" />
                <span>ویرایش</span>
              </button>

              <a
                :href="`/blog/${art.slug}`"
                target="_blank"
                rel="noopener"
                class="h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold font-d4 flex items-center gap-1 transition"
              >
                <span>مشاهده ↗</span>
              </a>

              <button
                type="button"
                @click="copyArticleUrl(art.slug)"
                class="h-9 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-bold font-d4 transition cursor-pointer"
                title="کپی لینک مقاله"
              >
                کپی لینک
              </button>

              <button
                type="button"
                @click="deleteArticle(art.id)"
                class="h-9 w-9 rounded-xl text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer flex items-center justify-center mr-auto"
                title="حذف مقاله"
              >
                <AdminIcon name="trash" class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- MODE 2: DEDICATED FULL-PAGE ARTICLE STUDIO -->
    <div v-else class="space-y-6">
      <!-- Studio Topbar -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-3xl bg-white border border-slate-200">
        <div class="flex flex-wrap items-center gap-3">
          <button
            type="button"
            @click="isEditingMode = false"
            class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer font-d4"
          >
            <AdminIcon name="chevron-right" class="w-4 h-4" />
            <span>بازگشت به مقالات</span>
          </button>

          <div>
            <h2 class="text-base sm:text-lg font-bold text-slate-900 font-d4">
              {{ editingArticle.id ? `ویرایش مقاله: ${editingArticle.title}` : 'نگارش مقاله یا خبر جدید' }}
            </h2>
            <p class="text-xs text-slate-500">تنظیم تیتر، خلاصه، تصویر شاخص و متون ۳ زبانه</p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="saveArticle"
            class="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-900/15 transition-all font-d4 cursor-pointer"
          >
            <AdminIcon name="save" class="w-4 h-4" />
            <span>انتشار و ذخیره مقاله</span>
          </button>
        </div>
      </div>

      <!-- Studio Form Tabs & 3-Locale Switcher -->
      <div class="rounded-3xl bg-white border border-slate-200 p-4 sm:p-6 space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <h3 class="text-sm font-bold text-slate-900 font-d4 flex items-center gap-2">
            <AdminIcon name="edit" class="w-4 h-4 text-emerald-700" />
            <span>محتوای متنی مقاله به ۳ زبان:</span>
          </h3>

          <div class="flex items-center max-w-full overflow-x-auto no-scrollbar p-1 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono">
            <button
              v-for="lang in ['fa', 'en', 'ar']"
              :key="lang"
              type="button"
              @click="activeArticleLocale = lang as any"
              class="px-2.5 sm:px-3.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer uppercase flex items-center gap-1.5 whitespace-nowrap shrink-0"
              :class="activeArticleLocale === lang ? 'bg-najmgreen text-white font-bold shadow-xs' : 'text-slate-500 hover:text-slate-900'"
            >
              <span>{{ lang === 'fa' ? '🇮🇷 فارسی (FA)' : lang === 'en' ? '🇬🇧 English (EN)' : '🇸🇦 العربية (AR)' }}</span>
            </button>
          </div>
        </div>

        <!-- 3-Locale Form Inputs -->
        <div class="space-y-4 text-xs">
          <div class="space-y-1">
            <label class="font-bold text-slate-800 font-d4">عنوان مقاله ({{ activeArticleLocale.toUpperCase() }}):</label>
            <input
              v-model="editingArticle.locales[activeArticleLocale].title"
              type="text"
              class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              :placeholder="activeArticleLocale === 'fa' ? 'مثال: راهنمای انتخاب مقوای بهداشتی ایندربرد' : 'Enter article title...'"
              :dir="activeArticleLocale === 'en' ? 'ltr' : 'rtl'"
            />
          </div>

          <div class="space-y-1">
            <label class="font-bold text-slate-800 font-d4">چکیده و خلاصه کوتاه ({{ activeArticleLocale.toUpperCase() }}):</label>
            <textarea
              v-model="editingArticle.locales[activeArticleLocale].excerpt"
              rows="2"
              class="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 focus:border-emerald-500 focus:outline-none leading-relaxed"
              :dir="activeArticleLocale === 'en' ? 'ltr' : 'rtl'"
            ></textarea>
          </div>

          <div class="space-y-1.5">
            <label class="font-bold text-slate-800 font-d4">متن کامل مقاله ({{ activeArticleLocale.toUpperCase() }}):</label>
            <DashBlogRichEditor
              :key="`${editingArticle.slug}-${activeArticleLocale}`"
              v-model="editingArticle.locales[activeArticleLocale].content"
              :dir="activeArticleLocale === 'en' ? 'ltr' : 'rtl'"
              :placeholder="activeArticleLocale === 'fa' ? 'متن کامل مقاله، تیترها، نکات فنی و تصاویر را اینجا بنویسید...' : 'Write full article body here...'"
              :gallery="galleryAssets"
            />
          </div>
        </div>

        <!-- Featured Media & Publishing Settings -->
        <div class="pt-6 border-t border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-6">
          <!-- Featured Image Preview -->
          <div class="md:col-span-4 space-y-3">
            <label class="font-bold text-slate-800 text-xs font-d4">تصویر شاخص مقاله:</label>
            <div class="h-48 rounded-2xl bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center p-2">
              <img :src="editingArticle.image" :alt="editingArticle.title" class="max-h-full max-w-full object-contain rounded-xl" />
            </div>
            <button
              type="button"
              @click="openMediaStudioForArticle"
              class="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer font-d4"
            >
              <AdminIcon name="sparkles" class="w-4 h-4 text-emerald-700" />
              <span>ویرایش تصویر در استودیو مدیا</span>
            </button>
          </div>

          <!-- Gallery Picker Tray (Fixed auto-rows-max + search) -->
          <div class="md:col-span-8 space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label class="font-bold text-slate-800 text-xs font-d4">انتخاب عکس شاخص از گالری سرور ({{ galleryAssets.length }} فایل):</label>
              <input
                v-model="gallerySearch"
                type="text"
                placeholder="جستجوی نام فایل..."
                class="h-8 px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs w-48 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div class="h-52 overflow-y-auto rounded-2xl bg-slate-50 border border-slate-200 p-2.5 grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 gap-2.5 auto-rows-max custom-scrollbar">
              <button
                v-for="item in filteredGalleryAssets"
                :key="item.url"
                type="button"
                @click="editingArticle.image = item.url"
                class="h-20 w-full rounded-xl bg-white border overflow-hidden p-1 flex items-center justify-center cursor-pointer transition-all"
                :class="editingArticle.image === item.url ? 'border-emerald-600 ring-2 ring-emerald-500/25 shadow-xs' : 'border-slate-200 hover:border-slate-400'"
                :title="item.filename"
              >
                <img :src="item.url" :alt="item.filename" loading="lazy" class="max-w-full max-h-full object-contain" />
              </button>
            </div>
          </div>
        </div>

        <!-- SEO Metadata -->
        <div class="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div class="space-y-1">
            <label class="font-bold text-slate-700 font-d4">عنوان سئو (Meta Title):</label>
            <input
              v-model="editingArticle.seoTitle"
              type="text"
              placeholder="در صورت خالی بودن از عنوان اصلی استفاده می‌شود"
              class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div class="space-y-1">
            <label class="font-bold text-slate-700 font-d4">توضیح سئو (Meta Description):</label>
            <input
              v-model="editingArticle.seoDescription"
              type="text"
              placeholder="توضیح کوتاه برای نمایش در نتایج گوگل"
              class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <!-- Publishing Metadata: Category, Slug, Status -->
        <div class="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div class="space-y-1">
            <label class="font-bold text-slate-700 font-d4">دسته‌بندی موضوعی:</label>
            <select
              v-model="editingArticle.category"
              class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 focus:border-emerald-500 focus:outline-none font-d4"
            >
              <option value="packaging">طراحی، ماکت و سفارش جعبه</option>
              <option value="materials">متریال و انواع مقوا</option>
              <option value="finishing">تکنیک‌های چاپ و پس از چاپ</option>
              <option value="technical">راهنمای فنی چاپ و قالب‌سازی</option>
              <option value="standards">استانداردهای بهداشتی و صادراتی</option>
              <option value="design">طراحی بسته‌بندی و گرافیک</option>
              <option value="news">اخبار و رویدادهای کارخانه نجم</option>
            </select>
          </div>

          <div class="space-y-1">
            <label class="font-bold text-slate-700 font-d4">نامک انگلیسی در URL (Slug):</label>
            <input
              v-model="editingArticle.slug"
              type="text"
              class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 font-mono focus:border-emerald-500 focus:outline-none"
              dir="ltr"
            />
          </div>

          <div class="space-y-1">
            <label class="font-bold text-slate-700 font-d4">وضعیت انتشار:</label>
            <select
              v-model="editingArticle.published"
              class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 focus:border-emerald-500 focus:outline-none font-d4"
            >
              <option :value="true">منتشر شده در سایت (عمومی) ✔</option>
              <option :value="false">پیش‌نویس محرمانه ⏳</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { openMediaStudio } from '@/store/adminEditStore'
import AdminIcon from '~/components/admin/AdminIcon.vue'

import { useDashboardState, useDashboardHydrated } from '~/composables/useDashboardCache'

definePageMeta({
  layout: 'dash'
})

const blogHydrated = useDashboardHydrated('dash-blog')
const loading = ref(!blogHydrated.value)
const isEditingMode = ref(false)
const searchQuery = useDashboardState<string>('dash-blog-search', () => '')
const activeCategory = useDashboardState<string>('dash-blog-cat', () => 'all')
const activeArticleLocale = ref<'fa' | 'en' | 'ar'>('fa')
const galleryAssets = useDashboardState<any[]>('dash-blog-gallery', () => [])
const gallerySearch = ref('')

const filteredGalleryAssets = computed(() => {
  const q = gallerySearch.value.trim().toLowerCase()
  const list = galleryAssets.value || []
  if (!q) return list.slice(0, 80)
  return list.filter((a: any) => (a.filename || a.url || '').toLowerCase().includes(q)).slice(0, 80)
})

const articles = useDashboardState<any[]>('dash-blog-articles', () => [])

const categories = [
  { id: 'all', label: 'همه مقالات' },
  { id: 'materials', label: 'متریال و مقوا' },
  { id: 'finishing', label: 'تکنیک‌های چاپ' },
  { id: 'technical', label: 'راهنمای فنی' },
  { id: 'design', label: 'طراحی بسته‌بندی' },
  { id: 'news', label: 'اخبار کارخانه' }
]

function isPlaceholderImage(src?: string): boolean {
  if (!src) return true
  return src.startsWith('/videos/') || src.includes('Free_Stationery_Mockup')
}

async function copyArticleUrl(slug: string) {
  const url = `${window.location.origin}/blog/${slug}`
  try {
    await navigator.clipboard.writeText(url)
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'لینک مقاله کپی شد.' } }))
  } catch {
    window.prompt('لینک مقاله:', url)
  }
}

const editingArticle = reactive<any>({
  id: '',
  slug: '',
  title: '',
  seoTitle: '',
  seoDescription: '',
  category: 'packaging',
  excerpt: '',
  content: '',
  image: '/images/services/box-mockup/white-mockups-trio.avif',
  date: 'امروز',
  readTime: '۵ دقیقه',
  published: true,
  locales: {
    fa: { title: '', excerpt: '', content: '' },
    en: { title: '', excerpt: '', content: '' },
    ar: { title: '', excerpt: '', content: '' }
  }
})

function getCategoryCount(catId: string): number {
  if (catId === 'all') return articles.value.length
  return articles.value.filter(a => a.category === catId).length
}

const filteredArticles = computed(() => {
  return articles.value.filter(art => {
    if (activeCategory.value !== 'all' && art.category !== activeCategory.value) return false
    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase()
      return art.title?.toLowerCase().includes(q) || art.excerpt?.toLowerCase().includes(q)
    }
    return true
  })
})

function openArticleStudio(art: any) {
  if (art) {
    const cloned = JSON.parse(JSON.stringify(art))
    Object.assign(editingArticle, {
      id: cloned.id || '',
      slug: cloned.slug || '',
      title: cloned.title || '',
      seoTitle: cloned.seoTitle || cloned.seo?.title || '',
      seoDescription: cloned.seoDescription || cloned.seo?.description || '',
      category: cloned.category || 'packaging',
      excerpt: cloned.excerpt || '',
      content: cloned.content || '',
      image: cloned.image || '/images/services/box-mockup/white-mockups-trio.avif',
      date: cloned.date || 'امروز',
      readTime: cloned.readTime || '۵ دقیقه',
      published: cloned.published !== false,
      locales: {
        fa: {
          title: cloned.locales?.fa?.title || cloned.title || '',
          excerpt: cloned.locales?.fa?.excerpt || cloned.excerpt || '',
          content: cloned.locales?.fa?.content || cloned.content || ''
        },
        en: {
          title: cloned.locales?.en?.title || '',
          excerpt: cloned.locales?.en?.excerpt || '',
          content: cloned.locales?.en?.content || ''
        },
        ar: {
          title: cloned.locales?.ar?.title || '',
          excerpt: cloned.locales?.ar?.excerpt || '',
          content: cloned.locales?.ar?.content || ''
        }
      }
    })
  } else {
    Object.assign(editingArticle, {
      id: '',
      slug: `article-${Date.now()}`,
      title: '',
      seoTitle: '',
      seoDescription: '',
      category: 'packaging',
      excerpt: '',
      content: '',
      image: '/images/services/box-mockup/white-mockups-trio.avif',
      date: 'امروز',
      readTime: '۵ دقیقه',
      published: true,
      locales: {
        fa: { title: '', excerpt: '', content: '' },
        en: { title: '', excerpt: '', content: '' },
        ar: { title: '', excerpt: '', content: '' }
      }
    })
  }
  activeArticleLocale.value = 'fa'
  isEditingMode.value = true
}

function openMediaStudioForArticle() {
  openMediaStudio({
    path: `blog.${editingArticle.slug || 'article'}.image`,
    url: editingArticle.image,
    meta: { format: 'png', width: 800, height: 600 }
  })
}

async function saveArticle() {
  editingArticle.title = editingArticle.locales.fa.title || editingArticle.title
  editingArticle.excerpt = editingArticle.locales.fa.excerpt || editingArticle.excerpt
  editingArticle.content = editingArticle.locales.fa.content || editingArticle.content

  const payload = JSON.parse(JSON.stringify(editingArticle))
  payload.seo = {
    ...(payload.seo || {}),
    title: editingArticle.seoTitle || '',
    description: editingArticle.seoDescription || ''
  }

  try {
    const res: any = await $fetch('/api/admin/blog/save', {
      method: 'POST',
      body: payload
    })
    if (res?.item?.id) payload.id = res.item.id
    if (editingArticle.id) {
      const idx = articles.value.findIndex(a => a.id === editingArticle.id)
      if (idx !== -1) articles.value[idx] = payload
    } else {
      articles.value.unshift(payload)
    }
    isEditingMode.value = false
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'مقاله با موفقیت در دیتابیس ذخیره شد.' } }))
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: err?.data?.statusMessage || 'ذخیره مقاله ناموفق بود.' } }))
  }
}

async function deleteArticle(id: string) {
  if (!id) return
  try {
    await $fetch('/api/admin/blog/delete', {
      method: 'POST',
      body: { id }
    })
    articles.value = articles.value.filter(a => a.id !== id)
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'مقاله حذف شد.' } }))
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: err?.data?.statusMessage || 'حذف مقاله ناموفق بود.' } }))
  }
}

async function loadData() {
  if (!blogHydrated.value) loading.value = true
  try {
    const [postsRes, mediaRes]: any = await Promise.all([
      $fetch('/api/posts?includeDrafts=1').catch(() => ({ items: [] })),
      $fetch('/api/admin/media').catch(() => ({ items: [] }))
    ])
    if (postsRes?.items) articles.value = postsRes.items
    if (mediaRes?.items) galleryAssets.value = mediaRes.items
    blogHydrated.value = true
  } catch {
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>
