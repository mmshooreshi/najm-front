<!-- pages/dash/products.vue -->
<template>
  <div class="space-y-6 select-none font-sans">
    <!-- MODE 1: CATALOG OVERVIEW -->
    <div v-if="!isEditingMode" class="space-y-6">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-lg sm:text-xl font-bold text-slate-900 font-d4">محصولات و نمونه‌کارهای چاپ و بسته‌بندی</h2>
          <p class="text-xs text-slate-500">مدیریت جامع دو بخش تخصصی مجتمع نجم: ۱. صنعت بسته‌بندی و جعبه‌سازی | ۲. خدمات چاپ افست و اوراق تجاری</p>
        </div>

        <button
          type="button"
          @click="openProductStudio(null)"
          class="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-900/15 transition-all font-d4 cursor-pointer self-start"
        >
          <AdminIcon name="plus" class="w-4 h-4" />
          <span>افزودن نمونه‌کار / محصول جدید</span>
        </button>
      </div>

      <!-- Compact Unified Filter & Search Toolbar -->
      <div class="p-3 rounded-2xl bg-white border border-slate-200 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 text-xs">
        <div class="relative flex-1 max-w-sm">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="جستجو در نام محصول، مقوا، روکش..."
            class="w-full h-9 pr-8 pl-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
          />
          <AdminIcon name="search" class="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <div class="w-full sm:w-52">
            <DashSelect
              v-model="activeDivision"
              size="sm"
              :options="masterDivisions.map(div => ({ value: div.id, label: `${div.label} (${toFaDigits(getDivisionCount(div.id))})` }))"
              @change="activeCategory = 'all'"
            />
          </div>

          <div class="w-full sm:w-56">
            <DashSelect
              v-model="activeCategory"
              size="sm"
              :options="availableCategories.map(cat => ({ value: cat.id, label: `${cat.label} (${toFaDigits(getCategoryCount(cat.id))})` }))"
            />
          </div>
        </div>
      </div>

      <!-- Products Grid -->
      <div v-if="loading" class="p-16 text-center text-slate-500 text-xs font-d4">
        در حال بارگذاری کاتالوگ محصولات...
      </div>

      <div v-else-if="filteredProducts.length === 0" class="p-16 text-center text-slate-500 text-xs font-d4">
        موردی در این بخش یافت نشد.
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <div
          v-for="prod in filteredProducts"
          :key="prod.id"
          @click="openProductStudio(prod)"
          class="rounded-2xl bg-white border border-slate-200 overflow-hidden flex flex-col justify-between hover:border-najmgreen hover:shadow-lg transition-all group cursor-pointer"
        >
          <!-- Product Photo with Safe Fallback -->
          <div class="relative h-48 bg-slate-50 flex items-center justify-center p-3 overflow-hidden">
            <img
              v-if="prod.image && !brokenImages[prod.id]"
              :src="prod.image"
              :alt="prod.title"
              @error="brokenImages[prod.id] = true"
              class="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
            />
            <div v-else class="flex flex-col items-center justify-center text-slate-300 gap-1">
              <AdminIcon name="photo" class="w-8 h-8" />
              <span class="text-[10px] font-mono text-slate-400">بدون تصویر</span>
            </div>

            <!-- Division & Category Badges -->
            <div class="absolute top-3 right-3 flex items-center gap-1.5">
              <span
                class="px-2.5 py-1 rounded-full text-[10px] font-bold border backdrop-blur-md font-d4"
                :class="prod.division === 'packaging' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-cyan-50 border-cyan-200 text-cyan-700'"
              >
                {{ prod.division === 'packaging' ? '📦 بسته‌بندی' : '🖨️ چاپ تجاری' }}
              </span>
              <span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-50 border border-slate-200 text-slate-700 backdrop-blur-md font-d4">
                {{ prod.categoryLabel || prod.category }}
              </span>
            </div>

            <!-- 3-Locales indicator -->
            <div class="absolute bottom-2 left-2 flex items-center gap-1 text-[9px] font-mono px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-500">
              <span :class="prod.locales?.fa ? 'text-emerald-700 font-bold' : 'opacity-40'">FA</span>
              <span>&middot;</span>
              <span :class="prod.locales?.en ? 'text-emerald-700 font-bold' : 'opacity-40'">EN</span>
              <span>&middot;</span>
              <span :class="prod.locales?.ar ? 'text-emerald-700 font-bold' : 'opacity-40'">AR</span>
            </div>
          </div>

          <!-- Specifications & Content -->
          <div class="p-5 flex-1 flex flex-col justify-between space-y-3.5">
            <div class="space-y-2">
              <h3 class="text-sm font-bold text-slate-900 font-d4 leading-relaxed line-clamp-1">
                {{ prod.title }}
              </h3>

              <!-- Technical Chips -->
              <div class="flex flex-wrap gap-1.5 pt-0.5">
                <span class="px-2 py-0.5 rounded-md bg-slate-50 text-[10px] text-slate-700 border border-slate-200/80 font-d4">
                  {{ prod.paperType }}
                </span>
                <span v-if="prod.coating" class="px-2 py-0.5 rounded-md bg-emerald-50 text-[10px] text-emerald-700 border border-emerald-200 font-d4">
                  {{ prod.coating }}
                </span>
                <span v-if="prod.dimensions" class="px-2 py-0.5 rounded-md bg-slate-50 text-[10px] font-mono text-slate-500 border border-slate-200/80">
                  {{ prod.dimensions }}
                </span>
                <span v-if="prod.binding" class="px-2 py-0.5 rounded-md bg-purple-50 text-[10px] text-purple-700 border border-purple-200 font-d4">
                  {{ prod.binding }}
                </span>
                <span class="px-2 py-0.5 rounded-md bg-slate-50 text-[10px] font-mono text-amber-700 border border-amber-200">
                  تیراژ: {{ formatQty(prod.minQty) }}
                </span>
              </div>

              <p class="text-xs text-slate-500 line-clamp-2 leading-relaxed pt-1">
                {{ prod.description }}
              </p>
            </div>

            <!-- Card Actions -->
            <div class="pt-3 border-t border-slate-200/80 flex items-center justify-between">
              <button
                type="button"
                @click="openProductStudio(prod)"
                class="px-3.5 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold font-d4 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <AdminIcon name="edit" class="w-3.5 h-3.5" />
                <span>ویرایش تخصصی محصول</span>
              </button>

              <button
                type="button"
                @click.stop="deleteProduct(prod.id)"
                class="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                title="حذف محصول"
              >
                <AdminIcon name="trash" class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- MODE 2: DEDICATED FULL-PAGE PACKAGING & PRINTING STUDIO (NOT A MODAL!) -->
    <div v-else class="space-y-6">
      <!-- Studio Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-3xl bg-white border border-slate-200">
        <div class="flex flex-wrap items-center gap-3">
          <button
            type="button"
            @click="isEditingMode = false"
            class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer font-d4"
          >
            <AdminIcon name="chevron-right" class="w-4 h-4" />
            <span>بازگشت به لیست کاتالوگ</span>
          </button>

          <div>
            <div class="flex items-center gap-2">
              <h2 class="text-base sm:text-lg font-bold text-slate-900 font-d4">
                {{ editingProduct.id ? `ویرایش تخصصی: ${editingProduct.title}` : 'ثبت نمونه‌کار و محصول جدید' }}
              </h2>
              <span
                class="px-2.5 py-0.5 rounded-full text-[10px] font-bold border font-d4"
                :class="editingProduct.division === 'packaging' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-cyan-100 text-cyan-700 border-cyan-200'"
              >
                {{ editingProduct.division === 'packaging' ? 'بخش بسته‌بندی' : 'بخش چاپ تجاری' }}
              </span>
            </div>
            <p class="text-xs text-slate-500">تنظیم متون ۳ زبانه، مشخصات صنعتی متریال، تصاویر و تیراژ تولید</p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="saveProductStudio"
            class="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-900/15 transition-all font-d4 cursor-pointer"
          >
            <AdminIcon name="save" class="w-4 h-4" />
            <span>ذخیره نهایی در دیتابیس</span>
          </button>
        </div>
      </div>

      <!-- Studio Navigation Tabs -->
      <div class="flex items-center gap-1.5 overflow-x-auto p-1.5 rounded-2xl bg-white border border-slate-200 font-d4 custom-scrollbar text-xs">
        <button
          v-for="st in studioTabs"
          :key="st.id"
          type="button"
          @click="activeStudioTab = st.id"
          class="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all shrink-0 cursor-pointer"
          :class="activeStudioTab === st.id ? 'bg-najmgreen text-white font-bold shadow-xs' : 'text-slate-500 hover:text-slate-900'"
        >
          <AdminIcon :name="st.icon" class="w-4 h-4" />
          <span>{{ st.label }}</span>
        </button>
      </div>

      <!-- TAB 1: 3-LOCALE (FA / EN / AR) CONTENT & DIVISION -->
      <div v-if="activeStudioTab === 'locales'" class="rounded-3xl bg-white border border-slate-200 p-6 space-y-6">
        <!-- Division Picker in Studio -->
        <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
          <label class="font-bold text-slate-800 font-d4 text-xs">حوزه تخصصی محصول (Division):</label>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-d4">
            <button
              type="button"
              @click="editingProduct.division = 'packaging'"
              class="p-3 rounded-xl border flex items-center justify-center gap-2 font-bold cursor-pointer transition-all"
              :class="editingProduct.division === 'packaging' ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-md' : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900'"
            >
              <span>📦</span>
              <span>صنعت بسته‌بندی، جعبه‌سازی و هاردباکس</span>
            </button>
            <button
              type="button"
              @click="editingProduct.division = 'printing'"
              class="p-3 rounded-xl border flex items-center justify-center gap-2 font-bold cursor-pointer transition-all"
              :class="editingProduct.division === 'printing' ? 'bg-cyan-50 border-cyan-500 text-cyan-700 shadow-md' : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900'"
            >
              <span>🖨️</span>
              <span>خدمات چاپ تجاری، کاتالوگ و ست اداری</span>
            </button>
          </div>
        </div>

        <!-- 3-Locale Switcher -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h3 class="text-sm font-bold text-slate-900 font-d4">عناوین و متون ۳ زبانه</h3>
            <p class="text-xs text-slate-500">تنظیم نام محصول، خلاصه و کاربرد در شلف و صادرات به زبان‌های فارسی، انگلیسی و عربی</p>
          </div>

          <div class="flex items-center max-w-full overflow-x-auto no-scrollbar p-1 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono">
            <button
              v-for="lang in ['fa', 'en', 'ar']"
              :key="lang"
              type="button"
              @click="activeLocaleTab = lang as any"
              class="px-2.5 sm:px-3.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer uppercase flex items-center gap-1.5 whitespace-nowrap shrink-0"
              :class="activeLocaleTab === lang ? 'bg-najmgreen text-white font-bold' : 'text-slate-500 hover:text-slate-900'"
            >
              <span>{{ lang === 'fa' ? '🇮🇷 فارسی (FA)' : lang === 'en' ? '🇬🇧 English (EN)' : '🇸🇦 العربية (AR)' }}</span>
            </button>
          </div>
        </div>

        <div class="space-y-4 text-xs">
          <!-- Title in active language -->
          <div class="space-y-1">
            <label class="font-bold text-slate-800 font-d4">نام و عنوان محصول ({{ activeLocaleTab.toUpperCase() }}):</label>
            <input
              v-model="editingProduct.locales[activeLocaleTab].title"
              type="text"
              class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              :dir="activeLocaleTab === 'en' ? 'ltr' : 'rtl'"
            />
          </div>

          <!-- Application / Industry -->
          <div class="space-y-1">
            <label class="font-bold text-slate-800 font-d4">کاربرد و صنایع هدف ({{ activeLocaleTab.toUpperCase() }}):</label>
            <input
              v-model="editingProduct.locales[activeLocaleTab].application"
              type="text"
              class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              :dir="activeLocaleTab === 'en' ? 'ltr' : 'rtl'"
            />
          </div>

          <!-- Description -->
          <div class="space-y-1">
            <label class="font-bold text-slate-800 font-d4">توضیحات کامل و ویژگی‌ها ({{ activeLocaleTab.toUpperCase() }}):</label>
            <textarea
              v-model="editingProduct.locales[activeLocaleTab].description"
              rows="4"
              class="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 leading-relaxed focus:border-emerald-500 focus:outline-none"
              :dir="activeLocaleTab === 'en' ? 'ltr' : 'rtl'"
            ></textarea>
          </div>

          <!-- Slug & Specific Category -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200">
            <div class="space-y-1">
              <label class="font-bold text-slate-700 font-d4">نامک انگلیسی در آدرس (Slug):</label>
              <input
                v-model="editingProduct.slug"
                type="text"
                class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 font-mono focus:border-emerald-500 focus:outline-none"
                dir="ltr"
              />
            </div>

            <div class="space-y-1.5">
              <label class="font-bold text-slate-700 font-d4 text-sm">دسته‌بندی موضوعی:</label>
              <DashSelect
                v-model="editingProduct.category"
                :options="editingProduct.division === 'packaging'
                  ? [
                      { value: 'hardbox', label: 'هاردباکس و جعبه سخت لوکس' },
                      { value: 'folding_carton', label: 'جعبه مقوایی و ایندربرد بهداشتی' },
                      { value: 'laminated_carton', label: 'کارتن لمینتی و فلوت‌دار صادراتی' },
                      { value: 'shopping_bag', label: 'ساک دستی و شاپینگ بگ تبلیغاتی' },
                      { value: 'flexible_pouch', label: 'لفاف پلیمری، پاکت زیپ‌کیپ و ساشه' }
                    ]
                  : [
                      { value: 'catalog_brochure', label: 'کاتالوگ جامع و بروشور چندلت' },
                      { value: 'folder_stationery', label: 'فولدر، پوشه و ست اوراق اداری' },
                      { value: 'calendar_planner', label: 'سررسید، سالنامه و تقویم رومیزی' },
                      { value: 'business_card', label: 'کارت ویزیت لوکس و ضمانت‌نامه' },
                      { value: 'book_magazine', label: 'کتابچه، مجله و نشریات' },
                      { value: 'label_sticker', label: 'لیبل و استیکر رول و شیت' }
                    ]"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 2: VISUAL MEDIA STUDIO & DIELINE -->
      <div v-else-if="activeStudioTab === 'media'" class="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 class="text-base font-bold text-slate-900 font-d4">تصویر شاخص، گالری و فایل قالب تیغ</h3>
            <p class="text-sm text-slate-500 mt-0.5">انتخاب مستقیم از کتابخانه فایل‌های سرور یا ویرایش در استودیو مدیا</p>
          </div>
          <button
            type="button"
            @click="openMediaStudioForProduct"
            class="px-4 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-sm font-bold font-d4 flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <AdminIcon name="sparkles" class="w-4 h-4" />
            <span>ویرایش در استودیو مدیا</span>
          </button>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <!-- Main Photo Showcase -->
          <div class="lg:col-span-5 space-y-4">
            <label class="block font-bold text-slate-800 text-sm font-d4">تصویر شاخص محصول:</label>
            <div class="h-72 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center p-4 overflow-hidden">
              <img
                v-if="editingProduct.image && !mainImageBroken"
                :src="editingProduct.image"
                :alt="editingProduct.title"
                @error="mainImageBroken = true"
                @load="mainImageBroken = false"
                class="max-h-full max-w-full object-contain rounded-xl"
              />
              <div v-else class="text-center space-y-2 text-slate-400">
                <AdminIcon name="photograph" class="w-10 h-10 mx-auto opacity-40" />
                <p class="text-sm font-bold text-slate-500">تصویر انتخاب نشده یا در دسترس نیست</p>
                <p class="text-xs text-slate-400">یک تصویر از گالری سمت چپ انتخاب کنید</p>
              </div>
            </div>

            <div class="space-y-1.5">
              <label class="block font-bold text-slate-700 text-xs font-d4">مسیر تصویر شاخص:</label>
              <input
                v-model="editingProduct.image"
                type="text"
                dir="ltr"
                placeholder="/images/products/..."
                class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-800 focus:border-najmgreen focus:outline-none"
              />
            </div>

            <div class="space-y-1.5">
              <label class="block font-bold text-slate-700 text-xs font-d4">فایل قالب تیغ / دایکات (PDF / AI / DXF):</label>
              <input
                v-model="editingProduct.dielineUrl"
                type="text"
                dir="ltr"
                placeholder="/downloads/dielines/..."
                class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-800 focus:border-najmgreen focus:outline-none"
              />
            </div>

            <!-- Multi-Image Product Gallery Manager -->
            <div class="pt-3 border-t border-slate-100 space-y-2.5">
              <div class="flex items-center justify-between">
                <label class="font-bold text-slate-800 text-xs font-d4">
                  گالری چندتصویری محصول ({{ toFaDigits((editingProduct.gallery || []).length) }} عکس):
                </label>
                <span class="text-[11px] text-slate-400">کلیک روی گالری برای افزودن</span>
              </div>

              <div v-if="(editingProduct.gallery || []).length === 0" class="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-400">
                هنوز تصویری به گالری اضافه نشده است. از لیست سمت چپ تصاویر را اضافه کنید.
              </div>

              <div v-else class="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                <div
                  v-for="(gUrl, gIdx) in editingProduct.gallery"
                  :key="`${gUrl}-${gIdx}`"
                  class="relative group rounded-xl border bg-slate-50 p-1.5 flex flex-col gap-1"
                  :class="editingProduct.image === gUrl ? 'border-najmgreen ring-2 ring-najmgreen/20' : 'border-slate-200'"
                >
                  <div class="aspect-square rounded-lg bg-white overflow-hidden flex items-center justify-center">
                    <img :src="gUrl" class="w-full h-full object-contain" />
                  </div>
                  <div class="flex items-center justify-between gap-0.5 text-[10px]">
                    <button
                      type="button"
                      @click="moveGalleryItem(gIdx, -1)"
                      :disabled="gIdx === 0"
                      class="px-1 py-0.5 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                      title="جلوتر"
                    >
                      →
                    </button>
                    <button
                      type="button"
                      @click="editingProduct.image = gUrl"
                      class="px-1.5 py-0.5 rounded font-bold cursor-pointer"
                      :class="editingProduct.image === gUrl ? 'bg-najmgreen text-white' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'"
                      title="تنظیم به عنوان تصویر شاخص"
                    >
                      {{ editingProduct.image === gUrl ? 'شاخص' : 'انتخاب' }}
                    </button>
                    <button
                      type="button"
                      @click="moveGalleryItem(gIdx, 1)"
                      :disabled="gIdx === editingProduct.gallery.length - 1"
                      class="px-1 py-0.5 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                      title="عقب‌تر"
                    >
                      ←
                    </button>
                  </div>
                  <button
                    type="button"
                    @click="removeGalleryItem(gIdx)"
                    class="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-xs opacity-0 group-hover:opacity-100 transition cursor-pointer"
                    title="حذف از گالری"
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Gallery Browser Tray -->
          <div class="lg:col-span-7 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label class="font-bold text-slate-800 text-sm font-d4">انتخاب از گالری سرور ({{ toFaDigits(filteredGalleryAssets.length) }} تصویر):</label>
              <input
                v-model="gallerySearch"
                type="text"
                placeholder="جستجو در نام فایل..."
                class="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:border-najmgreen focus:outline-none w-48"
              />
            </div>

            <div class="h-96 overflow-y-auto rounded-2xl bg-slate-50 border border-slate-200 p-3.5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 content-start custom-scrollbar">
              <div
                v-for="item in filteredGalleryAssets"
                :key="item.url"
                class="group rounded-xl bg-white border p-2 flex flex-col gap-1.5 text-center transition-all hover:border-najmgreen"
                :class="(editingProduct.gallery || []).includes(item.url) || editingProduct.image === item.url ? 'border-najmgreen ring-2 ring-najmgreen/20' : 'border-slate-200'"
              >
                <button
                  type="button"
                  @click="addToProductGallery(item.url)"
                  class="w-full h-24 rounded-lg bg-slate-50 flex items-center justify-center overflow-hidden p-1 cursor-pointer"
                  title="افزودن به گالری محصول"
                >
                  <img :src="item.url" :alt="item.filename" loading="lazy" class="max-w-full max-h-full object-contain" />
                </button>
                <span class="text-[11px] font-mono text-slate-600 truncate w-full" dir="ltr">{{ item.filename }}</span>
                <div class="flex items-center gap-1 text-[10px]">
                  <button
                    type="button"
                    @click="addToProductGallery(item.url)"
                    class="flex-1 py-1 rounded-lg font-bold cursor-pointer transition"
                    :class="(editingProduct.gallery || []).includes(item.url) ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 hover:bg-emerald-50 text-slate-700'"
                  >
                    {{ (editingProduct.gallery || []).includes(item.url) ? '✓ در گالری' : '+ گالری' }}
                  </button>
                  <button
                    type="button"
                    @click="selectGalleryImage(item.url)"
                    class="px-2 py-1 rounded-lg font-bold cursor-pointer transition"
                    :class="editingProduct.image === item.url ? 'bg-najmgreen text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'"
                    title="تنظیم به عنوان تصویر شاخص"
                  >
                    شاخص
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 3: DYNAMIC INDUSTRIAL & PRINTING SPECS -->
      <div v-else-if="activeStudioTab === 'specs'" class="rounded-3xl bg-white border border-slate-200 p-6 space-y-6">
        <div>
          <h3 class="text-sm font-bold text-slate-900 font-d4">مشخصات فنی و متریال صنعتی</h3>
          <p class="text-xs text-slate-500">
            {{ editingProduct.division === 'packaging' ? 'نوع مقوا، ساختار بازشو، خدمات تکمیلی و قالب دایکات' : 'قطع استاندارد، گرماژ کاغذ، نوع صحافی و سیستم چاپ افست' }}
          </p>
        </div>

        <!-- 1. PACKAGING SPECS FORM -->
        <div v-if="editingProduct.division === 'packaging'" class="space-y-5">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div class="space-y-1">
              <label class="font-bold text-slate-700 font-d4">نوع مقوا / متریال پایه:</label>
              <input
                v-model="editingProduct.paperType"
                type="text"
                placeholder="مثال: مقوای ایندربرد بهداشتی ۳۵۰ گرم"
                class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-slate-700 font-d4">ابعاد استاندارد (طول×عرض×ارتفاع cm):</label>
              <input
                v-model="editingProduct.dimensions"
                type="text"
                placeholder="مثال: ۲۲ × ۱۶ × ۶ سانتی‌متر"
                class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 font-mono focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-slate-700 font-d4">خلاصه روکش و خدمات پس از چاپ:</label>
              <input
                v-model="editingProduct.coating"
                type="text"
                placeholder="مثال: طلاکوب مات + سلفون حرارتی"
                class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <!-- Checkboxes for Packaging Finishing Features -->
          <div class="pt-4 border-t border-slate-200 space-y-3">
            <span class="text-xs font-bold text-slate-700 font-d4">خدمات تکمیلی و سفارشی‌سازی جعبه:</span>
            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 text-xs">
              <label
                v-for="feat in packagingFinishingOptions"
                :key="feat"
                class="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-emerald-200 transition-colors cursor-pointer select-none"
              >
                <input type="checkbox" class="w-4 h-4 rounded accent-emerald-500" />
                <span class="text-slate-800 font-d4">{{ feat }}</span>
              </label>
            </div>
          </div>
        </div>

        <!-- 2. COMMERCIAL PRINTING SPECS FORM -->
        <div v-else class="space-y-5">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div class="space-y-1">
              <label class="font-bold text-slate-700 font-d4">نوع کاغذ و گرماژ:</label>
              <input
                v-model="editingProduct.paperType"
                type="text"
                placeholder="مثال: گلاسه ۲۰۰ گرم داخلی + ۳۰۰ گرم جلد"
                class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-slate-700 font-d4">قطع و ابعاد چاپ:</label>
              <input
                v-model="editingProduct.dimensions"
                type="text"
                placeholder="مثال: قطع رحلی (A4) / ۲۱ × ۲۹.۷ سانتی‌متر"
                class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-slate-700 font-d4">نوع صحافی و جلد:</label>
              <input
                v-model="editingProduct.binding"
                type="text"
                placeholder="مثال: چسب گرم PUR / منگنه لوپ / فنر دوبل"
                class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
            <div class="space-y-1">
              <label class="font-bold text-slate-700 font-d4">سیستم چاپ:</label>
              <input
                v-model="editingProduct.printSystem"
                type="text"
                placeholder="مثال: افست هایدلبرگ ۵ رنگ با برج ورنی"
                class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-slate-700 font-d4">روکش محافظ:</label>
              <input
                v-model="editingProduct.coating"
                type="text"
                placeholder="مثال: سلفون مات حرارتی + یووی موضعی"
                class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 4: QUANTITY TIERS & TIMELINE -->
      <div v-else-if="activeStudioTab === 'pricing'" class="rounded-3xl bg-white border border-slate-200 p-6 space-y-6">
        <div>
          <h3 class="text-sm font-bold text-slate-900 font-d4">پله‌های تیراژ و زمان‌بندی تحویل سفارش</h3>
          <p class="text-xs text-slate-500">حداقل تیراژ اقتصادی، زمان ساخت ماکت ۳D و تحویل بار انبوه</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div class="space-y-1">
            <label class="font-bold text-slate-700 font-d4">حداقل تیراژ اقتصادی سفارش:</label>
            <input
              v-model="editingProduct.minQty"
              type="text"
              placeholder="مثال: ۲,۰۰۰ عدد"
              class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div class="space-y-1">
            <label class="font-bold text-slate-700 font-d4">زمان تحویل سفارش انبوه:</label>
            <input
              v-model="editingProduct.leadTime"
              type="text"
              placeholder="مثال: ۷ الی ۱۰ روز کاری"
              class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>
      </div>
      <!-- TAB 5: SEO & SCHEMA -->
      <div v-else-if="activeStudioTab === 'seo'" class="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 class="text-base font-bold text-slate-900 font-d4">تنظیمات سئو، اسکیما و شبکه‌های اجتماعی</h3>
            <p class="text-sm text-slate-500 mt-0.5">مدیریت متا تگ‌ها، پیش‌نمایش گوگل، کلمات کلیدی و اسکیمای ساختاریافته محصول</p>
          </div>
          <div class="flex items-center gap-2 px-3.5 py-2 rounded-xl border" :class="seoScore >= 80 ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : seoScore >= 50 ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-rose-50 border-rose-200 text-rose-700'">
            <span class="text-xs font-bold">امتیاز سئو:</span>
            <span class="text-base font-bold">{{ toFaDigits(seoScore) }}٪</span>
          </div>
        </div>

        <!-- Google SERP Preview -->
        <div class="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
          <div class="text-xs text-slate-500 font-mono truncate" dir="ltr">https://chapenajm.com/products/{{ editingProduct.slug || 'product-slug' }}</div>
          <div class="text-lg font-bold text-[#1a0dab] truncate">{{ editingProduct.seo?.title || editingProduct.title }}</div>
          <div class="text-sm text-[#4d5156] line-clamp-2 leading-relaxed">{{ editingProduct.seo?.description || editingProduct.description }}</div>
        </div>

        <!-- Main SEO Fields -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div class="space-y-1.5">
            <label class="block text-sm font-bold text-slate-800">نامک مسیر (URL Slug)</label>
            <input v-model="editingProduct.slug" type="text" dir="ltr" class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-mono focus:border-najmgreen focus:outline-none" />
          </div>

          <div class="space-y-1.5">
            <label class="block text-sm font-bold text-slate-800">کلمه کلیدی کانونی (Focus Keyword)</label>
            <input v-model="editingProduct.seo.focusKeyword" type="text" placeholder="مثلاً: هاردباکس مگنتی زعفران" class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm focus:border-najmgreen focus:outline-none" />
          </div>

          <div class="space-y-1.5 md:col-span-2">
            <div class="flex items-center justify-between">
              <label class="text-sm font-bold text-slate-800">عنوان سئو (Meta Title)</label>
              <span class="text-xs font-bold" :class="metaTitleLen >= 30 && metaTitleLen <= 60 ? 'text-emerald-600' : 'text-amber-600'">
                {{ toFaDigits(metaTitleLen) }} / ۶۰ کاراکتر
              </span>
            </div>
            <input v-model="editingProduct.seo.title" type="text" placeholder="عنوان بهینه برای نمایش در نتایج گوگل..." class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm focus:border-najmgreen focus:outline-none" />
          </div>

          <div class="space-y-1.5 md:col-span-2">
            <div class="flex items-center justify-between">
              <label class="text-sm font-bold text-slate-800">توضیحات سئو (Meta Description)</label>
              <span class="text-xs font-bold" :class="metaDescLen >= 110 && metaDescLen <= 160 ? 'text-emerald-600' : 'text-amber-600'">
                {{ toFaDigits(metaDescLen) }} / ۱۶۰ کاراکتر
              </span>
            </div>
            <textarea v-model="editingProduct.seo.description" rows="3" placeholder="توضیحات جذاب و شامل کلمه کلیدی جهت افزایش نرخ کلیک..." class="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm leading-relaxed focus:border-najmgreen focus:outline-none" />
          </div>

          <div class="space-y-1.5 md:col-span-2">
            <label class="block text-sm font-bold text-slate-800">کلمات کلیدی فرعی (با ویرگول جدا کنید)</label>
            <input v-model="editingProduct.seo.secondaryKeywords" type="text" placeholder="بسته‌بندی صادراتی، جعبه سخت، چاپ افست" class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm focus:border-najmgreen focus:outline-none" />
          </div>

          <div class="space-y-1.5">
            <label class="block text-sm font-bold text-slate-800">نشانی کانونیکال (Canonical URL)</label>
            <input v-model="editingProduct.seo.canonical" type="text" dir="ltr" :placeholder="`https://chapenajm.com/products/${editingProduct.slug || ''}`" class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-mono focus:border-najmgreen focus:outline-none" />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1.5">
              <label class="block text-sm font-bold text-slate-800">دستور ربات‌ها (Robots)</label>
              <DashSelect
                v-model="editingProduct.seo.robots"
                dir="ltr"
                :options="['index, follow', 'noindex, follow', 'noindex, nofollow']"
              />
            </div>
            <div class="space-y-1.5">
              <label class="block text-sm font-bold text-slate-800">نوع اسکیما (JSON-LD)</label>
              <DashSelect
                v-model="editingProduct.seo.schemaType"
                dir="ltr"
                :options="['Product', 'Service', 'CreativeWork']"
              />
            </div>
          </div>

          <div class="space-y-1.5">
            <label class="block text-sm font-bold text-slate-800">عنوان اشتراک‌گذاری (OG Title)</label>
            <input v-model="editingProduct.seo.ogTitle" type="text" placeholder="در صورت خالی بودن از عنوان سئو استفاده می‌شود" class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm focus:border-najmgreen focus:outline-none" />
          </div>

          <div class="space-y-1.5">
            <label class="block text-sm font-bold text-slate-800">تصویر اشتراک‌گذاری (OG Image)</label>
            <input v-model="editingProduct.seo.ogImage" type="text" dir="ltr" :placeholder="editingProduct.image || '/images/...'" class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-mono focus:border-najmgreen focus:outline-none" />
          </div>
        </div>

        <!-- SEO Checklist -->
        <div class="pt-4 border-t border-slate-100">
          <div class="text-sm font-bold text-slate-800 mb-3">چک‌لیست کیفیت سئو</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-sm">
            <div v-for="chk in seoChecklist" :key="chk.label" class="flex items-center gap-2 p-3 rounded-xl border" :class="chk.ok ? 'bg-emerald-50/50 border-emerald-200 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-500'">
              <span class="font-bold">{{ chk.ok ? '✓' : '○' }}</span>
              <span>{{ chk.label }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 6: PRODUCT ANALYTICS -->
      <div v-else-if="activeStudioTab === 'analytics'" class="rounded-3xl bg-white border border-slate-200 p-6 space-y-4 text-xs">
        <div>
          <h3 class="text-sm font-bold text-slate-900">آمار بازدید و عملکرد این محصول در سایت</h3>
          <p class="text-slate-500 mt-0.5">اطلاعات زنده از سیستم تله‌متری اختصاصی سایت</p>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div class="text-slate-500">بازدید صفحه محصول</div>
            <div class="text-xl font-bold font-mono text-emerald-700 mt-1">{{ productAnalytics.views }}</div>
          </div>
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div class="text-slate-500">کلیک دکمه‌ها</div>
            <div class="text-xl font-bold font-mono text-sky-700 mt-1">{{ productAnalytics.taps }}</div>
          </div>
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div class="text-slate-500">میانگین مکث (ثانیه)</div>
            <div class="text-xl font-bold font-mono text-slate-900 mt-1">{{ productAnalytics.dwellSec }}</div>
          </div>
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div class="text-slate-500">نرخ تعامل</div>
            <div class="text-xl font-bold font-mono text-slate-900 mt-1">{{ productAnalytics.ctr }}٪</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { openMediaStudio } from '@/store/adminEditStore'
import { useDashboardState, useDashboardHydrated } from '~/composables/useDashboardCache'
import AdminIcon from '~/components/admin/AdminIcon.vue'

import DashSelect from '~/components/dash/DashSelect.vue'

definePageMeta({
  layout: 'dash'
})

const prodHydrated = useDashboardHydrated('dash-products')
const loading = ref(!prodHydrated.value)
const isEditingMode = ref(false)
const searchQuery = useDashboardState<string>('dash-products-search', () => '')
const activeDivision = useDashboardState<'all' | 'packaging' | 'printing'>('dash-products-division', () => 'all')
const activeCategory = useDashboardState<string>('dash-products-category', () => 'all')
const activeStudioTab = ref('locales')
const activeLocaleTab = ref<'fa' | 'en' | 'ar'>('fa')
const galleryAssets = useDashboardState<any[]>('dash-products-gallery', () => [])

const products = useDashboardState<any[]>('dash-products-list', () => [])

const masterDivisions = [
  { id: 'all', icon: '🗂️', label: 'همه محصولات و خدمات' },
  { id: 'packaging', icon: '📦', label: 'صنعت بسته‌بندی و جعبه‌سازی' },
  { id: 'printing', icon: '🖨️', label: 'خدمات چاپ و اوراق تجاری' }
]

const packagingCategories = [
  { id: 'all', label: 'همه جعبه‌ها' },
  { id: 'hardbox', label: 'هاردباکس لوکس' },
  { id: 'folding_carton', label: 'جعبه ایندربرد دارویی' },
  { id: 'laminated_carton', label: 'کارتن لمینتی' },
  { id: 'shopping_bag', label: 'ساک دستی و بگ' },
  { id: 'flexible_pouch', label: 'لفاف و پاکت پلیمری' }
]

const printingCategories = [
  { id: 'all', label: 'همه اوراق چاپی' },
  { id: 'catalog_brochure', label: 'کاتالوگ و بروشور' },
  { id: 'folder_stationery', label: 'فولدر و ست اداری' },
  { id: 'calendar_planner', label: 'سررسید و تقویم' },
  { id: 'business_card', label: 'کارت ویزیت لوکس' },
  { id: 'book_magazine', label: 'کتاب و نشریات' },
  { id: 'label_sticker', label: 'لیبل و استیکر' }
]

const availableCategories = computed(() => {
  if (activeDivision.value === 'packaging') return packagingCategories
  if (activeDivision.value === 'printing') return printingCategories
  return [
    { id: 'all', label: 'همه دسته‌بندی‌ها' },
    ...packagingCategories.filter(c => c.id !== 'all'),
    ...printingCategories.filter(c => c.id !== 'all')
  ]
})

const studioTabs = [
  { id: 'locales', icon: 'edit', label: 'عناوین و متون ۳ زبانه' },
  { id: 'media', icon: 'photo', label: 'عکس‌ها و قالب تیغ' },
  { id: 'specs', icon: 'crop', label: 'مشخصات متریال و چاپ' },
  { id: 'pricing', icon: 'diff', label: 'تیراژ و تحویل' },
  { id: 'seo', icon: 'link', label: 'سئو و اسکیمای محصول' },
  { id: 'analytics', icon: 'chart-pie', label: 'آمار بازدید محصول' }
]

const brokenImages = reactive<Record<string, boolean>>({})
const trafficStats = ref<any>(null)

const productAnalytics = computed(() => {
  const slug = editingProduct.slug || ''
  const list = trafficStats.value?.page_interactions || []
  const found = list.find((p: any) => p.url && slug && p.url.includes(slug))
  const views = found?.views || 0
  const taps = found?.taps || 0
  return {
    views,
    taps,
    dwellSec: found?.dwell_sec || 0,
    ctr: views > 0 ? Math.round((taps / views) * 100) : 0
  }
})

const packagingFinishingOptions = [
  'طلاکوب مات حرارتی',
  'طلاکوب براق',
  'نقره‌کوب',
  'یووی موضعی برجسته',
  'یووی شنی',
  'سلفون مات حرارتی',
  'سلفون براق',
  'امباس و برجسته‌سازی',
  'خط بریل نابینایان',
  'پنجره طلق شفاف PET',
  'قفل مگنتی نئودیمیوم',
  'روکش فوم و مخمل داخلی'
]

const editingProduct = reactive<any>({
  id: '',
  slug: '',
  division: 'packaging',
  title: '',
  category: 'hardbox',
  categoryLabel: 'هاردباکس لوکس',
  image: '/videos/01.webp',
  gallery: [] as string[],
  paperType: 'مقوای کرجی ۲ میل + گالینگور',
  coating: 'طلاکوب مات + سلفون حرارتی',
  dimensions: '۲۲×۱۶×۶ سانتی‌متر',
  binding: '',
  printSystem: 'افست هایدلبرگ ۵ رنگ',
  minQty: '۲,۰۰۰ عدد',
  leadTime: '۷ الی ۱۰ روز کاری',
  description: '',
  dielineUrl: '',
  seo: {
    title: '',
    description: '',
    focusKeyword: '',
    secondaryKeywords: '',
    canonical: '',
    robots: 'index, follow',
    schemaType: 'Product',
    ogTitle: '',
    ogImage: ''
  },
  locales: {
    fa: { title: '', description: '', application: '' },
    en: { title: '', description: '', application: '' },
    ar: { title: '', description: '', application: '' }
  }
})

const gallerySearch = ref('')
const mainImageBroken = ref(false)

watch(() => editingProduct.image, () => {
  mainImageBroken.value = false
})

function selectGalleryImage(url: string) {
  mainImageBroken.value = false
  editingProduct.image = url
  if (!Array.isArray(editingProduct.gallery)) editingProduct.gallery = []
  if (!editingProduct.gallery.includes(url)) {
    editingProduct.gallery.unshift(url)
  }
}

function addToProductGallery(url: string) {
  if (!Array.isArray(editingProduct.gallery)) editingProduct.gallery = []
  if (!editingProduct.gallery.includes(url)) {
    editingProduct.gallery.push(url)
  }
  if (!editingProduct.image) {
    editingProduct.image = url
  }
}

function removeGalleryItem(idx: number) {
  if (!Array.isArray(editingProduct.gallery)) return
  const removed = editingProduct.gallery.splice(idx, 1)[0]
  if (editingProduct.image === removed) {
    editingProduct.image = editingProduct.gallery[0] || ''
  }
}

function moveGalleryItem(idx: number, dir: -1 | 1) {
  if (!Array.isArray(editingProduct.gallery)) return
  const target = idx + dir
  if (target < 0 || target >= editingProduct.gallery.length) return
  const tmp = editingProduct.gallery[idx]
  editingProduct.gallery[idx] = editingProduct.gallery[target]
  editingProduct.gallery[target] = tmp
}

function toFaDigits(val: number | string) {
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

const filteredGalleryAssets = computed(() => {
  const q = gallerySearch.value.trim().toLowerCase()
  return galleryAssets.value.filter((item) => {
    const url = String(item?.url || '').toLowerCase()
    const isImg = /\.(webp|png|jpe?g|avif|gif|svg)$/i.test(url)
    if (!isImg) return false
    if (!q) return true
    return String(item?.filename || '').toLowerCase().includes(q) || url.includes(q)
  })
})

const metaTitleLen = computed(() => (editingProduct.seo?.title || editingProduct.title || '').trim().length)
const metaDescLen = computed(() => (editingProduct.seo?.description || editingProduct.description || '').trim().length)

const seoChecklist = computed(() => {
  const kw = (editingProduct.seo?.focusKeyword || '').trim().toLowerCase()
  const title = (editingProduct.seo?.title || editingProduct.title || '').toLowerCase()
  const desc = (editingProduct.seo?.description || editingProduct.description || '').toLowerCase()
  return [
    { label: 'تعیین کلمه کلیدی کانونی', ok: kw.length >= 2 },
    { label: 'طول استاندارد عنوان سئو (۳۰ تا ۶۰ کاراکتر)', ok: metaTitleLen.value >= 30 && metaTitleLen.value <= 60 },
    { label: 'طول استاندارد توضیحات سئو (۱۱۰ تا ۱۶۰ کاراکتر)', ok: metaDescLen.value >= 110 && metaDescLen.value <= 160 },
    { label: 'وجود کلمه کلیدی در عنوان یا توضیحات', ok: Boolean(kw) && (title.includes(kw) || desc.includes(kw)) },
    { label: 'تنظیم تصویر شاخص معتبر', ok: Boolean(editingProduct.image) && !mainImageBroken.value },
    { label: 'تنظیم نامک URL تمیز و انگلیسی', ok: /^[a-z0-9-]+$/.test(editingProduct.slug || '') }
  ]
})

const seoScore = computed(() => {
  const passed = seoChecklist.value.filter((c) => c.ok).length
  return Math.round((passed / seoChecklist.value.length) * 100)
})

function formatQty(val: any): string {
  if (!val) return '۱,۰۰۰ عدد'
  if (typeof val === 'object') return `${val.min || val.count || 1000} عدد`
  return String(val)
}

function getDivisionCount(divId: string): number {
  if (divId === 'all') return products.value.length
  return products.value.filter(p => p.division === divId).length
}

function getCategoryCount(catId: string): number {
  if (catId === 'all') {
    if (activeDivision.value === 'all') return products.value.length
    return products.value.filter(p => p.division === activeDivision.value).length
  }
  return products.value.filter(p => p.category === catId).length
}

const filteredProducts = computed(() => {
  return products.value.filter(p => {
    if (activeDivision.value !== 'all' && p.division !== activeDivision.value) return false
    if (activeCategory.value !== 'all' && p.category !== activeCategory.value) return false
    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase()
      return (
        p.title?.toLowerCase().includes(q) ||
        p.paperType?.toLowerCase().includes(q) ||
        p.coating?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q)
      )
    }
    return true
  })
})

