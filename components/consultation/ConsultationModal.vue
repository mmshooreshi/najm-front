<!-- components/consultation/ConsultationModal.vue -->
<template>
  <Teleport to="body">
    <Transition name="consultation-fade">
      <div
        v-if="isModalOpen"
        class="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-5 overflow-y-auto bg-black/75 backdrop-blur-md"
        @click.self="closeModal"
      >
        <Transition name="consultation-pop">
          <div
            v-if="isModalOpen"
            :dir="isRTL ? 'rtl' : 'ltr'"
            class="relative w-full max-w-xl bg-white rounded-3xl sm:rounded-[28px] shadow-2xl border border-white/20 overflow-hidden my-auto max-h-[92dvh] flex flex-col"
          >
            <!-- Sleek Top Header Bar -->
            <div class="relative bg-najmgreen text-white px-4 py-4 sm:px-6 sm:py-5 flex items-start justify-between gap-3 shrink-0">
              <div class="space-y-1 text-start min-w-0 flex-1">
                <span class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/15 text-emerald-100 border border-white/20">
                  {{
                    selectedMachine
                      ? tr('استعلام ظرفیت خط تولید', 'Production Line Capacity Inquiry', 'استعلام سعة خط الإنتاج')
                      : (ui?.badge || tr('مشاوره مهندسی بسته‌بندی', 'Packaging Engineering Consultation', 'استشارات هندسة التغليف'))
                  }}
                </span>
                <h2 class="text-sm sm:text-lg font-bold text-d4 leading-snug break-words">
                  {{
                    selectedMachine
                      ? selectedMachine.title
                      : (ui?.title || tr('مشاوره رایگان و استعلام هوشمند', 'Free Consultation & Smart Quote', 'استشارة مجانية وطلب تسعير ذكي'))
                  }}
                </h2>
              </div>

              <!-- Close Button -->
              <button
                type="button"
                @click="closeModal"
                class="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer shrink-0 mt-0.5"
                aria-label="Close"
              >
                <Icon name="mdi:close" class="w-4 h-4" />
              </button>
            </div>

            <!-- Content Area -->
            <div class="p-4 sm:p-6 overflow-y-auto space-y-4">
              <!-- Success State -->
              <div v-if="submitted" class="text-center py-8 space-y-3">
                <div class="w-14 h-14 bg-emerald-100 text-najmgreen rounded-full flex items-center justify-center mx-auto shadow-xs">
                  <Icon name="mdi:check-bold" class="w-7 h-7" />
                </div>
                <h3 class="text-lg font-bold text-gray-900 text-d4">
                  {{ ui?.form?.successTitle || tr('درخواست شما با موفقیت ثبت شد!', 'Your Request Has Been Submitted!', 'تم إرسال طلبك بنجاح!') }}
                </h3>
                <p class="text-xs text-gray-600 max-w-sm mx-auto leading-relaxed">
                  {{ ui?.form?.successDesc || tr('مهندسان فنی چاپ نجم در بازه زمانی انتخابی با شما تماس خواهند گرفت.', 'Najm Print engineers will contact you during your selected time slot.', 'سيتواصل معك مهندسو مطبعة نجم في الفترة الزمنية المختارة.') }}
                </p>
                <div class="pt-2">
                  <button
                    @click="resetAndClose"
                    class="px-7 py-2.5 rounded-2xl bg-najmgreen text-white text-xs font-bold shadow-xs hover:bg-emerald-800 transition cursor-pointer"
                  >
                    {{ tr('بستن پنجره', 'Close Window', 'إغلاق النافذة') }}
                  </button>
                </div>
              </div>

              <!-- Compact Wizard Flow -->
              <div v-else class="space-y-4">
                <!-- Step Indicator -->
                <div class="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div class="flex items-center gap-2 sm:gap-3">
                    <div
                      v-for="(s, idx) in visibleSteps"
                      :key="s"
                      @click="canJumpToStep(s) && (currentStep = s)"
                      class="flex items-center gap-1.5 cursor-pointer text-xs transition-colors"
                      :class="[
                        currentStep === s
                          ? 'text-najmgreen font-bold'
                          : currentStep > s
                            ? 'text-gray-700'
                            : 'text-gray-400 opacity-60'
                      ]"
                    >
                      <span
                        class="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold font-mono"
                        :class="[
                          currentStep === s
                            ? 'bg-najmgreen text-white shadow-2xs'
                            : currentStep > s
                              ? 'bg-emerald-100 text-najmgreen'
                              : 'bg-gray-100 text-gray-500'
                        ]"
                      >
                        <Icon v-if="currentStep > s" name="mdi:check" class="w-3 h-3" />
                        <span v-else>{{ idx + 1 }}</span>
                      </span>
                      <span class="text-[11px] hidden sm:inline">
                        {{ s === 1 ? tr('محصول', 'Product', 'المنتج') : s === 2 ? (selectedMachine ? tr('ظرفیت و زمان', 'Capacity & Date', 'السعة والوقت') : tr('تیراژ', 'Volume', 'الكمية')) : tr('تماس', 'Contact', 'التواصل') }}
                      </span>
                    </div>
                  </div>

                  <span class="text-[11px] text-gray-500 font-medium font-mono" dir="ltr">
                    {{ displayStepIndex }} / {{ visibleSteps.length }}
                  </span>
                </div>

                <!-- Step 1: Product Category -->
                <div v-if="currentStep === 1" class="space-y-2.5 text-start">
                  <label class="text-xs font-bold text-gray-800">
                    {{ tr('۱. نوع محصول یا بسته‌بندی را انتخاب کنید:', '1. Select product or packaging type:', '١. اختر نوع المنتج أو التغليف:') }}
                  </label>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div
                      v-for="cat in categoriesList"
                      :key="cat.id"
                      @click="selectCategoryAndAdvance(cat.id)"
                      class="p-3 rounded-2xl border transition-all duration-150 cursor-pointer flex items-center justify-between text-start"
                      :class="[
                        selectedCategory === cat.id
                          ? 'border-najmgreen bg-emerald-50/70 ring-1 ring-najmgreen'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      ]"
                    >
                      <div class="space-y-0.5">
                        <div class="text-xs font-bold text-gray-900">{{ cat.title }}</div>
                        <div class="text-[10px] text-gray-500">{{ cat.desc }}</div>
                      </div>
                      <div
                        class="w-4 h-4 rounded-full border flex items-center justify-center shrink-0"
                        :class="selectedCategory === cat.id ? 'bg-najmgreen border-najmgreen text-white' : 'border-gray-300'"
                      >
                        <Icon v-if="selectedCategory === cat.id" name="mdi:check" class="w-2.5 h-2.5" />
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Step 2: Quantity, Mockup & Preferred Call Time -->
                <div v-if="currentStep === 2" class="space-y-3.5 text-start">
                  <!-- Selected Machine Context Banner (when opened from /facilities) -->
                  <div v-if="selectedMachine" class="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex items-start gap-2.5">
                    <Icon name="mdi:cog-outline" class="w-4 h-4 text-najmgreen shrink-0 mt-0.5" />
                    <div class="min-w-0 space-y-0.5">
                      <div class="text-xs font-bold text-gray-900">{{ selectedMachine.title }}</div>
                      <div v-if="selectedMachine.spec" class="text-[11px] text-emerald-800">{{ selectedMachine.spec }}</div>
                    </div>
                  </div>

                  <!-- Prominent Free 3D / Physical Mockup Section (First & Bold) -->
                  <button
                    v-if="!selectedMachine"
                    type="button"
                    @click="form.mockupRequested = !form.mockupRequested"
                    class="w-full p-3.5 rounded-2xl border-2 transition-all text-start flex items-start justify-between gap-3 cursor-pointer"
                    :class="[
                      form.mockupRequested
                        ? 'border-najmgreen bg-emerald-50/90 shadow-xs ring-1 ring-najmgreen/30'
                        : 'border-emerald-200/80 bg-gradient-to-br from-emerald-50/60 to-white hover:border-najmgreen/60'
                    ]"
                  >
                    <div class="flex items-start gap-2.5 min-w-0">
                      <div
                        class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors"
                        :class="form.mockupRequested ? 'bg-najmgreen text-white' : 'bg-emerald-100 text-najmgreen'"
                      >
                        <Icon name="mdi:cube-scan" class="w-5 h-5" />
                      </div>
                      <div class="space-y-0.5 min-w-0">
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="text-xs font-extrabold text-gray-900">
                            {{ tr('دریافت ماکت فیزیکی و نمونه سه‌بعدی', 'Free Physical & 3D Prototype Mockup', 'نموذج أولي ثلاثي الأبعاد وماكيت مجاني') }}
                          </span>
                          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-najmgreen text-white">
                            {{ tr('رایگان', 'FREE', 'مجاني') }}
                          </span>
                        </div>
                        <p class="text-[11px] text-gray-600 leading-relaxed">
                          {{ tr('پیش از چاپ انبوه، نمونه برش‌خورده و ابعاد واقعی بسته‌بندی را تست کنید.', 'Test exact box dimensions & structural die-cut before mass printing.', 'اختبر الأبعاد الدقيقة للعلبة قبل الطباعة الصناعية.') }}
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
                  <div class="space-y-1.5">
                    <label class="block text-xs font-bold text-gray-800">
                      {{
                        selectedMachine
                          ? tr('۱. تیراژ یا حجم کار مدنظر برای این خط:', '1. Estimated Run Volume for This Line:', '١. الكمية المطلوبة على هذا الخط:')
                          : tr('۲. تیراژ تقریبی مدنظر:', '2. Estimated Run Volume:', '٢. الكمية التقريبية المطلوبة:')
                      }}
                    </label>
                    <div class="flex flex-wrap gap-1.5">
                      <button
                        v-for="qty in quantitiesList"
                        :key="qty"
                        type="button"
                        @click="selectedQuantity = qty; form.customQuantity = ''"
                        class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
                        :class="[
                          selectedQuantity === qty && !form.customQuantity
                            ? 'bg-najmgreen text-white shadow-2xs'
                            : 'bg-najmback text-gray-700 hover:bg-gray-200 border border-gray-200/80'
                        ]"
                      >
                        {{ qty }}
                      </button>
                    </div>
                    <input
                      v-model="form.customQuantity"
                      type="text"
                      @input="syncCustomQuantity"
                      :placeholder="tr('یا تیراژ دلخواه (مثلاً ۲۰۰ عدد)...', 'Or custom quantity (e.g. 200 pcs)...', 'أو كمية مخصصة...')"
                      class="w-full mt-1.5 px-3 py-2 rounded-xl bg-najmback/50 border border-gray-200 text-base sm:text-xs focus:bg-white focus:border-najmgreen focus:outline-none transition"
                    />
                  </div>

                  <!-- Optional Dimensions & Deadline -->
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-gray-100">
                    <input
                      v-model="form.dimensions"
                      type="text"
                      :placeholder="tr('ابعاد (اختیاری) — مثال: ۱۰×۱۵×۲۰ سانت', 'Dimensions (optional) — e.g. 10×15×20 cm', 'الأبعاد (اختياري)')"
                      class="w-full px-3 py-2 rounded-xl bg-najmback/50 border border-gray-200 text-base sm:text-xs focus:bg-white focus:border-najmgreen focus:outline-none transition"
                    />
                    <input
                      v-model="form.deadline"
                      type="text"
                      :placeholder="tr('موعد تحویل (اختیاری)', 'Target deadline (optional)', 'موعد التسليم (اختياري)')"
                      class="w-full px-3 py-2 rounded-xl bg-najmback/50 border border-gray-200 text-base sm:text-xs focus:bg-white focus:border-najmgreen focus:outline-none transition"
                    />
                  </div>

                  <label class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-najmback/50 border border-dashed border-gray-300 hover:border-najmgreen cursor-pointer text-[11px] text-gray-600 transition">
                    <span class="truncate">{{ form.attachmentName || tr('فایل پیوست طرح یا نمونه (اختیاری)', 'Attach file (optional)', 'إرفاق ملف (اختياري)') }}</span>
                    <Icon name="mdi:paperclip" class="w-3.5 h-3.5 text-najmgreen shrink-0" />
                    <input type="file" class="hidden" accept=".pdf,.ai,.psd,.jpg,.jpeg,.png,.zip,.rar,.cdr" @change="onFilePick" />
                  </label>

                  <!-- Time Slots -->
                  <div class="space-y-1.5 pt-1 border-t border-gray-100">
                    <label class="block text-xs font-bold text-gray-800">
                      {{ tr('زمان مناسب برای تماس کارشناس فنی:', 'Preferred Callback Window:', 'الوقت المناسب لاتصال المهندس المختص:') }}
                    </label>
                    <div class="flex flex-wrap gap-1.5">
                      <button
                        v-for="time in timeSlotsList"
                        :key="time"
                        type="button"
                        @click="selectedTimeSlot = time"
                        class="px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                        :class="[
                          selectedTimeSlot === time
                            ? '!bg-neutral-800 text-white shadow-2xs'
                            : 'bg-najmback text-gray-600 hover:bg-gray-200 border border-gray-200/80'
                        ]"
                      >
                        <Icon name="mdi:clock-outline" class="w-3 h-3 shrink-0" />
                        <span>{{ time }}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Step 3: Contact & Smart Phone Input -->
                <div v-if="currentStep === 3" class="space-y-3 text-start">
                  <label class="block text-xs font-bold text-gray-800">
                    {{ tr('۳. اطلاعات تماس جهت ثبت استعلام:', '3. Contact Details for Quote:', '٣. بيانات التواصل لتسجيل الطلب:') }}
                  </label>

                  <div class="space-y-2.5">
                    <div>
                      <label class="block text-[11px] font-bold text-gray-700 mb-1">
                        {{ tr('نام و نام خانوادگی', 'Full Name', 'الاسم الكامل') }}
                        <span class="text-rose-500 mx-0.5">*</span>
                      </label>
                      <input
                        v-model="form.name"
                        required
                        type="text"
                        :placeholder="tr('مثال: علی رضایی', 'e.g. Alex Carter', 'مثال: أحمد محمد')"
                        class="w-full px-3 py-2.5 rounded-2xl bg-najmback/60 border border-gray-200 text-base sm:text-sm focus:bg-white focus:border-najmgreen focus:outline-none transition"
                      />
                    </div>

                    <!-- Smart Phone Input -->
                    <div>
                      <SmartPhoneInput
                        v-model="form.phone"
                        :label="tr('شماره موبایل همراه', 'Mobile / WhatsApp Number', 'رقم الجوال / الواتساب')"
                        required
                        :placeholder="tr('۰۹۱۲۳۴۵۶۷۸۹', '+98 912 345 6789', '٠٩١٢٣٤٥٦٧٨٩')"
                        @valid="isPhoneValid = $event"
                      />
                    </div>

                    <div>
                      <label class="block text-[11px] font-bold text-gray-700 mb-1">{{ tr('نام برند یا شرکت (اختیاری)', 'Brand / Company Name (Optional)', 'اسم العلامة التجارية أو الشركة (اختياري)') }}</label>
                      <input
                        v-model="form.company"
                        type="text"
                        :placeholder="tr('نام سازمان یا برند تجاری', 'Company or brand name', 'اسم المؤسسة أو العلامة التجارية')"
                        class="w-full px-3 py-2.5 rounded-2xl bg-najmback/60 border border-gray-200 text-base sm:text-sm focus:bg-white focus:border-najmgreen focus:outline-none transition"
                      />
                    </div>
                  </div>
                </div>

                <!-- Wizard Actions -->
                <div class="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                  <button
                    v-if="currentStep > minStep"
                    type="button"
                    @click="currentStep--"
                    class="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold transition cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Icon :name="isRTL ? 'mdi:arrow-right' : 'mdi:arrow-left'" class="w-3.5 h-3.5 shrink-0" />
                    <span>{{ tr('مرحله قبل', 'Back', 'السابق') }}</span>
                  </button>
                  <div v-else class="text-[11px] text-gray-400">
                    {{ tr('مشاوره تخصصی رایگان', 'Free Engineering Consultation', 'استشارة هندسية مجانية') }}
                  </div>

                  <button
                    v-if="currentStep < 3"
                    type="button"
                    @click="currentStep++"
                    class="px-5 py-2 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap shrink-0"
                  >
                    <span>{{ tr('مرحله بعد', 'Next Step', 'التالي') }}</span>
                    <Icon :name="isRTL ? 'mdi:arrow-left' : 'mdi:arrow-right'" class="w-3.5 h-3.5 shrink-0" />
                  </button>

                  <button
                    v-else
                    type="button"
                    @click="handleSubmit"
                    data-track="consultation-submit"
                    data-cta-primary
                    :disabled="isSubmitting || !form.name || !form.phone"
                    class="px-6 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-md disabled:opacity-50 text-d4 whitespace-nowrap shrink-0"
                  >
                    <Icon v-if="isSubmitting" name="mdi:loading" class="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>{{ isSubmitting ? tr('در حال ارسال...', 'Submitting...', 'جاري الإرسال...') : tr('ثبت درخواست استعلام', 'Submit Quote Request', 'إرسال طلب التسعير') }}</span>
                    <Icon v-if="!isSubmitting" name="mdi:check" class="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { usePageUI } from '~/composables/ui/usePageUI'
