<!-- components/Footer2.vue -->
<template>
  <footer
    data-admin-slug="footer"
    data-nosnippet
    :dir="isRTL ? 'rtl' : 'ltr'"
    class="bg-najmgreen text-white rounded-t-2xl pt-8 md:pt-10 select-text"
  >
    <!-- Top Centered Brand Logo -->
    <div class="flex justify-center pb-5 md:pb-6">
      <component :is="activeLogoWhite" class="h-9 md:h-11 w-auto transition-transform hover:scale-105" />
    </div>

    <!-- Main 2-Column Responsive Grid -->
    <div class="max-w-screen-xl mx-auto px-4 md:px-8 lg:px-12 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 lg:gap-10 items-start">
      <!-- Left Column: Accordion Navigation, Brand Intro Text, Desktop Trust Badge -->
      <div class="flex flex-col space-y-4 md:space-y-5 w-full max-w-xl mx-auto md:mx-0">
        <!-- Accordion Navigation -->
        <div class="flex flex-col space-y-1.5">
          <BaseFooterAccordion
            v-for="(section, sIdx) in accordionSections"
            :key="section?.id || sIdx"
            :id="section?.id || `sec-${sIdx}`"
            :sectionIndex="sIdx"
            :title="section?.name || ''"
            :items="section?.children || []"
            :modelValue="openAccordionId === (section?.id || `sec-${sIdx}`)"
            @toggle="handleAccordionToggle"
          />
        </div>

        <!-- Brand Story Paragraphs -->
        <div class="pt-3 space-y-2 border-t border-white/10">
          <p
            v-for="(paragraph, index) in localizedParagraphs"
            :key="index"
            class="leading-relaxed font-medium text-d4 text-xs text-white/90 break-words"
            :class="isRTL ? 'text-right' : 'text-left'"
            v-editable="`hero.paragraphs.${index}`"
          >
            {{ paragraph }}
          </p>
        </div>

        <!-- Official Enamad Trust Seal (Desktop) -->
        <div class="hidden md:flex items-center pt-1">
          <a
            referrerpolicy="origin"
            target="_blank"
            rel="noopener"
            href="https://trustseal.enamad.ir/?id=3212046&Code=NbfFL9Y7PKPAyvzmC90cFg0nQj6UOiRC"
            class="inline-flex items-center justify-center rounded-2xl bg-white/95 hover:bg-white p-2.5 shadow-sm ring-1 ring-white/20 text-najmgreen transition-all duration-200 hover:scale-[1.02]"
            :aria-label="tr('نماد اعتماد الکترونیکی چاپ نجم', 'Najm Printing E-Namad Trust Seal', 'شارة الثقة الإلكترونية لمطبعة نجم')"
          >
            <img
              v-show="enamadImgStage < 2"
              referrerpolicy="origin"
              :src="enamadImgStage === 0 ? ENAMAD_PRIMARY_SRC : ENAMAD_FALLBACK_SRC"
              alt=""
              style="cursor:pointer"
              code="NbfFL9Y7PKPAyvzmC90cFg0nQj6UOiRC"
              width="104"
              height="104"
              class="w-[104px] h-[104px] object-contain"
              loading="lazy"
              decoding="async"
              @load="onEnamadImgLoad"
              @error="onEnamadImgError"
            />
            <div v-if="enamadImgStage >= 2" class="w-[104px] h-[104px] flex flex-col items-center justify-center text-center gap-1.5 px-1">
              <span class="w-9 h-9 rounded-xl bg-najmgreen/10 text-najmgreen flex items-center justify-center text-base font-black">✓</span>
              <span class="text-[11px] font-extrabold text-najmgreen leading-tight">{{ tr('نماد اعتماد الکترونیکی', 'E-Namad Verified', 'شارة الثقة') }}</span>
              <span class="text-[9px] text-slate-500 font-bold">{{ tr('مشاهده مجوز', 'Verify Seal', 'تحقق') }}</span>
            </div>
          </a>
        </div>
      </div>

      <!-- Right Column: Contact Details, Map, Mobile Trust Badge -->
      <div class="flex flex-col space-y-4 md:space-y-5 w-full max-w-xl mx-auto md:mx-0">
        <!-- Contact Items List (Fully in-place editable) -->
        <div class="flex flex-col divide-y divide-white/10 text-xs md:text-sm">
          <div
            v-for="(item, index) in contactItemsList"
            :key="index"
            class="flex flex-wrap items-center justify-between py-3 md:py-2.5 gap-x-3 gap-y-1 md:gap-2 min-w-0"
          >
            <span
              class="text-white/95 font-bold font-d4 shrink-0 leading-relaxed"
              v-editable="`contact.items.${index}.name`"
            >
              {{ item?.name || '' }}
            </span>
            <div
              v-if="(item?.slug?.startsWith('tel:') || isPhoneName(item?.name)) && getPhoneLines(item?.value).length > 1"
              class="ms-auto flex flex-col items-end divide-y divide-white/10 font-mono text-emerald-200 tabular-nums"
              dir="ltr"
              v-editable="`contact.items.${index}.value`"
            >
                <a
                  v-for="(line, lIdx) in getPhoneLines(item.value)"
                  :key="lIdx"
                  :href="cleanPhoneUrl(line)"
                  class="min-h-[36px] inline-flex items-center py-1 hover:text-white transition-colors whitespace-nowrap"
                >
                  {{ line }}
                </a>
              </div>
              <div
                v-else-if="item?.slug?.startsWith('tel:') || isPhoneName(item?.name)"
                class="ms-auto flex flex-wrap items-center gap-1.5 min-w-0"
              >
                <a
                  :href="cleanPhoneUrl(item?.value || item?.slug || '')"
                  :dir="isRTL && /الی|إلى/.test(item?.value || '') ? 'rtl' : 'ltr'"
                  class="min-h-[38px] inline-flex items-center py-1 font-mono text-emerald-200 hover:text-white transition-colors whitespace-nowrap tabular-nums"
                  v-editable="`contact.items.${index}.value`"
                >
                  {{ item?.value || '' }}
                </a>
                <template v-if="getPhoneRangeExtensions(item?.value).length > 0">
                  <a
                    v-for="ext in getPhoneRangeExtensions(item?.value)"
                    :key="ext.href"
                    :href="ext.href"
                    :aria-label="ext.ariaLabel"
                    class="min-w-[36px] min-h-[36px] px-2.5 inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/25 border border-white/15 text-xs font-mono text-emerald-100 hover:text-white transition-all active:scale-95"
                  >
                    {{ ext.label }}
                  </a>
                </template>
              </div>
              <a
                v-else-if="item?.slug"
                :href="item.slug"
                :target="item.slug.startsWith('http') ? '_blank' : undefined"
                :rel="item.slug.startsWith('http') ? 'noopener noreferrer' : undefined"
                class="ms-auto min-h-[38px] inline-flex items-center py-1 min-w-0 max-w-full font-mono text-emerald-200 hover:text-white transition-colors truncate"
                dir="ltr"
                v-editable="`contact.items.${index}.value`"
              >
                {{ item?.value || '' }}
              </a>
            <span
              v-else-if="item"
              class="basis-full md:basis-auto md:flex-1 min-w-0 break-words leading-relaxed text-xs md:text-sm text-white/90"
              :class="isRTL ? 'text-right md:text-left' : 'text-left md:text-right'"
              v-editable="`contact.items.${index}.value`"
            >
              <div v-html="item?.value || ''" />
            </span>
          </div>
        </div>

        <!-- Interactive Map Component (Concentric container with uniform padding & reserved min-height to prevent iOS hydration jump) -->
        <div class="w-full p-2 md:p-2.5 rounded-3xl bg-white/5 border border-white/15 shadow-inner min-h-[168px]">
          <ClientOnly>
            <Map />
            <template #fallback>
              <div class="w-full h-[148px] rounded-2xl bg-white/5 animate-pulse" />
            </template>
          </ClientOnly>
        </div>

        <!-- Official Enamad Trust Seal (Mobile) -->
        <div class="flex md:hidden pt-1 justify-center">
          <a
            referrerpolicy="origin"
            target="_blank"
            rel="noopener"
            href="https://trustseal.enamad.ir/?id=3212046&Code=NbfFL9Y7PKPAyvzmC90cFg0nQj6UOiRC"
            class="inline-flex items-center justify-center rounded-2xl bg-white/95 p-2 shadow-sm ring-1 ring-white/20 text-najmgreen"
            :aria-label="tr('نماد اعتماد الکترونیکی چاپ نجم', 'Najm Printing E-Namad Trust Seal', 'شارة الثقة الإلكترونية لمطبعة نجم')"
          >
            <img
              v-show="enamadImgStage < 2"
              referrerpolicy="origin"
              :src="enamadImgStage === 0 ? ENAMAD_PRIMARY_SRC : ENAMAD_FALLBACK_SRC"
              alt=""
              style="cursor:pointer"
              code="NbfFL9Y7PKPAyvzmC90cFg0nQj6UOiRC"
              width="92"
              height="92"
              class="w-[92px] h-[92px] object-contain"
              loading="lazy"
              decoding="async"
              @load="onEnamadImgLoad"
              @error="onEnamadImgError"
            />
            <div v-if="enamadImgStage >= 2" class="w-[92px] h-[92px] flex flex-col items-center justify-center text-center gap-1 px-1">
              <span class="w-8 h-8 rounded-xl bg-najmgreen/10 text-najmgreen flex items-center justify-center text-sm font-black">✓</span>
              <span class="text-[10px] font-extrabold text-najmgreen leading-tight">{{ tr('نماد اعتماد الکترونیکی', 'E-Namad Verified', 'شارة الثقة') }}</span>
            </div>
          </a>
        </div>
      </div>
    </div>

    <!-- Site-wide High-Authority Internal Linking Bar -->
    <div class="mt-6 border-t border-white/10 pt-2">
      <InternalAuthorityPills />
    </div>

    <!-- Bottom Copyright & Brand Bar (Generous iOS bottom-bar & safe-area clearance so nothing is ever clipped) -->
    <div
      class="mt-4 border-t border-white/15 bg-najmgreen"
      :class="[extraBottomSpace ? 'pb-28 sm:pb-32' : 'pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-4']"
    >
      <div class="max-w-screen-xl mx-auto px-4 md:px-8 lg:px-12 py-3 flex flex-col md:flex-row items-center justify-between gap-1.5 md:gap-4 text-xs text-white/80 font-d4 leading-normal">
        <span 
          class="font-normal text-center"
          :class="isRTL ? 'md:text-right' : 'md:text-left'"
          v-editable="'copyright'"
        >
          {{ currentCopyrightText }}
        </span>
        <span class="font-mono text-xs shrink-0 text-center text-white/70 hover:text-white transition-colors tracking-wider" dir="ltr">
          &copy; {{ year }} ChapeNajm
        </span>
      </div>
    </div>

  </footer>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import logoWhiteFa from '~/assets/icons/najm-logo-white.svg'