function openProductStudio(prod: any) {
  if (prod) {
    Object.assign(editingProduct, JSON.parse(JSON.stringify(prod)))
    if (!editingProduct.seo) {
      editingProduct.seo = { title: prod.title || '', description: prod.description || '', focusKeyword: '' }
    }
    if (!editingProduct.locales) {
      editingProduct.locales = {
        fa: { title: prod.title, description: prod.description, application: '' },
        en: { title: prod.title, description: prod.description, application: '' },
        ar: { title: prod.title, description: prod.description, application: '' }
      }
    }
  } else {
    Object.assign(editingProduct, {
      id: '',
      slug: `custom-item-${Date.now()}`,
      division: activeDivision.value === 'printing' ? 'printing' : 'packaging',
      title: 'محصول چاپی / بسته‌بندی جدید',
      category: activeDivision.value === 'printing' ? 'catalog_brochure' : 'hardbox',
      categoryLabel: activeDivision.value === 'printing' ? 'کاتالوگ و بروشور' : 'هاردباکس لوکس',
      image: '/videos/01.webp',
      gallery: ['/videos/01.webp'],
      paperType: 'مقوای کرجی ۲ میل + گالینگور',
      coating: 'طلاکوب مات + سلفون حرارتی',
      dimensions: '۲۲×۱۶×۶ سانتی‌متر',
      binding: '',
      printSystem: 'افست هایدلبرگ ۵ رنگ',
      minQty: '۱,۰۰۰ عدد',
      leadTime: '۷ الی ۱۰ روز کاری',
      description: 'طراحی و تولید اختصاصی با بالاترین کیفیت چاپ و برش.',
      locales: {
        fa: { title: 'محصول چاپی / بسته‌بندی جدید', description: 'طراحی و تولید اختصاصی با بالاترین کیفیت چاپ و برش.', application: 'صادرات و فروشگاهی' },
        en: { title: 'New Custom Product', description: 'Custom engineered packaging/print with offset printing.', application: 'Export & Retail' },
        ar: { title: 'منتج مخصص جديد', description: 'تصميم وإنتاج مخصص بأعلى جودة طباعة وقص.', application: 'للتصدير والتجزئة' }
      }
    })
  }

  activeStudioTab.value = 'locales'
  activeLocaleTab.value = 'fa'
  isEditingMode.value = true
}

