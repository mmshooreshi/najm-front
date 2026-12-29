<!-- pages/about/index.vue -->
<template>
  <div :dir="isRTL ? 'rtl' : 'ltr'" class="min-h-[100svh] bg-najmback text-gray-800 relative w-full overflow-x-clip">
    <!-- Smart Full-Width Sub-Nav Bar -->
    <Teleport to="body" :disabled="!isMounted">
      <div
        ref="subnavHeaderRef"
        :dir="isRTL ? 'rtl' : 'ltr'"
        class="fixed inset-x-0 z-40 bg-white/90 backdrop-blur-xl border-b border-gray-200/70 shadow-xs py-2 px-0 md:px-6"
        :class="[
          isMounted ? 'transition-[top] duration-300 ease-out' : '',
          headerHidden ? 'top-0' : 'top-16 sm:top-20'
        ]"
      >
        <div class="relative max-w-7xl mx-auto flex justify-center">
          <nav
            ref="subnavRef"
            class="najm-subnav flex items-center gap-1 sm:gap-2 overflow-x-auto px-2 py-0.5 scroll-smooth max-w-full"
          >
            <button
              v-for="item in sections"
              :key="item.id"
              :id="`nav-btn-${item.id}`"
              @click="scrollToSection(item.id)"
              class="px-3.5 sm:px-5 py-1.5 text-xs sm:text-[13px] text-d4 rounded-full transition-all duration-200 cursor-pointer whitespace-nowrap active:scale-95 select-none shrink-0"
              :class="[
                activeSection === item.id
                  ? 'bg-najmgreen text-white shadow-xs font-bold scale-[1.02]'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-black/5 font-medium'
              ]"
            >
              {{ item.label }}
            </button>
          </nav>
          <div
            ref="scrollbarRef"
            class="najm-scrollbar"
            aria-hidden="true"
          >
            <div
              ref="scrollbarThumbRef"
              class="najm-scrollbar-thumb"
            ></div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Main Editorial Container -->
    <main class="pt-16 sm:pt-20 pb-20 sm:pb-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-14 sm:space-y-28">
      <!-- Section 1: Hero & Vision (Scale & Staff) -->
      <section id="vision" class="scroll-mt-28 space-y-8 sm:space-y-10">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
          <!-- Text Lead -->
          <div class="lg:col-span-6 space-y-4 sm:space-y-6" :class="isRTL ? 'text-right' : 'text-left'">
            <span
              class="inline-block px-3.5 py-1 rounded-full text-xs font-bold bg-najmgreen/10 text-najmgreen text-d4 break-words"
              v-editable="'badge'"
            >
              {{ ui?.badge || 'درباره مجتمع چاپ و بسته‌بندی نجم' }}
            </span>
            <h1
              class="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 leading-[1.45] sm:leading-snug text-d4 break-words"
              v-editable="'title'"
            >
              {{ ui?.title || 'نوآوری در چاپ افست، مهندسی در ساختار بسته‌بندی' }}
            </h1>
            <p
              class="text-xs sm:text-sm lg:text-base text-gray-600 leading-relaxed break-words"
              v-editable="'story'"
            >
              {{ ui?.story || 'مجتمع چاپ و بسته‌بندی نجم با پشتوانهٔ بیش از سه دهه تجربهٔ مدیران، تجهیز خطوط پیشرفته افست و سیستم‌های پس از چاپ، به‌عنوان بازوی اجرایی برندهای دارویی، آرایشی، غذایی و صادراتی کشور فعالیت می‌کند.' }}
            </p>
            
            <!-- Typographic Key Metrics -->
            <div class="grid grid-cols-1 xs:grid-cols-3 sm:grid-cols-3 gap-2.5 sm:gap-6 pt-4 sm:pt-6 border-t border-gray-200 text-center" :class="isRTL ? 'sm:text-right' : 'sm:text-left'">
              <div class="flex sm:block items-center justify-between sm:space-y-1 px-4 py-2.5 sm:p-0 rounded-2xl bg-white/80 sm:bg-transparent border sm:border-0 border-gray-100">
                <div class="text-base sm:text-2xl lg:text-3xl font-extrabold text-najmgreen text-d4 break-words" v-editable="'metrics.0.value'">{{ ui?.metrics?.[0]?.value || '+۳۰ سال' }}</div>
                <div class="text-xs text-gray-500 break-words" v-editable="'metrics.0.label'">{{ ui?.metrics?.[0]?.label || 'تجربهٔ مدیران' }}</div>
              </div>
              <div class="flex sm:block items-center justify-between sm:space-y-1 px-4 py-2.5 sm:p-0 rounded-2xl bg-white/80 sm:bg-transparent border sm:border-0 border-gray-100">
                <div class="text-base sm:text-2xl lg:text-3xl font-extrabold text-najmgreen text-d4 break-words" v-editable="'metrics.1.value'">{{ ui?.metrics?.[1]?.value || 'چاپ و بسته‌بندی' }}</div>
                <div class="text-xs text-gray-500 break-words" v-editable="'metrics.1.label'">{{ ui?.metrics?.[1]?.label || 'خدمات یکپارچه زیر یک سقف' }}</div>
              </div>
              <div class="flex sm:block items-center justify-between sm:space-y-1 px-4 py-2.5 sm:p-0 rounded-2xl bg-white/80 sm:bg-transparent border sm:border-0 border-gray-100">
                <div class="text-base sm:text-2xl lg:text-3xl font-extrabold text-najmgreen text-d4 break-words" v-editable="'metrics.2.value'">{{ ui?.metrics?.[2]?.value || 'کنترل رنگ' }}</div>
                <div class="text-xs text-gray-500 break-words" v-editable="'metrics.2.label'">{{ ui?.metrics?.[2]?.label || 'انطباق رنگی' }}</div>
              </div>
            </div>
          </div>

          <!-- Hero Visual Placeholder (watermarked stock staff photo removed until real photo arrives) -->
          <div class="lg:col-span-6">
            <div class="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-md sm:shadow-xl aspect-[4/3] sm:aspect-[16/11] bg-gradient-to-br from-najmgreen to-emerald-900 flex items-center justify-center p-8 text-center">
              <div class="space-y-2.5 text-white">
                <Icon name="mdi:factory" class="w-12 h-12 mx-auto text-emerald-200/80" />
                <div class="text-sm sm:text-base font-bold text-d4" v-editable="'heroStaffTitle'">{{ ui?.heroStaffTitle || tr('تیم متخصص مهندسی چاپ و تولید', 'Technical Printing & Production Engineering Team', 'فريق هندسة الطباعة والإنتاج المتخصص') }}</div>
                <div class="text-xs text-white/75" v-editable="'heroStaffSub'">{{ ui?.heroStaffSub || tr('مجتمع تخصصی چاپ و بسته‌بندی نجم · تأسیس ۱۳۹۳', 'Najm Printing & Packaging Complex · Est. 2014', 'مجمع نجم المتخصص للطباعة والتغليف · تأسس ٢٠١٤') }}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 2: Board of Directors -->
      <section id="story" class="scroll-mt-32 pt-2 space-y-8 sm:space-y-10">
        <div class="space-y-2.5 sm:space-y-3 max-w-2xl" :class="isRTL ? 'text-right' : 'text-left'">
          <span class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-najmgrey text-gray-800 text-d4" v-editable="'teamBadge'">
            {{ ui?.teamBadge || tr('هیئت مدیره', 'Board of Directors', 'مجلس الإدارة') }}
          </span>
          <h2 class="text-2xl sm:text-4xl font-extrabold text-gray-900 text-d4 leading-snug" v-editable="'teamTitle'">
            {{ ui?.teamTitle || tr('هیئت مدیره مجتمع چاپ و بسته‌بندی نجم', 'Board of Directors', 'مجلس إدارة مجمع نجم للطباعة والتغليف') }}
          </h2>
          <p class="text-xs sm:text-sm text-gray-600 leading-relaxed" v-editable="'teamDescription'">
            {{ ui?.teamDescription || tr('اعضای هیئت مدیره و مدیران ارشد مجتمع چاپ و بسته‌بندی نجم.', 'Board members and executive leadership of Najm Printing & Packaging Complex.', 'أعضاء مجلس الإدارة والقيادة التنفيذية في مجمع نجم للطباعة والتغليف.') }}
          </p>
        </div>

        <!-- Board of Directors Showcase -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          <div
            v-for="(person, pIdx) in (ui?.team || defaultTeam)"
            :key="pIdx"
            class="relative space-y-3 group"
            :class="teamCardOrderClass(person, pIdx)"
          >
            <!-- Team Member Action [+] / [-] -->
            <AdminArrayItemActions path="team" :index="pIdx" />

            <div class="aspect-square rounded-3xl overflow-hidden shadow-sm bg-white relative border border-slate-200/70">
              <picture v-if="person.image" class="w-full h-full block">
                <source
                  v-if="avifTeamImage(person.image)"
                  :srcset="avifTeamImage(person.image)"
                  type="image/avif"
                />
                <img
                  :src="person.image"
                  :alt="person.title"
                  class="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                />
              </picture>
              <div v-else class="w-full h-full flex flex-col items-center justify-center bg-slate-50 text-slate-400 gap-2">
                <svg class="w-12 h-12 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                </svg>
              </div>
            </div>

            <div class="space-y-1.5" :class="isRTL ? 'text-right' : 'text-left'">
              <h3 class="text-base font-bold text-gray-900 text-d4" v-editable="`team.${pIdx}.title`">{{ person.title }}</h3>
              <span
                v-if="person.role"
                class="inline-block px-2.5 py-1 rounded-full bg-najmgreen text-white text-[10px] font-bold text-d4 shadow-xs"
                v-editable="`team.${pIdx}.role`"
              >
                {{ person.role }}
              </span>
            </div>
          </div>

          <AdminAddCardPlaceholder path="team" label="افزودن عضو جدید به هیئت مدیره" />
        </div>
      </section>

      <!-- Section 3: Facilities Showcase -->
      <section id="facility" class="scroll-mt-28 space-y-8 md:space-y-10">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-8">
          <div class="space-y-2 min-w-0" :class="isRTL ? 'text-right' : 'text-left'">
            <span class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-najmgrey text-gray-800 text-d4" v-editable="'facilityBadge'">
              {{ ui?.facilityBadge || 'ناوگان ماشین‌آلات صنعتی' }}
            </span>
            <h2 class="text-2xl md:text-4xl font-extrabold text-gray-900 text-d4 leading-snug" v-editable="'facilityTitle'">
              {{ ui?.facilityTitle || 'تجهیزات مدرن چاپ افست و خطوط تکمیلی' }}
            </h2>
          </div>
          <div class="flex flex-col gap-2.5 max-w-md shrink-0" :class="isRTL ? 'items-start text-right' : 'items-start text-left'">
            <p class="text-xs md:text-sm text-gray-500 leading-relaxed" v-editable="'facilityDescription'">
              {{ ui?.facilityDescription || 'سرمایه‌گذاری پیوسته در تکنولوژی‌های روز چاپ و پس از چاپ ضامن دقت بالا و سرعت صنعتی در تحویل سفارشات است.' }}
            </p>
            <NuxtLink
              :to="localePath('/facilities')"
              class="inline-flex items-center gap-1.5 text-xs font-bold text-najmgreen hover:text-emerald-900 transition-colors group"
            >
              <span>{{ tr('مشاهده کامل تجهیزات و مشخصات فنی', 'View all equipment & specs', 'عرض جميع التجهيزات والمواصفات الفنية') }}</span>
              <Icon :name="isRTL ? 'mdi:arrow-left' : 'mdi:arrow-right'" class="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-1" />
            </NuxtLink>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">
          <NuxtLink
            v-for="(machine, mIdx) in (ui?.machines || defaultMachines)"
            :key="mIdx"
            :to="localePath('/facilities')"
            class="group block space-y-3.5 transition-transform duration-300 ease-out hover:-translate-y-1 focus:outline-none"
          >
            <div class="relative aspect-[16/10] rounded-2xl md:rounded-3xl overflow-hidden bg-slate-100">
              <img
                v-if="machine.image"
                :src="machine.image"
                :alt="machine.title"
                class="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                loading="lazy"
              />
              <div v-else class="w-full h-full flex items-center justify-center text-slate-300">
                <Icon name="mdi:factory" class="w-10 h-10" />
              </div>
              <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between p-4 sm:p-5">
                <span class="inline-flex items-center gap-1.5 text-xs font-bold text-white translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                  <span>{{ tr('مشخصات فنی دستگاه', 'Machine specs', 'مواصفات الماكينة') }}</span>
                  <Icon :name="isRTL ? 'mdi:arrow-left' : 'mdi:arrow-right'" class="w-4 h-4" />
                </span>
              </div>
            </div>
            <div class="space-y-1" :class="isRTL ? 'text-right' : 'text-left'">
              <span class="text-[11px] font-bold text-najmgreen text-d4 tracking-wide" v-editable="`machines.${mIdx}.brand`">{{ machine.brand }}</span>
              <h3 class="text-[15px] md:text-lg font-bold text-gray-900 text-d4 group-hover:text-najmgreen transition-colors leading-snug" v-editable="`machines.${mIdx}.title`">{{ machine.title }}</h3>
              <p v-if="machine.desc" class="text-xs md:text-[13px] text-gray-500 leading-relaxed" v-editable="`machines.${mIdx}.desc`">{{ machine.desc }}</p>
            </div>
          </NuxtLink>
        </div>
      </section>

      <!-- Section 4: Timeline Evolution (Cardless editorial rail) -->
      <section id="timeline" class="scroll-mt-28 space-y-8 md:space-y-10">
        <div class="space-y-2 max-w-2xl" :class="isRTL ? 'text-right' : 'text-left'">
          <h2 class="text-2xl md:text-4xl font-extrabold text-gray-900 text-d4 leading-snug" v-editable="'timelineTitle'">
            {{ ui?.timelineTitle || 'مسیر تکامل و پیشرفت تکنولوژی نجم' }}
          </h2>
        </div>

        <ol class="relative grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-5 border-gray-200/90" :class="isRTL ? 'border-r-2 lg:border-r-0 lg:border-t-2 pr-6 lg:pr-0 lg:pt-6' : 'border-l-2 lg:border-l-0 lg:border-t-2 pl-6 lg:pl-0 lg:pt-6'">
          <li
            v-for="(t, idx) in (ui?.timeline || defaultTimeline)"
            :key="idx"
            class="relative group space-y-1.5 transition-transform duration-200"
            :class="isRTL ? 'text-right' : 'text-left'"
          >
            <!-- Dot marker sitting cleanly on the rail -->
            <span
              class="absolute w-3 h-3 rounded-full bg-najmgreen ring-4 ring-najmback transition-transform duration-200 group-hover:scale-125"
              :class="isRTL ? '-right-[31px] top-1.5 lg:right-0 lg:-top-[31px]' : '-left-[31px] top-1.5 lg:left-0 lg:-top-[31px]'"
              aria-hidden="true"
            />

            <!-- Timeline Action [+] / [-] -->
            <AdminArrayItemActions path="timeline" :index="idx" />

            <div class="text-xl md:text-2xl font-black text-najmgreen text-d4 leading-none" v-editable="`timeline.${idx}.year`">{{ t.year }}</div>
            <h3 class="text-sm font-bold text-gray-900 text-d4 leading-relaxed pt-1" v-editable="`timeline.${idx}.title`">{{ t.title }}</h3>
            <p v-if="t.desc" class="text-xs text-gray-500 leading-relaxed" v-editable="`timeline.${idx}.desc`">{{ t.desc }}</p>
          </li>

          <AdminAddCardPlaceholder path="timeline" :label="isRTL ? 'افزودن رویداد زمانی جدید' : 'Add New Timeline Event'" />
        </ol>
      </section>

      <!-- Section 5: Consultation CTA Banner -->
      <section id="aboutus" class="scroll-mt-28 bg-najmgreen text-white rounded-3xl md:rounded-[36px] p-6 md:p-10 lg:p-12 shadow-xl flex flex-col lg:flex-row items-center justify-between gap-6 md:gap-8 max-w-full overflow-hidden" :class="isRTL ? 'text-right' : 'text-left'">
        <div class="space-y-3 max-w-2xl min-w-0 w-full lg:w-auto">
          <h2 class="text-xl md:text-3xl font-extrabold text-d4 leading-tight break-words" v-editable="'ctaTitle'">
            {{ ui?.ctaTitle || 'آماده‌اید بسته‌بندی محصول خود را به سطح بالاتری ببرید؟' }}
          </h2>
          <p class="text-xs md:text-sm text-emerald-100/90 leading-relaxed break-words" v-editable="'ctaDescription'">
            {{ ui?.ctaDescription || 'با مهندسان ساختار و کارشناسان رنگ نجم مشورت کنید و نمونه اولیه فیزیکی رایگان دریافت نمایید.' }}
          </p>
        </div>
        <div class="flex flex-col md:flex-row gap-3 w-full lg:w-auto shrink-0 min-w-0">
          <NuxtLink
            :to="localePath('/consultation')"
            class="px-5 md:px-8 py-3.5 md:py-4 rounded-2xl bg-white text-najmgreen font-bold text-xs md:text-sm hover:bg-emerald-50 transition text-center shadow-xs text-d4 w-full md:w-auto break-words md:whitespace-nowrap select-none"
            v-editable="'ctaBtn'"
          >
            {{ ui?.ctaBtn || (isRTL ? 'درخواست مشاوره و استعلام فنی' : 'Request Technical Consultation') }}
          </NuxtLink>
          <NuxtLink
            :to="localePath('/catalog')"
            class="px-5 md:px-8 py-3.5 md:py-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs md:text-sm transition text-center border border-white/20 text-d4 w-full md:w-auto break-words md:whitespace-nowrap select-none"
            v-editable="'ctaCatalogBtn'"
          >
            {{ ui?.ctaCatalogBtn || (isRTL ? 'دانلود کاتالوگ جامع' : 'Download Full Catalog') }}
          </NuxtLink>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { usePageUI } from '~/composables/ui/usePageUI'