import logoWhiteEn from '~/assets/icons/najm-logo-white-en.svg'
import logoWhiteAr from '~/assets/icons/najm-logo-white-ar.svg'
import BaseFooterAccordion from '@/components/Base/BaseFooterAccordion.vue'
import InternalAuthorityPills from '~/components/seo/InternalAuthorityPills.vue'
import { useLocale } from '~/composables/useLocale'
import { usePageUI } from '~/composables/ui/usePageUI'
import { useAdminEditable } from '~/composables/useAdminEditable'
import { useMenu } from '~/composables/useMenu'
import { toLocalizedDigits } from '~/utils/digits'
import { getLocalSchema } from '~/composables/ui/schemaRegistry'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Map from '~/components/map.vue'

const props = withDefaults(
  defineProps<{
    extraBottomSpace?: boolean
  }>(),
  {
    extraBottomSpace: false
  }
)

const { language } = useLocale()
const { preloadMenuRoutes } = useMenu()
const isRTL = computed(() => language.value === 'FA' || language.value === 'AR')
const isArabic = computed(() => language.value === 'AR')
const tr = (fa: string, en: string, ar: string) =>
  language.value === 'EN' ? en : language.value === 'AR' ? ar : fa
const ENAMAD_PRIMARY_SRC = 'https://trustseal.enamad.ir/logo.aspx?id=3212046&Code=NbfFL9Y7PKPAyvzmC90cFg0nQj6UOiRC'
const ENAMAD_FALLBACK_SRC = 'https://reg2.enamad.ir/rc/outResource/dist/img/logopng/110.png'
const enamadImgStage = ref(0)
const enamadImgLoaded = ref(false)
const onEnamadImgLoad = () => {
  enamadImgLoaded.value = true
}
const onEnamadImgError = (e: Event) => {
  const src = (e.target as HTMLImageElement | null)?.getAttribute('src') || ''
  if (src === ENAMAD_PRIMARY_SRC && enamadImgStage.value === 0) {
    enamadImgStage.value = 1
  } else if (src === ENAMAD_FALLBACK_SRC && enamadImgStage.value === 1) {
    enamadImgStage.value = 2
  }
}

