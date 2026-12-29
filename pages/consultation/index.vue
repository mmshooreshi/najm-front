<!-- pages/consultation/index.vue -->
<template>
  <div
    class="consultation-page w-full min-h-[100svh] bg-najmback pt-6 sm:pt-12 pb-20 sm:pb-16 px-3 sm:px-6 lg:px-8 overflow-x-hidden"
    :dir="isRTL ? 'rtl' : 'ltr'"
  >
    <div class="max-w-2xl mx-auto">
      <!-- Editorial Header (clean, no sparkle pill) -->
      <header class="text-center mb-5 sm:mb-9 space-y-2">
        <p
          class="text-[11px] sm:text-xs font-semibold tracking-wide text-najmgreen/90"
          v-editable="'badge'"
        >
          {{ ui?.badge || tr('مشاوره تخصصی و مهندسی بسته‌بندی', 'Packaging Engineering Consultation', 'استشارة هندسة التغليف المتخصصة') }}
        </p>
        <h1
          class="text-xl sm:text-[34px] font-extrabold text-gray-900 text-d4 leading-[1.35] sm:leading-[1.25] break-words"
          v-editable="'title'"
        >
          {{ ui?.title || tr('مشاوره رایگان و استعلام پروژه', 'Free Consultation & Project Quote', 'استشارة مجانية وطلب تسعير المشروع') }}
        </h1>
        <p
          class="text-[13px] sm:text-sm text-gray-500 leading-relaxed max-w-lg mx-auto break-words"
          v-editable="'subtitle'"
        >
          {{ ui?.subtitle || tr('طراحی ساختار، انتخاب مقوا و برآورد دقیق هزینه چاپ با همراهی مهندسان چاپ نجم.', 'Structural design, paperboard selection, and accurate offset print estimation with Najm engineers.', 'التصميم الهيكلي، اختيار الكرتون، وتقدير تكلفة الطباعة بدقة مع مهندسي نجم.') }}
        </p>
      </header>

      <!-- Single Crisp Surface Wizard -->
      <section
        ref="wizardRef"
        class="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/80 shadow-[0_12px_40px_-24px_rgba(1,68,57,0.16)] overflow-hidden scroll-mt-24"
      >
        <!-- Success State -->
        <Transition name="step-fade" mode="out-in">
          <div v-if="submitted" key="done" class="text-center px-6 py-12 sm:py-16 space-y-4">
            <div class="w-14 h-14 bg-emerald-50 text-najmgreen border border-emerald-200/70 rounded-full flex items-center justify-center mx-auto success-pop">
              <Icon name="mdi:check-bold" class="w-7 h-7" />
            </div>
            <h2 class="text-xl sm:text-2xl font-extrabold text-gray-900 text-d4" v-editable="'form.successTitle'">
              {{ loc(ui?.form?.successTitle || tr('درخواست شما با موفقیت ثبت شد', 'Your inquiry has been submitted', 'تم تسجيل طلبك بنجاح')) }}
            </h2>
            <p class="text-[13px] sm:text-sm text-gray-500 max-w-md mx-auto leading-relaxed" v-editable="'form.successDesc'">
              {{ loc(ui?.form?.successDesc || tr('مهندسان فنی چاپ نجم در بازه زمانی انتخابی با شما تماس می‌گیرند.', 'Najm technical engineers will reach out during your preferred window.', 'سيتواصل معك المهندسون الفنيون في مجمع نجم خلال الوقت المختار.')) }}
            </p>
            <div class="pt-3">
              <button
                type="button"
                @click="resetForm"
                class="px-6 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-900 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {{ tr('ثبت استعلام جدید', 'Submit Another Inquiry', 'تسجيل طلب جديد') }}
              </button>
            </div>
          </div>

          <!-- Wizard Flow -->
          <div v-else key="wizard">
            <!-- Connected Stepper Header -->
            <div class="px-3.5 sm:px-8 pt-4 sm:pt-6 pb-3.5 sm:pb-4 border-b border-gray-100">
              <div class="flex items-center justify-between gap-3">
                <nav class="flex items-center flex-1 min-w-0" :aria-label="tr('مراحل فرم', 'Form steps', 'خطوات النموذج')">
                  <template v-for="(step, idx) in stepsMeta" :key="step.num">
                    <button
                      type="button"
                      @click="goToStep(step.num)"
                      :disabled="!canJumpToStep(step.num)"
                      class="step-btn group inline-flex items-center gap-2 shrink-0 bg-transparent border-0 px-1.5 py-1 rounded-lg appearance-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-najmgreen/30"
                      :class="[
                        currentStep === step.num
                          ? 'text-najmgreen cursor-default'
                          : currentStep > step.num
                            ? 'text-gray-800 hover:text-najmgreen cursor-pointer'
                            : 'text-gray-400 cursor-not-allowed'
                      ]"
                    >
                      <span
                        class="w-6 h-6 rounded-full inline-flex items-center justify-center text-[12px] font-bold leading-none transition-all duration-300 shrink-0"
                        :class="[
                          currentStep === step.num
                            ? 'bg-najmgreen text-white'
                            : currentStep > step.num
                              ? 'bg-emerald-50 text-najmgreen border border-emerald-200'
                              : 'bg-gray-100 text-gray-500'
                        ]"
                      >
                        <Icon v-if="currentStep > step.num" name="mdi:check" class="w-3.5 h-3.5" />
                        <span v-else>{{ loc(step.num) }}</span>
                      </span>
                      <span
                        class="text-xs font-bold whitespace-nowrap"
                        :class="currentStep === step.num ? 'inline' : 'hidden sm:inline'"
                      >
                        {{ step.label }}
                      </span>
                    </button>

                    <!-- Connector rail -->
                    <span
                      v-if="idx < stepsMeta.length - 1"
                      class="relative flex-1 h-[2px] mx-2 sm:mx-3 rounded-full bg-gray-100 overflow-hidden min-w-[20px]"
                      aria-hidden="true"
                    >
                      <span
                        class="connector-fill absolute inset-0 bg-najmgreen origin-right"
                        :class="isRTL ? 'origin-right' : 'origin-left'"
                        :style="{ transform: `scaleX(${currentStep > step.num ? 1 : 0})` }"
                      />
                    </span>
                  </template>
                </nav>

                <!-- Quiet Selection Context (desktop) -->
                <div class="hidden md:flex items-center gap-1.5 text-[11px] text-gray-500 whitespace-nowrap shrink-0 border-s border-gray-100 ps-3">
                  <span class="font-semibold text-gray-700">{{ activeCategoryShort }}</span>
                  <span class="text-gray-300">·</span>
                  <span>{{ loc(selectedQuantity) }}</span>
                </div>
              </div>
            </div>

            <!-- Animated Step Viewport -->
            <div class="px-3.5 sm:px-8 py-4 sm:py-7 overflow-hidden">
              <Transition :name="stepTransitionName" mode="out-in">
                <!-- Step 1: Product Category -->
                <div v-if="currentStep === 1" key="step-1" class="space-y-4 text-start">
                  <h2 class="text-sm font-bold text-gray-900" v-editable="'steps.step1Title'">
                    {{ loc(ui?.steps?.step1Title || tr('۱. نوع محصول و ساختار بسته‌بندی', '1. Product & packaging structure', '١. نوع المنتج وهيكل التغليف')) }}
                  </h2>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      v-for="(cat, idx) in categoriesList"
                      :key="cat.id"
                      type="button"
                      @click="selectedCategory = cat.id"
                      class="option-row group relative p-4 rounded-xl border text-start flex items-center justify-between gap-3 cursor-pointer"
                      :class="[
                        selectedCategory === cat.id
                          ? 'border-najmgreen bg-emerald-50/45'
                          : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/50'
                      ]"
                    >
                      <div class="space-y-0.5 min-w-0">
                        <div
                          class="text-[13px] sm:text-sm font-bold transition-colors"
                          :class="selectedCategory === cat.id ? 'text-najmgreen' : 'text-gray-900'"
                          v-editable="`categories.${idx}.title`"
                        >
                          {{ cat.title }}
                        </div>
                        <div class="text-[11px] sm:text-xs text-gray-500 leading-relaxed" v-editable="`categories.${idx}.desc`">
                          {{ cat.desc }}
                        </div>
                      </div>
                      <span
                        class="w-[18px] h-[18px] rounded-full border flex items-center justify-center shrink-0 transition-all duration-200"
                        :class="selectedCategory === cat.id ? 'bg-najmgreen border-najmgreen text-white scale-105' : 'border-gray-300 group-hover:border-gray-400'"
                      >
                        <Icon v-if="selectedCategory === cat.id" name="mdi:check" class="w-3 h-3" />
                      </span>
                    </button>
                  </div>
                </div>

                <!-- Step 2: Volume, Specs & Callback Window -->
                <div v-else-if="currentStep === 2" key="step-2" class="space-y-5 text-start">
                  <!-- Quantities -->
                  <div class="space-y-2.5">
                    <label class="block text-sm font-bold text-gray-900" v-editable="'steps.step2Title'">
                      {{ loc(ui?.steps?.step2Title || tr('۲. تیراژ تولید تقریبی', '2. Estimated production volume', '٢. الكمية الإنتاجية التقريبية')) }}
                    </label>
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      <button
                        v-for="(qty, qIdx) in quantitiesList"
                        :key="qty"
                        type="button"
                        @click="selectedQuantity = qty; form.customQuantity = ''"
                        class="h-10 px-3 rounded-xl text-xs font-bold border transition-all duration-200 cursor-pointer flex items-center justify-center"
                        :class="[
                          selectedQuantity === qty && !form.customQuantity
                            ? 'bg-najmgreen border-najmgreen text-white'
                            : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                        ]"
                      >
                        <span v-editable="`quantities.${qIdx}`">{{ loc(qty) }}</span>
                      </button>
                    </div>
                    <input
                      v-model="form.customQuantity"
                      type="text"
                      @input="syncCustomQuantity"
                      :placeholder="loc(tr('یا تیراژ دلخواه (مثلاً: ۲۰۰ عدد)', 'Or custom volume (e.g. 200 units)', 'أو أدخل الكمية (مثال: ٢٠٠ قطعة)'))"
                      class="w-full px-3.5 py-2.5 rounded-xl bg-gray-50/70 border border-gray-200 text-sm sm:text-xs text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-najmgreen focus:outline-none focus:ring-2 focus:ring-najmgreen/10 transition"
                    />
                  </div>

                  <!-- Optional Free Mockup Toggle (clean flat row, no gradient) -->
                  <button
                    type="button"
                    @click="form.mockupRequested = !form.mockupRequested"
                    class="w-full px-4 py-3.5 rounded-xl border text-start flex items-center justify-between gap-3 transition-all duration-200 cursor-pointer"
                    :class="[
                      form.mockupRequested
                        ? 'border-najmgreen bg-emerald-50/50'
                        : 'border-gray-200 bg-gray-50/40 hover:border-gray-300'
                    ]"
                  >
                    <div class="flex items-center gap-3 min-w-0">
                      <Icon
                        name="mdi:cube-scan"
                        class="w-5 h-5 shrink-0 transition-colors"
                        :class="form.mockupRequested ? 'text-najmgreen' : 'text-gray-400'"
                      />
                      <div class="space-y-0.5 min-w-0">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="text-xs sm:text-[13px] font-bold text-gray-900" v-editable="'form.mockupCheck'">
                            {{ ui?.form?.mockupCheck || tr('ساخت ماکت فیزیکی و نمونه اولیه قبل از چاپ', 'Physical dummy & 3D prototype mockup', 'نموذج أولي فيزيائي وثلاثي الأبعاد') }}
                          </span>
                          <span class="text-[10px] font-bold text-najmgreen">
                            {{ tr('رایگان', 'Free', 'مجاني') }}
                          </span>
                        </div>
                        <p class="text-[11px] text-gray-500">
                          {{ tr('تست ابعاد و قالب برش پیش از تولید انبوه.', 'Test exact dimensions and die-cut before mass run.', 'اختبر الأبعاد وقالب القطع قبل الإنتاج.') }}
                        </p>
                      </div>
                    </div>
                    <span
                      class="w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center shrink-0 transition-all duration-200"
                      :class="form.mockupRequested ? 'bg-najmgreen border-najmgreen text-white' : 'border-gray-300 bg-white'"
                    >
                      <Icon v-if="form.mockupRequested" name="mdi:check" class="w-3 h-3" />
                    </span>
                  </button>

                  <!-- Optional Dimensions, Deadline & Attachment -->
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-gray-100">
                    <div class="space-y-1.5">
                      <label class="block text-xs font-bold text-gray-700">{{ tr('ابعاد (اختیاری)', 'Dimensions (optional)', 'الأبعاد (اختياري)') }}</label>
                      <input
                        v-model="form.dimensions"
                        type="text"
                        :placeholder="loc(tr('مثال: ۱۰ × ۱۵ × ۲۰ سانتی‌متر', 'e.g. 10 × 15 × 20 cm', 'مثال: ١٠ × ١٥ × ٢٠ سم'))"
                        class="w-full px-3.5 py-2.5 rounded-xl bg-gray-50/70 border border-gray-200 text-sm sm:text-xs text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-najmgreen focus:outline-none focus:ring-2 focus:ring-najmgreen/10 transition"
                      />
                    </div>
                    <div class="space-y-1.5">
                      <label class="block text-xs font-bold text-gray-700">{{ tr('موعد تحویل (اختیاری)', 'Target deadline (optional)', 'موعد التسليم (اختياري)') }}</label>
                      <input
                        v-model="form.deadline"
                        type="text"
                        :placeholder="loc(tr('مثال: تا ۲ هفته آینده', 'e.g. Within 2 weeks', 'مثال: خلال أسبوعين'))"
                        class="w-full px-3.5 py-2.5 rounded-xl bg-gray-50/70 border border-gray-200 text-sm sm:text-xs text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-najmgreen focus:outline-none focus:ring-2 focus:ring-najmgreen/10 transition"
                      />
                    </div>
                  </div>

                  <div class="space-y-1.5">
                    <label class="block text-xs font-bold text-gray-700">{{ tr('فایل پیوست (اختیاری)', 'Attachment (optional)', 'مرفق (اختياري)') }}</label>
                    <label class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-gray-50/50 border border-dashed border-gray-300 hover:border-najmgreen/70 cursor-pointer text-xs text-gray-500 transition">
                      <span class="truncate">{{ form.attachmentName ? loc(form.attachmentName) : tr('انتخاب فایل طرح (PDF، AI، JPG، ZIP)', 'Choose file (PDF, AI, JPG, ZIP)', 'اختر ملف التصميم (PDF، AI، JPG، ZIP)') }}</span>
                      <Icon name="mdi:paperclip" class="w-4 h-4 text-najmgreen shrink-0" />
                      <input type="file" class="hidden" accept=".pdf,.ai,.psd,.jpg,.jpeg,.png,.zip,.rar,.cdr" @change="onFilePick" />
                    </label>
                  </div>

                  <!-- Callback Window -->
                  <div class="space-y-2 pt-4 border-t border-gray-100">
                    <label class="block text-xs font-bold text-gray-700">
                      {{ tr('زمان مناسب برای تماس', 'Preferred callback window', 'الوقت المناسب للاتصال') }}
                    </label>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        v-for="(time, tIdx) in timeSlotsList"
                        :key="time"
                        type="button"
                        @click="selectedTimeSlot = time"
                        class="h-10 px-3 rounded-xl text-xs font-bold border transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5"
                        :class="[
                          selectedTimeSlot === time
                            ? 'bg-gray-900 border-gray-900 text-white'
                            : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                        ]"
                      >
                        <Icon name="mdi:clock-outline" class="w-3.5 h-3.5 shrink-0 opacity-75" />
                        <span v-editable="`timeSlots.${tIdx}`">{{ loc(time) }}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Step 3: Contact -->
                <div v-else key="step-3" class="space-y-4 text-start">
                  <h2 class="text-sm font-bold text-gray-900" v-editable="'steps.step3Title'">
                    {{ loc(ui?.steps?.step3Title || tr('۳. مشخصات تماس', '3. Contact information', '٣. بيانات التواصل')) }}
                  </h2>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                    <div class="space-y-1.5">
                      <label class="block text-xs font-bold text-gray-700" v-editable="'form.nameLabel'">
                        {{ (ui?.form?.nameLabel || tr('نام و نام خانوادگی', 'Full Name', 'الاسم الكامل')).replace(/\*+/g, '').trim() }}
                        <span class="text-rose-500 mx-0.5">*</span>
                      </label>
                      <input
                        v-model="form.name"
                        required
                        type="text"
                        :placeholder="tr('مثال: علی رضایی', 'e.g. Alex Carter', 'مثال: أحمد محمد')"
                        class="w-full px-3.5 py-3 rounded-xl bg-gray-50/70 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-najmgreen focus:outline-none focus:ring-2 focus:ring-najmgreen/10 transition"
                      />
                    </div>

                    <SmartPhoneInput
                      v-model="form.phone"
                      :label="ui?.form?.phoneLabel || tr('شماره موبایل', 'Mobile / WhatsApp', 'رقم الجوال / الواتساب')"
                      required
                      :placeholder="tr('۰۹۱۲۳۴۵۶۷۸۹', '+98 912 345 6789', '٠٩١٢٣٤٥٦٧٨٩')"
                      @valid="isPhoneValid = $event"
                    />
                  </div>

                  <div class="space-y-1.5">
                    <label class="block text-xs font-bold text-gray-700" v-editable="'form.companyLabel'">
                      {{ (ui?.form?.companyLabel || tr('نام برند یا شرکت (اختیاری)', 'Brand / Company (optional)', 'اسم العلامة أو الشركة (اختياري)')).replace(/\*+/g, '').trim() }}
                    </label>
                    <input
                      v-model="form.company"
                      type="text"
                      :placeholder="tr('مثال: صنایع غذایی یا دارویی', 'e.g. Food, Pharma, or Private Label', 'مثال: صناعات غذائية أو دوائية')"
                      class="w-full px-3.5 py-3 rounded-xl bg-gray-50/70 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-najmgreen focus:outline-none focus:ring-2 focus:ring-najmgreen/10 transition"
                    />
                  </div>

                  <!-- Compact Summary Line -->
                  <div class="pt-3 border-t border-gray-100 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-gray-500">
                    <span class="font-semibold text-gray-700">{{ activeCategoryTitle }}</span>
                    <span class="text-gray-300">·</span>
                    <span>{{ loc(selectedQuantity) }}</span>
                    <span class="text-gray-300">·</span>
                    <span>{{ loc(selectedTimeSlot) }}</span>
                    <template v-if="form.mockupRequested">
                      <span class="text-gray-300">·</span>
                      <span class="text-najmgreen font-semibold">{{ tr('با ماکت رایگان', 'Free mockup', 'مع نموذج مجاني') }}</span>
                    </template>
                  </div>
                </div>
              </Transition>
            </div>

            <!-- Action Footer -->
            <div class="px-3.5 sm:px-8 py-3.5 sm:py-4 bg-gray-50/60 border-t border-gray-100 flex items-center justify-between gap-2 sm:gap-3">
              <button
                v-if="currentStep > 1"
                type="button"
                @click="goToStep(currentStep - 1)"
                class="h-10 px-4 rounded-xl bg-white hover:bg-gray-100 border border-gray-200 text-gray-700 text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Icon :name="isRTL ? 'mdi:arrow-right' : 'mdi:arrow-left'" class="w-4 h-4 shrink-0" />
                <span>{{ tr('قبلی', 'Back', 'السابق') }}</span>
              </button>
              <span v-else class="text-[11px] text-gray-400 leading-snug">
                {{ tr('مشاوره رایگان و بدون تعهد', 'Free & no-obligation quote', 'استشارة مجانية وبدون التزام') }}
              </span>

              <button
                v-if="currentStep < 3"
                type="button"
                @click="goToStep(currentStep + 1)"
                class="h-10 px-4 sm:px-6 rounded-xl bg-najmgreen hover:bg-emerald-900 text-white text-xs font-bold transition-all active:scale-[0.98] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{{ tr('مرحله بعد', 'Next', 'التالي') }}</span>
                <Icon :name="isRTL ? 'mdi:arrow-left' : 'mdi:arrow-right'" class="w-4 h-4 shrink-0" />
              </button>

              <button
                v-else
                type="button"
                @click="handleSubmit"
                :disabled="isSubmitting || !form.name || !form.phone"
                class="h-10 px-4 sm:px-6 rounded-xl bg-najmgreen hover:bg-emerald-900 text-white text-xs font-bold transition-all active:scale-[0.98] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                <Icon v-if="isSubmitting" name="mdi:loading" class="w-4 h-4 animate-spin shrink-0" />
                <span>{{ isSubmitting ? (ui?.form?.submitting || tr('در حال ارسال...', 'Submitting...', 'جاري الإرسال...')) : (ui?.form?.submitBtn || tr('ثبت درخواست مشاوره', 'Submit Inquiry', 'إرسال الطلب')) }}</span>
                <Icon v-if="!isSubmitting" name="mdi:check" class="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </Transition>
      </section>

      <!-- Quiet Trust Line (no boxed mini-cards) -->
      <div class="mt-6 pt-5 border-t border-gray-200/70 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-7 text-xs text-gray-500">
        <div
          v-for="(b, idx) in trustBadges"
          :key="idx"
          class="inline-flex items-center gap-1.5"
        >
          <Icon :name="b.icon" class="w-4 h-4 text-najmgreen/80 shrink-0" />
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
import { toLocalizedDigits } from '~/utils/digits'
import SmartPhoneInput from '~/components/common/SmartPhoneInput.vue'