import { useAdminEditable } from '~/composables/useAdminEditable'
import { useLocale } from '~/composables/useLocale'
import { useScrollDirection } from '~/composables/useScrollDirection'
import { scrollDirection } from '~/composables/useScrollStore'

definePageMeta({
  name: 'درباره ما - چاپ و بسته‌بندی نجم',
  layout: 'default'
})

const { language, localePath } = useLocale()
const isRTL = computed(() => language.value === 'FA' || language.value === 'AR')
const tr = (fa: string, en: string, ar: string) =>
  language.value === 'EN' ? en : language.value === 'AR' ? ar : fa

const { ui, allUi } = usePageUI('about')
useAdminEditable('about', allUi)

useAppSeo({
  title: {
    fa: 'درباره ما | مجتمع چاپ و بسته‌بندی نجم',
    en: 'About Us | Najm Printing & Packaging',
    ar: 'حول الشركة | مجمع نجم للطباعة والتغليف'
  },
  description: {
    fa: 'آشنایی با مجتمع چاپ و بسته‌بندی نجم، تأسیس ۱۳۹۳، اعضای هیئت مدیره، تجهیزات چاپ افست و رویکرد مهندسی در ساختار بسته‌بندی.',
    en: 'Learn about Najm Printing & Packaging Complex, 25+ years of excellence, advanced packaging engineering, and commitment to global quality standards.',
    ar: 'تعرف على مسيرة مجمع نجم للطباعة والتغليف الممتدة لأكثر من ٢٥ عاماً، رؤيتنا الهندسية في صناعة الكرتون، والتزامنا بأعلى معايير الجودة العالمية.'
  },
  slug: '/about',
  breadcrumbs: [
    { name: 'خانه', url: 'https://chapenajm.com' },
    { name: 'درباره ما', url: 'https://chapenajm.com/about' }
  ]
})

