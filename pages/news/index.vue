<!-- pages/news/index.vue -->
<template>
  <div dir="rtl" class="min-h-screen bg-najmback pb-28 text-gray-800">
    <!-- Header -->
    <header class="pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center space-y-4">
      <span class="inline-block px-4 py-1.5 rounded-full text-xs font-bold bg-najmgreen/10 text-najmgreen border border-najmgreen/20 text-d4">
        اخبار و رویدادهای مجتمع چاپ نجم
      </span>
      <h1 class="text-3xl sm:text-5xl font-extrabold text-gray-900 leading-tight text-d4">
        آخرین اخبار و اطلاعیه‌های صنعتی
      </h1>
      <p class="text-xs sm:text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">
        گزارش حضور در نمایشگاه‌های بین‌المللی چاپ و بسته‌بندی، تجهیز خطوط تولید جدید و توسعه ناوگان لجستیک مجتمع نجم.
      </p>
    </header>

    <!-- News Grid / Empty State -->
    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div v-if="newsList.length === 0" class="bg-white rounded-3xl p-10 sm:p-16 text-center border border-najmborder/40 shadow-xs max-w-2xl mx-auto space-y-4">
        <div class="w-14 h-14 rounded-2xl bg-najmgrey text-najmgreen flex items-center justify-center mx-auto">
          <Icon name="mdi:newspaper-variant-outline" class="w-7 h-7" />
        </div>
        <h2 class="text-lg sm:text-xl font-bold text-gray-900 text-d4">
          در حال حاضر خبر جدیدی منتشر نشده است
        </h2>
        <p class="text-xs sm:text-sm text-gray-500 leading-relaxed">
          اخبار رسمی، اطلاعیه‌های نمایشگاهی و گزارش‌های توسعهٔ خطوط تولید مجتمع چاپ و بسته‌بندی نجم به‌زودی در این صفحه منتشر خواهد شد.
        </p>
        <div class="pt-2">
          <NuxtLink
            to="/contact"
            class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-najmgreen text-white text-xs font-bold hover:bg-emerald-800 transition"
          >
            <span>ارتباط با روابط عمومی و فروش</span>
          </NuxtLink>
        </div>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <article
          v-for="item in newsList"
          :key="item.id"
          class="bg-white rounded-3xl overflow-hidden shadow-xs border border-najmborder/40 hover:shadow-md hover:border-najmgreen transition-all duration-300 flex flex-col justify-between group"
        >
          <div class="space-y-4">
            <!-- News Thumbnail -->
            <NuxtLink :to="`/news/${item.slug}`" class="block aspect-[16/10] overflow-hidden bg-gray-100 relative">
              <img
                :src="item.image"
                :alt="item.title"
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
              <span class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-najmgreen text-white text-[10px] font-bold text-d4 shadow-xs">
                {{ item.category }}
              </span>
            </NuxtLink>

            <!-- News Details -->
            <div class="p-6 pt-0 space-y-3 text-right">
              <div class="flex items-center gap-2 text-[11px] text-gray-400 font-mono">
                <Icon name="mdi:calendar-outline" class="w-3.5 h-3.5" />
                <span>{{ item.date }}</span>
              </div>

              <h2 class="text-base sm:text-lg font-bold text-gray-900 text-d4 group-hover:text-najmgreen transition-colors leading-snug">
                <NuxtLink :to="`/news/${item.slug}`">
                  {{ item.title }}
                </NuxtLink>
              </h2>

              <p class="text-xs text-gray-500 line-clamp-3 leading-relaxed">
                {{ item.excerpt }}
              </p>
            </div>
          </div>

          <!-- Card Action -->
          <div class="px-6 pb-6 pt-2 flex items-center justify-between border-t border-gray-100 text-xs font-bold text-najmgreen text-d4">
            <NuxtLink :to="`/news/${item.slug}`" class="hover:underline flex items-center gap-1">
              <span>مشاهده بیانیه کامل</span>
              <Icon name="mdi:arrow-left" class="w-4 h-4" />
            </NuxtLink>
          </div>
        </article>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { useAppSeo } from '~/composables/useAppSeo'

definePageMeta({
  name: 'اخبار و رویدادها - چاپ نجم',
  layout: 'default'
})

useAppSeo({
  title: 'اخبار و اطلاعیه‌های صنعتی مجتمع چاپ و بسته‌بندی نجم',
  description: 'گزارش حضور در نمایشگاه‌های بین‌المللی چاپ و بسته‌بندی، تجهیز خطوط تولید جدید و توسعه ناوگان لجستیک مجتمع نجم.',
  type: 'website',
  slug: 'news'
})

const newsList: Array<{
  id: number
  slug: string
  title: string
  excerpt: string
  category: string
  image: string
  date: string
}> = []
</script>