onMounted(() => {
  setTimeout(() => {
    if (!enamadImgLoaded.value && enamadImgStage.value === 0) {
      enamadImgStage.value = 1
      setTimeout(() => {
        if (!enamadImgLoaded.value && enamadImgStage.value === 1) {
          enamadImgStage.value = 2
        }
      }, 3500)
    }
  }, 4000)
})

// Menu routes preload lazily when the user opens the menu (useMenu.ts),
// avoiding a 20-chunk network waterfall during initial page load.

const activeLogoWhite = computed(() => {
  if (language.value === 'EN') return logoWhiteEn
  if (language.value === 'AR') return logoWhiteAr
  return logoWhiteFa
})

// Connect directly to live content engine with dual local + remote persistence
const { ui } = usePageUI('footer')
useAdminEditable('footer', false)

const fallbackHero = [
  'در دنیای پررقابت امروز، بسته‌بندی دیگر تنها یک محافظ کالا نیست، بلکه شناسنامه بصری برند شماست.',
  'از طراحی ساختاری و مهندسی خطوط تیغ تا چاپ ۵ رنگ افست هایدلبرگ و خدمات تکمیلی مدرن؛ همه زیر یک سقف در مجتمع چاپ و بسته‌بندی نجم.'
]

const fallbackContact = [
  { name: 'تلفن مستقیم', value: '۰۲۱-۶۶۷۹۷۹۱۱ الی ۱۳', slug: 'tel:+982166797911' },
  { name: 'مدیریت چاپخانه', value: '۰۹۱۲۶۱۳۹۳۷۴', slug: 'tel:09126139374' },
  { name: 'همراه و مشاوره', value: '۰۹۳۳۳۲۰۴۲۰۳', slug: 'tel:+989333204203' },
  { name: 'واتساپ و سفارشات', value: '۰۹۹۰۳۴۰۰۰۷۴', slug: 'https://wa.me/989903400074' },
  { name: 'نشانی کارخانه', value: 'بزرگراه فتح، نبش کوچه تلفن‌خانه، پلاک ۱۶۶', slug: 'https://maps.app.goo.gl/z4fFFJ4UwzQSuiEDA' },
  { name: 'پست الکترونیک', value: 'info@chapenajm.com', slug: 'mailto:info@chapenajm.com' }
]