import { useLocale } from '~/composables/useLocale'
import { useConsultation } from '~/composables/useConsultation'
import SmartPhoneInput from '~/components/common/SmartPhoneInput.vue'

const { language, tr } = useLocale()
const isRTL = computed(() => language.value === 'FA' || language.value === 'AR')

const { ui } = usePageUI('consultation')
const {
  isModalOpen,
  selectedCategory,
  selectedQuantity,
  selectedTimeSlot,
  selectedMachine,
  closeModal,
  submitRequest
} = useConsultation()

const minStep = computed(() => (selectedMachine.value ? 2 : 1))
const visibleSteps = computed(() => (selectedMachine.value ? [2, 3] : [1, 2, 3]))
const displayStepIndex = computed(() => {
  const idx = visibleSteps.value.indexOf(currentStep.value)
  return idx >= 0 ? idx + 1 : 1
})

const currentStep = ref(1)
const isSubmitting = ref(false)
const submitted = ref(false)
const isPhoneValid = ref(false)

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

const categoriesList = computed(() => {
  if (Array.isArray(ui.value?.categories) && ui.value.categories.length) return ui.value.categories
  return [
    {
      id: 'folding-carton',
      title: tr('جعبه مقوایی و ایندربرد', 'Folding Cartons & Ivory Board', 'علب الكرتون وإنفربورد'),
      desc: tr('دارویی، آرایشی، فودگرید', 'Pharma, Cosmetics, Food-Grade', 'أدوية، تجميل، غذائية')
    },
    {
      id: 'hardbox',
      title: tr('هاردباکس و جعبه لوکس', 'Luxury Rigid Hardbox', 'هاردبوكس وعلب فاخرة'),
      desc: tr('مگنتی، کشویی، زعفران و صادراتی', 'Magnetic, Drawer, Export & Perfume', 'مغناطيسية، سحب، فاخرة للتصدير')
    },
    {
      id: 'commercial',
      title: tr('کاتالوگ، ساک و ست اداری', 'Catalogs, Bags & Stationery', 'كتالوجات، حقائب وقرطاسية'),
      desc: tr('بروشور، اوراق تجاری، ساک دستی', 'Brochures, Letterheads, Paper Bags', 'بروشورات، أوراق رسمية، أكياس ورقية')
    },
    {
      id: 'label-special',
      title: tr('لیبل و بسته‌بندی خاص', 'Labels & Specialty Packaging', 'ملصقات وتغليف خاص'),
      desc: tr('سلفون مخملی، طلاکوب، متالایز', 'Velvet Lamination, Hot Foil, Metallic', 'سلفان مخملي، تذهيب، ميتاليك')
    }
  ]
})
const quantitiesList = computed(() => {
  if (Array.isArray(ui.value?.quantities) && ui.value.quantities.length) return ui.value.quantities
  return tr(
    ['۵۰۰ عدد', '۱,۰۰۰ عدد', '۲,۵۰۰ عدد', '۵,۰۰۰ عدد', '۱۰,۰۰۰ عدد', '+۲۵,۰۰۰ عدد'],
    ['500 pcs', '1,000 pcs', '2,500 pcs', '5,000 pcs', '10,000 pcs', '25,000+ pcs'],
    ['٥٠٠ قطعة', '١,٠٠٠ قطعة', '٢,٥٠٠ قطعة', '٥,٠٠٠ قطعة', '١٠,٠٠٠ قطعة', '+٢٥,٠٠٠ قطعة']
  )
})
const timeSlotsList = computed(() => {
  if (Array.isArray(ui.value?.timeSlots) && ui.value.timeSlots.length) return ui.value.timeSlots
  return tr(
    ['صبح (۹:۰۰ الی ۱۲:۰۰)', 'ظهر (۱۲:۰۰ الی ۱۵:۰۰)', 'عصر (۱۵:۰۰ الی ۱۸:۰۰)'],
    ['Morning (9:00 – 12:00)', 'Midday (12:00 – 15:00)', 'Afternoon (15:00 – 18:00)'],
    ['صباحاً (٩:٠٠ – ١٢:٠٠)', 'ظهراً (١٢:٠٠ – ١٥:٠٠)', 'عصراً (١٥:٠٠ – ١٨:٠٠)']
  )
})