const sections = computed(() => ui.value?.nav || [
  { id: 'vision', label: 'معرفی' },
  { id: 'story', label: 'تیم فنی' },
  { id: 'facility', label: 'ماشین‌آلات' },
  { id: 'timeline', label: 'مسیر تکامل' },
  { id: 'aboutus', label: 'بازدید' }
])

function avifTeamImage(src?: string): string {
  if (!src) return ''
  const [base, query] = src.split('?')
  if (
    base === '/images/about/person-1.png' ||
    base === '/images/about/person-2.png' ||
    base === '/images/about/person-3.png' ||
    base === '/images/about/person-4.png'
  ) {
    return `${base.replace(/\.png$/i, '.avif')}${query ? `?${query}` : ''}`
  }
  return ''
}

function teamCardOrderClass(person: { title?: string; role?: string }, idx: number): string {
  const t = (person?.title || '').trim()
  // Mobile (2-col): Row 1 = Masoud Darvish-Tavangar + Abdol-Samad Ghaffari; Row 2 = Saeed + Masoud Ghaffari
  // Desktop (4-col): Preserve original order (Masoud Tavangar, Saeed Tavangar, Abdol-Samad Ghaffari, Masoud Ghaffari)
  if (t.includes('مسعود') && (t.includes('توانگر') || t.includes('توانغر'))) return 'order-1 lg:order-1'
  if (t.includes('Masoud') && t.includes('Tavangar')) return 'order-1 lg:order-1'
  if (t.includes('سعید') || t.includes('سعيد') || t.includes('Saeed')) return 'order-3 lg:order-2'
  if (t.includes('عبدالصمد') || t.includes('عبد الصمد') || t.includes('Abdol-Samad')) return 'order-2 lg:order-3'
  if (t.includes('مسعود') && (t.includes('غفاری') || t.includes('غفاري'))) return 'order-4 lg:order-4'
  if (t.includes('Masoud') && t.includes('Ghaffari')) return 'order-4 lg:order-4'
  return `order-${idx + 1} lg:order-${idx + 1}`
}