definePageMeta({
  layout: 'default'
})

const { language, tr } = useLocale()
const isRTL = computed(() => language.value === 'FA' || language.value === 'AR')
const loc = (val: string | number | null | undefined) => toLocalizedDigits(val, language.value)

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

const wizardRef = ref<HTMLElement | null>(null)
const currentStep = ref(1)
const stepDir = ref<'forward' | 'back'>('forward')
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

const stepsMeta = computed(() => [
  { num: 1, label: tr('محصول', 'Product', 'المنتج') },
  { num: 2, label: tr('تیراژ و زمان', 'Volume', 'الكمية') },
  { num: 3, label: tr('تماس', 'Contact', 'التواصل') }
])

const stepTransitionName = computed(() => {
  if (stepDir.value === 'forward') return isRTL.value ? 'step-rtl-fwd' : 'step-ltr-fwd'
  return isRTL.value ? 'step-rtl-back' : 'step-ltr-back'
})

function scrollWizardIntoView() {
  if (!import.meta.client) return
  const el = wizardRef.value
  if (!el) return
  const top = el.getBoundingClientRect().top
  if (top < 96 || top > window.innerHeight * 0.5) {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' })
  }
}

function goToStep(next: number) {
  if (next < 1 || next > 3 || next === currentStep.value) return
  if (!canJumpToStep(next)) return
  stepDir.value = next > currentStep.value ? 'forward' : 'back'
  currentStep.value = next
  scrollWizardIntoView()
}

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
  ['صبح (۸:۳۰ الی ۱۲:۰۰)', 'ظهر (۱۲:۰۰ الی ۱۵:۰۰)', 'عصر (۱۵:۰۰ الی ۱۷:۳۰)'],
  ['Morning (8:30 - 12:00)', 'Noon (12:00 - 15:00)', 'Afternoon (15:00 - 17:30)'],
  ['صباحاً (٨:٣٠ إلى ١٢:٠٠)', 'ظهراً (١٢:٠٠ إلى ١٥:٠٠)', 'مساءً (١٥:٠٠ إلى ١٧:٣٠)']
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
  { icon: 'mdi:clock-fast', title: tr('مشاوره تخصصی در ساعات کاری', 'Expert Consultation', 'استشارة هندسية متخصصة') },
  { icon: 'mdi:package-variant-closed-check', title: tr('امکان ساخت ماکت دست‌ساز', 'Handmade Structural Mockup', 'إمكانية صنع نموذج أولي') },
  { icon: 'mdi:shield-check-outline', title: tr('کنترل کیفیت دقیق چاپ افست', 'Offset Quality Control', 'رقابة جودة طباعة الأوفست') }
])