function openMediaStudioForProduct() {
  openMediaStudio({
    path: `product.${editingProduct.slug || 'item'}.image`,
    url: editingProduct.image,
    meta: {
      format: editingProduct.image.split('.').pop() || 'png',
      width: 600,
      height: 600
    }
  })
}

async function saveProductStudio() {
  editingProduct.title = editingProduct.locales.fa.title || editingProduct.title
  editingProduct.description = editingProduct.locales.fa.description || editingProduct.description

  const payload = JSON.parse(JSON.stringify(editingProduct))

  await $fetch('/api/admin/products/save', {
    method: 'POST',
    body: payload
  }).catch(() => null)

  if (editingProduct.id) {
    const idx = products.value.findIndex(p => p.id === editingProduct.id)
    if (idx !== -1) products.value[idx] = payload
  } else {
    payload.id = `prod-${Date.now()}`
    products.value.unshift(payload)
  }

  isEditingMode.value = false
  window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'محصول با موفقیت ذخیره گردید.' } }))
}

async function deleteProduct(id: string) {
  await $fetch(`/api/admin/products/${id}`, {
    method: 'DELETE'
  }).catch(() => null)

  products.value = products.value.filter(p => p.id !== id)
  window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'محصول با موفقیت حذف شد.' } }))
}

async function loadData() {
  if (!prodHydrated.value) loading.value = true
  try {
    const [prodRes, mediaRes, trafficRes]: any = await Promise.all([
      $fetch('/api/products').catch(() => ({ items: [] })),
      $fetch('/api/admin/media').catch(() => ({ items: [] })),
      $fetch('/api/analytics/traffic?time_range=all').catch(() => ({ stats: null }))
    ])

    if (prodRes?.items) products.value = prodRes.items
    if (mediaRes?.items) galleryAssets.value = mediaRes.items
    if (trafficRes?.stats) trafficStats.value = trafficRes.stats
    prodHydrated.value = true
  } catch (err) {
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>