const defaultTeam = [
  {
    role: 'مدیرعامل',
    title: 'مسعود درویش‌توانگر',
    desc: '',
    image: '/images/about/person-1.png?v=20261227'
  },
  {
    role: 'مدیر مجتمع',
    title: 'سعید درویش‌توانگر',
    desc: '',
    image: '/images/about/person-2.png?v=20261227'
  },
  {
    role: 'رئیس هیئت مدیره',
    title: 'عبدالصمد غفاری',
    desc: '',
    image: '/images/about/person-4.png?v=20261227'
  },
  {
    role: 'نایب رئیس هیئت مدیره',
    title: 'مسعود غفاری',
    desc: '',
    image: '/images/about/person-3.png?v=20261228'
  }
]

const defaultMachines = [
  {
    brand: 'HEIDELBERG SPEEDMASTER',
    title: 'ماشین چاپ افست دو ورقی هایدلبرگ اسپیدمستر، پنج رنگ',
    desc: 'دو ورقی، ۵ رنگ (رنگ پنجم برای رنگ اختصاصی برند). مناسب چاپ جعبه، کاتالوگ، بروشور و لیبل.',
    image: '/images/sections/facilities/do-varaghi-1.webp'
  },
  {
    brand: 'MAN ROLAND 700',
    title: 'ماشین چاپ افست چهار و نیم ورقی رولند ۷۰۰، چهار رنگ',
    desc: 'ساخت آلمان، سال ۲۰۰۶؛ حداکثر ابعاد ورق ۷۴ در ۱۰۴ سانتی‌متر، مناسب جعبه، کاتالوگ و تیراژهای بالا.',
    image: '/images/sections/facilities/roland-700.webp'
  },
  {
    brand: 'HEIDELBERG TRENDSETTER 3244',
    title: 'دستگاه لیتوگرافی (کامپیوتر به زینک) هایدلبرگ ترندستر ۳۲۴۴',
    desc: 'طرح تأییدشده را بدون فیلم و با لیزر حرارتی مستقیم روی زینک می‌زند و همان‌جا آماده چاپ می‌شود.',
    image: '/images/sections/facilities/litografi.webp'
  },
  {
    brand: 'POLAR MOHR 115 EMC',
    title: 'دستگاه برش صنعتی پلار ۱۱۵',
    desc: 'ساخت آلمان، عرض برش ۱۱۵ سانتی‌متر، سیستم کنترل دیجیتال برنامه‌پذیر.',
    image: '/images/sections/facilities/polar-115.avif'
  }
]