const accordionSections = computed(() => {
  const sec = ui.value?.sections
  if (Array.isArray(sec) && sec.length > 0) {
    const valid = sec.filter((s: any) => s && typeof s === 'object')
    if (valid.length > 0) return valid
  }
  const local = getLocalSchema('footer')
  const lang = (language.value || 'FA').toLowerCase()
  const fallbackSecs = local?.[lang]?.sections || local?.['fa']?.sections || []
  return fallbackSecs
})

const localizedParagraphs = computed(() => {
  const p = ui.value?.hero?.paragraphs
  if (Array.isArray(p) && p.length > 0) return p
  return fallbackHero
})

const contactItemsList = computed(() => {
  const items = ui.value?.contact?.items
  if (Array.isArray(items) && items.length > 0) {
    const valid = items.filter((it: any) => it && typeof it === 'object')
    if (valid.length > 0) return valid
  }
  return fallbackContact
})

const currentCopyrightText = computed(() => {
  if (ui.value?.copyright) return ui.value.copyright
  if (isArabic.value) return 'جميع الحقوق محفوظة لمجمع نجم المتخصص للطباعة والتغليف الصناعي.'
  if (isRTL.value) return 'تمامی حقوق متعلق به مجتمع چاپ و بسته‌بندی نجم می‌باشد.'
  return 'All rights reserved by Najm Printing and Packaging Complex.'
})

