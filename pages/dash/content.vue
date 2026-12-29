<!-- pages/dash/content.vue -->
<template>
  <div class="space-y-5 font-d4 text-slate-900">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-lg sm:text-xl font-bold text-slate-900">استودیوی محتوا و سئوی صفحات سایت</h2>
        <p class="text-xs text-slate-500 mt-0.5">ویرایش کامل متون ۳ زبانه، تنظیمات تخصصی سئو (SERP، کلمات کلیدی، OG، اسکیما) و آمار هر صفحه</p>
      </div>

      <NuxtLink
        :to="`${slugToPublicPath(activePage.slug)}?edit=true`"
        target="_blank"
        class="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition cursor-pointer self-start"
      >
        <AdminIcon name="sparkles" class="w-4 h-4" />
        <span>ویرایش بصری درجا روی {{ activePage.title }}</span>
      </NuxtLink>
    </div>

    <!-- Main 2-Column Workspace -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <!-- Right Sidebar (4 Cols): Pages Explorer -->
      <div class="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div class="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <span class="text-xs font-bold text-slate-800">صفحات سایت ({{ allPages.length }})</span>
          <span class="text-[11px] font-mono text-slate-400">FA / EN / AR</span>
        </div>

        <div class="space-y-1.5 max-h-[680px] overflow-y-auto custom-scrollbar">
          <button
            v-for="p in allPages"
            :key="p.slug"
            type="button"
            @click="activeSlug = p.slug"
            class="w-full flex items-center justify-between p-2.5 rounded-xl text-xs transition cursor-pointer text-right"
            :class="activeSlug === p.slug
              ? 'bg-najmgreen text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-transparent hover:border-slate-200'"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <AdminIcon :name="p.icon" class="w-4 h-4 shrink-0" />
              <div class="truncate">
                <div class="truncate">{{ p.title }}</div>
                <div class="text-[10px] opacity-70 font-mono truncate" dir="ltr">/{{ p.slug === 'home' ? '' : p.slug }}</div>
              </div>
            </div>
            <span
              class="text-[10px] font-mono px-1.5 py-0.5 rounded-md shrink-0"
              :class="activeSlug === p.slug ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'"
            >
              {{ p.category.split('،')[0] }}
            </span>
          </button>
        </div>
      </div>

      <!-- Left Workspace (8 Cols): Tabs + Studio -->
      <div class="lg:col-span-8 rounded-2xl bg-white border border-slate-200 p-5 space-y-5">
        <!-- Top Bar: Page Title + Studio Tabs + Language Switcher -->
        <div class="flex flex-col gap-3 border-b border-slate-100 pb-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex items-center gap-2">
              <AdminIcon :name="activePage.icon" class="w-4 h-4 text-najmgreen" />
              <h3 class="text-sm font-bold text-slate-900">{{ activePage.title }}</h3>
              <span class="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold" :class="seoScore >= 80 ? 'bg-emerald-50 text-emerald-700' : seoScore >= 50 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'">
                امتیاز سئو: {{ seoScore }}٪
              </span>
            </div>

            <!-- 3-Locale Switcher -->
            <div class="flex items-center p-1 rounded-xl bg-slate-100 text-xs font-mono self-start">
              <button
                v-for="lang in ['fa', 'en', 'ar']"
                :key="lang"
                type="button"
                @click="activeLang = lang as any"
                class="px-3 py-1 rounded-lg font-bold transition cursor-pointer uppercase"
                :class="activeLang === lang ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-900'"
              >
                {{ lang === 'fa' ? 'فارسی' : lang === 'en' ? 'EN' : 'AR' }}
              </button>
            </div>
          </div>

          <!-- Studio Mode Tabs -->
          <div class="flex items-center max-w-full overflow-x-auto no-scrollbar gap-1.5 p-1 rounded-xl bg-slate-50 border border-slate-200 text-xs self-start">
            <button
              type="button"
              @click="studioTab = 'seo'"
              class="px-3 sm:px-3.5 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0"
              :class="studioTab === 'seo' ? 'bg-najmgreen text-white' : 'text-slate-600 hover:text-slate-900'"
            >
              استودیوی کامل سئو (SERP و اسکیما)
            </button>
            <button
              type="button"
              @click="studioTab = 'content'"
              class="px-3 sm:px-3.5 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0"
              :class="studioTab === 'content' ? 'bg-najmgreen text-white' : 'text-slate-600 hover:text-slate-900'"
            >
              متن‌های صفحه ({{ mergedFields.length }})
            </button>
            <button
              type="button"
              @click="studioTab = 'analytics'"
              class="px-3 sm:px-3.5 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0"
              :class="studioTab === 'analytics' ? 'bg-najmgreen text-white' : 'text-slate-600 hover:text-slate-900'"
            >
              آمار بازدید صفحه
            </button>
          </div>
        </div>

        <!-- TAB 1: FULL SEO STUDIO -->
        <div v-if="studioTab === 'seo'" class="space-y-4 text-xs">
          <!-- Live Google SERP Preview -->
          <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div class="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-slate-400">
              <span>پیش‌نمایش زنده در نتایج گوگل (SERP Preview)</span>
              <span class="font-mono truncate max-w-full" dir="ltr">https://chapenajm.com{{ activeLang === 'fa' ? '' : `/${activeLang}` }}{{ slugToPublicPath(activeSlug) === '/' ? '' : slugToPublicPath(activeSlug) }}</span>
            </div>
            <div class="text-base font-bold text-[#1a0dab] leading-snug truncate" :dir="activeLang === 'en' ? 'ltr' : 'rtl'">
              {{ getField('seo.title') || activePage.title + ' | مجتمع چاپ و بسته‌بندی نجم' }}
            </div>
            <div class="text-xs text-[#4d5156] line-clamp-2 leading-relaxed" :dir="activeLang === 'en' ? 'ltr' : 'rtl'">
              {{ getField('seo.description') || activePage.desc }}
            </div>
          </div>

          <!-- Meta Title + Description with Character Counters -->
          <div class="grid grid-cols-1 gap-3">
            <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div class="flex items-center justify-between">
                <label class="font-bold text-slate-800">عنوان سئو (Meta Title)</label>
                <span class="font-mono text-[11px]" :class="titleLen >= 35 && titleLen <= 65 ? 'text-emerald-700 font-bold' : 'text-amber-700'">
                  {{ titleLen }} / ۶۰ کاراکتر
                </span>
              </div>
              <input
                :value="getField('seo.title')"
                @input="setField('seo.title', ($event.target as HTMLInputElement).value)"
                type="text"
                :dir="activeLang === 'en' ? 'ltr' : 'rtl'"
                placeholder="عنوان جذاب شامل کلمه کلیدی اصلی (۵۰ تا ۶۰ کاراکتر)"
                class="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 text-base sm:text-xs"
              />
            </div>

            <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div class="flex items-center justify-between">
                <label class="font-bold text-slate-800">توضیحات سئو (Meta Description)</label>
                <span class="font-mono text-[11px]" :class="descLen >= 110 && descLen <= 165 ? 'text-emerald-700 font-bold' : 'text-amber-700'">
                  {{ descLen }} / ۱۶۰ کاراکتر
                </span>
              </div>
              <textarea
                :value="getField('seo.description')"
                @input="setField('seo.description', ($event.target as HTMLTextAreaElement).value)"
                rows="3"
                :dir="activeLang === 'en' ? 'ltr' : 'rtl'"
                placeholder="توضیح متقاعدکننده برای افزایش نرخ کلیک (CTR) در گوگل — ۱۲۰ تا ۱۶۰ کاراکتر"
                class="w-full p-3 rounded-lg bg-white border border-slate-200 text-base sm:text-xs leading-relaxed"
              />
            </div>
          </div>

          <!-- Focus Keyword, Secondary Keywords, Canonical, Robots, Schema -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <label class="font-bold text-slate-800">کلمه کلیدی کانونی (Focus Keyword)</label>
              <input
                :value="getField('seo.focusKeyword')"
                @input="setField('seo.focusKeyword', ($event.target as HTMLInputElement).value)"
                type="text"
                :dir="activeLang === 'en' ? 'ltr' : 'rtl'"
                placeholder="مثلاً: چاپ جعبه مقوایی / هاردباکس"
                class="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 text-base sm:text-xs"
              />
            </div>

            <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <label class="font-bold text-slate-800">کلمات کلیدی فرعی (با ویرگول جدا کنید)</label>
              <input
                :value="getField('seo.keywords')"
                @input="setField('seo.keywords', ($event.target as HTMLInputElement).value)"
                type="text"
                :dir="activeLang === 'en' ? 'ltr' : 'rtl'"
                placeholder="جعبه دارویی، چاپ افست، هاردباکس مگنتی"
                class="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 text-base sm:text-xs"
              />
            </div>

            <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <label class="font-bold text-slate-800">نشانی کانونیکال (Canonical URL)</label>
              <input
                :value="getField('seo.canonical')"
                @input="setField('seo.canonical', ($event.target as HTMLInputElement).value)"
                type="url"
                dir="ltr"
                placeholder="https://chapenajm.com/..."
                class="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 font-mono text-base sm:text-xs"
              />
            </div>

            <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <label class="font-bold text-slate-800">دستور ایندکس و نوع اسکیما (Robots & Schema)</label>
              <div class="grid grid-cols-2 gap-2">
                <select
                  :value="getField('seo.robots') || 'index, follow'"
                  @change="setField('seo.robots', ($event.target as HTMLSelectElement).value)"
                  dir="ltr"
                  class="h-9 px-2 rounded-lg bg-white border border-slate-200 font-mono text-base sm:text-[11px]"
                >
                  <option value="index, follow">index, follow</option>
                  <option value="noindex, follow">noindex, follow</option>
                  <option value="noindex, nofollow">noindex, nofollow</option>
                </select>
                <select
                  :value="getField('seo.schemaType') || 'WebPage'"
                  @change="setField('seo.schemaType', ($event.target as HTMLSelectElement).value)"
                  dir="ltr"
                  class="h-9 px-2 rounded-lg bg-white border border-slate-200 font-mono text-base sm:text-[11px]"
                >
                  <option value="WebPage">WebPage</option>
                  <option value="Service">Service</option>
                  <option value="Product">Product</option>
                  <option value="FAQPage">FAQPage</option>
                  <option value="AboutPage">AboutPage</option>
                  <option value="ContactPage">ContactPage</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Open Graph for Telegram / WhatsApp Link Previews -->
          <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div class="font-bold text-slate-800">پیش‌نمایش اشتراک‌گذاری در تلگرام و واتساپ (Open Graph)</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                :value="getField('seo.ogTitle')"
                @input="setField('seo.ogTitle', ($event.target as HTMLInputElement).value)"
                type="text"
                :dir="activeLang === 'en' ? 'ltr' : 'rtl'"
                placeholder="عنوان اشتراک‌گذاری (og:title)"
                class="h-9 px-3 rounded-lg bg-white border border-slate-200 text-base sm:text-xs"
              />
              <input
                :value="getField('seo.ogImage')"
                @input="setField('seo.ogImage', ($event.target as HTMLInputElement).value)"
                type="text"
                dir="ltr"
                placeholder="آدرس تصویر کاور (/images/...)"
                class="h-9 px-3 rounded-lg bg-white border border-slate-200 font-mono text-base sm:text-xs"
              />
            </div>
          </div>

          <!-- Live On-Page SEO Checklist -->
          <div class="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-wrap gap-2">
            <span
              v-for="chk in seoChecklist"
              :key="chk.label"
              class="px-2.5 py-1 rounded-lg text-[11px] font-bold"
              :class="chk.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'"
            >
              {{ chk.ok ? '✓' : '!' }} {{ chk.label }}
            </span>
          </div>
        </div>

        <!-- TAB 2: ALL DYNAMIC CONTENT FIELDS -->
        <div v-else-if="studioTab === 'content'" class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <input
              v-model="fieldSearch"
              type="text"
              placeholder="جستجو در متن، شماره تماس یا مسیر فیلد..."
              class="min-w-0 w-full sm:w-auto sm:flex-1 h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm focus:border-najmgreen focus:outline-none"
            />
            <button
              type="button"
              @click="loadLiveSlugContent(activeSlug)"
              class="h-10 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
            >
              بروزرسانی فیلدها
            </button>
          </div>

          <div v-if="loadingLive && filteredContentFields.length === 0" class="py-12 text-center text-sm text-slate-400">
            در حال دریافت فیلدهای صفحه...
          </div>

          <div v-else-if="filteredContentFields.length === 0" class="py-12 text-center space-y-2 text-sm text-slate-500">
            <p>فیلدی برای نمایش در این زبان یافت نشد.</p>
            <button type="button" @click="loadLiveSlugContent(activeSlug)" class="px-4 py-2 rounded-xl bg-najmgreen text-white text-xs font-bold cursor-pointer">
              تلاش مجدد
            </button>
          </div>

          <div v-else class="space-y-3 max-h-[560px] overflow-y-auto custom-scrollbar p-0.5">
            <div
              v-for="field in filteredContentFields"
              :key="field.key"
              class="space-y-2 p-4 rounded-2xl bg-slate-50 border border-slate-200/80"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-800">{{ field.group }}</span>
                <span class="text-[11px] text-slate-400 font-mono truncate" dir="ltr">{{ field.key }}</span>
              </div>
              <textarea
                v-if="field.multiline"
                :value="getField(field.key)"
                @input="setField(field.key, ($event.target as HTMLTextAreaElement).value)"
                rows="3"
                class="w-full p-3 rounded-xl bg-white border border-slate-200 text-base sm:text-sm leading-relaxed focus:border-najmgreen focus:outline-none"
                :dir="activeLang === 'en' ? 'ltr' : 'rtl'"
              />
              <input
                v-else
                :value="getField(field.key)"
                @input="setField(field.key, ($event.target as HTMLInputElement).value)"
                type="text"
                class="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200 text-base sm:text-sm focus:border-najmgreen focus:outline-none"
                :dir="activeLang === 'en' ? 'ltr' : 'rtl'"
              />
            </div>
          </div>
        </div>

        <!-- TAB 3: PAGE ANALYTICS -->
        <div v-else class="space-y-4 text-xs">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div class="text-slate-500">بازدید این صفحه</div>
              <div class="text-xl font-bold font-mono text-emerald-700 mt-1">{{ pageAnalytics.views }}</div>
            </div>
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div class="text-slate-500">کلیک دکمه‌ها</div>
              <div class="text-xl font-bold font-mono text-sky-700 mt-1">{{ pageAnalytics.taps }}</div>
            </div>
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div class="text-slate-500">میانگین مکث (ثانیه)</div>
              <div class="text-xl font-bold font-mono text-slate-900 mt-1">{{ pageAnalytics.dwellSec }}</div>
            </div>
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div class="text-slate-500">نرخ کلیک به بازدید</div>
              <div class="text-xl font-bold font-mono text-slate-900 mt-1">{{ pageAnalytics.ctr }}٪</div>
            </div>
          </div>

          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span class="text-slate-600">برای تحلیل کامل مسیر کاربر، هیت‌مپ کلیک‌ها و کلمات جست‌وجو، بخش آمار کامل را ببینید:</span>
            <NuxtLink to="/dash/traffic" class="px-3 py-1.5 rounded-lg bg-najmgreen text-white font-bold shrink-0">
              آمار کامل سایت
            </NuxtLink>
          </div>
        </div>

        <!-- Action Footer -->
        <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <span class="text-xs text-slate-500">
            {{ loadingLive ? 'در حال دریافت اطلاعات زنده...' : 'تغییرات مستقیماً در دیتابیس و سایت منتشر می‌شوند.' }}
          </span>
          <button
            type="button"
            @click="saveContent"
            :disabled="savingContent"
            class="px-5 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white font-bold text-xs shadow-xs flex items-center gap-2 cursor-pointer transition disabled:opacity-50"
          >
            <AdminIcon name="save" class="w-4 h-4" />
            <span>{{ savingContent ? 'در حال انتشار...' : `ذخیره و انتشار (${activeLang.toUpperCase()})` }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { clearDraftFromLocalStorage } from '@/store/adminEditStore'
import { invalidatePageUI } from '@/composables/ui/pageUiCache'
import AdminIcon from '~/components/admin/AdminIcon.vue'

definePageMeta({
  layout: 'dash'
})

import { useDashboardState } from '~/composables/useDashboardCache'
const route = useRoute()
const initialSlug = typeof route.query.slug === 'string' && route.query.slug ? route.query.slug : 'home'
const activeSlug = useDashboardState<string>('dash-content-slug', () => initialSlug)
const activeLang = useDashboardState<'fa' | 'en' | 'ar'>('dash-content-lang', () => 'fa')
const studioTab = useDashboardState<'seo' | 'content' | 'analytics'>('dash-content-tab', () => 'seo')
const loadingLive = ref(false)
const savingContent = ref(false)

const allPages = [
  { slug: 'home', title: 'صفحه اصلی', category: 'بنر هیرو، اسلوگان و سکشن‌ها', icon: 'home', desc: 'بنر هیرو، شعار سازمانی و بخش معرفی صنایع' },
  { slug: 'about', title: 'درباره ما', category: 'تاریخچه، چشم‌انداز و خطوط تولید', icon: 'info', desc: 'معرفی کارخانه و استانداردهای کیفی' },
  { slug: 'services', title: 'خدمات تخصصی', category: 'چاپ افست، هاردباکس و خدمات تکمیلی', icon: 'crop', desc: 'چاپ ۵ رنگ، جعبه‌سازی لوکس، طلاکوب، یووی و دایکات' },
  { slug: 'services-box-mockup', title: 'ساخت ماکت جعبه پیش از چاپ', category: 'اولویت اول سئو — نمونه‌سازی ساختاری', icon: 'sparkles', desc: 'معرفی، زمان ساخت، نمونه واقعی، مراحل و پرسش‌های ماکت جعبه' },
  { slug: 'products-packaging-boxes', title: 'چاپ جعبه مقوایی اختصاصی', category: 'محصول اصلی بسته‌بندی', icon: 'file', desc: 'مشخصات فنی، مقواها، خدمات تکمیلی و سئوی جعبه مقوایی' },
  { slug: 'catalog', title: 'کاتالوگ و محصولات', category: 'دسته‌بندی جعبه‌ها و مشخصات فنی', icon: 'file', desc: 'معرفی انواع جعبه مقوایی، هاردباکس و کاتالوگ PDF' },
  { slug: 'facilities', title: 'ماشین‌آلات و کارخانه', category: 'تجهیزات هایدلبرگ و سالن‌های تولید', icon: 'dashboard', desc: 'دستگاه‌های چاپ افست و لیتوگرافی CTP' },
  { slug: 'blog', title: 'مقالات و اخبار', category: 'تیترها و بنرهای وبلاگ صنعتی', icon: 'file', desc: 'مقالات علمی بسته‌بندی و راهنماهای طراحی' },
  { slug: 'resources', title: 'مرکز دانلود و قالب‌ها', category: 'قالب‌های تیغ، پروفایل‌های CMYK', icon: 'download', desc: 'فایل‌های وکتور قالب تیغ جعبه و استاندارد رنگ' },
  { slug: 'contact', title: 'تماس و نشانی کارخانه', category: 'دفتر مرکزی، کارخانه و تلفن‌ها', icon: 'phone', desc: 'فهرست مدیران، تلفن‌های مستقیم و ساعات کاری' },
  { slug: 'consultation', title: 'فرم مشاوره مهندسی', category: 'استعلام قیمت و درخواست ماکت ۳D', icon: 'mail', desc: 'استعلام پروژه و ثبت سفارش ماکت' },
  { slug: 'menu', title: 'منو و ناوبری سایت', category: 'لینک‌های هدر و منوی کشویی', icon: 'adjustments', desc: 'آیتم‌های منوی بالا، زیرمنوها و دسترسی‌ها' },
  { slug: 'footer', title: 'فوتر و حق نشر', category: 'متون پایانی، پیوندها و قوانین', icon: 'link', desc: 'متن معرفی پایانی، شماره‌ها و لینک‌ها' }
]
const fieldSearch = ref('')

const activePage = computed(() => allPages.find((p) => p.slug === activeSlug.value) || allPages[0])

const dataStore = reactive<{ fa: Record<string, string>; en: Record<string, string>; ar: Record<string, string> }>({
  fa: {},
  en: {},
  ar: {}
})
const liveKeysByLang = reactive<{ fa: string[]; en: string[]; ar: string[] }>({ fa: [], en: [], ar: [] })
const trafficData = useDashboardState<any>('dash-content-traffic', () => null)

function getField(key: string): string {
  return dataStore[activeLang.value][`${activeSlug.value}.${key}`] || ''
}

function setField(key: string, val: string) {
  dataStore[activeLang.value][`${activeSlug.value}.${key}`] = val
}

const titleLen = computed(() => getField('seo.title').trim().length)
const descLen = computed(() => getField('seo.description').trim().length)

const seoChecklist = computed(() => {
  const title = getField('seo.title').trim()
  const desc = getField('seo.description').trim()
  const kw = getField('seo.focusKeyword').trim()
  return [
    { label: 'طول مناسب Title (۳۵–۶۵)', ok: title.length >= 35 && title.length <= 65 },
    { label: 'طول مناسب Description (۱۱۰–۱۶۵)', ok: desc.length >= 110 && desc.length <= 165 },
    { label: 'تعریف کلمه کلیدی کانونی', ok: kw.length >= 2 },
    { label: 'تکرار کلمه کلیدی در عنوان', ok: Boolean(kw && title.includes(kw)) },
    { label: 'تصویر Open Graph', ok: Boolean(getField('seo.ogImage').trim()) }
  ]
})

const seoScore = computed(() => {
  const passed = seoChecklist.value.filter((c) => c.ok).length
  return Math.round((passed / seoChecklist.value.length) * 100)
})

function slugToPublicPath(slug: string): string {
  const customMap: Record<string, string> = {
    home: '/',
    'services-box-mockup': '/services/box-mockup',
    'products-packaging-boxes': '/products/packaging/boxes'
  }
  return customMap[slug] || `/${slug}`
}

function getFieldGroup(key: string): string {
  const root = key.split('.')[0]
  const map: Record<string, string> = {
    sceneHero: 'بخش اول (هیرو)',
    highlightedText: 'تیتر اصلی هیرو',
    paragraphes: 'پاراگراف‌های معرفی',
    sceneProjects: 'بخش پروژه‌ها و کارت‌ها',
    sceneFacilities: 'امکانات و تجهیزات',
    accordion: 'مراحل کار (آکاردئون)',
    faq: 'پرسش‌های متداول',
    faqs: 'پرسش‌های متداول',
    headerNav: 'منوی بالای سایت',
    phones: 'شماره‌های تماس',
    team: 'فهرست مدیران و مسئولان',
    hours: 'ساعات کاری',
    eyebrow: 'برچسب بالای تیتر',
    heroTitle: 'تیتر اصلی صفحه',
    intro: 'متن معرفی',
    turnaround: 'زمان‌بندی و شرایط',
    efluteNote: 'یادداشت فنی ایفلوت',
    ctaLabel: 'متن دکمه اقدام',
    whyTitle: 'عنوان مزایا',
    whyItems: 'موارد مزایا',
    caseTitle: 'عنوان نمونه واقعی',
    caseBody: 'توضیح نمونه واقعی',
    whiteDisclaimer: 'توضیح ماکت سفید',
    stepsTitle: 'عنوان مراحل',
    steps: 'مراحل انجام کار'
  }
  return map[root] || root
}

const mergedFields = computed(() => {
  const keys = liveKeysByLang[activeLang.value] || []
  const nonSeo = keys.filter((k) => !k.startsWith('seo.'))
  return nonSeo.map((k) => ({
    key: k,
    label: k,
    group: getFieldGroup(k),
    multiline: (getField(k) || '').length > 75
  }))
})

const filteredContentFields = computed(() => {
  const q = fieldSearch.value.trim().toLowerCase()
  if (!q) return mergedFields.value
  return mergedFields.value.filter((f) => {
    const val = (getField(f.key) || '').toLowerCase()
    return f.key.toLowerCase().includes(q) || f.group.toLowerCase().includes(q) || val.includes(q)
  })
})

const pageAnalytics = computed(() => {
  const targetUrl = slugToPublicPath(activeSlug.value)
  const list = trafficData.value?.page_interactions || []
  const found = list.find((p: any) => p.url === targetUrl || p.url === `${targetUrl}/`)
  const views = found?.views || 0
  const taps = found?.taps || 0
  return {
    views,
    taps,
    dwellSec: found?.dwell_sec || 0,
    ctr: views > 0 ? Math.round((taps / views) * 100) : 0
  }
})

function flattenStrings(obj: any, prefix = '', out: Record<string, string> = {}): Record<string, string> {
  if (!obj || typeof obj !== 'object') return out
  for (const [k, v] of Object.entries(obj)) {
    const nextKey = prefix ? `${prefix}.${k}` : k
    if (typeof v === 'string') {
      out[nextKey] = v
    } else if (Array.isArray(v)) {
      v.forEach((item, idx) => {
        if (typeof item === 'string') out[`${nextKey}.${idx}`] = item
        else if (item && typeof item === 'object') flattenStrings(item, `${nextKey}.${idx}`, out)
      })
    } else if (v && typeof v === 'object') {
      flattenStrings(v, nextKey, out)
    }
  }
  return out
}

async function loadLiveSlugContent(slug: string) {
  loadingLive.value = true
  try {
    const res = await $fetch<any>(`/api/content/${encodeURIComponent(slug)}`, { timeout: 6000 })
    const ui = res?.uiData || {}
    const hasLangBuckets = Boolean(ui.fa || ui.FA || ui.en || ui.EN || ui.ar || ui.AR)
    if (hasLangBuckets) {
      for (const lang of ['fa', 'en', 'ar'] as const) {
        const langBlock = ui[lang] || ui[lang.toUpperCase()]
        if (!langBlock || typeof langBlock !== 'object') {
          liveKeysByLang[lang] = []
          continue
        }
        const flat = flattenStrings(langBlock)
        liveKeysByLang[lang] = Object.keys(flat)
        for (const [k, val] of Object.entries(flat)) {
          dataStore[lang][`${slug}.${k}`] = val
        }
      }
    } else {
      const flat = flattenStrings(ui)
      const keys = Object.keys(flat)
      for (const lang of ['fa', 'en', 'ar'] as const) {
        liveKeysByLang[lang] = [...keys]
        for (const [k, val] of Object.entries(flat)) {
          dataStore[lang][`${slug}.${k}`] = val
        }
      }
    }
  } catch (err) {
    console.error('Failed to load live content for', slug, err)
  } finally {
    loadingLive.value = false
  }
}

onMounted(async () => {
  loadLiveSlugContent(activeSlug.value)
  try {
    const tRes: any = await $fetch('/api/analytics/traffic?time_range=all')
    if (tRes?.stats) trafficData.value = tRes.stats
  } catch {}
})

watch(activeSlug, (slug) => loadLiveSlugContent(slug))

async function saveContent() {
  savingContent.value = true
  const currentLangData = dataStore[activeLang.value]
  const prefix = `${activeSlug.value}.`
  const changes: { path: string; value: any }[] = []

  for (const [fullKey, val] of Object.entries(currentLangData)) {
    if (fullKey.startsWith(prefix)) {
      changes.push({ path: fullKey.slice(prefix.length), value: val })
    }
  }

  try {
    await $fetch('/api/admin/ui/save-draft', {
      method: 'POST',
      body: { slug: activeSlug.value, language: activeLang.value, changes }
    })
    clearDraftFromLocalStorage(activeSlug.value)
    invalidatePageUI(activeSlug.value)
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: `تنظیمات و سئوی ${activePage.value.title} (${activeLang.value.toUpperCase()}) ذخیره و منتشر شد.` } }))
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: `خطا در ذخیره: ${err?.message || 'مشکل سرور'}` } }))
  } finally {
    savingContent.value = false
  }
}
</script>