const defaultTimeline = [
  { year: '۱۳۹۳', title: 'تأسیس با یک دستگاه چاپ دو ورقی و دستگاه صحافی', desc: '' },
  { year: '۱۳۹۵', title: 'اضافه شدن دومین دستگاه چاپ دو ورقی', desc: '' },
  { year: '۱۳۹۶', title: 'اضافه شدن دستگاه سلفون', desc: '' },
  { year: '۱۳۹۷', title: 'اضافه شدن دستگاه چاپ چهار و نیم ورقی', desc: '' },
  { year: '۱۴۰۵', title: 'استمرار در ارائهٔ بهترین کیفیت چاپ', desc: '' }
]

const isMounted = ref(false)
const subnavHeaderRef = ref<HTMLElement | null>(null)
const subnavRef = ref<HTMLElement | null>(null)
const scrollbarRef = ref<HTMLElement | null>(null)
const scrollbarThumbRef = ref<HTMLElement | null>(null)
const { direction } = useScrollDirection()
const scrollY = ref(0)
const headerHidden = computed(() => direction.value === 'down' && scrollY.value > 80)

const activeSection = ref('vision')
let isNavBypassing = false
let navBypassTimer: ReturnType<typeof setTimeout> | null = null

function cancelNavBypass() {
  if (isNavBypassing) {
    isNavBypassing = false
    if (navBypassTimer) {
      clearTimeout(navBypassTimer)
      navBypassTimer = null
    }
  }
}

