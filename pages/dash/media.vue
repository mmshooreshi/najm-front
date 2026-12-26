<!-- pages/dash/media.vue -->
<template>
  <div class="space-y-6 select-none font-sans">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-lg sm:text-xl font-bold text-slate-900 font-d4 flex items-center gap-2">
          <AdminIcon name="photo" class="w-5 h-5 text-emerald-700" />
          <span>مدیریت فایل‌ها، پوشه‌ها و رسانه‌های مجتمع نجم</span>
        </h2>
        <p class="text-xs text-slate-500">
          مرورگر پوشه‌ای، کشیدن و رها کردن (Drag & Drop)، آپلود در مسیر دلخواه و ویرایشگر پیشرفته ۳۱۰+ فایل
        </p>
      </div>

      <div class="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          @click="openNewFolderModal"
          class="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-200 transition-colors cursor-pointer font-d4"
        >
          <AdminIcon name="folder-plus" class="w-4 h-4 text-emerald-700" />
          <span>پوشه جدید</span>
        </button>

        <button
          type="button"
          @click="triggerUpload"
          class="flex items-center gap-2 px-4 py-2 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-900/15 transition-all font-d4 cursor-pointer"
        >
          <AdminIcon name="upload" class="w-4 h-4" />
          <span>آپلود در پوشه جاری</span>
        </button>
        <input
          ref="fileInputRef"
          type="file"
          class="hidden"
          multiple
          accept="*/*"
          @change="onFileSelected"
        />
      </div>
    </div>

    <!-- Compact Drag & Drop Strip (Keeps files above the fold) -->
    <div
      class="border border-dashed rounded-2xl px-4 py-3 transition-all cursor-pointer flex flex-col sm:flex-row items-center justify-between gap-3 group"
      :class="isDragging ? 'border-emerald-400 bg-emerald-50' : 'border-slate-300 bg-white hover:border-emerald-400 hover:bg-slate-50/70'"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="onDropFile"
      @click="triggerUpload"
    >
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200 shrink-0">
          <AdminIcon name="upload" class="w-4 h-4" />
        </div>
        <div class="text-right">
          <div class="font-bold text-xs text-slate-900 font-d4">
            فایل‌ها را بکشید و رها کنید یا کلیک کنید (تا ۱۰۰ مگابایت)
          </div>
          <div class="text-[11px] text-slate-500 font-mono">
            مسیر آپلود: <span class="text-emerald-700 font-bold">{{ currentFolder ? `/${currentFolder}` : '/ (ریشه)' }}</span>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-1.5 flex-wrap text-[10px] font-mono">
        <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">PDF</span>
        <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">AI / PSD</span>
        <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">SVG</span>
        <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">WEBP / PNG / JPG</span>
        <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">MP4</span>
      </div>
    </div>

    <!-- Live Real-Time Upload Progress Card -->
    <div v-if="isUploading" class="p-4 sm:p-5 rounded-3xl bg-white border border-emerald-200 shadow-xl space-y-3 relative overflow-hidden">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-semibold text-slate-800 font-d4">
        <div class="flex items-center gap-2 truncate">
          <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
          <span class="font-bold text-slate-900 font-d4">در حال ارسال به سرور:</span>
          <span class="font-mono text-emerald-700 truncate max-w-xs">{{ currentUploadingFile }}</span>
          <span v-if="uploadQueueTotal > 1" class="px-2 py-0.5 rounded-md bg-slate-900/10 text-[10px] font-mono text-slate-700">
            فایل {{ uploadQueueIndex }} از {{ uploadQueueTotal }}
          </span>
        </div>

        <div class="flex items-center gap-3 font-mono text-[11px]">
          <span v-if="uploadTotalBytes > 0" class="text-slate-500">
            {{ formatBytes(uploadLoadedBytes) }} / {{ formatBytes(uploadTotalBytes) }}
          </span>
          <span class="font-bold text-emerald-700 text-sm">{{ uploadProgress }}%</span>
        </div>
      </div>

      <!-- Animated Progress Bar -->
      <div class="w-full h-2.5 bg-slate-50 rounded-full overflow-hidden p-0.5 border border-slate-200">
        <div
          class="h-full bg-linear-to-r from-emerald-600 via-emerald-400 to-emerald-300 transition-all duration-150 rounded-full shadow-[0_0_12px_rgba(16,185,129,0.7)]"
          :style="{ width: `${uploadProgress}%` }"
        ></div>
      </div>
    </div>

    <!-- Upload Error Alert -->
    <div v-if="uploadError" class="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-xs flex items-center justify-between gap-3">
      <div class="flex items-center gap-2 text-rose-700 font-d4">
        <AdminIcon name="x" class="w-4 h-4 text-rose-700 shrink-0" />
        <span>{{ uploadError }}</span>
      </div>
      <button
        type="button"
        @click="uploadError = ''"
        class="px-3 py-1 rounded-lg bg-rose-100 hover:bg-rose-100 text-rose-700 text-[11px] font-d4 cursor-pointer"
      >
        متوجه شدم
      </button>
    </div>

    <!-- MAIN TWO-COLUMN WORKSPACE: FOLDER TREE (Right in RTL) + FILE EXPLORER (Left in RTL) -->
    <div class="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
      <!-- 1. HIERARCHICAL COLLAPSIBLE FOLDER TREE (3 Cols) -->
      <div class="md:col-span-4 lg:col-span-3 bg-white rounded-3xl border border-slate-200 p-4 flex flex-col gap-3 shadow-xs md:sticky md:top-4">
        <!-- Smart DAM Views -->
        <div class="grid grid-cols-3 gap-1.5 shrink-0">
          <button
            type="button"
            @click="smartView = 'all'"
            class="px-2 py-2 rounded-xl text-[11px] font-bold transition cursor-pointer font-d4 text-center"
            :class="smartView === 'all' ? 'bg-najmgreen text-white shadow-xs' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'"
          >
            همه ({{ toFa(items.length) }})
          </button>
          <button
            type="button"
            @click="smartView = 'starred'"
            class="px-2 py-2 rounded-xl text-[11px] font-bold transition cursor-pointer font-d4 text-center"
            :class="smartView === 'starred' ? 'bg-amber-500 text-white shadow-xs' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'"
          >
            ★ نشان ({{ toFa(starredCount) }})
          </button>
          <button
            type="button"
            @click="smartView = 'recent'"
            class="px-2 py-2 rounded-xl text-[11px] font-bold transition cursor-pointer font-d4 text-center"
            :class="smartView === 'recent' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'"
          >
            اخیر ({{ toFa(recentCount) }})
          </button>
        </div>

        <div class="flex items-center justify-between pb-2.5 border-b border-slate-200 shrink-0">
          <div class="flex items-center gap-2">
            <AdminIcon name="folder" class="w-4 h-4 text-emerald-700" />
            <h3 class="font-bold text-xs text-slate-900 font-d4">ساختار درختی پوشه‌ها</h3>
          </div>
          <div class="flex items-center gap-1">
            <button
              type="button"
              @click="toggleExpandAll"
              class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-semibold transition-colors cursor-pointer font-d4"
              :title="allExpanded ? 'بستن همه پوشه‌ها' : 'باز کردن همه پوشه‌ها'"
            >
              {{ allExpanded ? 'بستن همه' : 'باز کردن همه' }}
            </button>
            <button
              type="button"
              @click="openNewFolderModal"
              class="p-1 rounded-lg bg-emerald-100 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors cursor-pointer"
              title="ایجاد پوشه جدید"
            >
              <AdminIcon name="plus" class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <!-- Folder Search Input -->
        <div class="relative">
          <input
            v-model="folderSearchQuery"
            type="text"
            placeholder="جستجو در ساختار پوشه‌ها..."
            class="w-full h-9 sm:h-8 pr-7 pl-2.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-[11px] text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 font-mono"
            dir="ltr"
          />
          <AdminIcon name="search" class="w-3 h-3 text-slate-500 absolute right-2 top-2.5 pointer-events-none" />
        </div>

        <!-- Hierarchical Tree Container (Independent Scroll) -->
        <div class="space-y-1 flex-1 min-h-0 max-h-[380px] lg:max-h-none overflow-y-auto custom-scrollbar pr-0.5">
          <!-- Root / All Files -->
          <div
            @click="currentFolder = ''"
            @dragover.prevent
            @drop.prevent="onDropOnFolder('')"
            class="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all border"
            :class="currentFolder === ''
              ? 'bg-emerald-50 text-emerald-900 font-bold border-emerald-200'
              : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100 border-transparent'"
          >
            <div class="flex items-center gap-2 truncate">
              <AdminIcon name="folder-open" class="w-4 h-4 shrink-0 text-emerald-700" />
              <span class="truncate font-d4">ریشه اصلی (/root)</span>
            </div>
            <span
              class="px-1.5 py-0.5 rounded-md text-[10px] font-mono shrink-0"
              :class="currentFolder === '' ? 'bg-emerald-100 text-emerald-800 font-bold' : 'bg-slate-100 text-slate-600'"
            >
              {{ items.length }}
            </span>
          </div>

          <!-- Recursive Hierarchical Collapsible Nodes -->
          <FolderTreeNode
            v-for="rootNode in hierarchicalFolderTree"
            :key="rootNode.path"
            :node="rootNode"
            :selected-path="currentFolder"
            :expanded-paths="expandedFolders"
            @select="currentFolder = $event"
            @toggle="toggleFolderExpand($event)"
            @drop-file="onDropOnFolder($event)"
          />
        </div>

        <!-- Quick Folder Utility Buttons -->
        <div class="pt-3 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
          <span>{{ toFa(allFolderPaths.length) }} پوشه ثبت شده</span>
          <button
            type="button"
            @click="copyCurrentPath"
            class="hover:text-emerald-700 underline cursor-pointer font-d4"
          >
            کپی مسیر انتخابی
          </button>
        </div>
      </div>

      <!-- 2. FILE EXPLORER & CONTROLS (8-9 Cols) -->
      <div class="md:col-span-8 lg:col-span-9 flex flex-col gap-3 min-w-0">
        <!-- Interactive Breadcrumb Path Bar -->
        <div class="p-3.5 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-center gap-1.5 text-xs text-slate-700 overflow-x-auto custom-scrollbar py-1">
            <button
              type="button"
              @click="currentFolder = ''"
              class="px-2 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900 flex items-center gap-1 shrink-0 font-d4 cursor-pointer"
            >
              <AdminIcon name="folder" class="w-3.5 h-3.5 text-emerald-700" />
              <span>ریشه</span>
            </button>

            <template v-if="currentFolder">
              <span class="text-slate-500">/</span>
              <template v-for="(seg, idx) in breadcrumbSegments" :key="seg.path">
                <button
                  type="button"
                  @click="currentFolder = seg.path"
                  class="px-2 py-1 rounded-lg font-mono text-xs transition-colors shrink-0 cursor-pointer"
                  :class="idx === breadcrumbSegments.length - 1
                    ? 'bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700'"
                >
                  {{ seg.name }}
                </button>
                <span v-if="idx < breadcrumbSegments.length - 1" class="text-slate-500">/</span>
              </template>
            </template>
          </div>

          <!-- Fast Utilities: Copy Path & Up One Level -->
          <div class="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            <button
              v-if="currentFolder"
              type="button"
              @click="goUpFolder"
              class="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer font-d4"
              title="یک سطح بالاتر"
            >
              <AdminIcon name="chevron-right" class="w-3.5 h-3.5" />
              <span>پوشه بالا</span>
            </button>

            <button
              type="button"
              @click="copyCurrentPath"
              class="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer font-d4"
              title="کپی آدرس مسیر جاری"
            >
              <AdminIcon name="link" class="w-3.5 h-3.5 text-emerald-700" />
              <span>کپی مسیر</span>
            </button>
          </div>
        </div>

        <!-- Filter, Search & View Modes Bar -->
        <div class="p-3.5 rounded-2xl bg-white border border-slate-200 flex flex-col gap-3 shrink-0">
          <div class="flex flex-wrap items-center justify-between gap-2.5">
            <!-- Search Input -->
            <div class="relative min-w-0 w-full sm:w-auto sm:flex-1 sm:max-w-md">
              <input
                ref="searchInputRef"
                v-model="searchQuery"
                type="text"
                placeholder="جستجو در نام، تگ، alt یا مسیر... ( / )"
                class="w-full h-9 pr-8 pl-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
              />
              <AdminIcon name="search" class="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-3 pointer-events-none" />
            </div>

            <!-- View Switcher (Grid / Cards / List) -->
            <div class="flex items-center p-1 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 shrink-0">
              <button
                type="button"
                @click="viewMode = 'grid'"
                class="p-1.5 rounded-lg cursor-pointer transition-colors"
                :class="viewMode === 'grid' ? 'bg-najmgreen text-white font-bold' : 'hover:text-slate-900'"
                title="نمایش شبکه‌ای متراکم"
              >
                <AdminIcon name="dashboard" class="w-4 h-4" />
              </button>
              <button
                type="button"
                @click="viewMode = 'cards'"
                class="p-1.5 rounded-lg cursor-pointer transition-colors"
                :class="viewMode === 'cards' ? 'bg-najmgreen text-white font-bold' : 'hover:text-slate-900'"
                title="نمایش کارت همراه با جزئیات"
              >
                <AdminIcon name="layout" class="w-4 h-4" />
              </button>
              <button
                type="button"
                @click="viewMode = 'list'"
                class="p-1.5 rounded-lg cursor-pointer transition-colors"
                :class="viewMode === 'list' ? 'bg-najmgreen text-white font-bold' : 'hover:text-slate-900'"
                title="نمایش سطری"
              >
                <AdminIcon name="file" class="w-4 h-4" />
              </button>
            </div>
          </div>

          <!-- Category Chips (Wrapped cleanly, zero clipping) -->
          <div class="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-d4">
            <button
              v-for="cat in categories"
              :key="cat.id"
              type="button"
              @click="activeCategory = cat.id"
              class="px-3 py-1.5 rounded-lg font-semibold transition-all shrink-0 cursor-pointer flex items-center gap-1.5"
              :class="activeCategory === cat.id ? 'bg-najmgreen text-white font-bold shadow-2xs' : 'text-slate-600 hover:bg-white hover:text-slate-900'"
            >
              <span>{{ cat.label }}</span>
              <span
                class="px-1.5 py-0.5 rounded-full text-[10px] font-mono"
                :class="activeCategory === cat.id ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-700'"
              >{{ toFa(getCategoryCount(cat.id)) }}</span>
            </button>
          </div>

          <!-- Tag Filter Pills -->
          <div v-if="allTags.length > 0" class="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pt-1 border-t border-slate-100 text-[11px]">
            <span class="text-slate-400 font-bold shrink-0">تگ‌ها:</span>
            <button
              type="button"
              @click="activeTag = ''"
              class="px-2.5 py-0.5 rounded-full font-bold transition cursor-pointer shrink-0"
              :class="!activeTag ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
            >
              همه
            </button>
            <button
              v-for="tag in allTags"
              :key="tag"
              type="button"
              @click="activeTag = activeTag === tag ? '' : tag"
              class="px-2.5 py-0.5 rounded-full font-bold transition cursor-pointer shrink-0"
              :class="activeTag === tag ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'"
            >
              #{{ tag }}
            </button>
          </div>
        </div>

        <!-- Batch Selection Action Strip -->
        <div
          v-if="selectedFileIds.length > 0"
          class="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0"
        >
          <div class="flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span class="font-bold text-slate-900 font-d4">{{ toFa(selectedFileIds.length) }} فایل انتخاب شده</span>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              @click="batchStarSelected(true)"
              class="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold font-d4 cursor-pointer"
            >
              ★ نشان‌کردن
            </button>
            <button
              type="button"
              @click="batchTagPrompt"
              class="px-2.5 py-1 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-900 text-xs font-semibold font-d4 cursor-pointer"
            >
              + افزودن تگ
            </button>
            <button
              type="button"
              @click="copySelectedPaths"
              class="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold font-d4 cursor-pointer"
            >
              کپی مسیر همه
            </button>
            <button
              type="button"
              @click="openMoveBatchModal"
              class="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border border-emerald-200 text-xs font-semibold font-d4 cursor-pointer"
            >
              انتقال به پوشه...
            </button>
            <button
              type="button"
              @click="selectedFileIds = []"
              class="px-2 py-1 rounded-lg text-slate-500 hover:text-slate-900 text-xs cursor-pointer font-d4"
            >
              لغو انتخاب
            </button>
          </div>
        </div>

        <!-- Scrollable Results Container -->
        <div class="flex-1 min-h-0 lg:overflow-y-auto custom-scrollbar pr-0.5 space-y-4">

        <!-- Loading State -->
        <div v-if="loading" class="p-16 text-center text-slate-500 text-xs font-d4">
          در حال بارگذاری فایل‌ها و پوشه‌ها...
        </div>

        <!-- Empty State -->
        <div v-else-if="filteredItems.length === 0" class="p-16 text-center text-slate-500 text-xs font-d4 bg-white rounded-3xl border border-slate-200/80 space-y-2">
          <div>فایلی در این مسیر یا دسته‌بندی یافت نشد.</div>
          <div class="text-[11px] text-slate-500 font-mono">مسیر فعلی: /{{ currentFolder }}</div>
          <button
            type="button"
            @click="triggerUpload"
            class="px-4 py-2 rounded-xl bg-najmgreen text-white text-xs font-bold font-d4 cursor-pointer mt-2 inline-block"
          >
            آپلود اولین فایل در این پوشه
          </button>
        </div>

        <!-- 1. GRID VIEW (Compact Visual Grid with Specialized PDF & Media Cards) -->
        <div v-else-if="viewMode === 'grid'" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          <div
            v-for="item in filteredItems"
            :key="item.url"
            draggable="true"
            @dragstart="onDragStartFile($event, item)"
            class="group rounded-2xl bg-white border transition-all flex flex-col justify-between overflow-hidden shadow-sm"
            :class="selectedFileIds.includes(item.id) ? 'border-emerald-500 ring-2 ring-emerald-500/30' : 'border-slate-200 hover:border-emerald-300'"
          >
            <!-- Visual Box -->
            <div class="relative aspect-square bg-slate-50 flex items-center justify-center p-2 overflow-hidden">
              <!-- Star / Pin Button on Card -->
              <button
                type="button"
                @click.stop="toggleStarItem(item)"
                class="absolute top-2 right-2 w-7 h-7 rounded-lg flex items-center justify-center text-xs transition shadow-xs cursor-pointer z-10"
                :class="item.starred ? 'bg-amber-400 text-white' : 'bg-white/85 text-slate-400 hover:text-amber-500 opacity-0 group-hover:opacity-100'"
                :title="item.starred ? 'حذف از نشان‌شده‌ها' : 'نشان‌کردن'"
              >
                ★
              </button>

              <!-- A. IMAGE & VECTOR PREVIEW (with safe fallback) -->
              <img
                v-if="(item.category === 'image' || (item.category === 'vector' && item.format === 'SVG')) && !brokenUrls[item.url]"
                :src="item.url"
                :alt="item.alt || item.displayName || item.filename"
                class="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-200"
                loading="lazy"
                @error="brokenUrls[item.url] = true"
              />
              <div
                v-else-if="item.category === 'image' || (item.category === 'vector' && item.format === 'SVG')"
                class="w-full h-full rounded-xl bg-slate-100 border border-slate-200 flex flex-col items-center justify-center p-2 text-center gap-1"
              >
                <AdminIcon name="photo" class="w-6 h-6 text-slate-400" />
                <span class="text-[10px] font-mono text-slate-500">{{ item.format || 'IMG' }}</span>
              </div>

              <!-- B. SPECIALIZED PDF PREVIEW CARD -->
              <div
                v-else-if="item.format === 'PDF' || item.mime === 'application/pdf'"
                class="w-full h-full rounded-xl bg-linear-to-br from-rose-950/40 via-white to-zinc-950 border border-rose-200 flex flex-col items-center justify-center p-3 text-center gap-1.5 cursor-pointer"
                @click="openDocPreview(item)"
              >
                <div class="w-11 h-11 rounded-2xl bg-rose-50 text-rose-700 flex items-center justify-center border border-rose-200 shadow-inner group-hover:scale-110 transition-transform">
                  <AdminIcon name="file-text" class="w-6 h-6" />
                </div>
                <span class="text-[11px] font-bold font-mono text-rose-700">Adobe PDF</span>
                <span class="text-[10px] text-slate-500 font-mono">{{ item.size ? formatBytes(item.size) : 'سند' }}</span>
              </div>

              <!-- C. AI / PSD / DESIGN FILE PREVIEW -->
              <div
                v-else-if="['AI', 'PSD', 'EPS', 'CDR'].includes(item.format)"
                class="w-full h-full rounded-xl bg-linear-to-br from-amber-950/30 via-white to-zinc-950 border border-amber-200 flex flex-col items-center justify-center p-3 text-center gap-1.5 cursor-pointer"
                @click="openDocPreview(item)"
              >
                <div class="w-11 h-11 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center border border-amber-200 shadow-inner group-hover:scale-110 transition-transform">
                  <AdminIcon name="layout" class="w-6 h-6" />
                </div>
                <span class="text-[11px] font-bold font-mono text-amber-700">{{ item.format }} تیغ/گرافیک</span>
                <span class="text-[10px] text-slate-500 font-mono">{{ item.size ? formatBytes(item.size) : 'سورس' }}</span>
              </div>

              <!-- D. VIDEO PREVIEW -->
              <div
                v-else-if="item.category === 'video'"
                class="w-full h-full rounded-xl bg-linear-to-br from-cyan-950/40 via-white to-zinc-950 border border-cyan-200 flex flex-col items-center justify-center p-3 text-center gap-1.5 cursor-pointer"
                @click="openInNewTab(item.url)"
              >
                <div class="w-11 h-11 rounded-2xl bg-cyan-50 text-cyan-700 flex items-center justify-center border border-cyan-200 shadow-inner group-hover:scale-110 transition-transform">
                  <AdminIcon name="play" class="w-6 h-6" />
                </div>
                <span class="text-[10px] font-mono font-bold text-cyan-700 uppercase">ویدیو ({{ item.format }})</span>
              </div>

              <!-- E. AUDIO PREVIEW -->
              <div v-else-if="item.category === 'audio'" class="flex flex-col items-center justify-center gap-1.5 text-purple-700">
                <AdminIcon name="sparkles" class="w-8 h-8" />
                <span class="text-[10px] font-mono font-bold uppercase">صدا</span>
              </div>

              <!-- F. OTHER DOCUMENTS / FALLBACK -->
              <div v-else class="flex flex-col items-center justify-center gap-1.5 text-slate-500">
                <AdminIcon name="document" class="w-8 h-8 text-slate-700" />
                <span class="text-[10px] font-mono font-bold uppercase text-slate-700">{{ item.format }}</span>
              </div>

              <!-- Selection Checkbox (Always above hover overlay) -->
              <label
                @click.stop
                class="absolute top-1.5 left-1.5 p-1 rounded-lg bg-white/85 backdrop-blur-xs shadow-xs cursor-pointer z-30 flex items-center justify-center hover:bg-white transition"
                title="انتخاب فایل"
              >
                <input
                  type="checkbox"
                  :checked="selectedFileIds.includes(item.id)"
                  @change="toggleSelectFile(item.id)"
                  class="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
                />
              </label>

              <!-- Format Badge -->
              <span
                class="absolute top-2 right-2 px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase border backdrop-blur-md z-10"
                :class="item.format === 'PDF'
                  ? 'bg-rose-50 text-rose-700 border-rose-300'
                  : ['AI', 'PSD'].includes(item.format)
                  ? 'bg-amber-50 text-amber-700 border-amber-300'
                  : item.category === 'video'
                  ? 'bg-cyan-50 text-cyan-700 border-cyan-300'
                  : 'bg-slate-50 text-slate-700 border-slate-200'"
              >
                {{ item.format }}
              </span>

              <!-- Hover Fast Actions Overlay -->
              <div class="absolute inset-0 bg-slate-900/65 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 p-2.5 z-20">
                <!-- Primary Action based on file type -->
                <button
                  v-if="item.category === 'image'"
                  type="button"
                  @click="openInStudio(item)"
                  class="w-full py-1.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-[11px] font-bold font-d4 flex items-center justify-center gap-1 shadow-md cursor-pointer"
                >
                  <AdminIcon name="sparkles" class="w-3.5 h-3.5" />
                  <span>ویرایش در استودیو</span>
                </button>

                <button
                  v-else-if="item.format === 'PDF' || item.mime === 'application/pdf'"
                  type="button"
                  @click="openDocPreview(item)"
                  class="w-full py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold font-d4 flex items-center justify-center gap-1 shadow-md cursor-pointer"
                >
                  <AdminIcon name="eye" class="w-3.5 h-3.5" />
                  <span>مشاهده و مطالعه PDF</span>
                </button>

                <button
                  v-else
                  type="button"
                  @click="downloadFile(item)"
                  class="w-full py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-[11px] font-bold font-d4 flex items-center justify-center gap-1 shadow-md cursor-pointer"
                >
                  <AdminIcon name="download" class="w-3.5 h-3.5" />
                  <span>دانلود مستقیم</span>
                </button>

                <div class="flex items-center gap-1 w-full">
                  <button
                    type="button"
                    @click="openInNewTab(item.url)"
                    class="flex-1 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer font-d4"
                    title="باز کردن در برگه جدید"
                  >
                    <AdminIcon name="link" class="w-3 h-3 text-cyan-700" />
                    <span>برگه جدید</span>
                  </button>

                  <button
                    type="button"
                    @click="copyUrl(item.url)"
                    class="flex-1 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer font-d4"
                    title="کپی لینک فایل"
                  >
                    <AdminIcon name="link" class="w-3 h-3 text-emerald-700" />
                    <span>کپی لینک</span>
                  </button>
                </div>

                <div class="flex items-center gap-1 w-full">
                  <button
                    type="button"
                    @click="openRenameModal(item)"
                    class="flex-1 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer font-d4"
                    title="تغییر نام فایل"
                  >
                    <AdminIcon name="edit" class="w-3 h-3 text-indigo-700" />
                    <span>نام</span>
                  </button>

                  <button
                    type="button"
                    @click="openMoveModal(item)"
                    class="flex-1 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer font-d4"
                    title="انتقال به پوشه"
                  >
                    <AdminIcon name="folder" class="w-3 h-3 text-amber-700" />
                    <span>انتقال</span>
                  </button>

                  <button
                    type="button"
                    @click="deleteItem(item)"
                    class="p-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] flex items-center justify-center cursor-pointer"
                    title="حذف فایل"
                  >
                    <AdminIcon name="trash" class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <!-- Caption -->
            <div class="p-2.5 border-t border-slate-200/80 space-y-0.5 bg-slate-50">
              <div class="text-[11px] font-medium text-slate-900 truncate font-mono" :title="item.filename">
                {{ item.filename }}
              </div>
              <div class="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                <span>{{ item.size ? formatBytes(item.size) : 'لوکال' }}</span>
                <span class="truncate max-w-[90px]" dir="ltr">/{{ item.folder || '' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. DETAILED CARDS VIEW -->
        <div v-else-if="viewMode === 'cards'" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div
            v-for="item in filteredItems"
            :key="item.url"
            draggable="true"
            @dragstart="onDragStartFile($event, item)"
            class="rounded-3xl bg-white border border-slate-200 hover:border-emerald-300 transition-all p-4 flex flex-col justify-between gap-3 shadow-sm"
          >
            <div class="flex items-start gap-3">
              <!-- Thumbnail or Document Badge -->
              <div
                class="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200 p-1 flex items-center justify-center shrink-0 overflow-hidden cursor-pointer"
                @click="item.format === 'PDF' ? openDocPreview(item) : (item.category === 'image' ? openInStudio(item) : openInNewTab(item.url))"
              >
                <img
                  v-if="item.category === 'image' || (item.category === 'vector' && item.format === 'SVG')"
                  :src="item.url"
                  :alt="item.filename"
                  class="max-w-full max-h-full object-contain"
                  loading="lazy"
                />
                <div v-else-if="item.format === 'PDF'" class="flex flex-col items-center justify-center text-rose-700">
                  <AdminIcon name="file-text" class="w-6 h-6" />
                  <span class="text-[9px] font-mono font-bold">PDF</span>
                </div>
                <div v-else-if="['AI', 'PSD'].includes(item.format)" class="flex flex-col items-center justify-center text-amber-700">
                  <AdminIcon name="layout" class="w-6 h-6" />
                  <span class="text-[9px] font-mono font-bold">{{ item.format }}</span>
                </div>
                <span v-else class="text-[11px] font-mono font-bold text-emerald-700 uppercase">{{ item.format }}</span>
              </div>

              <div class="flex-1 min-w-0 space-y-1">
                <div class="font-bold text-xs text-slate-900 truncate font-mono" :title="item.filename">
                  {{ item.filename }}
                </div>
                <div class="text-[10px] text-slate-500 font-mono truncate" dir="ltr" :title="item.path || item.url">
                  {{ item.path || item.url }}
                </div>
                <div class="flex items-center gap-2 text-[10px] text-slate-500 font-mono">
                  <span
                    class="px-1.5 py-0.2 rounded uppercase font-bold"
                    :class="item.format === 'PDF' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100/80 text-slate-700'"
                  >
                    {{ item.format }}
                  </span>
                  <span>{{ item.size ? formatBytes(item.size) : 'سرور' }}</span>
                </div>
              </div>
            </div>

            <!-- Actions Bar -->
            <div class="pt-3 border-t border-slate-200/80 flex items-center justify-between gap-1.5 text-xs font-d4">
              <button
                v-if="item.category === 'image'"
                type="button"
                @click="openInStudio(item)"
                class="px-2.5 py-1.5 rounded-xl bg-najmgreen/20 text-emerald-700 border border-emerald-200 hover:bg-najmgreen/30 font-bold flex items-center gap-1 cursor-pointer"
              >
                <AdminIcon name="sparkles" class="w-3.5 h-3.5" />
                <span>ادیتور</span>
              </button>

              <button
                v-else-if="item.format === 'PDF' || item.mime === 'application/pdf'"
                type="button"
                @click="openDocPreview(item)"
                class="px-2.5 py-1.5 rounded-xl bg-rose-100 text-rose-700 border border-rose-200 hover:bg-rose-100 font-bold flex items-center gap-1 cursor-pointer"
              >
                <AdminIcon name="eye" class="w-3.5 h-3.5" />
                <span>مشاهده PDF</span>
              </button>

              <button
                v-else
                type="button"
                @click="downloadFile(item)"
                class="px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <AdminIcon name="download" class="w-3.5 h-3.5" />
                <span>دانلود</span>
              </button>

              <div class="flex items-center gap-1">
                <button
                  type="button"
                  @click="openInNewTab(item.url)"
                  class="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  title="باز کردن در برگه جدید"
                >
                  <AdminIcon name="link" class="w-3.5 h-3.5 text-cyan-700" />
                </button>

                <button
                  type="button"
                  @click="copyUrl(item.url)"
                  class="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  title="کپی لینک فایل"
                >
                  <AdminIcon name="link" class="w-3.5 h-3.5 text-emerald-700" />
                </button>

                <button
                  type="button"
                  @click="openRenameModal(item)"
                  class="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  title="تغییر نام"
                >
                  <AdminIcon name="edit" class="w-3.5 h-3.5 text-indigo-700" />
                </button>

                <button
                  type="button"
                  @click="openMoveModal(item)"
                  class="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-amber-700 cursor-pointer"
                  title="انتقال به پوشه دیگر"
                >
                  <AdminIcon name="folder" class="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  @click="deleteItem(item)"
                  class="p-1.5 rounded-xl text-slate-500 hover:text-rose-700 hover:bg-rose-100 cursor-pointer"
                  title="حذف"
                >
                  <AdminIcon name="trash" class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 3. LIST / TABLE VIEW -->
        <div v-else class="rounded-3xl bg-white border border-slate-200 overflow-hidden divide-y divide-slate-100 text-xs">
          <div
            v-for="item in filteredItems"
            :key="item.url"
            draggable="true"
            @dragstart="onDragStartFile($event, item)"
            class="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 hover:bg-slate-50 transition-colors"
          >
            <div class="flex items-center gap-3 min-w-0 truncate">
              <input
                type="checkbox"
                :checked="selectedFileIds.includes(item.id)"
                @change="toggleSelectFile(item.id)"
                class="w-4 h-4 rounded accent-emerald-500 cursor-pointer shrink-0"
              />

              <div
                class="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 p-1 flex items-center justify-center shrink-0 overflow-hidden cursor-pointer"
                @click="item.format === 'PDF' ? openDocPreview(item) : (item.category === 'image' ? openInStudio(item) : openInNewTab(item.url))"
              >
                <img
                  v-if="item.category === 'image' || (item.category === 'vector' && item.format === 'SVG')"
                  :src="item.url"
                  :alt="item.filename"
                  class="max-w-full max-h-full object-contain"
                  loading="lazy"
                />
                <AdminIcon v-else-if="item.format === 'PDF'" name="file-text" class="w-5 h-5 text-rose-700" />
                <AdminIcon v-else-if="['AI', 'PSD'].includes(item.format)" name="layout" class="w-5 h-5 text-amber-700" />
                <span v-else class="text-[10px] font-mono font-bold text-emerald-700 uppercase">{{ item.format }}</span>
              </div>

              <div class="truncate">
                <div class="font-bold text-slate-900 font-mono truncate" :title="item.filename">{{ item.filename }}</div>
                <div class="text-[10px] text-slate-500 font-mono truncate" dir="ltr">{{ item.path || item.url }}</div>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 shrink-0">
              <span class="text-[11px] text-slate-500 font-mono">{{ item.size ? formatBytes(item.size) : 'سرور' }}</span>
              <span
                class="px-2 py-0.5 rounded-md font-mono text-[10px] uppercase font-bold"
                :class="item.format === 'PDF' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100/80 text-slate-700'"
              >
                {{ item.format }}
              </span>

              <button
                v-if="item.category === 'image'"
                type="button"
                @click="openInStudio(item)"
                class="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold font-d4 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <AdminIcon name="sparkles" class="w-3.5 h-3.5" />
                <span>ادیتور</span>
              </button>

              <button
                v-else-if="item.format === 'PDF' || item.mime === 'application/pdf'"
                type="button"
                @click="openDocPreview(item)"
                class="px-2.5 py-1 rounded-xl bg-rose-100 text-rose-700 hover:bg-rose-100 border border-rose-200 text-xs font-bold font-d4 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <AdminIcon name="eye" class="w-3.5 h-3.5" />
                <span>مشاهده PDF</span>
              </button>

              <button
                type="button"
                @click="openInNewTab(item.url)"
                class="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-cyan-700 cursor-pointer"
                title="باز کردن در برگه جدید"
              >
                <AdminIcon name="link" class="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                @click="copyUrl(item.url)"
                class="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                title="کپی آدرس فایل"
              >
                <AdminIcon name="link" class="w-3.5 h-3.5 text-emerald-700" />
              </button>

              <button
                type="button"
                @click="openRenameModal(item)"
                class="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-indigo-700 cursor-pointer"
                title="تغییر نام"
              >
                <AdminIcon name="edit" class="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                @click="openMoveModal(item)"
                class="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                title="تغییر پوشه"
              >
                <AdminIcon name="folder" class="w-3.5 h-3.5 text-amber-700" />
              </button>

              <button
                type="button"
                @click="deleteItem(item)"
                class="p-1.5 rounded-xl text-slate-500 hover:text-rose-700 hover:bg-rose-100 cursor-pointer"
                title="حذف"
              >
                <AdminIcon name="trash" class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>

    <!-- MODAL 3: IN-PLACE DOCUMENT PREVIEW & VIEWER (PDF / CAD / DOC) -->
    <div
      v-if="showDocPreviewModal && previewDocItem"
      class="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
      @click.self="showDocPreviewModal = false"
    >
      <div class="w-full max-w-4xl h-[88dvh] bg-slate-50 rounded-3xl border border-slate-200 flex flex-col overflow-hidden text-xs shadow-xl">
        <!-- Preview Header -->
        <div class="px-4 sm:px-5 py-3.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div class="flex items-center gap-2.5 min-w-0 truncate">
            <div class="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold shrink-0">
              <AdminIcon name="file-text" class="w-4 h-4" />
            </div>
            <div class="truncate min-w-0">
              <h3 class="font-bold text-sm text-slate-900 font-mono truncate">{{ previewDocItem.filename }}</h3>
              <p class="text-[11px] text-slate-500 font-mono">{{ previewDocItem.format }} &middot; {{ previewDocItem.size ? formatBytes(previewDocItem.size) : 'فایل' }}</p>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <a
              :href="previewDocItem.url"
              target="_blank"
              class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors font-d4 cursor-pointer"
            >
              <AdminIcon name="link" class="w-3.5 h-3.5 text-cyan-700" />
              <span class="hidden sm:inline">باز کردن در برگه جدید</span>
            </a>

            <button
              type="button"
              @click="downloadFile(previewDocItem)"
              class="px-3.5 py-1.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors font-d4 cursor-pointer"
            >
              <AdminIcon name="download" class="w-3.5 h-3.5" />
              <span>دانلود فایل</span>
            </button>

            <button
              type="button"
              @click="showDocPreviewModal = false"
              class="w-8 h-8 rounded-xl bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center cursor-pointer"
            >
              <AdminIcon name="x" class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Embedded Viewer / Frame -->
        <div class="flex-1 bg-slate-50 p-2 flex items-center justify-center overflow-hidden">
          <iframe
            v-if="previewDocItem.format === 'PDF' || previewDocItem.mime === 'application/pdf'"
            :src="previewDocItem.url"
            class="w-full h-full rounded-2xl border border-slate-200 bg-white"
          ></iframe>

          <div v-else class="text-center p-8 space-y-3">
            <div class="w-16 h-16 rounded-3xl bg-amber-50 text-amber-700 mx-auto flex items-center justify-center">
              <AdminIcon name="layout" class="w-8 h-8" />
            </div>
            <div class="font-bold text-sm text-slate-900 font-d4">پیش‌نمایش داخلی برای این فرمت در دسترس نیست</div>
            <p class="text-xs text-slate-500 font-d4 max-w-sm mx-auto">
              این فایل سورس طراحی ({{ previewDocItem.format }}) است. می‌توانید آن را مستقیماً دانلود کنید یا آدرس آن را کپی نمایید.
            </p>
            <button
              type="button"
              @click="downloadFile(previewDocItem)"
              class="px-5 py-2 rounded-xl bg-najmgreen text-white font-bold font-d4 cursor-pointer"
            >
              دانلود مستقیم فایل
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- MODAL 4: IN-PLACE RENAME FILE -->
    <div
      v-if="showRenameModal && editingRenameItem"
      class="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      @click.self="showRenameModal = false"
    >
      <div class="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-slate-50 rounded-3xl border border-slate-200 p-5 space-y-4 text-xs shadow-xl">
        <div class="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 class="font-bold text-sm text-slate-900 font-d4 flex items-center gap-2">
            <AdminIcon name="edit" class="w-4 h-4 text-indigo-700" />
            <span>تغییر نام فایل</span>
          </h3>
          <button @click="showRenameModal = false" class="text-slate-500 hover:text-slate-900 cursor-pointer">
            <AdminIcon name="x" class="w-4 h-4" />
          </button>
        </div>

        <div class="space-y-3">
          <div class="space-y-1">
            <label class="font-bold text-slate-800 font-d4">نام نمایشی / نام فایل:</label>
            <input
              v-model="newNameInput"
              type="text"
              class="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-slate-900 font-mono focus:border-emerald-500 focus:outline-none text-base sm:text-xs"
              dir="ltr"
              @keydown.enter="confirmRenameFile"
            />
          </div>
          <div class="space-y-1">
            <label class="font-bold text-slate-800 font-d4">متن جایگزین (Alt / توضیح سئو):</label>
            <input
              v-model="editAltInput"
              type="text"
              placeholder="توضیح تصویر برای سئو و دسترسی‌پذیری..."
              class="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-slate-900 focus:border-emerald-500 focus:outline-none text-base sm:text-xs"
            />
          </div>
          <div class="space-y-1">
            <label class="font-bold text-slate-800 font-d4">تگ‌ها (با ویرگول یا کاما جدا کنید):</label>
            <input
              v-model="editTagsInput"
              type="text"
              placeholder="مثال: هاردباکس, دارویی, هیرو, لوگو"
              class="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-slate-900 focus:border-emerald-500 focus:outline-none text-base sm:text-xs"
            />
          </div>
          <div class="text-[11px] text-slate-500 font-mono truncate">
            مسیر فعلی: {{ editingRenameItem.path || editingRenameItem.url }}
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
          <button
            type="button"
            @click="showRenameModal = false"
            class="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer font-d4"
          >
            انصراف
          </button>
          <button
            type="button"
            @click="confirmRenameFile"
            class="px-4 py-2 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white font-bold cursor-pointer font-d4 shadow-xs"
          >
            ذخیره نام جدید
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { openMediaStudio } from '@/store/adminEditStore'
import { useAdminMedia } from '@/composables/useAdminMedia'
import { useDashboardState, useDashboardHydrated } from '~/composables/useDashboardCache'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import FolderTreeNode, { type FolderNode } from '~/components/admin/FolderTreeNode.vue'

definePageMeta({
  layout: 'dash'
})

const { formatBytes, uploadMedia, getFileCategory } = useAdminMedia()

const mediaHydrated = useDashboardHydrated('dash-media')
const loading = ref(!mediaHydrated.value)
const isUploading = ref(false)
const isDragging = ref(false)
const uploadProgress = ref(0)
const uploadError = ref('')
const currentUploadingFile = ref('')
const uploadLoadedBytes = ref(0)
const uploadTotalBytes = ref(0)
const uploadQueueIndex = ref(0)
const uploadQueueTotal = ref(0)

const searchInputRef = ref<HTMLInputElement | null>(null)
const searchQuery = useDashboardState<string>('dash-media-search', () => '')
const folderSearchQuery = useDashboardState<string>('dash-media-folder-search', () => '')
const activeCategory = useDashboardState<string>('dash-media-category', () => 'all')
const activeTag = useDashboardState<string>('dash-media-tag', () => '')
const smartView = useDashboardState<'all' | 'starred' | 'recent'>('dash-media-smart-view', () => 'all')
const viewMode = useDashboardState<'grid' | 'cards' | 'list'>('dash-media-view', () => 'grid')
const fileInputRef = ref<HTMLInputElement | null>(null)

const currentFolder = useDashboardState<string>('dash-media-folder', () => '')
const customFolders = useDashboardState<string[]>('dash-media-custom-folders', () => [])
const selectedFileIds = ref<string[]>([])
const brokenUrls = reactive<Record<string, boolean>>({})
const draggedItem = ref<any>(null)

function toFa(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

// Modals
const showNewFolderModal = ref(false)
const newFolderName = ref('')
const showMoveModal = ref(false)
const movingTargetItem = ref<any>(null)
const targetMoveFolder = ref('')

const showDocPreviewModal = ref(false)
const previewDocItem = ref<any>(null)

const showRenameModal = ref(false)
const editingRenameItem = ref<any>(null)
const newNameInput = ref('')
const editAltInput = ref('')
const editTagsInput = ref('')

// Collapsible Folders State
const expandedFolders = ref<Set<string>>(new Set(['images', 'images/sections', 'documents', 'templates']))

function toggleFolderExpand(path: string) {
  if (expandedFolders.value.has(path)) {
    expandedFolders.value.delete(path)
  } else {
    expandedFolders.value.add(path)
  }
}

const allExpanded = computed(() => {
  if (allFolderPaths.value.length === 0) return false
  return allFolderPaths.value.every(p => expandedFolders.value.has(p))
})

function toggleExpandAll() {
  if (allExpanded.value) {
    expandedFolders.value.clear()
  } else {
    for (const p of allFolderPaths.value) {
      expandedFolders.value.add(p)
    }
  }
}

const items = useDashboardState<any[]>('dash-media-items', () => [])

const allTags = computed(() => {
  const set = new Set<string>()
  for (const it of items.value) {
    if (Array.isArray(it.tags)) {
      for (const t of it.tags) if (t) set.add(t)
    }
  }
  return Array.from(set).sort()
})
const starredCount = computed(() => items.value.filter(i => i.starred).length)
const recentCount = computed(() => items.value.filter(i => i.lastUsedAt).length)

const categories = [
  { id: 'all', label: 'همه رسانه‌ها' },
  { id: 'document', label: 'اسناد و PDF' },
  { id: 'image', label: 'عکس‌ها' },
  { id: 'vector', label: 'وکتور و SVG' },
  { id: 'video', label: 'ویدیوها' }
]

function extractFolderFromPath(pathStr: string): string {
  if (!pathStr) return ''
  const clean = pathStr.replace(/^\/+/, '').replace(/\/{2,}/g, '/')
  const parts = clean.split('/')
  if (parts.length <= 1) return ''
  parts.pop() // remove filename
  return parts.join('/')
}

const allFolderPaths = computed(() => {
  const set = new Set<string>()
  for (const it of items.value) {
    const f = it.folder || extractFolderFromPath(it.path || it.url)
    if (f) set.add(f)
  }
  for (const cf of customFolders.value) {
    if (cf) set.add(cf)
  }
  return Array.from(set).sort()
})

/**
 * Builds a hierarchical tree of FolderNode objects from flat paths
 */
const hierarchicalFolderTree = computed<FolderNode[]>(() => {
  const fullPathSet = new Set<string>()
  for (const p of allFolderPaths.value) {
    if (!p) continue
    const parts = p.split('/')
    let curr = ''
    for (const part of parts) {
      curr = curr ? `${curr}/${part}` : part
      fullPathSet.add(curr)
    }
  }

  const sortedPaths = Array.from(fullPathSet).sort((a, b) => a.localeCompare(b))
  const nodeMap = new Map<string, FolderNode>()

  for (const p of sortedPaths) {
    const parts = p.split('/')
    const name = parts[parts.length - 1]
    const depth = parts.length - 1

    const count = items.value.filter(i => {
      const itemFolder = i.folder || extractFolderFromPath(i.path || i.url)
      return itemFolder === p
    }).length

    const totalCount = items.value.filter(i => {
      const itemFolder = i.folder || extractFolderFromPath(i.path || i.url)
      return itemFolder === p || itemFolder.startsWith(`${p}/`)
    }).length

    const node: FolderNode = {
      name,
      path: p,
      depth,
      count,
      totalCount,
      children: []
    }
    nodeMap.set(p, node)
  }

  // Connect child nodes to parent nodes
  const rootNodes: FolderNode[] = []
  for (const [pathStr, node] of nodeMap.entries()) {
    const lastSlash = pathStr.lastIndexOf('/')
    if (lastSlash === -1) {
      rootNodes.push(node)
    } else {
      const parentPath = pathStr.slice(0, lastSlash)
      const parentNode = nodeMap.get(parentPath)
      if (parentNode) {
        parentNode.children.push(node)
      } else {
        rootNodes.push(node)
      }
    }
  }

  // If user searched in folder search, filter tree and auto-expand matches
  if (folderSearchQuery.value) {
    const q = folderSearchQuery.value.toLowerCase()
    function filterNode(n: FolderNode): FolderNode | null {
      const matchSelf = n.name.toLowerCase().includes(q) || n.path.toLowerCase().includes(q)
      const matchingChildren = n.children
        .map(c => filterNode(c))
        .filter(Boolean) as FolderNode[]

      if (matchSelf || matchingChildren.length > 0) {
        expandedFolders.value.add(n.path)
        return {
          ...n,
          children: matchingChildren
        }
      }
      return null
    }

    return rootNodes.map(r => filterNode(r)).filter(Boolean) as FolderNode[]
  }

  return rootNodes
})

const breadcrumbSegments = computed(() => {
  if (!currentFolder.value) return []
  const parts = currentFolder.value.split('/')
  const res: { name: string; path: string }[] = []
  let acc = ''
  for (const p of parts) {
    acc = acc ? `${acc}/${p}` : p
    res.push({ name: p, path: acc })
  }
  return res
})

function goUpFolder() {
  if (!currentFolder.value) return
  const parts = currentFolder.value.split('/')
  parts.pop()
  currentFolder.value = parts.join('/')
}

function getCategoryCount(catId: string): number {
  const inFolder = items.value.filter(i => {
    if (!currentFolder.value) return true
    const f = i.folder || extractFolderFromPath(i.path || i.url)
    return f === currentFolder.value || f.startsWith(`${currentFolder.value}/`)
  })
  if (catId === 'all') return inFolder.length
  return inFolder.filter(i => i.category === catId).length
}

const filteredItems = computed(() => {
  let list = items.value.filter(item => {
    // 0. Smart View & Tag Filter
    if (smartView.value === 'starred' && !item.starred) return false
    if (smartView.value === 'recent' && !item.lastUsedAt) return false
    if (activeTag.value && (!Array.isArray(item.tags) || !item.tags.includes(activeTag.value))) return false

    // 1. Folder match (only when in 'all' smart view)
    if (smartView.value === 'all' && currentFolder.value) {
      const f = item.folderOverride || item.folder || extractFolderFromPath(item.path || item.url)
      if (f !== currentFolder.value && !f.startsWith(`${currentFolder.value}/`)) {
        return false
      }
    }

    // 2. Category match
    if (activeCategory.value !== 'all' && item.category !== activeCategory.value) {
      return false
    }

    // 3. Search match (filename, displayName, alt, tags, format, path, url)
    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase()
      return (
        item.filename?.toLowerCase().includes(q) ||
        item.displayName?.toLowerCase().includes(q) ||
        item.alt?.toLowerCase().includes(q) ||
        item.format?.toLowerCase().includes(q) ||
        item.path?.toLowerCase().includes(q) ||
        item.url?.toLowerCase().includes(q) ||
        (Array.isArray(item.tags) && item.tags.some((t: string) => t.toLowerCase().includes(q)))
      )
    }
    return true
  })

  if (smartView.value === 'recent') {
    list = [...list].sort((a, b) => String(b.lastUsedAt || '').localeCompare(String(a.lastUsedAt || '')))
  }
  return list
})

function triggerUpload() {
  fileInputRef.value?.click()
}

function onFileSelected(e: any) {
  const files = e.target?.files
  if (files && files.length > 0) {
    handleMultipleUpload(Array.from(files))
  }
}

function onDropFile(e: DragEvent) {
  isDragging.value = false
  const files = e.dataTransfer?.files
  if (files && files.length > 0) {
    handleMultipleUpload(Array.from(files))
  }
}

async function onDropOnFolder(targetPath: string) {
  const it = draggedItem.value
  draggedItem.value = null
  if (!it) {
    currentFolder.value = targetPath
    return
  }
  it.folder = targetPath
  it.folderOverride = targetPath
  it.lastUsedAt = new Date().toISOString()
  await $fetch('/api/admin/media/meta', {
    method: 'POST',
    body: { url: it.url, folderOverride: targetPath, touchRecent: true }
  }).catch(() => null)
  window.dispatchEvent(new CustomEvent('toast', {
    detail: { type: 'success', text: `فایل به پوشه "/${targetPath || 'ریشه'}" منتقل شد.` }
  }))
}

function onDragStartFile(e: DragEvent, item: any) {
  draggedItem.value = item
  if (e.dataTransfer) {
    e.dataTransfer.setData('text/plain', item.id)
  }
}

async function handleMultipleUpload(files: File[]) {
  if (!files || files.length === 0) return
  isUploading.value = true
  uploadError.value = ''
  uploadProgress.value = 0
  uploadQueueTotal.value = files.length
  uploadQueueIndex.value = 0

  const targetPath = currentFolder.value || ''

  try {
    let completed = 0
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      currentUploadingFile.value = file.name
      uploadQueueIndex.value = i + 1
      uploadLoadedBytes.value = 0
      uploadTotalBytes.value = file.size

      const res = await uploadMedia(
        file,
        (p: any) => {
          if (typeof p === 'number') {
            uploadProgress.value = p
          } else if (p && typeof p.percent === 'number') {
            uploadProgress.value = p.percent
            uploadLoadedBytes.value = p.loaded
            uploadTotalBytes.value = p.total
          }
        },
        targetPath
      )

      if (res.url) {
        const category = res.category || getFileCategory(file.name, file.type)
        const folder = currentFolder.value || (category === 'document' ? 'documents' : 'images/uploads')
        items.value.unshift({
          id: res.id || `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          filename: res.filename || file.name,
          file: res.filename || file.name,
          format: res.format || file.name.split('.').pop()?.toUpperCase() || 'FILE',
          size: res.size || file.size,
          url: res.url,
          path: res.path || res.url,
          folder,
          category
        })
      }
      completed++
    }
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'success', text: `${files.length} فایل با موفقیت کامل آپلود گردید.` }
    }))
  } catch (err: any) {
    uploadError.value = err?.message || 'خطا در بارگذاری فایل.'
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'error', text: uploadError.value }
    }))
  } finally {
    isUploading.value = false
    uploadProgress.value = 0
    currentUploadingFile.value = ''
    if (fileInputRef.value) fileInputRef.value.value = ''
  }
}

function openDocPreview(item: any) {
  previewDocItem.value = item
  showDocPreviewModal.value = true
}

function openInNewTab(url: string) {
  if (typeof window !== 'undefined' && url) {
    window.open(url, '_blank')
  }
}

function downloadFile(item: any) {
  if (typeof window !== 'undefined' && item?.url) {
    const a = document.createElement('a')
    a.href = item.url
    a.download = item.filename || 'download'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }
}

function openRenameModal(item: any) {
  editingRenameItem.value = item
  newNameInput.value = item.displayName || item.filename || ''
  editAltInput.value = item.alt || ''
  editTagsInput.value = Array.isArray(item.tags) ? item.tags.join(', ') : ''
  showRenameModal.value = true
}

async function confirmRenameFile() {
  if (!editingRenameItem.value || !newNameInput.value.trim()) return
  const item = editingRenameItem.value
  const newName = newNameInput.value.trim()
  const tags = editTagsInput.value.split(/[,،]/).map(s => s.trim()).filter(Boolean)
  const alt = editAltInput.value.trim()

  item.filename = newName
  item.displayName = newName
  item.file = newName
  item.alt = alt
  item.tags = tags
  item.lastUsedAt = new Date().toISOString()
  showRenameModal.value = false

  const res: any = await $fetch('/api/admin/media/rename', {
    method: 'POST',
    body: { id: item.id, url: item.url, newName, displayName: newName, alt, tags }
  }).catch(() => null)
  if (res?.url) item.url = res.url

  window.dispatchEvent(new CustomEvent('toast', {
    detail: { type: 'success', text: `مشخصات و نام فایل "${newName}" ذخیره شد.` }
  }))
}

async function toggleStarItem(item: any) {
  const nextVal = !item.starred
  item.starred = nextVal
  item.lastUsedAt = new Date().toISOString()
  await $fetch('/api/admin/media/meta', {
    method: 'POST',
    body: { url: item.url, starred: nextVal, touchRecent: true }
  }).catch(() => null)
}

async function batchStarSelected(starred: boolean) {
  const urls: string[] = []
  for (const id of selectedFileIds.value) {
    const it = items.value.find(i => i.id === id)
    if (it) {
      it.starred = starred
      urls.push(it.url)
    }
  }
  if (urls.length) {
    await $fetch('/api/admin/media/meta', {
      method: 'POST',
      body: { urls, starred, touchRecent: true }
    }).catch(() => null)
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'فایل‌های انتخابی نشان‌گذاری شدند.' } }))
  }
}

async function batchTagPrompt() {
  const raw = window.prompt('تگ‌های جدید را وارد کنید (با کاما یا ویرگول جدا کنید):', '')
  if (!raw || !raw.trim()) return
  const addTags = raw.split(/[,،]/).map(s => s.trim()).filter(Boolean)
  if (!addTags.length) return
  const urls: string[] = []
  for (const id of selectedFileIds.value) {
    const it = items.value.find(i => i.id === id)
    if (it) {
      it.tags = Array.from(new Set([...(it.tags || []), ...addTags]))
      urls.push(it.url)
    }
  }
  if (urls.length) {
    await $fetch('/api/admin/media/meta', {
      method: 'POST',
      body: { urls, addTags, touchRecent: true }
    }).catch(() => null)
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'تگ‌ها به فایل‌های انتخاب‌شده اضافه شد.' } }))
  }
}

function openNewFolderModal() {
  newFolderName.value = ''
  showNewFolderModal.value = true
}

async function confirmCreateFolder() {
  if (!newFolderName.value.trim()) return
  const cleanName = newFolderName.value.trim().replace(/^\/+|\/+$/g, '')
  const fullPath = currentFolder.value ? `${currentFolder.value}/${cleanName}` : cleanName
  if (!customFolders.value.includes(fullPath)) {
    customFolders.value.push(fullPath)
  }
  currentFolder.value = fullPath
  showNewFolderModal.value = false
  await $fetch('/api/admin/media/meta', {
    method: 'POST',
    body: { action: 'createFolder', folder: fullPath }
  }).catch(() => null)
  window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: `پوشه "/${fullPath}" با موفقیت ایجاد شد.` } }))
}

function openMoveModal(item: any) {
  movingTargetItem.value = item
  targetMoveFolder.value = item.folder || ''
  showMoveModal.value = true
}

function openMoveBatchModal() {
  movingTargetItem.value = null
  targetMoveFolder.value = currentFolder.value || ''
  showMoveModal.value = true
}

async function confirmMoveFile() {
  const dest = targetMoveFolder.value
  if (movingTargetItem.value) {
    // Single move
    const it = movingTargetItem.value
    const oldPath = it.path || it.url
    it.folder = dest
    const fn = it.filename || 'file'
    it.path = dest ? `/${dest}/${fn}` : `/${fn}`
    const res: any = await $fetch('/api/admin/media/move', {
      method: 'POST',
      body: { id: it.id, targetPath: it.path, oldPath, url: it.url }
    }).catch(() => null)
    if (res?.url) it.url = res.url
  } else if (selectedFileIds.value.length > 0) {
    // Batch move
    for (const id of selectedFileIds.value) {
      const it = items.value.find(i => i.id === id)
      if (it) {
        const oldPath = it.path || it.url
        it.folder = dest
        const fn = it.filename || 'file'
        it.path = dest ? `/${dest}/${fn}` : `/${fn}`
        $fetch('/api/admin/media/move', {
          method: 'POST',
          body: { id: it.id, targetPath: it.path, oldPath, url: it.url }
        }).catch(() => null)
      }
    }
    selectedFileIds.value = []
  }
  showMoveModal.value = false
  window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'فایل‌ها با موفقیت منتقل شدند.' } }))
}

async function deleteItem(item: any) {
  if (!confirm(`آیا از حذف فایل "${item.filename}" اطمینان دارید؟`)) return
  items.value = items.value.filter(i => i.id !== item.id)
  await $fetch('/api/admin/media/delete', {
    method: 'POST',
    body: { id: item.id, url: item.url, path: item.path }
  }).catch(() => null)
  window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'فایل با موفقیت حذف شد.' } }))
}

function toggleSelectFile(id: string) {
  const idx = selectedFileIds.value.indexOf(id)
  if (idx !== -1) selectedFileIds.value.splice(idx, 1)
  else selectedFileIds.value.push(id)
}

function copySelectedPaths() {
  const paths = items.value
    .filter(i => selectedFileIds.value.includes(i.id))
    .map(i => i.path || i.url)
    .join('\n')
  if (navigator.clipboard) {
    navigator.clipboard.writeText(paths)
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'مسیر تمامی فایل‌های انتخاب شده کپی گردید.' } }))
  }
}

function openInStudio(item: any) {
  openMediaStudio({
    path: item.path || `media.${item.filename}`,
    url: item.url,
    meta: {
      format: item.format.toLowerCase(),
      width: item.width || 800,
      height: item.height || 600,
      size: item.size
    }
  })
}

function copyUrl(url: string) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(url)
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'آدرس مستقیم فایل در کلیپ‌بورد کپی شد.' } }))
  }
}

function copyRelativePath(pathStr: string) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(pathStr)
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: `مسیر نسبی "${pathStr}" کپی شد.` } }))
  }
}

function copyCurrentPath() {
  const p = currentFolder.value ? `/${currentFolder.value}` : '/'
  if (navigator.clipboard) {
    navigator.clipboard.writeText(p)
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: `مسیر پوشه "${p}" در کلیپ‌بورد کپی شد.` } }))
  }
}

async function loadMedia() {
  if (!mediaHydrated.value) loading.value = true
  try {
    const res: any = await $fetch('/api/admin/media')
    const rawItems = res?.items || []
    items.value = rawItems.map((item: any) => ({
      ...item,
      folder: item.folderOverride || extractFolderFromPath(item.path || item.url)
    }))
    if (Array.isArray(res?.folders)) {
      customFolders.value = Array.from(new Set([...customFolders.value, ...res.folders]))
    }
    mediaHydrated.value = true
  } catch (err) {
  } finally {
    loading.value = false
  }
}

function onKeyShortcut(e: KeyboardEvent) {
  const tag = (e.target as HTMLElement)?.tagName
  const isInput = tag === 'INPUT' || tag === 'TEXTAREA'
  if ((e.key === '/' && !isInput) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f')) {
    e.preventDefault()
    searchInputRef.value?.focus()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyShortcut)
  loadMedia()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyShortcut)
})
</script>