const openAccordionId = ref<string | null>(null)

function handleAccordionToggle(id: string) {
  openAccordionId.value = openAccordionId.value === id ? null : id
}

function isPhoneName(name?: string): boolean {
  if (!name) return false
  const lower = name.toLowerCase()
  return name.includes('تلفن') || name.includes('همراه') || name.includes('فکس') || lower.includes('phone') || lower.includes('tel') || lower.includes('fax') || name.includes('هاتف')
}

function getPhoneLines(value: any): string[] {
  if (!value) return []
  if (Array.isArray(value)) return value.map(v => String(v).trim()).filter(Boolean)
  if (typeof value === 'string') {
    const lines = value.split(/\r?\n/).map(s => s.trim()).filter(Boolean)
    return lines.length > 0 ? lines : [value]
  }
  return []
}

function cleanPhoneUrl(phone: string): string {
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
  let res = phone
  persianDigits.forEach((d, i) => { res = res.replaceAll(d, String(i)) })
  arabicDigits.forEach((d, i) => { res = res.replaceAll(d, String(i)) })
  // Strip trailing range suffix such as "-3" in "+98 21 6679 7911-3"
  res = res.replace(/\s*-\s*\d{1,2}(?=\s|$)/, '')
  const match = res.match(/(\+?\d[\d\s-]{5,}\d)/)
  if (match) {
    let num = match[1].replace(/[\s-]/g, '')
    if (num.endsWith('667979113')) num = num.slice(0, -1)
    return 'tel:' + num
  }
  return 'tel:' + res.replace(/[^\d+]/g, '')
}

function getPhoneRangeExtensions(value?: string): Array<{ label: string; href: string; ariaLabel: string }> {
  if (!value || typeof value !== 'string') return []
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
  let ascii = value
  persianDigits.forEach((d, i) => { ascii = ascii.replaceAll(d, String(i)) })
  arabicDigits.forEach((d, i) => { ascii = ascii.replaceAll(d, String(i)) })

  // Match base number + range like "021-66797911 الی 13" or "+98 21 6679 7911-3"
  const baseMatch = ascii.match(/(\+?\d[\d\s-]{5,}\d)/)
  const rangeMatch = ascii.match(/(?:الی|تا|-|–|to)\s*(\d{1,2})\s*$/i)
  if (!baseMatch || !rangeMatch) return []

  const cleanBase = baseMatch[1].replace(/[\s-]/g, '')
  const endSuffix = rangeMatch[1]
  const startTail = cleanBase.slice(-endSuffix.length)
  const startNum = parseInt(startTail, 10)
  const endNum = parseInt(endSuffix, 10)
  if (Number.isNaN(startNum) || Number.isNaN(endNum) || endNum <= startNum || endNum - startNum > 5) {
    return []
  }

  const prefix = cleanBase.slice(0, cleanBase.length - endSuffix.length)
  const out: Array<{ label: string; href: string; ariaLabel: string }> = []
  for (let n = startNum + 1; n <= endNum; n++) {
    const padded = String(n).padStart(endSuffix.length, '0')
    const fullNumber = `${prefix}${padded}`
    const localizedLabel = language.value === 'EN' ? padded : toLocalizedDigits(padded, language.value)
    out.push({
      label: localizedLabel,
      href: `tel:${fullNumber}`,
      ariaLabel: fullNumber
    })
  }
  return out
}

const year = new Date().getFullYear()
</script>

<style scoped>
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-thumb {
  background: #ffffff55;
  border-radius: 3px;
}
</style>