let scrollTicking = false
function handleScrollDirection() {
  if (typeof window === 'undefined' || scrollTicking) return
  scrollTicking = true
  window.requestAnimationFrame(() => {
    scrollY.value = window.scrollY
    scrollTicking = false
  })
}

function scrollToSection(id: string) {
  const el = document.getElementById(id)
  if (!el) return

  isNavBypassing = true
  activeSection.value = id

  // 1. Batch read DOM layout properties FIRST (avoids forced reflow layout thrashing)
  const targetAbsoluteY = el.getBoundingClientRect().top + window.scrollY
  const currentScrollY = window.scrollY
  const isScrollingUp = targetAbsoluteY < currentScrollY

  // Main header height: 64px on mobile (< 640px), 80px on desktop (>= 640px)
  const isSmUp = typeof window !== 'undefined' && window.innerWidth >= 640
  const mainHeaderHeight = isSmUp ? 80 : 64
  const subnavHeight = subnavHeaderRef.value?.offsetHeight ?? (isSmUp ? 56 : 48)

  // 2. Predict resting state at destination:
  // - When scrolling UP (or target is near top < 80px), main header will be revealed
  // - When scrolling DOWN, main header will be hidden
  let effectiveHeaderOffset: number
  if (isScrollingUp || targetAbsoluteY < 80) {
    effectiveHeaderOffset = mainHeaderHeight + subnavHeight
    direction.value = 'up'
    scrollDirection.value = 'up'
  } else {
    effectiveHeaderOffset = subnavHeight
    direction.value = 'down'
    scrollDirection.value = 'down'
  }

  const y = targetAbsoluteY - effectiveHeaderOffset - 16

  // 3. Batch DOM writes / scrolls AFTER reading
  window.scrollTo({
    top: Math.max(0, y),
    behavior: 'smooth'
  })

  const btn = document.getElementById(`nav-btn-${id}`)
  btn?.scrollIntoView({
    behavior: 'smooth',
    inline: 'center',
    block: 'nearest'
  })

  if (navBypassTimer) clearTimeout(navBypassTimer)
  navBypassTimer = setTimeout(() => {
    isNavBypassing = false
  }, 1000)
}