const activeCategoryTitle = computed(() => {
  const cat = categoriesList.value.find((c: any) => c.id === selectedCategory.value)
  return cat?.title || tr('جعبه مقوایی', 'Folding Cartons', 'علب الكرتون')
})

const activeCategoryShort = computed(() => {
  const t = activeCategoryTitle.value
  return t.length > 18 ? t.split(' و ')[0] : t
})

function canJumpToStep(step: number): boolean {
  if (step === 1) return true
  if (step === 2) return Boolean(selectedCategory.value)
  if (step === 3) return Boolean(selectedCategory.value && selectedQuantity.value)
  return false
}

async function handleSubmit() {
  if (!form.name || !form.phone) {
    goToStep(3)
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
    scrollWizardIntoView()
  } finally {
    isSubmitting.value = false
  }
}

function resetForm() {
  submitted.value = false
  stepDir.value = 'back'
  currentStep.value = 1
  form.name = ''
  form.phone = ''
  form.company = ''
  form.customQuantity = ''
  form.dimensions = ''
  form.deadline = ''
  form.attachmentName = ''
  form.mockupRequested = false
  scrollWizardIntoView()
}
</script>

<style scoped>
.step-btn {
  background: transparent;
  border: 0;
  appearance: none;
  -webkit-appearance: none;
  font-family: inherit;
  line-height: 1.4;
}

