<!-- pages/consultation/index.vue -->
<template>
  <div class="consultation-page w-full min-h-[100svh] bg-najmback pt-6 sm:pt-10 pb-16 px-3.5 sm:px-6 lg:px-8" :dir="isRTL ? 'rtl' : 'ltr'">
    <div class="max-w-4xl mx-auto space-y-6 sm:space-y-8">
      <!-- Compact Header & Title -->
      <div class="text-center space-y-2.5 max-w-2xl mx-auto">
        <span
          class="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold bg-emerald-100/80 text-najmgreen border border-emerald-200 shadow-2xs break-words"
          v-editable="'badge'"
        >
          <Icon name="mdi:sparkles" class="w-3.5 h-3.5 shrink-0" />
          {{ ui?.badge || tr('مشاوره تخصصی و مهندسی بسته‌بندی', 'Packaging Engineering Consultation', 'استشارة هندسة التغليف المتخصصة') }}
        </span>
        <h1
          class="text-2xl sm:text-3xl md:text-4xl font-extrabold text-gray-900 text-d4 tracking-tight leading-[1.45] sm:leading-snug break-words"
          v-editable="'title'"
        >
          {{ ui?.title || tr('مشاوره رایگان و استعلام هوشمند پروژه', 'Free Consultation & Smart Project Quote', 'استشارة مجانية وطلب تسعير ذكي للمشروع') }}
        </h1>
        <p
          class="text-xs sm:text-sm text-gray-600 leading-relaxed max-w-xl mx-auto break-words"
          v-editable="'subtitle'"
        >
          {{ ui?.subtitle || tr('طراحی ساختار، انتخاب مقوا و محاسبه دقیق هزینه فرم‌های چاپی با همراهی مهندسان ارشد چاپ نجم.', 'Structural design, paperboard selection, and accurate sheetfed print estimation with Najm senior engineers.', 'التصميم الهيكلي، اختيار نوعية الكرتون، وحساب تكلفة الطباعة بدقة مع كبار مهندسي نجم.') }}
        </p>
      </div>

      <!-- Interactive Multi-Step Consultation Card -->
      <div class="bg-white rounded-3xl sm:rounded-[32px] p-5 sm:p-8 shadow-sm border border-gray-200/80 max-w-3xl mx-auto">
        <!-- Success State -->
        <div v-if="submitted" class="text-center py-10 sm:py-14 space-y-4">
          <div class="w-16 h-16 bg-emerald-100 text-najmgreen rounded-full flex items-center justify-center mx-auto shadow-xs">
            <Icon name="mdi:check-bold" class="w-8 h-8" />
          </div>
          <h2 class="text-xl sm:text-2xl font-extrabold text-gray-900 text-d4" v-editable="'form.successTitle'">
            {{ ui?.form?.successTitle || 'درخواست مشاوره شما با موفقیت ثبت شد!' }}
          </h2>
          <p class="text-xs sm:text-sm text-gray-600 max-w-md mx-auto leading-relaxed" v-editable="'form.successDesc'">
            {{ ui?.form?.successDesc || 'مهندسان فنی چاپ نجم در بازه زمانی انتخابی با شما تماس خواهند گرفت.' }}
          </p>
          <div class="pt-3">
            <button
              @click="resetForm"
              class="px-7 py-3 rounded-2xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold transition shadow-xs cursor-pointer"
            >
              {{ tr('ثبت استعلام جدید', 'Submit Another Inquiry', 'تسجيل طلب جديد') }}
            </button>
          </div>
        </div>

        <!-- Wizard Flow -->
        <div v-else class="space-y-6">
          <!-- Step Progress Tracker -->
          <div class="flex items-center justify-between gap-1.5 sm:gap-3 border-b border-gray-100 pb-4">
            <div
              v-for="s in [1, 2, 3]"
              :key="s"
              @click="canJumpToStep(s) && (currentStep = s)"
              class="flex items-center gap-1.5 sm:gap-2 cursor-pointer transition-all min-w-0"
              :class="[
                currentStep === s
                  ? 'text-najmgreen font-bold'
                  : currentStep > s
                    ? 'text-gray-800 font-medium'
                    : 'text-gray-400 opacity-60'
              ]"
            >
              <span
                class="w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[11px] sm:text-xs font-bold font-mono transition-colors shrink-0"
                :class="[
                  currentStep === s
                    ? 'bg-najmgreen text-white shadow-xs'
                    : currentStep > s
                      ? 'bg-emerald-100 text-najmgreen'
                      : 'bg-gray-100 text-gray-500'
                ]"
              >
                <Icon v-if="currentStep > s" name="mdi:check" class="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span v-else>{{ s }}</span>
              </span>
              <span class="text-[11px] sm:text-xs whitespace-nowrap">
                {{ s === 1 ? tr('محصول', 'Product', 'المنتج') : s === 2 ? tr('تیراژ و زمان', 'Volume', 'الكمية') : tr('تماس', 'Contact', 'التواصل') }}
              </span>
            </div>

            <!-- Fast Summary Badge -->
            <div class="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-najmback text-[11px] text-gray-600 font-medium border border-gray-200/60">
              <span>{{ activeCategoryTitle }}</span>
              <span>•</span>
              <span>{{ selectedQuantity }}</span>
            </div>
          </div>

          <!-- Step 1: Product Category -->
          <div v-if="currentStep === 1" class="space-y-4 text-start">
            <h3 class="text-xs sm:text-sm font-bold text-gray-900 flex items-center gap-2" v-editable="'steps.step1Title'">
              {{ ui?.steps?.step1Title || tr('۱. نوع محصول یا ساختار بسته‌بندی مدنظر را انتخاب کنید:', '1. Select your product or packaging category:', '١. اختر فئة المنتج أو التغليف المطلوب:') }}
            </h3>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                v-for="(cat, idx) in categoriesList"
                :key="cat.id"
                @click="selectedCategory = cat.id"
                class="p-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer flex items-center justify-between text-start hover:border-najmgreen/60"
                :class="[
                  selectedCategory === cat.id
                    ? 'border-najmgreen bg-emerald-50/70 ring-1 ring-najmgreen shadow-2xs'
                    : 'border-gray-200/90 bg-white hover:bg-gray-50/50'
                ]"
              >
                <div class="space-y-0.5">
                  <div class="text-xs sm:text-sm font-bold text-gray-900" v-editable="`categories.${idx}.title`">
                    {{ cat.title }}
                  </div>
                  <div class="text-[11px] text-gray-500" v-editable="`categories.${idx}.desc`">
                    {{ cat.desc }}
                  </div>
                </div>
                <div
                  class="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0"
                  :class="selectedCategory === cat.id ? 'bg-najmgreen border-najmgreen text-white' : 'border-gray-300'"
                >
                  <Icon v-if="selectedCategory === cat.id" name="mdi:check" class="w-3 h-3" />
                </div>
              </div>
            </div>
          </div>

          <!-- Step 2: Mockup, Quantity & Preferred Call Time -->
          <div v-if="currentStep === 2" class="space-y-5 text-start">
            <!-- Prominent Free 3D / Physical Mockup Section (First & Bold) -->
            <button
              type="button"
              @click="form.mockupRequested = !form.mockupRequested"
              class="w-full p-4 rounded-2xl border-2 transition-all text-start flex items-start justify-between gap-3 cursor-pointer"
              :class="[
                form.mockupRequested
                  ? 'border-najmgreen bg-emerald-50/90 shadow-xs ring-1 ring-najmgreen/30'
                  : 'border-emerald-200/80 bg-gradient-to-br from-emerald-50/60 to-white hover:border-najmgreen/60'
              ]"
            >
              <div class="flex items-start gap-3 min-w-0">
                <div
                  class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors"
                  :class="form.mockupRequested ? 'bg-najmgreen text-white' : 'bg-emerald-100 text-najmgreen'"
                >
                  <Icon name="mdi:cube-scan" class="w-5 h-5" />
                </div>
                <div class="space-y-1 min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-xs sm:text-sm font-extrabold text-gray-900" v-editable="'form.mockupCheck'">
                      {{ ui?.form?.mockupCheck || tr('دریافت ماکت فیزیکی و نمونه اولیه سه‌بعدی (Mockup)', 'Free Physical Dummy & 3D Prototype Mockup', 'نموذج أولي ثلاثي الأبعاد وماكيت فيزيائي مجاني') }}
                    </span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-najmgreen text-white shrink-0">
                      {{ tr('رایگان', 'FREE', 'مجاني') }}
                    </span>
                  </div>
                  <p class="text-[11px] text-gray-600 leading-relaxed">
                    {{ tr('پیش از چاپ انبوه، نمونه برش‌خورده و ابعاد واقعی بسته‌بندی را تست کنید.', 'Test exact box dimensions and structural die-cut before mass production.', 'اختبر الأبعاد الدقيقة للعلبة وقالب القطع قبل الإنتاج الصناعي.') }}
                  </p>
                </div>
              </div>
              <div
                class="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-1 transition-colors"
                :class="form.mockupRequested ? 'bg-najmgreen border-najmgreen text-white' : 'border-emerald-300 bg-white'"
              >
                <Icon v-if="form.mockupRequested" name="mdi:check" class="w-3.5 h-3.5" />
              </div>
            </button>

            <!-- Quantities -->
            <div class="space-y-2">
              <label class="block text-xs font-bold text-gray-800" v-editable="'steps.step2Title'">
                {{ ui?.steps?.step2Title || tr('۲. تیراژ تولید تقریبی مدنظر شما چقدر است؟', '2. What is your estimated production volume?', '٢. ما هي الكمية الإنتاجية التقريبية المطلوبة؟') }}
              </label>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="(qty, qIdx) in quantitiesList"
                  :key="qty"
                  type="button"
                  @click="selectedQuantity = qty; form.customQuantity = ''"
                  class="px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  :class="[
                    selectedQuantity === qty && !form.customQuantity
                      ? 'bg-najmgreen text-white shadow-2xs scale-102'
                      : '!bg-najmback text-gray-700 hover:bg-gray-200 border border-gray-200/80'
                  ]"
                >
                  <span v-editable="`quantities.${qIdx}`">{{ qty }}</span>
                </button>
              </div>
              <input
                v-model="form.customQuantity"
                type="text"
                @input="syncCustomQuantity"
                :placeholder="tr('یا تیراژ دلخواه (مثلاً: ۲۰۰ عدد)...', 'Or enter custom quantity (e.g. 200)...', 'أو أدخل الكمية المطلوبة (مثال: ٢٠٠)...')"
                class="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-najmback/50 border border-gray-200 text-base sm:text-xs focus:bg-white focus:border-najmgreen focus:outline-none transition"
              />
            </div>

            <!-- Optional Dimensions & Deadline -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-gray-100 items-end">
              <div class="space-y-1">
                <label class="block text-xs font-bold text-gray-800">{{ tr('ابعاد (اختیاری)', 'Dimensions (Optional)', 'الأبعاد (اختياري)') }}</label>
                <input
                  v-model="form.dimensions"
                  type="text"
                  :placeholder="tr('مثال: ۱۰ × ۱۵ × ۲۰ سانتی‌متر', 'e.g. 10 × 15 × 20 cm', 'مثال: ١٠ × ١٥ × ٢٠ سم')"
                  class="w-full px-3 py-2 rounded-xl bg-najmback/50 border border-gray-200 text-base sm:text-xs focus:bg-white focus:border-najmgreen focus:outline-none transition"
                />
              </div>
              <div class="space-y-1">
                <label class="block text-xs font-bold text-gray-800">{{ tr('موعد تحویل مدنظر (اختیاری)', 'Target Deadline (Optional)', 'موعد التسليم (اختياري)') }}</label>
                <input
                  v-model="form.deadline"
                  type="text"
                  :placeholder="tr('مثال: تا ۲ هفته آینده یا تاریخ مشخص', 'e.g. Within 2 weeks or specific date', 'مثال: خلال أسبوعين أو تاريخ محدد')"
                  class="w-full px-3 py-2 rounded-xl bg-najmback/50 border border-gray-200 text-base sm:text-xs focus:bg-white focus:border-najmgreen focus:outline-none transition"
                />
              </div>
            </div>

            <!-- Optional File Attachment -->
            <div class="space-y-1">
              <label class="block text-xs font-bold text-gray-800">{{ tr('فایل پیوست طرح یا نمونه (اختیاری)', 'Attach Design or Sample File (Optional)', 'إرفاق ملف التصميم أو العينة (اختياري)') }}</label>
              <label class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-najmback/50 border border-dashed border-gray-300 hover:border-najmgreen cursor-pointer text-xs text-gray-600 transition">
                <span class="truncate">{{ form.attachmentName || tr('انتخاب فایل (PDF, AI, JPG, PNG, ZIP)...', 'Choose file (PDF, AI, JPG, PNG, ZIP)...', 'اختر ملفاً (PDF, AI, JPG, PNG, ZIP)...') }}</span>
                <Icon name="mdi:paperclip" class="w-4 h-4 text-najmgreen shrink-0" />
                <input type="file" class="hidden" accept=".pdf,.ai,.psd,.jpg,.jpeg,.png,.zip,.rar,.cdr" @change="onFilePick" />
              </label>
            </div>

            <!-- Time Slots -->
            <div class="space-y-2 pt-1 border-t border-gray-100">
              <label class="block text-xs font-bold text-gray-800">
                {{ tr('زمان پیشنهادی برای تماس مهندسان فنی:', 'Preferred Callback Window for Technical Engineers:', 'الوقت المفضل لاتصال المهندسين الفنيين:') }}
              </label>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="(time, tIdx) in timeSlotsList"
                  :key="time"
                  type="button"
                  @click="selectedTimeSlot = time"
                  class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                  :class="[
                    selectedTimeSlot === time
                      ? '!bg-neutral-800 text-white shadow-2xs'
                      : '!bg-najmback text-gray-600 hover:bg-gray-200 border border-gray-200/80'
                  ]"
                >
                  <Icon name="mdi:clock-outline" class="w-3.5 h-3.5 shrink-0" />
                  <span v-editable="`timeSlots.${tIdx}`">{{ time }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Step 3: Contact & Smart Phone Input -->
          <div v-if="currentStep === 3" class="space-y-4 text-start">
            <h3 class="text-xs sm:text-sm font-bold text-gray-900" v-editable="'steps.step3Title'">
              {{ ui?.steps?.step3Title || tr('۳. مشخصات تماس جهت برقراری ارتباط:', '3. Your Contact Information:', '٣. بيانات التواصل الخاصة بك:') }}
            </h3>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
              <div>
                <label class="block text-xs font-bold text-gray-700 mb-1.5" v-editable="'form.nameLabel'">
                  {{ (ui?.form?.nameLabel || tr('نام و نام خانوادگی', 'Full Name', 'الاسم الكامل')).replace(/\*+/g, '').trim() }}
                  <span class="text-rose-500 mx-0.5">*</span>
                </label>
                <input
                  v-model="form.name"
                  required
                  type="text"
                  :placeholder="tr('مثال: علی رضایی', 'e.g. Alex Carter', 'مثال: أحمد محمد')"
                  class="w-full px-3.5 py-3 rounded-2xl bg-najmback/60 border border-gray-200 text-base sm:text-sm focus:bg-white focus:border-najmgreen focus:outline-none transition"
                />
              </div>

              <!-- Dedicated Smart Phone Input -->
              <div>
                <SmartPhoneInput
                  v-model="form.phone"
                  :label="ui?.form?.phoneLabel || tr('شماره موبایل همراه', 'Mobile / WhatsApp Number', 'رقم الجوال / الواتساب')"
                  required
                  :placeholder="tr('۰۹۱۲۳۴۵۶۷۸۹', '+98 912 345 6789', '٠٩١٢٣٤٥٦٧٨٩')"
                  @valid="isPhoneValid = $event"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold text-gray-700 mb-1.5" v-editable="'form.companyLabel'">
                {{ (ui?.form?.companyLabel || tr('نام برند یا شرکت (اختیاری)', 'Brand / Company Name (Optional)', 'اسم العلامة التجارية أو الشركة (اختياري)')).replace(/\*+/g, '').trim() }}
              </label>
              <input
                v-model="form.company"
                type="text"
                :placeholder="tr('مثال: صنایع دارویی، غذایی یا برند اختصاصی', 'e.g. Pharma, Food, or Private Label', 'مثال: صناعات دوائية، غذائية أو علامة تجارية')"
                class="w-full px-3.5 py-3 rounded-2xl bg-najmback/60 border border-gray-200 text-base sm:text-sm focus:bg-white focus:border-najmgreen focus:outline-none transition"
              />
            </div>
          </div>

          <!-- Navigation Action Bar -->
          <div class="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
            <button
              v-if="currentStep > 1"
              type="button"
              @click="currentStep--"
              class="px-4 sm:px-5 py-2.5 rounded-2xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Icon :name="isRTL ? 'mdi:arrow-right' : 'mdi:arrow-left'" class="w-4 h-4 shrink-0" />
              <span>{{ tr('مرحله قبل', 'Back', 'السابق') }}</span>
            </button>
            <div v-else class="text-[11px] text-gray-400">
              {{ tr('مشاوره کاملاً رایگان و بدون تعهد', '100% Free & No-Obligation Consultation', 'استشارة مجانية تماماً وبدون التزام') }}
            </div>

            <button
              v-if="currentStep < 3"
              type="button"
              @click="currentStep++"
              class="px-6 sm:px-7 py-2.5 rounded-2xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap shrink-0"
            >
              <span>{{ tr('مرحله بعد', 'Next Step', 'التالي') }}</span>
              <Icon :name="isRTL ? 'mdi:arrow-left' : 'mdi:arrow-right'" class="w-4 h-4 shrink-0" />
            </button>

            <button
              v-else
              type="button"
              @click="handleSubmit"
              :disabled="isSubmitting || !form.name || !form.phone"
              class="px-6 sm:px-8 py-3 rounded-2xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-md disabled:opacity-50 text-d4 whitespace-nowrap shrink-0"
            >
              <Icon v-if="isSubmitting" name="mdi:loading" class="w-4 h-4 animate-spin shrink-0" />
              <span>{{ isSubmitting ? (ui?.form?.submitting || tr('در حال ارسال...', 'Submitting...', 'جاري الإرسال...')) : (ui?.form?.submitBtn || tr('ثبت درخواست مشاوره رایگان', 'Submit Free Consultation', 'إرسال طلب الاستشارة المجانية')) }}</span>
              <Icon v-if="!isSubmitting" name="mdi:check" class="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>

      <!-- Trust Strip -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl mx-auto text-center">
        <div
          v-for="(b, idx) in trustBadges"
          :key="idx"
          class="p-3 rounded-2xl bg-white/70 border border-gray-200/70 flex items-center justify-center gap-2 text-xs text-gray-700 font-medium"
        >
          <Icon :name="b.icon" class="w-4 h-4 text-najmgreen shrink-0" />
          <span v-editable="`trustBadges.${idx}.title`">{{ b.title }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { usePageUI } from '~/composables/ui/usePageUI'
import { useAdminEditable } from '~/composables/useAdminEditable'
import { useLocale } from '~/composables/useLocale'
import { useConsultation } from '~/composables/useConsultation'
import SmartPhoneInput from '~/components/common/SmartPhoneInput.vue'

definePageMeta({
  layout: 'default'
})

const { language, tr } = useLocale()
const isRTL = computed(() => language.value === 'FA' || language.value === 'AR')

const { ui, allUi } = usePageUI('consultation')
useAdminEditable('consultation', allUi)

useAppSeo({
  title: {
    fa: 'استعلام قیمت چاپ جعبه و بسته‌بندی | چاپ نجم',
    en: 'Packaging Consultation & Quotes | Najm Printing',
    ar: 'استشارة واستعلام الأسعار | مجمع نجم للطباعة والتغليف'
  },
  description: {
    fa: 'نوع محصول، ابعاد و تیراژ تقریبی را ثبت کنید تا کارشناسان چاپ نجم برای مشاوره و اعلام قیمت با شما تماس بگیرند.',
    en: 'Free structural packaging engineering consultation, paperboard selection, and online smart quotation for industrial offset printing and rigid boxes.',
    ar: 'استشارة هندسة التغليف واختيار نوعية الكرتون وحساب تكلفة الإنتاج والطباعة الأوفست في مجمع نجم للطباعة والتغليف.'
  },
  slug: '/consultation',
  breadcrumbs: [
    { name: 'خانه', url: 'https://chapenajm.com' },
    { name: 'مشاوره و استعلام', url: 'https://chapenajm.com/consultation' }
  ]
})

const { submitRequest } = useConsultation()

const currentStep = ref(1)
const isSubmitting = ref(false)
const submitted = ref(false)
const isPhoneValid = ref(false)

const selectedCategory = ref('folding-carton')
const selectedQuantity = ref('۱,۰۰۰ عدد')
const selectedTimeSlot = ref('صبح (۹:۰۰ الی ۱۲:۰۰)')

const form = reactive({
  name: '',
  phone: '',
  company: '',
  customQuantity: '',
  dimensions: '',
  deadline: '',
  attachmentName: '',
  mockupRequested: false
})

function syncCustomQuantity() {
  if (form.customQuantity.trim()) selectedQuantity.value = form.customQuantity.trim()
}

function onFilePick(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input?.files?.[0]
  form.attachmentName = f ? `${f.name} (${Math.max(1, Math.round(f.size / 1024))} KB)` : ''
}

const defaultCategories = computed(() => [
  {
    id: 'folding-carton',
    title: tr('جعبه مقوایی و ایندربرد', 'Folding Cartons & Ivory Board', 'علب الكرتون وإينفربورد'),
    desc: tr('دارویی، آرایشی، فودگرید', 'Pharma, Cosmetics, Food-Grade', 'أدوية، تجميل، غذائية')
  },
  {
    id: 'hardbox',
    title: tr('هاردباکس و جعبه لوکس', 'Rigid Boxes & Hardbox', 'هاردبوكس وعلب فاخرة'),
    desc: tr('مگنتی، کشویی، زعفران و صادراتی', 'Magnetic, Drawer, Luxury Gifts', 'مغناطيسية، سحب، هدايا فاخرة')
  },
  {
    id: 'commercial',
    title: tr('کاتالوگ، ساک و ست اداری', 'Catalogs & Paper Bags', 'كتالوجات وأكياس ورقية'),
    desc: tr('بروشور، اوراق تجاری، ساک دستی', 'Corporate Brochures, Luxury Bags', 'بروشورات الشركات، حقائب فاخرة')
  },
  {
    id: 'label-special',
    title: tr('لیبل و بسته‌بندی خاص', 'Labels & Custom Finishing', 'ملصقات وتشطيبات خاصة'),
    desc: tr('سلفون مخملی، طلاکوب، متالایز', 'Velvet Lamination, Hot Foil, UV', 'سلفان مخملي، بصمة حرارية، ميتاليك')
  }
])

const categoriesList = computed(() => ui.value?.categories || defaultCategories.value)
const quantitiesList = computed(() => ui.value?.quantities || tr(
  ['۵۰۰ عدد', '۱,۰۰۰ عدد', '۲,۵۰۰ عدد', '۵,۰۰۰ عدد', '۱۰,۰۰۰ عدد', '+۲۵,۰۰۰ عدد'],
  ['500 units', '1,000 units', '2,500 units', '5,000 units', '10,000 units', '25,000+ units'],
  ['٥٠٠ قطعة', '١,٠٠٠ قطعة', '٢,٥٠٠ قطعة', '٥,٠٠٠ قطعة', '١٠,٠٠٠ قطعة', '+٢٥,٠٠٠ قطعة']
))
const timeSlotsList = computed(() => ui.value?.timeSlots || tr(
  ['صبح (۹:۰۰ الی ۱۲:۰۰)', 'ظهر (۱۲:۰۰ الی ۱۵:۰۰)', 'عصر (۱۵:۰۰ الی ۱۸:۰۰)'],
  ['Morning (9:00 - 12:00)', 'Noon (12:00 - 15:00)', 'Afternoon (15:00 - 18:00)'],
  ['صباحاً (٩:٠٠ إلى ١٢:٠٠)', 'ظهراً (١٢:٠٠ إلى ١٥:٠٠)', 'مساءً (١٥:٠٠ إلى ١٨:٠٠)']
))

watch([quantitiesList, timeSlotsList], ([qList, tList]) => {
  if (!form.customQuantity && Array.isArray(qList) && qList.length && !qList.includes(selectedQuantity.value)) {
    selectedQuantity.value = qList[1] || qList[0]
  }
  if (Array.isArray(tList) && tList.length && !tList.includes(selectedTimeSlot.value)) {
    selectedTimeSlot.value = tList[0]
  }
}, { immediate: true })

const trustBadges = computed(() => ui.value?.trustBadges || [
  { icon: 'mdi:clock-fast', title: tr('مشاوره تخصصی در ساعات کاری', 'Dedicated Expert Consultation', 'استشارة هندسية متخصصة') },
  { icon: 'mdi:package-variant-closed-check', title: tr('امکان ساخت ماکت دست‌ساز پیش از تولید', 'Handmade Structural Mockup', 'إمكانية صنع نموذج أولي يدوي') },
  { icon: 'mdi:shield-check-outline', title: tr('کنترل کیفیت و نظارت دقیق چاپ افست', 'Strict Offset Quality Control', 'رقابة صارمة على جودة طباعة الأوفست') }
])

const activeCategoryTitle = computed(() => {
  const cat = categoriesList.value.find((c: any) => c.id === selectedCategory.value)
  return cat?.title || tr('جعبه مقوایی', 'Folding Cartons', 'علب الكرتون')
})

function canJumpToStep(step: number): boolean {
  if (step === 1) return true
  if (step === 2) return Boolean(selectedCategory.value)
  if (step === 3) return Boolean(selectedCategory.value && selectedQuantity.value)
  return false
}

async function handleSubmit() {
  if (!form.name || !form.phone) {
    currentStep.value = 3
    return
  }

  isSubmitting.value = true
  try {
    await submitRequest({
      category: selectedCategory.value,
      quantity: form.customQuantity.trim() || selectedQuantity.value,
      timeSlot: selectedTimeSlot.value,
      name: form.name,
      phone: form.phone,
      company: form.company,
      dimensions: form.dimensions.trim(),
      deadline: form.deadline.trim(),
      attachmentName: form.attachmentName,
      mockupRequested: form.mockupRequested,
      createdAt: new Date().toISOString()
    })
    submitted.value = true
  } finally {
    isSubmitting.value = false
  }
}

function resetForm() {
  submitted.value = false
  currentStep.value = 1
  form.name = ''
  form.phone = ''
  form.company = ''
  form.customQuantity = ''
  form.dimensions = ''
  form.deadline = ''
  form.attachmentName = ''
  form.mockupRequested = false
}
</script>