function updateSubnavScrollbar() {
  const nav = subnavRef.value
  const track = scrollbarRef.value
  const thumb = scrollbarThumbRef.value

  if (!nav || !track || !thumb) return

  const { scrollWidth, clientWidth } = nav
  const maxScroll = scrollWidth - clientWidth

  // No scrollbar needed
  if (maxScroll <= 1) {
    track.style.display = 'none'
    return
  }

  track.style.display = 'block'

  const trackWidth = track.clientWidth

  // Thumb represents the visible portion of the content
  const thumbWidth = Math.max(
    28,
    (clientWidth / scrollWidth) * trackWidth
  )

  const maxThumbTravel = trackWidth - thumbWidth
  if (maxThumbTravel <= 0) return

  const raw = Math.abs(nav.scrollLeft)
  const scrollRatio = Math.min(1, Math.max(0, raw / maxScroll))

  // In RTL, start is right (maxThumbTravel) and end is left (0)
  // In LTR, start is left (0) and end is right (maxThumbTravel)
  const thumbX = isRTL.value
    ? (1 - scrollRatio) * maxThumbTravel
    : scrollRatio * maxThumbTravel

  thumb.style.width = `${thumbWidth}px`
  thumb.style.transform = `translateX(${thumbX}px)`
}

let isDraggingScrollbar = false
let dragStartX = 0
let dragStartScrollLeft = 0