function selectCategoryAndAdvance(id: string) {
  selectedCategory.value = id
}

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
    const { getAttribution } = useAnalyticsTracker()
    const attr = getAttribution()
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
      sourcePage: attr.path,
      referer: attr.referer,
      referrerSource: attr.referrerSource,
      referrerCategory: attr.referrerCategory,
      locale: attr.locale,
      isCardboardBoxesLanding: attr.isCardboardBoxesLanding,
      device: attr.device,
      timeOnSite: attr.timeOnSite,
      journey: attr.journey,
      firstTouch: attr.firstTouch,
      telemetrySessionId: attr.telemetrySessionId,
      visitorId: attr.visitorId,
      fingerprint: attr.fingerprint,
      productContext: selectedMachine.value
        ? `capacity:${selectedMachine.value.title}`
        : (attr.productContext || selectedCategory.value),
      machineTitle: selectedMachine.value?.title,
      machineSpec: selectedMachine.value?.spec,
      createdAt: new Date().toISOString()
    })
    submitted.value = true
    try {
      const { track } = useTracker()
      track('sales_handoff', {
        channel: 'form',
        spec_summary: `${selectedCategory.value} | ${selectedQuantity.value} | ${form.name}`
      })
      const numQty = parseInt(String(selectedQuantity.value).replace(/[^0-9]/g, '')) || 1000
      track('volume_inquired', {
        packaging_type: selectedCategory.value,
        quantity: numQty,
        is_custom_mold: false
      })
    } catch {}
  } finally {
    isSubmitting.value = false
  }
}

function resetAndClose() {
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
  closeModal()
}

watch([isModalOpen, quantitiesList, timeSlotsList], ([isOpen, qList, tList], [wasOpen]) => {
  if (isOpen && !wasOpen) {
    submitted.value = false
    currentStep.value = selectedMachine.value ? 2 : 1
  }
  if (!form.customQuantity && Array.isArray(qList) && qList.length && !qList.includes(selectedQuantity.value)) {
    selectedQuantity.value = qList[1] || qList[0]
  }
  if (Array.isArray(tList) && tList.length && !tList.includes(selectedTimeSlot.value)) {
    selectedTimeSlot.value = tList[0]
  }
}, { immediate: true })
</script>

<style scoped>
.consultation-fade-enter-active,
.consultation-fade-leave-active {
  transition: opacity 0.25s ease;
}
.consultation-fade-enter-from,
.consultation-fade-leave-to {
  opacity: 0;
}

.consultation-pop-enter-active,
.consultation-pop-leave-active {
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.consultation-pop-enter-from,
.consultation-pop-leave-to {
  opacity: 0;
  transform: scale(0.96) translateY(8px);
}
</style>