.connector-fill {
  transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}

.option-row {
  transition: border-color 0.2s ease, background-color 0.2s ease, transform 0.14s ease;
}
.option-row:active {
  transform: scale(0.99);
}

/* Smooth GPU-only step transitions */
.step-rtl-fwd-enter-active,
.step-rtl-fwd-leave-active,
.step-rtl-back-enter-active,
.step-rtl-back-leave-active,
.step-ltr-fwd-enter-active,
.step-ltr-fwd-leave-active,
.step-ltr-back-enter-active,
.step-ltr-back-leave-active,
.step-fade-enter-active,
.step-fade-leave-active {
  transition: opacity 0.24s cubic-bezier(0.22, 1, 0.36, 1), transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: opacity, transform;
}

.step-rtl-fwd-enter-from,
.step-ltr-back-enter-from { opacity: 0; transform: translate3d(-18px, 0, 0); }
.step-rtl-fwd-leave-to,
.step-ltr-back-leave-to { opacity: 0; transform: translate3d(18px, 0, 0); }

.step-rtl-back-enter-from,
.step-ltr-fwd-enter-from { opacity: 0; transform: translate3d(18px, 0, 0); }
.step-rtl-back-leave-to,
.step-ltr-fwd-leave-to { opacity: 0; transform: translate3d(-18px, 0, 0); }

.step-fade-enter-from,
.step-fade-leave-to { opacity: 0; transform: translate3d(0, 8px, 0); }

.success-pop {
  animation: successPop 0.42s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes successPop {
  0% { opacity: 0; transform: scale(0.75); }
  100% { opacity: 1; transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .connector-fill,
  .option-row,
  .step-rtl-fwd-enter-active,
  .step-rtl-fwd-leave-active,
  .step-rtl-back-enter-active,
  .step-rtl-back-leave-active,
  .step-ltr-fwd-enter-active,
  .step-ltr-fwd-leave-active,
  .step-ltr-back-enter-active,
  .step-ltr-back-leave-active,
  .step-fade-enter-active,
  .step-fade-leave-active {
    transition: none;
  }
  .success-pop { animation: none; }
}
</style>