function startScrollbarDrag(event: PointerEvent) {
  const nav = subnavRef.value
  const thumb = scrollbarThumbRef.value

  if (!nav || !thumb) return

  isDraggingScrollbar = true

  dragStartX = event.clientX
  dragStartScrollLeft = nav.scrollLeft

  thumb.setPointerCapture(event.pointerId)
  event.preventDefault()
}

function moveScrollbarDrag(event: PointerEvent) {
  if (!isDraggingScrollbar) return

  const nav = subnavRef.value
  const track = scrollbarRef.value
  const thumb = scrollbarThumbRef.value

  if (!nav || !track || !thumb) return

  const trackWidth = track.clientWidth
  const thumbWidth = thumb.offsetWidth
  const maxThumbTravel = trackWidth - thumbWidth

  if (maxThumbTravel <= 0) return

  const deltaX = event.clientX - dragStartX
  const maxScroll = nav.scrollWidth - nav.clientWidth
  const scrollDelta = (deltaX / maxThumbTravel) * maxScroll

  nav.scrollLeft = dragStartScrollLeft + scrollDelta
  updateSubnavScrollbar()
}

function endScrollbarDrag() {
  isDraggingScrollbar = false
}

onMounted(async () => {
  await nextTick()
  if (typeof window !== 'undefined') {
    scrollY.value = window.scrollY
    window.addEventListener('scroll', handleScrollDirection, { passive: true })
  }
  isMounted.value = true

  const observer = new IntersectionObserver(
    entries => {
      // When user clicked a nav button, ignore intermediate sections so they don't get colorized
      if (isNavBypassing) return

      entries.forEach(entry => {
        if (entry.isIntersecting) {
          if (activeSection.value !== entry.target.id) {
            activeSection.value = entry.target.id
            const btn = document.getElementById(`nav-btn-${entry.target.id}`)
            btn?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
          }
        }
      })
    },
    { rootMargin: '-20% 0px -60% 0px' }
  )

  sections.value.forEach(s => {
    const el = document.getElementById(s.id)
    if (el) observer.observe(el)
  })

  if (typeof window !== 'undefined') {
    window.addEventListener('wheel', cancelNavBypass, { passive: true })
    window.addEventListener('touchmove', cancelNavBypass, { passive: true })
  }

  const nav = subnavRef.value
  const thumb = scrollbarThumbRef.value

  if (nav) {
    nav.addEventListener('scroll', updateSubnavScrollbar, {
      passive: true
    })
  }

  if (thumb) {
    thumb.addEventListener(
      'pointerdown',
      startScrollbarDrag
    )

    thumb.addEventListener(
      'pointermove',
      moveScrollbarDrag
    )

    thumb.addEventListener(
      'pointerup',
      endScrollbarDrag
    )

    thumb.addEventListener(
      'pointercancel',
      endScrollbarDrag
    )
  }

  window.addEventListener(
    'resize',
    updateSubnavScrollbar
  )

  await nextTick()

  requestAnimationFrame(() => {
    updateSubnavScrollbar()
  })
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener(
      'scroll',
      handleScrollDirection
    )

    window.removeEventListener(
      'resize',
      updateSubnavScrollbar
    )

    window.removeEventListener(
      'wheel',
      cancelNavBypass
    )

    window.removeEventListener(
      'touchmove',
      cancelNavBypass
    )
  }

  if (navBypassTimer) {
    clearTimeout(navBypassTimer)
    navBypassTimer = null
  }

  const nav = subnavRef.value
  const thumb = scrollbarThumbRef.value

  nav?.removeEventListener(
    'scroll',
    updateSubnavScrollbar
  )

  thumb?.removeEventListener(
    'pointerdown',
    startScrollbarDrag
  )

  thumb?.removeEventListener(
    'pointermove',
    moveScrollbarDrag
  )

  thumb?.removeEventListener(
    'pointerup',
    endScrollbarDrag
  )

  thumb?.removeEventListener(
    'pointercancel',
    endScrollbarDrag
  )
})
</script>
