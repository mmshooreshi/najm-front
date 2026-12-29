<template>
  <div class="space-y-2.5 font-d4" dir="rtl">
    <!-- Line 1: Mailboxes + Search + Primary Actions (Single Compact Bar) -->
    <div class="rounded-2xl bg-white border border-slate-200/90 px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
      <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
        <span
          v-if="mailStatus"
          class="w-2 h-2 rounded-full shrink-0"
          :class="mailStatus.complete ? 'bg-emerald-500' : 'bg-amber-500'"
          :title="mailStatus.complete ? 'سرور متصل و آماده' : 'نیازمند تکمیل تنظیمات'"
        />
        <button
          v-for="mb in mailboxes"
          :key="mb"
          @click="selectMailbox(mb)"
          class="h-8 px-2.5 rounded-lg text-[11px] font-mono font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
          :class="activeMailbox === mb ? 'bg-najmgreen text-white shadow-2xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'"
          dir="ltr"
        >
          <span>{{ mb }}</span>
          <span
            v-if="getMailboxUnread(mb) > 0"
            class="px-1.5 py-0.5 rounded-full text-[9px] font-sans font-black leading-none tabular-nums"
            :class="activeMailbox === mb ? 'bg-white text-najmgreen' : 'bg-emerald-500 text-white'"
            :title="`خوانده‌نشده: ${formatFaCount(getMailboxUnread(mb))}`"
          >
            {{ formatFaCount(getMailboxUnread(mb)) }}
          </span>
        </button>

        <button
          type="button"
          @click="openMailboxModal(activeMailbox)"
          class="h-8 w-8 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition shrink-0"
          title="تنظیم گذرواژه، نام فرستنده و امضای این صندوق"
        >
          <AdminIcon name="settings" class="w-3.5 h-3.5" />
        </button>
      </div>

      <div class="flex items-center gap-1.5 shrink-0 flex-1 sm:flex-initial justify-end">
        <div class="relative flex-1 sm:w-48 md:w-56">
          <input
            ref="mailSearchInputRef"
            v-model="mailSearch"
            type="text"
            placeholder="جستجو ( / )..."
            class="h-8 pr-7 pl-6 rounded-lg bg-slate-50 border border-slate-200 text-base md:text-xs focus:bg-white focus:border-najmgreen focus:outline-none w-full"
          />
          <AdminIcon name="search" class="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2 pointer-events-none" />
          <button
            v-if="mailSearch"
            type="button"
            @click="mailSearch = ''"
            class="absolute left-1.5 top-2 bg-transparent border-0 p-0 text-slate-400 hover:text-slate-700 cursor-pointer"
            title="پاک کردن جستجو"
          >
            <AdminIcon name="x" class="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          @click="showSettings = !showSettings"
          class="h-8 w-8 sm:w-auto sm:px-2.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          :title="showSettings ? 'بستن تنظیمات سرور' : 'تنظیمات سرور'"
        >
          <AdminIcon name="cog" class="w-3.5 h-3.5 shrink-0" />
          <span class="hidden xl:inline">سرور</span>
        </button>

        <a
          :href="config.webmailUrl || 'https://webmail.chapenajm.com'"
          target="_blank"
          rel="noopener"
          class="h-8 w-8 sm:w-auto sm:px-2.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-bold flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
          title="وب‌میل"
        >
          <AdminIcon name="external-link" class="w-3.5 h-3.5 shrink-0" />
          <span class="hidden xl:inline">وب‌میل</span>
        </a>

        <button
          @click="openCompose()"
          class="h-8 px-3 rounded-lg bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
        >
          <AdminIcon name="mail" class="w-3.5 h-3.5 shrink-0" />
          <span>ایمیل جدید</span>
        </button>
      </div>
    </div>

    <!-- Compact Incomplete Setup Pill when Settings Panel is Collapsed -->
    <div
      v-if="mailStatus && !mailStatus.complete && !showSettings"
      class="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
    >
      <div class="flex flex-wrap items-center gap-2 text-amber-900 font-bold">
        <span>راه‌اندازی کامل نشده:</span>
        <span v-if="!mailStatus.steps?.dns?.ok" class="px-2 py-0.5 rounded-lg bg-white border border-amber-200">DNS ناقص</span>
        <span v-if="!mailStatus.steps?.server?.ok" class="px-2 py-0.5 rounded-lg bg-white border border-amber-200">سرور JMAP: {{ mailStatus.steps?.server?.detail || 'عدم دسترسی' }}</span>
        <span v-if="!mailStatus.steps?.auth?.ok" class="px-2 py-0.5 rounded-lg bg-white border border-amber-200">احراز هویت: {{ mailStatus.steps?.auth?.detail || 'گذرواژه یا نشست نامعتبر' }}</span>
      </div>
      <button
        type="button"
        @click="showSettings = true"
        class="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer transition"
      >
        تکمیل تنظیمات
      </button>
    </div>

    <!-- Setup Wizard & Server Settings (Cleanly toggleable!) -->
    <div v-if="showSettings" class="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div class="flex flex-wrap items-center gap-2.5">
          <h2 class="text-base font-bold text-slate-900">وضعیت اتصال سرور ایمیل</h2>
          <div v-if="mailStatus" class="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span
              class="px-2.5 py-1 rounded-full border"
              :class="mailStatus.steps?.dns?.ok ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'"
            >
              {{ mailStatus.steps?.dns?.ok ? '✓ DNS تکمیل' : '✗ DNS ناقص' }}
            </span>
            <span
              class="px-2.5 py-1 rounded-full border"
              :class="mailStatus.steps?.server?.ok ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'"
            >
              {{ mailStatus.steps?.server?.ok ? '✓ سرور Stalwart آنلاین' : `✗ سرور JMAP: ${mailStatus.steps?.server?.detail || 'خطا'}` }}
            </span>
            <span
              class="px-2.5 py-1 rounded-full border"
              :class="mailStatus.steps?.auth?.ok ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'"
            >
              {{ mailStatus.steps?.auth?.ok ? '✓ صندوق متصل' : `✗ احراز هویت: ${mailStatus.steps?.auth?.detail || 'نیازمند بررسی'}` }}
            </span>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button
            @click="refreshStatus"
            :disabled="statusLoading"
            class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
          >
            {{ statusLoading ? 'در حال بررسی...' : 'بررسی مجدد' }}
          </button>
          <button
            type="button"
            @click="showSettings = false"
            class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
          >
            بستن ✕
          </button>
        </div>
      </div>

      <!-- Exact Diagnostic Alert for Step 2 / Step 3 failures -->
      <div v-if="mailStatus && (!mailStatus.steps?.server?.ok || !mailStatus.steps?.auth?.ok)" class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div v-if="!mailStatus.steps?.server?.ok" class="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 space-y-1">
          <div class="font-bold text-rose-900">۲. خطای دسترسی به سرور Stalwart JMAP</div>
          <p class="text-rose-700 leading-relaxed">{{ mailStatus.steps?.server?.detail || 'سرور JMAP پاسخگو نیست.' }}</p>
          <div class="text-[11px] font-mono text-rose-600 truncate" dir="ltr">{{ mailStatus.steps?.server?.url }}</div>
        </div>
        <div v-if="!mailStatus.steps?.auth?.ok" class="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-1">
          <div class="font-bold text-amber-900">۳. وضعیت احراز هویت صندوق اصلی</div>
          <p class="text-amber-800 leading-relaxed">{{ mailStatus.steps?.auth?.detail || 'گذرواژه تنظیم نشده یا توسط سرور تایید نشد.' }}</p>
          <div class="text-[11px] font-mono text-amber-700 truncate" dir="ltr">{{ mailStatus.steps?.auth?.primaryEmail }}</div>
        </div>
      </div>

      <!-- Show only incomplete steps OR editable server settings when user clicked settings -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div v-if="!mailStatus?.steps?.dns?.ok" class="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 space-y-3">
          <div class="text-sm font-bold text-slate-900">۱. رکوردهای DNS در انتظار</div>
          <div class="space-y-2 text-xs font-mono text-slate-700" dir="ltr">
            <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200/80">
              <span class="truncate">A: mail → 188.212.98.234</span>
              <span :class="mailStatus?.steps?.dns?.checks?.aRecord ? 'text-emerald-600' : 'text-rose-500'">{{ mailStatus?.steps?.dns?.checks?.aRecord ? '✓' : '✗' }}</span>
            </div>
            <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200/80">
              <span class="truncate">MX: @ → mail.chapenajm.com</span>
              <span :class="mailStatus?.steps?.dns?.checks?.mxRecord ? 'text-emerald-600' : 'text-rose-500'">{{ mailStatus?.steps?.dns?.checks?.mxRecord ? '✓' : '✗' }}</span>
            </div>
            <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200/80">
              <span class="truncate">TXT (SPF): v=spf1 mx a:mail.chapenajm.com ~all</span>
              <span :class="mailStatus?.steps?.dns?.checks?.spfRecord ? 'text-emerald-600' : 'text-rose-500'">{{ mailStatus?.steps?.dns?.checks?.spfRecord ? '✓' : '✗' }}</span>
            </div>
            <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200/80">
              <span class="truncate">TXT (_dmarc): v=DMARC1; p=quarantine</span>
              <span :class="mailStatus?.steps?.dns?.checks?.dmarcRecord ? 'text-emerald-600' : 'text-rose-500'">{{ mailStatus?.steps?.dns?.checks?.dmarcRecord ? '✓' : '✗' }}</span>
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 space-y-3" :class="mailStatus?.steps?.dns?.ok ? 'lg:col-span-1' : ''">
          <div class="text-sm font-bold text-slate-900">آدرس‌های سرور (JMAP / Webmail)</div>
          <div class="space-y-3">
            <div class="space-y-1">
              <label class="text-xs font-bold text-slate-700">JMAP API URL</label>
              <input v-model="config.jmapUrl" type="text" dir="ltr" class="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-base sm:text-sm font-mono focus:border-najmgreen focus:outline-none" />
            </div>
            <div class="space-y-1">
              <label class="text-xs font-bold text-slate-700">Webmail URL</label>
              <input v-model="config.webmailUrl" type="text" dir="ltr" class="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-base sm:text-sm font-mono focus:border-najmgreen focus:outline-none" />
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 space-y-3" :class="mailStatus?.steps?.dns?.ok ? 'lg:col-span-2' : ''">
          <div class="text-sm font-bold text-slate-900">صندوق پیش‌فرض و گذرواژه</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="text-xs font-bold text-slate-700">ایمیل اصلی</label>
              <input v-model="config.primaryEmail" type="email" dir="ltr" class="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-base sm:text-sm font-mono focus:border-najmgreen focus:outline-none" />
            </div>
            <div class="space-y-1">
              <label class="text-xs font-bold text-slate-700">گذرواژه پیش‌فرض</label>
              <input
                v-model="config.password"
                type="password"
                dir="ltr"
                :placeholder="config.hasPassword ? '•••••••• (ذخیره شده)' : 'گذرواژه را وارد کنید'"
                class="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-base sm:text-sm font-mono focus:border-najmgreen focus:outline-none"
              />
            </div>
          </div>
          <div class="flex items-center justify-between gap-3 pt-1">
            <span class="text-xs font-bold text-emerald-700">{{ statusMsg }}</span>
            <button
              @click="saveConfig"
              :disabled="savingConfig"
              class="px-5 h-10 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer"
            >
              {{ savingConfig ? 'در حال ذخیره...' : 'ذخیره و تست اتصال' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Line 2: Folders + Quick Filters + Color Labels (Strictly 1 line on desktop) -->
    <div class="flex items-center justify-between gap-2 px-0.5 overflow-x-auto no-scrollbar flex-nowrap">
      <div class="flex items-center gap-1 flex-nowrap shrink-0">
        <button
          v-for="f in folderTabs"
          :key="f.role"
          type="button"
          @click="selectFolder(f.role)"
          class="h-7 px-2 rounded-lg text-[11px] font-bold border transition flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          :class="activeFolder === f.role
            ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'"
        >
          <AdminIcon :name="f.icon" class="w-3 h-3" />
          <span>{{ f.label }}</span>
          <span
            v-if="getFolderCount(f.role) > 0"
            class="inline-flex items-center gap-0.5 text-[9px] font-mono font-bold"
            :title="f.role !== 'drafts' ? `خوانده‌نشده: ${formatFaCount(getFolderUnread(f.role))} از ${formatFaCount(getFolderCount(f.role))}` : `تعداد کل: ${formatFaCount(getFolderCount(f.role))}`"
          >
            <span
              v-if="f.role !== 'drafts' && getFolderUnread(f.role) > 0"
              class="px-1 py-0.2 rounded leading-none"
              :class="activeFolder === f.role ? 'bg-emerald-400 text-slate-950' : 'bg-emerald-100 text-emerald-800'"
            >
              {{ formatFaCount(getFolderUnread(f.role)) }}
            </span>
            <span
              class="px-1 py-0.2 rounded leading-none"
              :class="activeFolder === f.role ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'"
            >
              {{ f.role !== 'drafts' && getFolderUnread(f.role) > 0 ? `/ ${formatFaCount(getFolderCount(f.role))}` : formatFaCount(getFolderCount(f.role)) }}
            </span>
          </span>
        </button>
      </div>

      <div class="flex items-center gap-1 flex-nowrap shrink-0">
        <button
          @click="unreadOnly = !unreadOnly"
          class="h-7 px-2 rounded-lg text-[11px] font-bold border transition cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
          :class="unreadOnly ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'"
        >
          <span>خوانده‌نشده</span>
          <span
            v-if="activeUnreadCount > 0"
            class="px-1 py-0.2 rounded-full text-[9px] font-mono font-bold leading-none"
            :class="unreadOnly ? 'bg-najmgreen text-white' : 'bg-emerald-100 text-emerald-800'"
          >
            {{ formatFaCount(activeUnreadCount) }}
          </span>
        </button>
        <button
          @click="starredOnly = !starredOnly"
          class="h-7 px-2 rounded-lg text-[11px] font-bold border transition cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
          :class="starredOnly ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-white border-slate-200 text-slate-600 hover:bg-amber-50/50'"
          title="نشان‌دار"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-3 h-3 shrink-0"
            :class="starredOnly ? 'text-amber-500' : 'text-slate-400'"
            :fill="starredOnly ? 'currentColor' : 'none'"
            stroke="currentColor"
            stroke-width="2"
            stroke-linejoin="round"
          >
            <path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.9 6.6 19.8l1-6.1-4.4-4.3 6.1-.9L12 3z" />
          </svg>
          <span class="hidden xl:inline">نشان‌دار</span>
        </button>
        <button
          @click="loadInbox(false)"
          :disabled="loadingInbox"
          class="h-7 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1 active:scale-95 disabled:opacity-70"
          title="بروزرسانی دستی (بررسی خودکار هر ۲۰ ثانیه فعال است)"
        >
          <AdminIcon name="refresh" class="w-3 h-3 text-najmgreen" :class="loadingInbox || silentRefreshing ? 'animate-spin' : ''" />
        </button>

        <span class="w-px h-4 bg-slate-200 mx-0.5" />

        <button
          v-for="lbl in mailLabelCatalog"
          :key="lbl.id"
          type="button"
          @click="activeLabelFilter = activeLabelFilter === lbl.id ? '' : lbl.id"
          class="h-7 px-2 rounded-full text-[10px] font-bold border transition inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          :class="activeLabelFilter === lbl.id ? lbl.activeClass : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'"
        >
          <span class="w-1.5 h-1.5 rounded-full" :class="lbl.dotClass" />
          <span>{{ lbl.label }}</span>
        </button>
      </div>
    </div>

    <!-- Inbox + Reader Split (Fits 100% inside desktop viewport with zero outer scroll) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:h-[calc(100dvh-14.25rem)] lg:min-h-[400px]">
      <!-- Message List (on mobile hidden when a thread is open) -->
      <div
        class="lg:col-span-4 rounded-3xl bg-white border border-slate-200 overflow-hidden flex-col min-h-[420px] lg:min-h-0 lg:h-full"
        :class="selectedMessage ? 'hidden lg:flex' : 'flex'"
      >
        <div class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div class="flex items-center gap-2 min-w-0">
            <span class="text-sm font-bold text-slate-900 truncate">{{ activeFolderLabel }}</span>
            <span class="text-[11px] font-mono text-slate-400 truncate hidden sm:inline" dir="ltr">{{ activeMailbox }}</span>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <span
              v-if="activeFolder !== 'drafts' && filteredUnreadCount > 0"
              class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800"
            >
              {{ formatFaCount(filteredUnreadCount) }} نخوانده
            </span>
            <span
              v-else-if="activeFolder !== 'drafts' && filteredMessages.length > 0"
              class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-50 text-slate-400 border border-slate-100"
            >
              ۰ نخوانده
            </span>
            <button
              v-if="(activeFolder === 'trash' || activeFolder === 'junk') && filteredMessages.length > 0"
              type="button"
              :disabled="emptyingFolder"
              @click="emptyCurrentFolder"
              class="px-2.5 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-bold cursor-pointer transition inline-flex items-center gap-1 disabled:opacity-60 disabled:cursor-wait active:scale-95"
              title="حذف دائم همه ایمیل‌های این پوشه"
            >
              <span v-if="emptyingFolder" class="w-3 h-3 rounded-full border-2 border-rose-600 border-t-transparent animate-spin" />
              <span>{{ emptyingFolder ? 'در حال پاک‌سازی...' : (activeFolder === 'trash' ? 'خالی کردن زباله‌دان' : 'پاک‌سازی اسپم') }}</span>
            </button>
            <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600" title="تعداد کل ایمیل‌های نمایش‌داده‌شده">
              {{ formatFaCount(filteredMessages.length) }}
            </span>
          </div>
        </div>

        <div
          v-if="actionError"
          class="mx-4 mt-3 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center justify-between gap-2"
        >
          <span class="min-w-0 truncate">{{ actionError }}</span>
          <div class="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              @click="actionError = ''; loadInbox(false)"
              class="px-2 py-0.5 rounded-lg bg-white hover:bg-rose-100 border border-rose-200 text-rose-700 text-[10px] font-bold cursor-pointer transition inline-flex items-center gap-1 active:scale-95"
            >
              <AdminIcon name="refresh" class="w-3 h-3" />
              <span>تلاش مجدد</span>
            </button>
            <button type="button" @click="actionError = ''" class="bg-transparent border-0 text-rose-500 hover:text-rose-800 cursor-pointer px-1">✕</button>
          </div>
        </div>

        <!-- Slim Top Loading Bar for background/manual refresh -->
        <div v-if="loadingInbox || silentRefreshing" class="h-0.5 w-full bg-emerald-100 overflow-hidden shrink-0">
          <div class="h-full w-1/3 bg-najmgreen rounded-full mail-progress-bar" />
        </div>

        <div v-if="loadingInbox && !messages.length" class="p-4 space-y-3 flex-1">
          <div v-for="n in 6" :key="n" class="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 animate-pulse space-y-2.5">
            <div class="flex justify-between gap-4">
              <div class="h-3.5 bg-slate-200/80 rounded-md w-2/5" />
              <div class="h-3 bg-slate-200/70 rounded-md w-16" />
            </div>
            <div class="h-3.5 bg-slate-200/80 rounded-md w-4/5" />
            <div class="h-3 bg-slate-100 rounded-md w-full" />
          </div>
        </div>

        <div v-else-if="inboxError" class="p-8 text-center my-auto space-y-3">
          <p class="text-sm font-bold text-amber-700">{{ inboxError }}</p>
          <button
            type="button"
            @click="openMailboxModal(activeMailbox)"
            class="px-4 py-2 rounded-xl bg-najmgreen text-white text-xs font-bold cursor-pointer"
          >
            تنظیم گذرواژه {{ activeMailbox }}
          </button>
        </div>

        <div v-else-if="!loadingInbox && filteredMessages.length === 0" class="p-10 text-center my-auto text-sm text-slate-400">
          پیامی در «{{ activeFolderLabel }}» یافت نشد.
        </div>

        <TransitionGroup
          v-else
          tag="div"
          name="mail-row"
          class="divide-y divide-slate-100 overflow-y-auto overflow-x-hidden custom-scrollbar flex-1 min-h-0"
        >
          <div
            v-for="th in displayThreads"
            :key="th.threadKey"
            @click="selectThread(th)"
            class="group w-full text-right p-3.5 md:p-4 hover:bg-slate-50/90 transition-all duration-150 space-y-1.5 cursor-pointer relative active:scale-[0.996] border-r-2"
            :class="[
              selectedThreadKey === th.threadKey
                ? 'bg-emerald-50/75 border-r-najmgreen'
                : th.unreadCount > 0 && activeFolder !== 'drafts'
                  ? 'bg-emerald-50/25 border-r-emerald-400/80'
                  : 'border-r-transparent',
              busyIds.has(th.latest.id) ? 'opacity-50 pointer-events-none' : ''
            ]"
          >
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  @click.stop="toggleFlag(th.latest)"
                  class="mail-star-btn shrink-0 cursor-pointer flex items-center justify-center rounded-lg p-1 -mr-1 transition-all duration-150 hover:bg-amber-50 active:scale-90"
                  :class="th.flagged ? 'text-amber-500' : 'text-slate-300 hover:text-amber-400'"
                  :title="th.flagged ? 'برداشتن نشان' : 'نشان‌دار کردن'"
                  :aria-label="th.flagged ? 'برداشتن نشان' : 'نشان‌دار کردن'"
                >
                  <svg
                    viewBox="0 0 24 24"
                    class="w-4 h-4 transition-transform duration-150"
                    :fill="th.flagged ? 'currentColor' : 'none'"
                    stroke="currentColor"
                    stroke-width="1.85"
                    stroke-linejoin="round"
                  >
                    <path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.9 6.6 19.8l1-6.1-4.4-4.3 6.1-.9L12 3z" />
                  </svg>
                </button>
                <span v-if="th.unreadCount > 0 && activeFolder !== 'drafts'" class="w-1.5 h-1.5 rounded-full bg-najmgreen shrink-0" title="خوانده‌نشده" />
                <span
                  class="text-sm truncate"
                  :class="th.unreadCount > 0 && activeFolder !== 'drafts' ? 'font-extrabold text-slate-900' : 'font-medium text-slate-600'"
                >
                  {{ activeFolder === 'sent' || activeFolder === 'drafts' ? `به: ${th.latest.to || '(بدون گیرنده)'}` : th.sendersSummary }}
                </span>
                <span
                  v-if="th.count > 1"
                  class="px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold shrink-0 leading-none"
                  :title="`${formatFaCount(th.count)} پیام در این گفتگو`"
                >
                  {{ formatFaCount(th.count) }}
                </span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <span class="text-[11px] tabular-nums" :class="th.unreadCount > 0 && activeFolder !== 'drafts' ? 'font-bold text-najmgreen' : 'text-slate-400'" dir="ltr">{{ formatMailDate(th.latest.receivedAt) }}</span>
                <button
                  type="button"
                  :disabled="busyIds.has(th.latest.id)"
                  @click.stop="runMailAction(th.latest, 'delete')"
                  class="mail-ghost-btn w-6 h-6 rounded-lg flex items-center justify-center text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer disabled:cursor-wait active:scale-90 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100"
                  title="حذف دائم"
                >
                  <span v-if="isActionBusy(th.latest.id, 'delete')" class="w-3 h-3 rounded-full border-2 border-rose-500 border-t-transparent animate-spin" />
                  <AdminIcon v-else name="trash" class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <span
                class="text-sm truncate flex-1"
                :class="th.unreadCount > 0 && activeFolder !== 'drafts' ? 'font-bold text-najmgreen' : 'font-normal text-slate-700'"
              >
                {{ th.latest.subject }}
              </span>
              <span
                v-if="th.latest.deliveryStatus === 'bounced'"
                class="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold shrink-0"
              >
                برگشت‌خورده
              </span>
              <span
                v-else-if="th.latest.deliveryStatus === 'delivered' && activeFolder === 'sent'"
                class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold shrink-0"
              >
                ارسال شد
              </span>
              <span
                v-else-if="th.latest.isDraft"
                class="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold shrink-0"
              >
                پیش‌نویس
              </span>
              <span
                v-else-if="th.latest.isBounceNotice"
                class="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold shrink-0"
              >
                خطای تحویل
              </span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <p class="text-xs text-slate-500 line-clamp-1 flex-1">{{ th.latest.preview }}</p>
              <div v-if="th.hasAttachment || th.labels.length" class="flex items-center gap-1.5 shrink-0">
                <svg
                  v-if="th.hasAttachment"
                  viewBox="0 0 24 24"
                  class="w-3.5 h-3.5 text-slate-400"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  title="دارای پیوست"
                >
                  <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                </svg>
                <span
                  v-for="lid in th.labels"
                  :key="lid"
                  class="w-2.5 h-2.5 rounded-full ring-1 ring-white"
                  :class="getLabelMeta(lid)?.dotClass || 'bg-slate-400'"
                  :title="getLabelMeta(lid)?.label || lid"
                />
              </div>
            </div>
          </div>
        </TransitionGroup>
      </div>

      <!-- Reader Pane (on mobile full-screen detail view with back button; desktop expands smoothly to fullscreen overlay) -->
      <div
        :class="readerFullscreen
          ? 'fixed inset-0 z-[90] bg-slate-950/35 backdrop-blur-xs p-0 sm:p-5 flex items-center justify-center'
          : (selectedMessage ? 'lg:col-span-8 flex flex-col min-h-[520px] lg:min-h-0 lg:h-full' : 'hidden lg:flex lg:col-span-8 lg:min-h-0 lg:h-full flex-col')"
        @click.self="readerFullscreen = false"
      >
      <div
        class="reader-card bg-white border border-slate-200 flex flex-col overflow-hidden select-text relative w-full h-full"
        :class="readerFullscreen
          ? 'max-w-5xl sm:rounded-3xl shadow-2xl p-5 sm:p-7 reader-card--fs'
          : 'rounded-3xl p-4 sm:p-5'"
      >
        <div v-if="loadingInbox && !messages.length" class="space-y-4 animate-pulse py-2">
          <div class="h-6 bg-slate-200 rounded-lg w-2/3" />
          <div class="h-4 bg-slate-100 rounded w-1/2" />
          <div class="h-px bg-slate-100 my-4" />
          <div class="space-y-2.5">
            <div class="h-4 bg-slate-100 rounded w-full" />
            <div class="h-4 bg-slate-100 rounded w-5/6" />
            <div class="h-4 bg-slate-100 rounded w-2/3" />
          </div>
        </div>
        <div v-else-if="selectedMessage" :key="selectedMessage.id" class="flex flex-col flex-1 min-h-0">
          <!-- Clean 3-row Header: Toolbar -> Full-Width Subject -> Compact Meta -->
          <div class="border-b border-slate-100 pb-3 space-y-2.5 shrink-0">
            <!-- Row 1: Single-line icon-only toolbar -->
            <div class="flex items-center justify-between gap-2 select-none">
              <div class="flex items-center gap-1 flex-wrap">
                <!-- Mobile Back to List -->
                <button
                  type="button"
                  @click="closeReaderMobile"
                  class="lg:hidden h-8 px-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer ml-1"
                >
                  <AdminIcon name="chevron-right" class="w-4 h-4" />
                  <span>فهرست</span>
                </button>
                <!-- Star -->
                <button
                  type="button"
                  @click="toggleFlag(selectedMessage)"
                  class="mail-icon-btn"
                  :class="selectedMessage.flagged ? 'bg-amber-50 border-amber-300 text-amber-500 scale-105' : 'bg-slate-50/80 hover:bg-amber-50 border-slate-200/80 text-slate-500 hover:text-amber-500'"
                  :title="selectedMessage.flagged ? 'برداشتن نشان' : 'نشان‌دار کردن'"
                  aria-label="نشان"
                >
                  <svg viewBox="0 0 24 24" class="w-4 h-4 transition-transform duration-150" :fill="selectedMessage.flagged ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round">
                    <path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.9 6.6 19.8l1-6.1-4.4-4.3 6.1-.9L12 3z" />
                  </svg>
                </button>

                <!-- Mark Read / Unread -->
                <button
                  v-if="activeFolder !== 'drafts'"
                  type="button"
                  :disabled="isActionBusy(selectedMessage.id, 'read') || isActionBusy(selectedMessage.id, 'unread')"
                  @click="runMailAction(selectedMessage, selectedMessage.unread ? 'read' : 'unread')"
                  class="mail-icon-btn bg-slate-50/80 hover:bg-slate-100 border-slate-200/80 text-slate-600"
                  :title="selectedMessage.unread ? 'علامت‌گذاری به‌عنوان خوانده‌شده' : 'علامت‌گذاری به‌عنوان خوانده‌نشده'"
                  :aria-label="selectedMessage.unread ? 'خوانده شد' : 'خوانده‌نشده'"
                >
                  <span v-if="isActionBusy(selectedMessage.id, 'read') || isActionBusy(selectedMessage.id, 'unread')" class="w-3.5 h-3.5 rounded-full border-2 border-slate-500 border-t-transparent animate-spin" />
                  <AdminIcon v-else :name="selectedMessage.unread ? 'mail' : 'eye'" class="w-4 h-4" />
                </button>

                <!-- Archive -->
                <button
                  v-if="activeFolder === 'inbox' || activeFolder === 'sent'"
                  type="button"
                  :disabled="busyIds.has(selectedMessage.id)"
                  @click="runMailAction(selectedMessage, 'archive')"
                  class="mail-icon-btn bg-slate-50/80 hover:bg-sky-50 border-slate-200/80 hover:border-sky-200 text-slate-600 hover:text-sky-700"
                  title="آرشیو"
                  aria-label="آرشیو"
                >
                  <span v-if="isActionBusy(selectedMessage.id, 'archive')" class="w-3.5 h-3.5 rounded-full border-2 border-sky-600 border-t-transparent animate-spin" />
                  <svg v-else viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="4" width="18" height="4" rx="1" />
                    <path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8" />
                    <line x1="10" y1="12" x2="14" y2="12" />
                  </svg>
                </button>

                <!-- Spam -->
                <button
                  v-if="activeFolder === 'inbox'"
                  type="button"
                  :disabled="busyIds.has(selectedMessage.id)"
                  @click="runMailAction(selectedMessage, 'spam')"
                  class="mail-icon-btn bg-slate-50/80 hover:bg-amber-50 border-slate-200/80 hover:border-amber-200 text-slate-600 hover:text-amber-700"
                  title="گزارش اسپم"
                  aria-label="اسپم"
                >
                  <span v-if="isActionBusy(selectedMessage.id, 'spam')" class="w-3.5 h-3.5 rounded-full border-2 border-amber-600 border-t-transparent animate-spin" />
                  <svg v-else viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M7.86 2h8.28L22 7.86v8.28L16.14 22H7.86L2 16.14V7.86L7.86 2z" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <circle cx="12" cy="16" r="0.6" fill="currentColor" />
                  </svg>
                </button>

                <!-- Restore -->
                <button
                  v-if="activeFolder === 'trash' || activeFolder === 'junk' || activeFolder === 'archive'"
                  type="button"
                  :disabled="busyIds.has(selectedMessage.id)"
                  @click="runMailAction(selectedMessage, 'restore')"
                  class="mail-icon-btn bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-700"
                  title="بازگردانی به صندوق ورودی"
                  aria-label="بازگردانی"
                >
                  <span v-if="isActionBusy(selectedMessage.id, 'restore')" class="w-3.5 h-3.5 rounded-full border-2 border-emerald-700 border-t-transparent animate-spin" />
                  <AdminIcon v-else name="undo" class="w-4 h-4" />
                </button>

                <span class="w-px h-4 bg-slate-200 mx-0.5" aria-hidden="true" />

                <!-- Trash -->
                <button
                  type="button"
                  :disabled="busyIds.has(selectedMessage.id)"
                  @click="runMailAction(selectedMessage, activeFolder === 'trash' || activeFolder === 'drafts' || activeFolder === 'junk' ? 'delete' : 'trash')"
                  class="mail-icon-btn bg-slate-50/80 hover:bg-rose-50 border-slate-200/80 hover:border-rose-200 text-slate-600 hover:text-rose-600"
                  :title="activeFolder === 'trash' || activeFolder === 'drafts' || activeFolder === 'junk' ? 'حذف دائم' : 'انتقال به زباله‌دان'"
                  aria-label="حذف"
                >
                  <span v-if="isActionBusy(selectedMessage.id, 'trash') || isActionBusy(selectedMessage.id, 'delete')" class="w-3.5 h-3.5 rounded-full border-2 border-rose-600 border-t-transparent animate-spin" />
                  <AdminIcon v-else name="trash" class="w-4 h-4" />
                </button>

                <!-- Permanent Delete (distinct rose button when not already in trash/drafts/junk) -->
                <button
                  v-if="activeFolder !== 'trash' && activeFolder !== 'drafts' && activeFolder !== 'junk'"
                  type="button"
                  :disabled="busyIds.has(selectedMessage.id)"
                  @click="runMailAction(selectedMessage, 'delete')"
                  class="h-8 px-2 rounded-xl border bg-rose-50/80 hover:bg-rose-100 border-rose-200/90 text-rose-700 text-[11px] font-bold cursor-pointer transition inline-flex items-center gap-1 active:scale-95 disabled:opacity-60 whitespace-nowrap"
                  title="حذف همیشگی برای آزادسازی فضا"
                >
                  <span v-if="isActionBusy(selectedMessage.id, 'delete')" class="w-3 h-3 rounded-full border-2 border-rose-700 border-t-transparent animate-spin" />
                  <span>حذف دائم</span>
                </button>

                <!-- Icon-only Copy with animated Check feedback -->
                <button
                  type="button"
                  @click="copySelectedMessage"
                  class="mail-icon-btn relative overflow-hidden"
                  :class="copiedMessage
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700 scale-105'
                    : 'bg-slate-50/80 hover:bg-slate-100 border-slate-200/80 text-slate-600'"
                  :title="copiedMessage ? 'متن ایمیل کپی شد' : 'کپی کل متن ایمیل'"
                  aria-label="کپی متن ایمیل"
                >
                  <Transition name="icon-swap" mode="out-in">
                    <AdminIcon v-if="copiedMessage" key="ok" name="check" class="w-4 h-4" />
                    <AdminIcon v-else key="cp" name="copy" class="w-4 h-4" />
                  </Transition>
                </button>
              </div>

              <!-- Fullscreen / Expand Reader Button -->
              <button
                type="button"
                @click="readerFullscreen = !readerFullscreen"
                class="mail-icon-btn shrink-0"
                :class="readerFullscreen
                  ? 'bg-najmgreen border-najmgreen text-white hover:bg-emerald-900'
                  : 'bg-slate-50/80 hover:bg-emerald-50 border-slate-200/80 hover:border-emerald-200 text-slate-600 hover:text-najmgreen'"
                :title="readerFullscreen ? 'خروج از تمام‌صفحه (Esc)' : 'خواندن در حالت تمام‌صفحه'"
                :aria-label="readerFullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'"
              >
                <Transition name="icon-swap" mode="out-in">
                  <AdminIcon v-if="readerFullscreen" key="min" name="minimize" class="w-4 h-4" />
                  <AdminIcon v-else key="max" name="maximize" class="w-4 h-4" />
                </Transition>
              </button>
            </div>

            <!-- Row 2: Full-width Subject (double-click to toggle fullscreen) -->
            <div class="space-y-1.5">
              <h2
                @dblclick="readerFullscreen = !readerFullscreen"
                class="text-base sm:text-lg font-extrabold text-slate-900 select-text break-words leading-snug"
                title="دوبار کلیک برای حالت تمام‌صفحه"
              >
                {{ selectedMessage.subject }}
              </h2>
              <div v-if="selectedMessage.deliveryStatus === 'bounced'" class="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1">
                <div class="font-bold">این ایمیل به مقصد نرسید (برگشت‌خورده)</div>
                <div v-if="selectedMessage.bounceReason" class="text-[11px] font-mono text-rose-700 line-clamp-3" dir="ltr">{{ selectedMessage.bounceReason }}</div>
              </div>
              <div v-else-if="selectedMessage.deliveryStatus === 'delivered' && activeFolder === 'sent'" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800">
                <AdminIcon name="check" class="w-3.5 h-3.5" />
                <span>با موفقیت ارسال شد (بدون خطای برگشتی)</span>
              </div>
            </div>

            <!-- Row 3: Compact Sender / Date / To + Inline Labels -->
            <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-500">
              <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                <span>از: <strong class="text-slate-800 select-text" dir="ltr">{{ selectedMessage.fromEmail || selectedMessage.from }}</strong></span>
                <span v-if="selectedMessage.to || selectedMessage.cc" class="text-slate-400 select-text break-all" dir="ltr">
                  → {{ selectedMessage.to }}<span v-if="selectedMessage.cc"> · CC: {{ selectedMessage.cc }}</span>
                </span>
              </div>
              <span dir="ltr" class="text-[11px] text-slate-400 select-text shrink-0">{{ formatMailDate(selectedMessage.receivedAt) }}</span>
            </div>

            <!-- Compact Labels -->
            <div class="flex flex-wrap items-center gap-1 select-none">
              <button
                v-for="lbl in mailLabelCatalog"
                :key="lbl.id"
                type="button"
                @click="toggleLabel(selectedMessage, lbl.id)"
                class="px-2 py-0.5 rounded-full text-[10px] font-bold border transition inline-flex items-center gap-1 cursor-pointer"
                :class="selectedMessage.labels?.includes(lbl.id) ? lbl.activeClass : 'bg-white text-slate-400 border-slate-200 hover:text-slate-700'"
              >
                <span class="w-1.5 h-1.5 rounded-full" :class="lbl.dotClass" />
                <span>{{ lbl.label }}</span>
              </button>
            </div>
          </div>

          <!-- Scrollable Thread Conversation Body -->
          <div class="py-3 flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-3 select-text">
            <template v-if="activeThreadMessages.length > 1">
              <div
                v-for="(tm, tIdx) in activeThreadMessages"
                :key="tm.id"
                class="rounded-2xl border transition-colors overflow-hidden"
                :class="isThreadMsgExpanded(tm.id, tIdx === activeThreadMessages.length - 1)
                  ? 'bg-white border-slate-200 shadow-2xs'
                  : 'bg-slate-50/70 border-slate-200/70 hover:bg-slate-50 cursor-pointer'"
              >
                <!-- Thread message header (click to expand/collapse) -->
                <button
                  type="button"
                  @click="toggleThreadMsg(tm)"
                  class="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-right cursor-pointer"
                >
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="w-6 h-6 rounded-full bg-emerald-100 text-najmgreen text-[10px] font-black flex items-center justify-center shrink-0">
                      {{ formatFaCount(tIdx + 1) }}
                    </span>
                    <span class="text-xs font-bold text-slate-800 truncate">{{ tm.from || tm.fromEmail }}</span>
                    <span v-if="!isThreadMsgExpanded(tm.id, tIdx === activeThreadMessages.length - 1)" class="text-[11px] text-slate-400 truncate hidden sm:inline">
                      — {{ tm.preview }}
                    </span>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <span v-if="tm.attachments?.length" class="text-[10px] text-slate-400">📎 {{ formatFaCount(tm.attachments.length) }}</span>
                    <span dir="ltr" class="text-[10px] text-slate-400">{{ formatMailDate(tm.receivedAt) }}</span>
                    <AdminIcon
                      :name="isThreadMsgExpanded(tm.id, tIdx === activeThreadMessages.length - 1) ? 'chevron-up' : 'chevron-down'"
                      class="w-3.5 h-3.5 text-slate-400"
                    />
                  </div>
                </button>

                <!-- Expanded body & attachments -->
                <div
                  v-if="isThreadMsgExpanded(tm.id, tIdx === activeThreadMessages.length - 1)"
                  class="px-4 pb-4 pt-1 border-t border-slate-100 space-y-3"
                >
                  <div class="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-2 select-text" dir="ltr">
                    <span class="select-text">From: {{ tm.fromEmail || tm.from }}</span>
                    <span v-if="tm.to" class="select-text">→ {{ tm.to }}</span>
                    <span v-if="tm.cc" class="select-text">· CC: {{ tm.cc }}</span>
                  </div>
                  <div class="text-[14px] sm:text-[15px] text-slate-800 leading-7 whitespace-pre-wrap select-text cursor-text">
                    {{ tm.body || tm.preview }}
                  </div>
                  <div v-if="tm.attachments?.length" class="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2 select-none">
                    <div
                      v-for="att in tm.attachments"
                      :key="att.blobId"
                      class="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80"
                    >
                      <div class="min-w-0">
                        <div class="text-xs font-bold text-slate-800 truncate" dir="ltr">{{ att.name }}</div>
                        <div class="text-[10px] text-slate-400" dir="ltr">{{ formatAttachmentSize(att.size) }}</div>
                      </div>
                      <div class="flex items-center gap-1 shrink-0">
                        <a
                          v-if="isPreviewableAttachment(att.type)"
                          :href="attachmentUrl(att, true)"
                          target="_blank"
                          rel="noopener"
                          class="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-sky-700 flex items-center justify-center"
                          title="پیش‌نمایش"
                        ><AdminIcon name="eye" class="w-3.5 h-3.5" /></a>
                        <a
                          :href="attachmentUrl(att, false)"
                          :download="att.name"
                          class="w-7 h-7 rounded-lg bg-najmgreen text-white flex items-center justify-center"
                          title="دانلود"
                        ><AdminIcon name="download" class="w-3.5 h-3.5" /></a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- Single-message clean view -->
            <template v-else>
              <div class="py-1 text-[14px] sm:text-[15px] text-slate-800 leading-7 whitespace-pre-wrap select-text cursor-text">
                {{ selectedMessage.body || selectedMessage.preview }}
              </div>
              <div
                v-if="selectedMessage.attachments?.length"
                class="mt-5 pt-4 border-t border-slate-100 space-y-2 select-none"
              >
                <div class="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 text-najmgreen" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                  </svg>
                  <span>فایل‌های پیوست ({{ formatFaCount(selectedMessage.attachments.length) }})</span>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div
                    v-for="att in selectedMessage.attachments"
                    :key="att.blobId"
                    class="flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-najmgreen/40 transition"
                  >
                    <div class="flex items-center gap-2.5 min-w-0">
                      <span class="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-najmgreen shrink-0">
                        <AdminIcon name="file-text" class="w-4 h-4" />
                      </span>
                      <div class="min-w-0">
                        <div class="text-xs font-bold text-slate-800 truncate" dir="ltr">{{ att.name }}</div>
                        <div class="text-[10px] text-slate-400" dir="ltr">{{ formatAttachmentSize(att.size) }}</div>
                      </div>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                      <a
                        v-if="isPreviewableAttachment(att.type)"
                        :href="attachmentUrl(att, true)"
                        target="_blank"
                        rel="noopener"
                        class="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:border-sky-300 hover:text-sky-700 text-slate-500 flex items-center justify-center transition"
                        title="پیش‌نمایش"
                      >
                        <AdminIcon name="eye" class="w-3.5 h-3.5" />
                      </a>
                      <a
                        :href="attachmentUrl(att, false)"
                        :download="att.name"
                        class="w-7 h-7 rounded-lg bg-najmgreen hover:bg-emerald-900 text-white flex items-center justify-center transition"
                        title="دانلود"
                      >
                        <AdminIcon name="download" class="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </template>
          </div>

          <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2 shrink-0">
            <button
              v-if="selectedMessage.isDraft"
              @click="openDraftForEdit(selectedMessage)"
              class="px-5 py-2 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              ادامه ویرایش پیش‌نویس
            </button>
            <template v-else>
              <button
                @click="openCompose('', `Fwd: ${selectedMessage.subject}`, `\n\n--- پیام فورواردشده ---\nاز: ${selectedMessage.fromEmail || selectedMessage.from}\n\n${selectedMessage.body || selectedMessage.preview}`)"
                class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
              >
                فوروارد
              </button>
              <button
                v-if="selectedMessage.cc || (selectedMessage.to && selectedMessage.to.includes(','))"
                @click="openCompose(selectedMessage.fromEmail, `Re: ${selectedMessage.subject}`, '', selectedMessage.cc)"
                class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
              >
                پاسخ به همه
              </button>
              <button
                @click="openCompose(activeFolder === 'sent' ? selectedMessage.to : selectedMessage.fromEmail, `Re: ${selectedMessage.subject}`)"
                class="px-5 py-2 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                پاسخ به این ایمیل
              </button>
            </template>
          </div>
        </div>
        <div v-else class="m-auto text-center space-y-2 text-slate-400">
          <AdminIcon name="mail" class="w-10 h-10 mx-auto opacity-30" />
          <p class="text-sm">یک ایمیل را از فهرست انتخاب کنید</p>
        </div>
      </div>
      </div>
    </div>

    <!-- Per-Mailbox Configuration Modal -->
    <div
      v-if="mailboxModalOpen"
      class="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      @click.self="mailboxModalOpen = false"
    >
      <div class="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl bg-white border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 class="text-base font-bold text-slate-900">تنظیمات اختصاصی صندوق</h3>
            <p class="text-xs font-mono text-najmgreen mt-0.5" dir="ltr">{{ editingMailbox }}</p>
          </div>
          <button @click="mailboxModalOpen = false" class="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">بستن</button>
        </div>

        <div class="space-y-3">
          <div class="space-y-1">
            <label class="text-xs font-bold text-slate-700">نام نمایشی فرستنده (Display Name)</label>
            <input v-model="mailboxDraft.displayName" type="text" placeholder="مثلاً: واحد فروش مجتمع چاپ نجم" class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm focus:border-najmgreen focus:outline-none" />
          </div>
          <div class="space-y-1">
            <label class="text-xs font-bold text-slate-700">گذرواژه اختصاصی این صندوق</label>
            <input v-model="mailboxDraft.password" type="password" dir="ltr" placeholder="در صورت خالی بودن از گذرواژه اصلی استفاده می‌شود" class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-mono focus:border-najmgreen focus:outline-none" />
          </div>
          <div class="space-y-1">
            <label class="text-xs font-bold text-slate-700">امضای خودکار ایمیل (Signature)</label>
            <textarea v-model="mailboxDraft.signature" rows="3" placeholder="با احترام، مجتمع چاپ و بسته‌بندی نجم | ۰۲۱-۶۶۷۹۷۹۱۱" class="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm leading-relaxed focus:border-najmgreen focus:outline-none" />
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            @click="saveMailboxSettings"
            :disabled="savingMailbox"
            class="px-5 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer disabled:opacity-50"
          >
            {{ savingMailbox ? 'در حال ذخیره...' : 'ذخیره تنظیمات صندوق' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Quick Templates & Auto-Signature Editor Modal -->
    <div
      v-if="templatesModalOpen"
      class="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      @click.self="templatesModalOpen = false"
    >
      <div class="w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div class="flex items-center justify-between px-4 py-3 border-b border-slate-100 shrink-0">
          <div>
            <h3 class="text-sm sm:text-base font-bold text-slate-900">ویرایش قالب‌های آماده و امضای خودکار</h3>
            <p class="text-[11px] text-slate-500 mt-0.5">برای صندوق <span dir="ltr" class="font-mono text-najmgreen">{{ compose.from || activeMailbox }}</span></p>
          </div>
          <button
            type="button"
            @click="templatesModalOpen = false"
            class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
          >
            بستن
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-4 space-y-4">
          <!-- Auto Signature -->
          <div class="space-y-1.5 rounded-xl bg-slate-50/80 border border-slate-200 p-3">
            <label class="text-xs font-bold text-slate-800 block">امضای خودکار ایمیل</label>
            <textarea
              v-model="signatureDraft"
              rows="2"
              placeholder="با احترام،&#10;مجتمع چاپ و بسته‌بندی نجم | ۰۲۱-۶۶۷۹۷۹۱۱"
              class="w-full p-2.5 rounded-lg bg-white border border-slate-200 text-base sm:text-xs leading-relaxed focus:border-najmgreen focus:outline-none"
            />
          </div>

          <!-- Templates List -->
          <div class="space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-slate-800">قالب‌های پاسخ سریع</span>
              <button
                type="button"
                @click="addTemplateDraft"
                class="h-7 px-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
              >
                <AdminIcon name="plus" class="w-3 h-3" />
                <span>افزودن قالب</span>
              </button>
            </div>

            <div v-if="!templatesDraft.length" class="text-center py-4 text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
              قالبی تعریف نشده است. روی «افزودن قالب» بزنید.
            </div>

            <div
              v-for="(tpl, idx) in templatesDraft"
              :key="tpl.id || idx"
              class="rounded-xl border border-slate-200 bg-white p-3 space-y-2"
            >
              <div class="flex items-center gap-2">
                <input
                  v-model="tpl.title"
                  type="text"
                  placeholder="عنوان دکمه (مثلاً: ارسال پیش‌فاکتور)"
                  class="flex-1 h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-base sm:text-xs font-bold text-slate-900 focus:border-najmgreen focus:outline-none"
                />
                <button
                  type="button"
                  @click="removeTemplateDraft(idx)"
                  class="w-8 h-8 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 hover:border-rose-200 flex items-center justify-center shrink-0 cursor-pointer"
                  title="حذف قالب"
                >
                  <AdminIcon name="trash" class="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                v-model="tpl.subject"
                type="text"
                placeholder="موضوع پیش‌فرض ایمیل"
                class="w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-800 focus:border-najmgreen focus:outline-none"
              />
              <textarea
                v-model="tpl.body"
                rows="3"
                placeholder="متن قالب ایمیل..."
                class="w-full p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-base sm:text-xs leading-relaxed text-slate-800 focus:border-najmgreen focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between gap-2 px-4 py-3 border-t border-slate-100 bg-slate-50/70 shrink-0">
          <span class="text-[11px] text-emerald-700 font-semibold">{{ templatesFeedback }}</span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="templatesModalOpen = false"
              class="h-9 px-3.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              :disabled="savingTemplates"
              @click="saveTemplatesAndSignature"
              class="h-9 px-4 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {{ savingTemplates ? 'در حال ذخیره...' : 'ذخیره تغییرات' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Spacious Rich-Text Compose Modal -->
    <!-- Rich Compose Modal -->
    <div
      v-if="composeOpen"
      class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center transition-all"
      :class="composeFullscreen ? 'p-0' : 'p-2 sm:p-4'"
      @click.self="composeOpen = false"
    >
      <div
        class="bg-white border border-slate-200 shadow-2xl flex flex-col transition-all"
        :class="composeFullscreen
          ? 'w-screen h-[100dvh] max-w-none max-h-none rounded-none p-4 sm:p-6 space-y-3'
          : 'w-full max-w-5xl rounded-3xl p-4 sm:p-6 space-y-4 max-h-[94dvh]'"
      >
        <div class="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
          <div class="flex items-center gap-3">
            <h3 class="text-base sm:text-lg font-bold text-slate-900">نوشتن و ارسال ایمیل</h3>
            <span class="hidden sm:inline text-xs text-slate-400">Esc برای بستن</span>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="composeFullscreen = !composeFullscreen"
              class="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
              :title="composeFullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'"
              aria-label="تغییر اندازه پنجره"
            >
              <svg v-if="!composeFullscreen" viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
              </svg>
              <svg v-else viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" />
              </svg>
            </button>
            <button @click="composeOpen = false" class="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
              بستن
            </button>
          </div>
        </div>

        <div class="space-y-3 overflow-y-auto flex-1 min-h-0 flex flex-col pr-0.5">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="text-xs font-bold text-slate-700">فرستنده</label>
              <DashSelect v-model="compose.from" dir="ltr" :options="mailboxes" />
            </div>
            <div class="space-y-1 relative">
              <div class="flex items-center justify-between">
                <label class="text-xs font-bold text-slate-700">گیرنده</label>
                <button type="button" @click="showCcBcc = !showCcBcc" class="text-xs font-bold text-najmgreen hover:underline cursor-pointer">
                  {{ showCcBcc ? 'بستن CC / BCC' : '+ افزودن CC / BCC' }}
                </button>
              </div>
              <input
                v-model="compose.to"
                type="text"
                dir="ltr"
                autocomplete="off"
                placeholder="name@chapenajm.com"
                @focus="activeSuggestField = 'to'"
                @blur="closeSuggestDelayed"
                class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-mono focus:border-najmgreen focus:outline-none"
              />
              <div
                v-if="activeSuggestField === 'to' && contactSuggestions('to').length"
                class="absolute z-30 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto py-1"
                dir="ltr"
              >
                <button
                  v-for="c in contactSuggestions('to')"
                  :key="c.email"
                  type="button"
                  @mousedown.prevent="pickSuggestedEmail('to', c.email)"
                  class="w-full px-3 py-2 text-left hover:bg-emerald-50 flex items-center justify-between gap-2 text-xs cursor-pointer"
                >
                  <span class="font-mono font-bold text-slate-900 truncate">{{ c.email }}</span>
                  <span v-if="c.name" class="text-slate-500 truncate text-[11px]" dir="rtl">{{ c.name }}</span>
                </button>
              </div>
            </div>
          </div>

          <div v-if="showCcBcc" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1 relative">
              <label class="text-xs font-bold text-slate-700">رونوشت (CC)</label>
              <input
                v-model="compose.cc"
                type="text"
                dir="ltr"
                autocomplete="off"
                placeholder="a@domain.com, b@domain.com"
                @focus="activeSuggestField = 'cc'"
                @blur="closeSuggestDelayed"
                class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-mono focus:border-najmgreen focus:outline-none"
              />
              <div
                v-if="activeSuggestField === 'cc' && contactSuggestions('cc').length"
                class="absolute z-30 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-44 overflow-y-auto py-1"
                dir="ltr"
              >
                <button
                  v-for="c in contactSuggestions('cc')"
                  :key="c.email"
                  type="button"
                  @mousedown.prevent="pickSuggestedEmail('cc', c.email)"
                  class="w-full px-3 py-2 text-left hover:bg-emerald-50 flex items-center justify-between gap-2 text-xs cursor-pointer"
                >
                  <span class="font-mono font-bold text-slate-900 truncate">{{ c.email }}</span>
                  <span v-if="c.name" class="text-slate-500 truncate text-[11px]" dir="rtl">{{ c.name }}</span>
                </button>
              </div>
            </div>
            <div class="space-y-1 relative">
              <label class="text-xs font-bold text-slate-700">رونوشت مخفی (BCC)</label>
              <input
                v-model="compose.bcc"
                type="text"
                dir="ltr"
                autocomplete="off"
                placeholder="c@domain.com"
                @focus="activeSuggestField = 'bcc'"
                @blur="closeSuggestDelayed"
                class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-mono focus:border-najmgreen focus:outline-none"
              />
              <div
                v-if="activeSuggestField === 'bcc' && contactSuggestions('bcc').length"
                class="absolute z-30 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-44 overflow-y-auto py-1"
                dir="ltr"
              >
                <button
                  v-for="c in contactSuggestions('bcc')"
                  :key="c.email"
                  type="button"
                  @mousedown.prevent="pickSuggestedEmail('bcc', c.email)"
                  class="w-full px-3 py-2 text-left hover:bg-emerald-50 flex items-center justify-between gap-2 text-xs cursor-pointer"
                >
                  <span class="font-mono font-bold text-slate-900 truncate">{{ c.email }}</span>
                  <span v-if="c.name" class="text-slate-500 truncate text-[11px]" dir="rtl">{{ c.name }}</span>
                </button>
              </div>
            </div>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-bold text-slate-700">موضوع ایمیل</label>
            <input v-model="compose.subject" type="text" placeholder="موضوع پیام را بنویسید..." class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm focus:border-najmgreen focus:outline-none" />
          </div>

          <!-- Writing Toolbar & Presets -->
          <div class="rounded-2xl border border-slate-200 overflow-hidden bg-white flex-1 min-h-[280px] flex flex-col">
            <div class="px-3 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div class="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  @mousedown.prevent="execFmt('bold')"
                  class="px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer transition-colors"
                  :class="fmtState.bold ? 'bg-najmgreen/10 border-najmgreen/40 text-najmgreen' : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700'"
                  title="ضخیم (Bold)"
                >B</button>
                <button
                  type="button"
                  @mousedown.prevent="execFmt('italic')"
                  class="px-2.5 py-1 rounded-lg border text-xs italic font-bold cursor-pointer transition-colors"
                  :class="fmtState.italic ? 'bg-najmgreen/10 border-najmgreen/40 text-najmgreen' : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700'"
                  title="کج (Italic)"
                >I</button>
                <button
                  type="button"
                  @mousedown.prevent="execFmt('underline')"
                  class="px-2.5 py-1 rounded-lg border text-xs underline font-bold cursor-pointer transition-colors"
                  :class="fmtState.underline ? 'bg-najmgreen/10 border-najmgreen/40 text-najmgreen' : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700'"
                  title="زیرخط (Underline)"
                >U</button>
                <button
                  type="button"
                  @mousedown.prevent="execFmt('strikeThrough')"
                  class="px-2.5 py-1 rounded-lg border text-xs line-through font-bold cursor-pointer transition-colors"
                  :class="fmtState.strikeThrough ? 'bg-najmgreen/10 border-najmgreen/40 text-najmgreen' : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700'"
                  title="خط‌خورده"
                >S</button>

                <span class="w-px h-4 bg-slate-200 mx-0.5" />

                <select
                  @mousedown="saveSelection"
                  @change="onFontSizeSelect($event)"
                  class="h-7 px-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer focus:outline-none focus:border-najmgreen"
                  title="اندازه قلم"
                >
                  <option value="3">اندازه: عادی</option>
                  <option value="2">کوچک</option>
                  <option value="4">متوسط</option>
                  <option value="5">بزرگ</option>
                </select>

                <div class="flex items-center gap-1 px-1" title="رنگ متن">
                  <button
                    v-for="c in editorColors"
                    :key="c.hex"
                    type="button"
                    @mousedown.prevent="execFmt('foreColor', c.hex)"
                    class="w-4 h-4 rounded-full border border-slate-300 cursor-pointer hover:scale-110 transition-transform"
                    :style="{ backgroundColor: c.hex }"
                    :title="c.label"
                  />
                </div>

                <span class="w-px h-4 bg-slate-200 mx-0.5" />

                <button
                  type="button"
                  @mousedown.prevent="execFmt('justifyRight')"
                  class="px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors"
                  :class="fmtState.justifyRight ? 'bg-najmgreen/10 border-najmgreen/40 text-najmgreen' : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700'"
                  title="راست‌چین"
                >راست</button>
                <button
                  type="button"
                  @mousedown.prevent="execFmt('justifyCenter')"
                  class="px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors"
                  :class="fmtState.justifyCenter ? 'bg-najmgreen/10 border-najmgreen/40 text-najmgreen' : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700'"
                  title="وسط‌چین"
                >وسط</button>
                <button
                  type="button"
                  @mousedown.prevent="execFmt('justifyLeft')"
                  class="px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors"
                  :class="fmtState.justifyLeft ? 'bg-najmgreen/10 border-najmgreen/40 text-najmgreen' : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700'"
                  title="چپ‌چین"
                >چپ</button>

                <span class="w-px h-4 bg-slate-200 mx-0.5" />

                <button
                  type="button"
                  @mousedown.prevent="execFmt('insertUnorderedList')"
                  class="px-2 py-1 rounded-lg border text-xs font-bold cursor-pointer transition-colors"
                  :class="fmtState.insertUnorderedList ? 'bg-najmgreen/10 border-najmgreen/40 text-najmgreen' : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700'"
                  title="فهرست نقطه‌ای"
                >• فهرست</button>
                <button
                  type="button"
                  @mousedown.prevent="execFmt('insertOrderedList')"
                  class="px-2 py-1 rounded-lg border text-xs font-bold cursor-pointer transition-colors"
                  :class="fmtState.insertOrderedList ? 'bg-najmgreen/10 border-najmgreen/40 text-najmgreen' : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700'"
                  title="فهرست شماره‌دار"
                >۱. لیست</button>
                <button
                  type="button"
                  @mousedown.prevent="insertLinkFmt"
                  class="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                  title="افزودن لینک"
                >🔗 لینک</button>
                <button
                  type="button"
                  @mousedown.prevent="execFmt('removeFormat')"
                  class="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-500 text-[11px] font-bold cursor-pointer"
                  title="پاک کردن قالب‌بندی"
                >پاک‌سازی</button>
                <button
                  type="button"
                  @mousedown.prevent="composeDir = composeDir === 'rtl' ? 'ltr' : 'rtl'"
                  class="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-bold cursor-pointer"
                  title="تغییر جهت نوشتار"
                >
                  {{ composeDir.toUpperCase() }}
                </button>
              </div>

              <div class="flex flex-wrap items-center gap-1.5">
                <button
                  v-for="tpl in mailTemplates"
                  :key="tpl.id || tpl.title"
                  type="button"
                  @click="applyMailTemplate(tpl)"
                  class="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold cursor-pointer"
                >
                  + {{ tpl.title }}
                </button>
                <button
                  type="button"
                  @click="includeSignature = !includeSignature; syncEditorBody()"
                  class="px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer transition-colors"
                  :class="includeSignature
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'"
                >
                  {{ includeSignature ? '✓ امضای خودکار' : '+ افزودن امضا' }}
                </button>
                <button
                  type="button"
                  @click="openTemplatesModal"
                  title="ویرایش قالب‌های آماده و امضای خودکار"
                  aria-label="ویرایش قالب‌های آماده و امضای خودکار"
                  class="w-7 h-7 rounded-lg bg-white hover:bg-slate-100 text-slate-600 hover:text-najmgreen border border-slate-200 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <AdminIcon name="edit" class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div
              ref="composeEditorRef"
              contenteditable="true"
              :dir="composeDir"
              class="flex-1 min-h-[180px] overflow-y-auto p-4 text-sm sm:text-base text-slate-800 leading-relaxed focus:outline-none mail-rich-editor"
              @input="onEditorInput"
              @keyup="updateFmtState"
              @mouseup="updateFmtState"
              @focus="updateFmtState"
            ></div>

            <!-- Automatic Muted Signature Preview -->
            <div
              v-if="includeSignature && activeSignatureText"
              class="px-4 py-2.5 border-t border-dashed border-slate-200 bg-slate-50/60 flex items-start justify-between gap-3 shrink-0"
              :dir="composeDir"
            >
              <div class="text-xs text-slate-400 leading-relaxed whitespace-pre-line select-none">{{ activeSignatureText }}</div>
              <div class="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  @click="openTemplatesModal"
                  class="text-[11px] text-slate-500 hover:text-najmgreen font-bold cursor-pointer"
                  title="ویرایش امضای خودکار"
                >
                  ویرایش
                </button>
                <button
                  type="button"
                  @click="includeSignature = false; syncEditorBody()"
                  class="text-[11px] text-slate-400 hover:text-rose-600 font-bold cursor-pointer"
                  title="حذف امضا از این ایمیل"
                >
                  حذف
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 shrink-0">
          <span class="text-xs font-bold" :class="sendFeedback.includes('خطا') || sendFeedback.includes('ناموفق') ? 'text-rose-700' : 'text-emerald-700'">{{ sendFeedback }}</span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="saveDraft"
              :disabled="savingDraft"
              class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer"
            >
              {{ savingDraft ? 'ذخیره...' : 'ذخیره پیش‌نویس' }}
            </button>
            <button
              @click="sendMail"
              :disabled="sending"
              class="px-6 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer"
            >
              {{ sending ? 'در حال ارسال...' : 'ارسال ایمیل' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import DashSelect from '~/components/dash/DashSelect.vue'
import { useDashboardState, useDashboardHydrated } from '~/composables/useDashboardCache'

definePageMeta({ layout: 'dash' })

const mailHydrated = useDashboardHydrated('dash-mail')
const showSettings = useDashboardState<boolean>('dash-mail-show-settings', () => false)
const savingConfig = ref(false)
const statusLoading = ref(false)
const statusMsg = ref('')
const loadingInbox = ref(false)
const inboxError = useDashboardState<string>('dash-mail-inbox-error', () => '')
const messages = useDashboardState<any[]>('dash-mail-messages', () => [])
const selectedMessage = useDashboardState<any>('dash-mail-selected-msg', () => null)
const mailStatus = useDashboardState<any>('dash-mail-status', () => null)
const mailSearch = useDashboardState<string>('dash-mail-search', () => '')
const unreadOnly = useDashboardState<boolean>('dash-mail-unread', () => false)

const config = reactive<any>({
  jmapUrl: 'https://mail.chapenajm.com/jmap',
  webmailUrl: 'https://webmail.chapenajm.com',
  primaryEmail: 'info@chapenajm.com',
  password: '',
  hasPassword: false,
  mailboxes: ['info@chapenajm.com', 'sales@chapenajm.com', 'noreply@chapenajm.com', 'postmaster@chapenajm.com'],
  mailboxConfigs: {}
})

const activeMailbox = useDashboardState<string>('dash-mail-active-mb', () => 'info@chapenajm.com')
const mailboxes = computed(() => config.mailboxes)
const copiedMessage = ref(false)
const readerFullscreen = ref(false)
let copyResetTimer: ReturnType<typeof setTimeout> | null = null

function attachmentUrl(att: { blobId: string; name?: string; type?: string }, preview = false): string {
  const params = new URLSearchParams({
    mailbox: activeMailbox.value || '',
    blobId: att.blobId,
    name: att.name || 'attachment',
    type: att.type || 'application/octet-stream'
  })
  if (preview) params.set('preview', '1')
  return `/api/admin/mail/attachment?${params.toString()}`
}

function isPreviewableAttachment(mime?: string): boolean {
  return /^(application\/pdf|image\/(png|jpe?g|webp|gif)|text\/plain)/i.test(String(mime || ''))
}

function formatAttachmentSize(bytes?: number): string {
  const b = Number(bytes || 0)
  if (b <= 0) return ''
  if (b < 1024) return `${b} B`
  if (b < 1024 * 1024) return `${Math.round(b / 1024)} KB`
  return `${(b / (1024 * 1024)).toFixed(1)} MB`
}

async function copySelectedMessage() {
  if (!selectedMessage.value || typeof window === 'undefined') return
  const m = selectedMessage.value
  const fullText = [
    m.subject ? `موضوع: ${m.subject}` : '',
    m.fromEmail || m.from ? `از: ${m.fromEmail || m.from}` : '',
    m.to ? `به: ${m.to}` : '',
    '',
    m.body || m.preview || ''
  ].filter((line, idx) => idx === 3 || Boolean(line)).join('\n')

  try {
    await navigator.clipboard.writeText(fullText)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = fullText
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
  copiedMessage.value = true
  if (copyResetTimer) clearTimeout(copyResetTimer)
  copyResetTimer = setTimeout(() => {
    copiedMessage.value = false
  }, 2000)
}

const filteredMessages = computed(() => {
  const q = mailSearch.value.trim().toLowerCase()
  return messages.value.filter((m) => {
    if (unreadOnly.value && !m.unread) return false
    if (starredOnly.value && !m.flagged) return false
    if (activeLabelFilter.value && !m.labels?.includes(activeLabelFilter.value)) return false
    if (!q) return true
    const labelNames = (m.labels || []).map((id: string) => getLabelMeta(id)?.label || id).join(' ')
    return (
      String(m.subject || '').toLowerCase().includes(q) ||
      String(m.from || '').toLowerCase().includes(q) ||
      String(m.fromEmail || '').toLowerCase().includes(q) ||
      String(m.to || '').toLowerCase().includes(q) ||
      String(m.preview || '').toLowerCase().includes(q) ||
      String(m.body || '').toLowerCase().includes(q) ||
      labelNames.toLowerCase().includes(q)
    )
  })
})

// Per-mailbox settings modal
const mailboxModalOpen = ref(false)
const editingMailbox = ref('info@chapenajm.com')
const savingMailbox = ref(false)
const mailboxDraft = reactive({
  displayName: '',
  password: '',
  signature: ''
})

function openMailboxModal(mb: string) {
  editingMailbox.value = mb
  const ov = config.mailboxConfigs?.[mb] || {}
  mailboxDraft.displayName = ov.displayName || ''
  mailboxDraft.password = ''
  mailboxDraft.signature = ov.signature || 'با احترام،\nمجتمع چاپ و بسته‌بندی نجم | ۰۲۱-۶۶۷۹۷۹۱۱'
  mailboxModalOpen.value = true
}

async function saveMailboxSettings() {
  savingMailbox.value = true
  try {
    const res: any = await $fetch('/api/admin/mail/config', {
      method: 'POST',
      body: {
        mailboxConfigs: {
          [editingMailbox.value]: {
            displayName: mailboxDraft.displayName,
            signature: mailboxDraft.signature,
            ...(mailboxDraft.password ? { password: mailboxDraft.password } : {})
          }
        }
      }
    })
    if (res?.ok) {
      await loadConfig()
      mailboxModalOpen.value = false
      if (activeMailbox.value === editingMailbox.value) {
        await loadInbox()
      }
    }
  } finally {
    savingMailbox.value = false
  }
}

// Folders, Star, Color Categories & Smart Auto-Refresh
type FolderRole = 'inbox' | 'sent' | 'drafts' | 'archive' | 'junk' | 'trash'
const activeFolder = ref<FolderRole>('inbox')
const folders = ref<Array<{ role: FolderRole; id: string; total: number; unread: number }>>([])
const folderTabs: Array<{ role: FolderRole; label: string; icon: string }> = [
  { role: 'inbox', label: 'صندوق ورودی', icon: 'inbox' },
  { role: 'sent', label: 'ارسال‌شده', icon: 'upload' },
  { role: 'drafts', label: 'پیش‌نویس‌ها', icon: 'edit' },
  { role: 'archive', label: 'آرشیو', icon: 'folder' },
  { role: 'junk', label: 'اسپم', icon: 'shield' },
  { role: 'trash', label: 'زباله‌دان', icon: 'trash' }
]

const mailLabelCatalog = [
  { id: 'order', label: 'سفارش', dotClass: 'bg-emerald-500', activeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300' },
  { id: 'finance', label: 'مالی', dotClass: 'bg-sky-500', activeClass: 'bg-sky-50 text-sky-800 border-sky-300' },
  { id: 'design', label: 'طراحی و ماکت', dotClass: 'bg-violet-500', activeClass: 'bg-violet-50 text-violet-800 border-violet-300' },
  { id: 'urgent', label: 'فوری', dotClass: 'bg-rose-500', activeClass: 'bg-rose-50 text-rose-800 border-rose-300' },
  { id: 'partner', label: 'همکاری', dotClass: 'bg-amber-500', activeClass: 'bg-amber-50 text-amber-800 border-amber-300' }
]
const getLabelMeta = (id: string) => mailLabelCatalog.find((l) => l.id === id)
const activeLabelFilter = ref('')
const starredOnly = ref(false)
const mailSearchInputRef = ref<HTMLInputElement | null>(null)
const messageSwitching = ref(false)
const silentRefreshing = ref(false)
let switchTimer: ReturnType<typeof setTimeout> | null = null
let autoRefreshTimer: ReturnType<typeof setInterval> | null = null
const activeFolderLabel = computed(() => folderTabs.find((f) => f.role === activeFolder.value)?.label || 'صندوق ورودی')
const formatFaCount = (n: number) => new Intl.NumberFormat('fa-IR').format(Math.max(0, Number(n) || 0))
const getFolderCount = (role: FolderRole) => folders.value.find((f) => f.role === role)?.total || 0
const getFolderUnread = (role: FolderRole) => folders.value.find((f) => f.role === role)?.unread || 0
const activeUnreadCount = computed(() => {
  if (messages.value.length > 0) return messages.value.filter((m) => Boolean(m.unread)).length
  return getFolderUnread(activeFolder.value)
})
const filteredUnreadCount = computed(() => filteredMessages.value.filter((m) => Boolean(m.unread)).length)

const knownContacts = ref<Array<{ email: string; name: string }>>([])
const activeSuggestField = ref<'to' | 'cc' | 'bcc' | null>(null)
const CONTACTS_STORAGE_KEY = 'najm_mail_recent_contacts_v1'

function mergeContacts(list: Array<{ email: string; name?: string }>) {
  const map = new Map<string, string>()
  for (const c of knownContacts.value) map.set(c.email.toLowerCase(), c.name || '')
  for (const c of list) {
    const em = String(c?.email || '').trim().toLowerCase()
    if (!em || !em.includes('@') || em.includes('mailer-daemon')) continue
    if (!map.has(em) || (!map.get(em) && c.name)) map.set(em, String(c.name || '').trim())
  }
  knownContacts.value = Array.from(map.entries()).map(([email, name]) => ({ email, name }))
  try {
    localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(knownContacts.value.slice(0, 120)))
  } catch {}
}

function loadLocalContacts() {
  try {
    const raw = JSON.parse(localStorage.getItem(CONTACTS_STORAGE_KEY) || '[]')
    if (Array.isArray(raw)) mergeContacts(raw)
  } catch {}
}

async function loadDirectoryContacts() {
  try {
    const res: any = await $fetch('/api/admin/mail/contacts')
    if (res?.ok && Array.isArray(res.contacts)) mergeContacts(res.contacts)
  } catch {}
}

function contactSuggestions(field: 'to' | 'cc' | 'bcc') {
  const raw = String(compose[field] || '')
  const parts = raw.split(',')
  const current = (parts[parts.length - 1] || '').trim().toLowerCase()
  const already = new Set(parts.slice(0, -1).map((p) => p.trim().toLowerCase()).filter(Boolean))
  return knownContacts.value
    .filter((c) => !already.has(c.email.toLowerCase()))
    .filter((c) => !current || c.email.toLowerCase().includes(current) || (c.name || '').toLowerCase().includes(current))
    .slice(0, 8)
}

function pickSuggestedEmail(field: 'to' | 'cc' | 'bcc', email: string) {
  const parts = String(compose[field] || '').split(',')
  parts[parts.length - 1] = ` ${email}`
  compose[field] = parts.map((p) => p.trim()).filter(Boolean).join(', ')
  activeSuggestField.value = null
}

function closeSuggestDelayed() {
  setTimeout(() => { activeSuggestField.value = null }, 150)
}

// Spacious Rich Compose
const composeOpen = ref(false)
const composeFullscreen = ref(false)
const includeSignature = ref(true)
const showCcBcc = ref(false)
const sending = ref(false)
const savingDraft = ref(false)
const sendFeedback = ref('')
const composeDir = ref<'rtl' | 'ltr'>('rtl')
const composeEditorRef = ref<HTMLElement | null>(null)
const editorColors = [
  { hex: '#1e293b', label: 'مشکی' },
  { hex: '#014439', label: 'سبز نجم' },
  { hex: '#2563eb', label: 'آبی' },
  { hex: '#dc2626', label: 'قرمز' },
  { hex: '#64748b', label: 'خاکستری' }
]
const fmtState = reactive({
  bold: false,
  italic: false,
  underline: false,
  strikeThrough: false,
  insertUnorderedList: false,
  insertOrderedList: false,
  justifyRight: false,
  justifyCenter: false,
  justifyLeft: false
})
let savedSelectionRange: Range | null = null
const compose = reactive({
  draftId: '',
  from: 'info@chapenajm.com',
  to: '',
  cc: '',
  bcc: '',
  subject: '',
  body: '',
  htmlBody: ''
})

const activeSignatureText = computed(() => {
  return (
    config.mailboxConfigs?.[compose.from]?.signature?.trim() ||
    'با احترام،\nمجتمع چاپ و بسته‌بندی نجم | ۰۲۱-۶۶۷۹۷۹۱۱'
  )
})

const DEFAULT_MAIL_TEMPLATES = [
  {
    id: 'proforma',
    title: 'ارسال پیش‌فاکتور',
    subject: 'ارسال پیش‌فاکتور چاپ و بسته‌بندی — چاپ نجم',
    body: 'سلام و وقت بخیر،\nپیش‌فاکتور سفارش بسته‌بندی درخواستی شما بر اساس تیراژ و متریال مشخص‌شده آماده گردیده است.\nلطفاً پس از بررسی، جهت تایید نهایی با واحد فروش در ارتباط باشید.'
  },
  {
    id: 'inquiry',
    title: 'پاسخ استعلام',
    subject: 'پاسخ استعلام قیمت و زمان تحویل — چاپ نجم',
    body: 'سلام و احترام،\nدرخواست شما در مجتمع چاپ و بسته‌بندی نجم بررسی شد. همکاران ما جهت هماهنگی جزئیات فنی و ارسال نمونه با شما تماس خواهند گرفت.'
  }
]

const mailTemplates = ref<Array<{ id: string; title: string; subject: string; body: string }>>(
  DEFAULT_MAIL_TEMPLATES.map((t) => ({ ...t }))
)

const templatesModalOpen = ref(false)
const savingTemplates = ref(false)
const templatesFeedback = ref('')
const signatureDraft = ref('')
const templatesDraft = ref<Array<{ id: string; title: string; subject: string; body: string }>>([])

function openTemplatesModal() {
  templatesFeedback.value = ''
  const targetMb = compose.from || activeMailbox.value
  signatureDraft.value =
    config.mailboxConfigs?.[targetMb]?.signature ||
    'با احترام،\nمجتمع چاپ و بسته‌بندی نجم | ۰۲۱-۶۶۷۹۷۹۱۱'
  templatesDraft.value = mailTemplates.value.map((t) => ({ ...t }))
  templatesModalOpen.value = true
}

function addTemplateDraft() {
  templatesDraft.value.push({
    id: `tpl-${Date.now()}`,
    title: '',
    subject: '',
    body: ''
  })
}

function removeTemplateDraft(idx: number) {
  templatesDraft.value.splice(idx, 1)
}

async function saveTemplatesAndSignature() {
  savingTemplates.value = true
  templatesFeedback.value = ''
  const targetMb = compose.from || activeMailbox.value
  const cleanedTemplates = templatesDraft.value
    .map((t, i) => ({
      id: t.id || `tpl-${Date.now()}-${i}`,
      title: (t.title || '').trim(),
      subject: (t.subject || '').trim(),
      body: t.body || ''
    }))
    .filter((t) => t.title.length > 0)
  try {
    const res: any = await $fetch('/api/admin/mail/config', {
      method: 'POST',
      body: {
        templates: cleanedTemplates,
        mailboxConfigs: {
          [targetMb]: {
            displayName: config.mailboxConfigs?.[targetMb]?.displayName || '',
            signature: signatureDraft.value
          }
        }
      }
    })
    if (res?.ok) {
      mailTemplates.value = cleanedTemplates.map((t) => ({ ...t }))
      await loadConfig()
      syncEditorBody()
      templatesFeedback.value = 'ذخیره شد.'
      setTimeout(() => {
        templatesModalOpen.value = false
        templatesFeedback.value = ''
      }, 450)
    }
  } catch {
    templatesFeedback.value = 'خطا در ذخیره تغییرات.'
  } finally {
    savingTemplates.value = false
  }
}

function formatMailDate(iso?: string) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString('fa-IR', { dateStyle: 'short', timeStyle: 'short' })
  } catch {
    return iso
  }
}

async function refreshStatus() {
  statusLoading.value = true
  try {
    const res: any = await $fetch('/api/admin/mail/status')
    if (res?.ok) mailStatus.value = res
  } catch {}
  statusLoading.value = false
}

async function loadConfig() {
  try {
    const res: any = await $fetch('/api/admin/mail/config')
    if (res?.ok && res.config) {
      Object.assign(config, res.config)
      if (Array.isArray(res.config.templates)) {
        mailTemplates.value = res.config.templates.map((t: any, i: number) => ({
          id: t.id || `tpl-${i}`,
          title: t.title || '',
          subject: t.subject || '',
          body: t.body || ''
        }))
      }
      if (!config.mailboxes.includes(activeMailbox.value)) {
        activeMailbox.value = res.config.primaryEmail || 'info@chapenajm.com'
      }
      void prefetchOtherMailboxesUnread()
    }
  } catch {}
}

async function saveConfig() {
  savingConfig.value = true
  statusMsg.value = ''
  try {
    const res: any = await $fetch('/api/admin/mail/config', {
      method: 'POST',
      body: {
        jmapUrl: config.jmapUrl,
        webmailUrl: config.webmailUrl,
        primaryEmail: config.primaryEmail,
        password: config.password || undefined
      }
    })
    if (res?.ok) {
      config.hasPassword = res.config?.hasPassword
      config.password = ''
      await refreshStatus()
      await loadInbox()
      if (mailStatus.value?.complete) {
        showSettings.value = false
      } else {
        statusMsg.value = 'ذخیره شد؛ مراحل باقی‌مانده را بررسی کنید.'
      }
    }
  } catch {
    statusMsg.value = 'خطا در ذخیره تنظیمات.'
  } finally {
    savingConfig.value = false
  }
}

const mailboxUnreadCounts = ref<Record<string, number>>({})

function sumMailboxUnread(list: any[]): number {
  if (!Array.isArray(list)) return 0
  return list.reduce((sum, f) => {
    if (!f || f.role === 'drafts' || f.role === 'trash' || f.role === 'junk') return sum
    return sum + Math.max(0, Number(f.unread || 0))
  }, 0)
}

function getMailboxUnread(mb: string): number {
  if (mb === activeMailbox.value && folders.value.length > 0) {
    return sumMailboxUnread(folders.value)
  }
  return mailboxUnreadCounts.value[mb] || 0
}

async function prefetchOtherMailboxesUnread() {
  const others = mailboxes.value.filter((mb) => mb && mb !== activeMailbox.value)
  if (others.length === 0) return
  await Promise.allSettled(
    others.map(async (mb) => {
      try {
        const res: any = await $fetch('/api/admin/mail/inbox', {
          query: { mailbox: mb, folder: 'inbox' }
        })
        if (res?.ok && Array.isArray(res.folders)) {
          writeMailCache(mb, 'inbox', res.messages || [], res.folders)
          const reconciled = reconcileFoldersWithSeen(res.folders, mb)
          mailboxUnreadCounts.value = {
            ...mailboxUnreadCounts.value,
            [mb]: sumMailboxUnread(reconciled)
          }
        }
      } catch {}
    })
  )
}

function syncSidebarUnread() {
  if (typeof window === 'undefined') return
  const inbox = folders.value.find((f) => f.role === 'inbox')
  if (inbox && typeof inbox.unread === 'number') {
    window.dispatchEvent(new CustomEvent('dash-mail-unread', { detail: { unread: Math.max(0, inbox.unread) } }))
  }
}

watch(
  folders,
  (list) => {
    syncSidebarUnread()
    if (activeMailbox.value && Array.isArray(list) && list.length > 0) {
      mailboxUnreadCounts.value = {
        ...mailboxUnreadCounts.value,
        [activeMailbox.value]: sumMailboxUnread(list)
      }
    }
  },
  { deep: true }
)

// In-memory + sessionStorage cache for instant 0ms folder counts & mailbox switching
const mailFolderCache = new Map<string, { messages: any[]; folders?: any[] }>()

function mailCacheKey(mb = activeMailbox.value, folder = activeFolder.value): string {
  return `${mb}|${folder}`
}

function hydrateMailCache(mb = activeMailbox.value, folder = activeFolder.value): boolean {
  const key = mailCacheKey(mb, folder)
  let entry = mailFolderCache.get(key)
  if (!entry && typeof sessionStorage !== 'undefined') {
    try {
      const raw = sessionStorage.getItem(`najm_mc_${key}`)
      if (raw) {
        entry = JSON.parse(raw)
        if (entry) mailFolderCache.set(key, entry)
      }
    } catch {}
  }
  if (entry) {
    if (Array.isArray(entry.messages)) {
      messages.value = applyPerUserSeen(entry.messages, mb)
      const keepId = selectedMessage.value?.id
      selectedMessage.value = keepId ? (messages.value.find((m) => m.id === keepId) || null) : null
    }
    if (Array.isArray(entry.folders) && entry.folders.length > 0) {
      folders.value = reconcileFoldersWithSeen(entry.folders, mb)
    }
    return true
  }
  return false
}

function writeMailCache(mb: string, folder: string, incoming: any[], nextFolders: any[]) {
  const key = mailCacheKey(mb, folder)
  const entry = { messages: incoming, folders: nextFolders }
  mailFolderCache.set(key, entry)
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem(`najm_mc_${key}`, JSON.stringify(entry))
    } catch {}
  }
}

async function loadInbox(silent = false) {
  if (silent && (loadingInbox.value || silentRefreshing.value || composeOpen.value)) return
  const targetMb = activeMailbox.value
  const targetFolder = activeFolder.value
  const hasHydrated = !silent && hydrateMailCache(targetMb, targetFolder)
  if (silent || hasHydrated) silentRefreshing.value = true
  else {
    loadingInbox.value = true
    inboxError.value = ''
  }
  try {
    const prevIds = new Set(messages.value.map((m) => m.id))
    const prevSelectedId = selectedMessage.value?.id
    const res: any = await $fetch('/api/admin/mail/inbox', {
      query: { mailbox: targetMb, folder: targetFolder }
    })
    if (res?.ok) {
      const incoming = res.messages || []
      const nextFolders = Array.isArray(res.folders) ? res.folders : folders.value
      writeMailCache(targetMb, targetFolder, incoming, nextFolders)
      if (targetMb !== activeMailbox.value || targetFolder !== activeFolder.value) return
      if (silent && prevIds.size > 0 && targetFolder === 'inbox') {
        const newCount = incoming.filter((m: any) => !prevIds.has(m.id)).length
        if (newCount > 0 && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('toast', {
            detail: { type: 'success', text: `${new Intl.NumberFormat('fa-IR').format(newCount)} ایمیل جدید دریافت شد.` }
          }))
        }
      }
      messages.value = applyPerUserSeen(incoming, targetMb)
      if (Array.isArray(res.folders)) folders.value = reconcileFoldersWithSeen(res.folders, targetMb)
      if (Array.isArray(res.contacts)) mergeContacts(res.contacts)
      // Never auto-open an email on load/refresh; only preserve an email the user already opened
      if (prevSelectedId) {
        selectedMessage.value = messages.value.find((m) => m.id === prevSelectedId) || null
      } else {
        selectedMessage.value = null
      }
    } else if (!silent && !hasHydrated) {
      messages.value = []
      selectedMessage.value = null
      inboxError.value = res?.error || 'دریافت ایمیل ناموفق بود.'
    }
  } catch {
    if (!silent && !hasHydrated) inboxError.value = 'خطا در ارتباط با سرور ایمیل.'
  } finally {
    silentRefreshing.value = false
    loadingInbox.value = false
  }
}

// ─── Per-user Seen/Unseen Isolation (prevents shared-mailbox interference across admins) ───
function currentAdminKey(): string {
  if (typeof document === 'undefined') return 'default'
  try {
    const match = document.cookie.match(/(?:^|;\s*)pb_dash_profile=([^;]+)/)
    if (match?.[1]) {
      const p = JSON.parse(decodeURIComponent(match[1]))
      return String(p?.email || p?.id || p?.username || 'default').toLowerCase()
    }
  } catch {}
  return 'default'
}

function seenStorageKey(mb: string): string {
  return `najm_mail_seen_v1:${currentAdminKey()}:${(mb || '').toLowerCase()}`
}

function loadSeenOverrides(mb: string): { read: Set<string>; unread: Set<string> } {
  if (typeof localStorage === 'undefined') return { read: new Set(), unread: new Set() }
  try {
    const raw = localStorage.getItem(seenStorageKey(mb))
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        read: new Set(Array.isArray(parsed?.read) ? parsed.read : []),
        unread: new Set(Array.isArray(parsed?.unread) ? parsed.unread : [])
      }
    }
  } catch {}
  return { read: new Set(), unread: new Set() }
}

function setLocalSeenState(mb: string, id: string, seen: boolean) {
  if (typeof localStorage === 'undefined' || !id) return
  const ov = loadSeenOverrides(mb)
  if (seen) {
    ov.read.add(id)
    ov.unread.delete(id)
  } else {
    ov.unread.add(id)
    ov.read.delete(id)
  }
  try {
    localStorage.setItem(seenStorageKey(mb), JSON.stringify({
      read: Array.from(ov.read).slice(-500),
      unread: Array.from(ov.unread).slice(-500)
    }))
  } catch {}
}

function applyPerUserSeen(list: any[], mb: string): any[] {
  const ov = loadSeenOverrides(mb)
  return list.map((m) => {
    let unread = Boolean(m.unread)
    if (ov.read.has(m.id)) unread = false
    else if (ov.unread.has(m.id)) unread = true
    return unread === m.unread ? m : { ...m, unread }
  })
}

function getRawCachedMessages(mb: string, role: FolderRole): any[] | null {
  const key = mailCacheKey(mb, role)
  let entry = mailFolderCache.get(key)
  if (!entry && typeof sessionStorage !== 'undefined') {
    try {
      const raw = sessionStorage.getItem(`najm_mc_${key}`)
      if (raw) {
        entry = JSON.parse(raw)
        if (entry) mailFolderCache.set(key, entry)
      }
    } catch {}
  }
  return Array.isArray(entry?.messages) ? entry.messages : null
}

function reconcileFoldersWithSeen(rawFolders: any[], mb = activeMailbox.value): any[] {
  const ov = loadSeenOverrides(mb)
  return rawFolders.map((f) => {
    if (!f || f.role === 'drafts') return { ...f }
    const cached = getRawCachedMessages(mb, f.role)
    if (!cached) return { ...f }
    let serverUnread = 0
    let effectiveUnread = 0
    for (const m of cached) {
      const srv = Boolean(m.unread)
      if (srv) serverUnread++
      const eff = ov.read.has(m.id) ? false : ov.unread.has(m.id) ? true : srv
      if (eff) effectiveUnread++
    }
    const nextUnread = cached.length >= (f.total || 0)
      ? effectiveUnread
      : Math.max(0, (f.unread || 0) + (effectiveUnread - serverUnread))
    return nextUnread === f.unread ? { ...f } : { ...f, unread: nextUnread }
  })
}

// ─── Conversation Threading (JMAP threadId + normalized subject fallback) ───
function normalizeThreadSubject(raw?: string): string {
  return String(raw || '')
    .replace(/^\s*((re|fwd|fw|پاسخ|بازارسال)\s*[:：]\s*)+/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function threadKeyFor(m: any): string {
  if (m?.threadId && m.threadId !== m.id) return `t:${m.threadId}`
  const norm = normalizeThreadSubject(m?.subject)
  if (norm && norm !== '(بدون موضوع)') return `s:${norm}`
  return `m:${m?.id || ''}`
}

const expandedThreadIds = ref<Record<string, boolean>>({})

const displayThreads = computed(() => {
  const groups = new Map<string, any[]>()
  for (const m of filteredMessages.value) {
    const k = threadKeyFor(m)
    const arr = groups.get(k)
    if (arr) arr.push(m)
    else groups.set(k, [m])
  }
  const list = Array.from(groups.entries()).map(([threadKey, raw]) => {
    // Oldest -> newest inside conversation
    const sorted = [...raw].sort((a, b) => new Date(a.receivedAt || 0).getTime() - new Date(b.receivedAt || 0).getTime())
    const latest = sorted[sorted.length - 1]
    const uniqueSenders = Array.from(new Set(sorted.map((m) => String(m.from || m.fromEmail || '').trim()).filter(Boolean)))
    const labels = Array.from(new Set(sorted.flatMap((m) => Array.isArray(m.labels) ? m.labels : [])))
    return {
      threadKey,
      messages: sorted,
      latest,
      count: sorted.length,
      unreadCount: sorted.filter((m) => m.unread).length,
      flagged: sorted.some((m) => m.flagged),
      hasAttachment: sorted.some((m) => m.hasAttachment || m.attachments?.length),
      labels,
      sendersSummary: uniqueSenders.length > 2 ? `${uniqueSenders[0]} ... ${uniqueSenders[uniqueSenders.length - 1]}` : uniqueSenders.join('، ')
    }
  })
  return list.sort((a, b) => new Date(b.latest.receivedAt || 0).getTime() - new Date(a.latest.receivedAt || 0).getTime())
})

const selectedThreadKey = computed(() => selectedMessage.value ? threadKeyFor(selectedMessage.value) : '')

const activeThreadMessages = computed(() => {
  if (!selectedMessage.value) return []
  const th = displayThreads.value.find((t) => t.threadKey === selectedThreadKey.value)
  return th ? th.messages : [selectedMessage.value]
})

function isThreadMsgExpanded(id: string, isLatest: boolean): boolean {
  if (Object.prototype.hasOwnProperty.call(expandedThreadIds.value, id)) {
    return Boolean(expandedThreadIds.value[id])
  }
  return isLatest
}

function toggleThreadMsg(tm: any) {
  const isLatest = activeThreadMessages.value[activeThreadMessages.value.length - 1]?.id === tm.id
  const next = !isThreadMsgExpanded(tm.id, isLatest)
  expandedThreadIds.value = { ...expandedThreadIds.value, [tm.id]: next }
  if (next && tm.unread && activeFolder.value !== 'drafts') {
    markInteractionSeen(tm)
  }
}

function markInteractionSeen(msg: any) {
  if (!msg?.id || activeFolder.value === 'drafts') return
  if (msg.unread) {
    setLocalSeenState(activeMailbox.value, msg.id, true)
    msg.unread = false
    const folderEntry = folders.value.find((f) => f.role === activeFolder.value)
    if (folderEntry) {
      folderEntry.unread = Math.max(0, (folderEntry.unread || 0) - 1)
    }
    syncSidebarUnread()
    // Persist per-user read state on server (PocketBase for shared/system, JMAP for personal)
    // so reading info@ NEVER marks it read for other admins, and NEVER resets on reload/other devices!
    $fetch('/api/admin/mail/action', {
      method: 'POST',
      body: { mailbox: activeMailbox.value, id: msg.id, action: 'read' }
    }).catch(() => {})
  }
}

function closeReaderMobile() {
  readerFullscreen.value = false
  selectedMessage.value = null
}

function selectThread(th: any) {
  if (!th?.latest) return
  expandedThreadIds.value = {}
  selectedMessage.value = th.latest
  // Any interaction marks all messages in this thread as seen for THIS user only
  if (activeFolder.value !== 'drafts') {
    for (const m of th.messages) {
      if (m.unread) markInteractionSeen(m)
    }
  }
}

function selectFolder(role: FolderRole) {
  activeFolder.value = role
  selectedMessage.value = null
  expandedThreadIds.value = {}
  if (!hydrateMailCache(activeMailbox.value, role)) {
    messages.value = []
  }
  loadInbox(false)
}

function selectMessage(msg: any) {
  if (!msg) return
  const th = displayThreads.value.find((t) => t.messages.some((m: any) => m.id === msg.id))
  if (th) {
    selectThread(th)
  } else {
    selectedMessage.value = msg
    markInteractionSeen(msg)
  }
}

async function toggleFlag(msg: any) {
  if (!msg?.id) return
  const next = !msg.flagged
  msg.flagged = next
  await $fetch('/api/admin/mail/action', {
    method: 'POST',
    body: { mailbox: activeMailbox.value, id: msg.id, action: next ? 'flag' : 'unflag' }
  }).catch(() => { msg.flagged = !next })
}

async function toggleLabel(msg: any, labelId: string) {
  if (!msg?.id) return
  const cur = Array.isArray(msg.labels) ? [...msg.labels] : []
  const has = cur.includes(labelId)
  msg.labels = has ? cur.filter((x: string) => x !== labelId) : [...cur, labelId]
  await $fetch('/api/admin/mail/action', {
    method: 'POST',
    body: { mailbox: activeMailbox.value, id: msg.id, action: has ? 'label_remove' : 'label_add', label: labelId }
  }).catch(() => { msg.labels = cur })
}

const actionError = ref('')
const emptyingFolder = ref(false)
const busyMap = ref<Record<string, string>>({})
const busyIds = computed(() => new Set(Object.keys(busyMap.value)))

function isActionBusy(id?: string, action?: string): boolean {
  if (!id) return false
  if (!action) return Boolean(busyMap.value[id])
  return busyMap.value[id] === action
}

function setMsgBusy(id: string, action: string | null) {
  const next = { ...busyMap.value }
  if (action) next[id] = action
  else delete next[id]
  busyMap.value = next
}

function emitMailToast(type: 'success' | 'error' | 'info', text: string) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('toast', { detail: { type, text } }))
}

function guessRestoreRole(msg: any): FolderRole {
  if (msg?.isDraft) return 'drafts'
  const fromEmail = String(msg?.fromEmail || msg?.from || '').trim().toLowerCase()
  if (fromEmail && fromEmail === activeMailbox.value.toLowerCase()) return 'sent'
  return 'inbox'
}

async function emptyCurrentFolder() {
  const role = activeFolder.value === 'junk' ? 'junk' : 'trash'
  const label = role === 'junk' ? 'اسپم' : 'زباله‌دان'
  if (typeof window !== 'undefined' && !window.confirm(`همه ایمیل‌های «${label}» برای همیشه حذف شوند؟`)) return
  actionError.value = ''
  emptyingFolder.value = true
  const prevMessages = [...messages.value]
  const prevSelected = selectedMessage.value
  const prevFolders = folders.value.map((f) => ({ ...f }))
  const folderEntry = folders.value.find((f) => f.role === activeFolder.value)
  messages.value = []
  selectedMessage.value = null
  if (folderEntry) {
    folderEntry.total = 0
    folderEntry.unread = 0
  }
  try {
    const res: any = await $fetch('/api/admin/mail/action', {
      method: 'POST',
      body: { mailbox: activeMailbox.value, id: role, action: 'empty_trash' }
    })
    if (res?.ok) {
      emitMailToast('success', `پوشه «${label}» خالی شد.`)
      loadInbox(true)
    } else {
      messages.value = prevMessages
      selectedMessage.value = prevSelected
      folders.value = prevFolders
      actionError.value = res?.error || 'پاک‌سازی پوشه ناموفق بود.'
      emitMailToast('error', actionError.value)
    }
  } catch (err: any) {
    messages.value = prevMessages
    selectedMessage.value = prevSelected
    folders.value = prevFolders
    actionError.value = err?.data?.message || err?.message || 'خطا در پاک‌سازی پوشه.'
    emitMailToast('error', actionError.value)
  } finally {
    emptyingFolder.value = false
  }
}

async function runMailAction(msg: any, action: 'read' | 'unread' | 'flag' | 'unflag' | 'archive' | 'trash' | 'delete' | 'restore' | 'spam', silent = false) {
  if (!msg?.id) return
  if (action === 'delete' && typeof window !== 'undefined' && !window.confirm('این ایمیل برای همیشه حذف شود؟')) return
  actionError.value = ''

  const prevMessages = [...messages.value]
  const prevSelected = selectedMessage.value
  const prevFolders = folders.value.map((f) => ({ ...f }))
  const prevUnread = msg.unread
  const folderEntry = folders.value.find((f) => f.role === activeFolder.value)
  const isMoveOrDelete = action !== 'read' && action !== 'unread' && action !== 'flag' && action !== 'unflag'

  if (!silent) setMsgBusy(msg.id, action)

  // Optimistic instant feedback + persist to server (PocketBase per-user for shared/system, JMAP for personal)
  if (action === 'read') {
    setLocalSeenState(activeMailbox.value, msg.id, true)
    if (msg.unread && folderEntry) folderEntry.unread = Math.max(0, (folderEntry.unread || 0) - 1)
    msg.unread = false
    syncSidebarUnread()
  } else if (action === 'unread') {
    setLocalSeenState(activeMailbox.value, msg.id, false)
    if (!msg.unread && folderEntry) folderEntry.unread = (folderEntry.unread || 0) + 1
    msg.unread = true
    syncSidebarUnread()
  } else if (isMoveOrDelete) {
    if (msg.unread && folderEntry) folderEntry.unread = Math.max(0, (folderEntry.unread || 0) - 1)
    if (folderEntry) folderEntry.total = Math.max(0, (folderEntry.total || 0) - 1)
    if (action !== 'delete') {
      const targetRole: FolderRole = action === 'restore'
        ? guessRestoreRole(msg)
        : action === 'spam'
          ? 'junk'
          : action === 'trash'
            ? 'trash'
            : 'archive'
      const targetEntry = folders.value.find((f) => f.role === targetRole)
      if (targetEntry) {
        targetEntry.total = (targetEntry.total || 0) + 1
        if (msg.unread) targetEntry.unread = (targetEntry.unread || 0) + 1
      }
    }
    messages.value = messages.value.filter((m) => m.id !== msg.id)
    if (selectedMessage.value?.id === msg.id) selectedMessage.value = messages.value[0] || null
  }

  try {
    const res: any = await $fetch('/api/admin/mail/action', {
      method: 'POST',
      body: { mailbox: activeMailbox.value, id: msg.id, action }
    })
    if (res?.ok) {
      if (!silent && isMoveOrDelete) {
        const destLabel = action === 'restore'
          ? (guessRestoreRole(msg) === 'sent' ? 'ارسال‌شده' : guessRestoreRole(msg) === 'drafts' ? 'پیش‌نویس‌ها' : 'صندوق ورودی')
          : ''
        const okText: Record<string, string> = {
          archive: 'ایمیل به آرشیو منتقل شد.',
          trash: 'ایمیل به زباله‌دان منتقل شد.',
          delete: 'ایمیل برای همیشه حذف شد.',
          spam: 'ایمیل به اسپم منتقل شد.',
          restore: `ایمیل به «${destLabel}» بازگردانده شد.`
        }
        emitMailToast('success', okText[action] || 'انجام شد.')
      }
      if (!silent) loadInbox(true)
    } else {
      // Rollback optimistic update on failure
      if (isMoveOrDelete) {
        messages.value = prevMessages
        selectedMessage.value = prevSelected
        folders.value = prevFolders
      } else if (action === 'read' || action === 'unread') {
        msg.unread = prevUnread
        folders.value = prevFolders
      }
      if (!silent) {
        actionError.value = res?.error || 'انجام عملیات روی ایمیل ناموفق بود.'
        emitMailToast('error', actionError.value)
      }
    }
  } catch (err: any) {
    if (isMoveOrDelete) {
      messages.value = prevMessages
      selectedMessage.value = prevSelected
      folders.value = prevFolders
    } else if (action === 'read' || action === 'unread') {
      msg.unread = prevUnread
      folders.value = prevFolders
    }
    if (!silent) {
      actionError.value = err?.data?.message || err?.message || 'خطا در ارتباط با سرور ایمیل.'
      emitMailToast('error', actionError.value)
    }
  } finally {
    if (!silent) setMsgBusy(msg.id, null)
  }
}

function selectMailbox(mb: string) {
  if (activeMailbox.value === mb && messages.value.length > 0) return
  activeMailbox.value = mb
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('najm_active_mailbox', mb)
  }
  selectedMessage.value = null
  if (!hydrateMailCache(mb, activeFolder.value)) {
    messages.value = []
  }
  loadInbox(false)
}

function openCompose(to = '', subject = '', initialBody = '', cc = '', draftId = '') {
  compose.draftId = draftId
  compose.from = activeMailbox.value
  compose.to = to
  compose.cc = cc
  compose.bcc = ''
  compose.subject = subject
  compose.body = initialBody
  compose.htmlBody = ''
  showCcBcc.value = Boolean(cc)
  includeSignature.value = !draftId || !initialBody.includes(activeSignatureText.value)
  sendFeedback.value = ''
  composeOpen.value = true
  nextTick(() => {
    if (composeEditorRef.value) {
      composeEditorRef.value.innerText = initialBody
      composeEditorRef.value.focus()
      syncEditorBody()
      updateFmtState()
    }
  })
}

function openDraftForEdit(msg: any) {
  openCompose(msg.to || '', msg.subject === '(بدون موضوع)' ? '' : msg.subject, msg.body || '', msg.cc || '', msg.id)
}

async function saveDraft() {
  syncEditorBody()
  savingDraft.value = true
  sendFeedback.value = ''
  try {
    const res: any = await $fetch('/api/admin/mail/draft', {
      method: 'POST',
      body: compose
    })
    if (res?.ok) {
      compose.draftId = res.draftId || compose.draftId
      sendFeedback.value = 'پیش‌نویس ذخیره شد.'
      if (activeFolder.value === 'drafts') loadInbox()
      else {
        const mb = folders.value.find((f) => f.role === 'drafts')
        if (mb && !compose.draftId) mb.total++
      }
    } else {
      sendFeedback.value = res?.error || 'ذخیره پیش‌نویس ناموفق بود.'
    }
  } catch {
    sendFeedback.value = 'خطا در ذخیره پیش‌نویس.'
  } finally {
    savingDraft.value = false
  }
}

function escapeHtmlText(str: string) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>')
}

function syncEditorBody() {
  if (!composeEditorRef.value) return
  const rawText = (composeEditorRef.value.innerText || '').trimEnd()
  const rawHtml = composeEditorRef.value.innerHTML || ''
  const sig = includeSignature.value ? activeSignatureText.value : ''

  compose.body = sig ? `${rawText}\n\n--\n${sig}` : rawText
  const sigHtml = sig
    ? `<div style="margin-top:18px;padding-top:12px;border-top:1px solid #e2e8f0;color:#64748b;font-size:12px;line-height:1.6;">${escapeHtmlText(sig)}</div>`
    : ''
  compose.htmlBody = `<div dir="${composeDir.value}" style="font-family:Tahoma,Arial,sans-serif;font-size:14px;line-height:1.75;color:#1e293b;">${rawHtml}${sigHtml}</div>`
}

function onEditorInput() {
  syncEditorBody()
  updateFmtState()
}

function saveSelection() {
  const sel = window.getSelection()
  if (sel && sel.rangeCount > 0) {
    savedSelectionRange = sel.getRangeAt(0).cloneRange()
  }
}

function restoreSelection() {
  if (!savedSelectionRange) return
  const sel = window.getSelection()
  if (sel) {
    sel.removeAllRanges()
    sel.addRange(savedSelectionRange)
  }
}

function updateFmtState() {
  try {
    fmtState.bold = document.queryCommandState('bold')
    fmtState.italic = document.queryCommandState('italic')
    fmtState.underline = document.queryCommandState('underline')
    fmtState.strikeThrough = document.queryCommandState('strikeThrough')
    fmtState.insertUnorderedList = document.queryCommandState('insertUnorderedList')
    fmtState.insertOrderedList = document.queryCommandState('insertOrderedList')
    fmtState.justifyRight = document.queryCommandState('justifyRight')
    fmtState.justifyCenter = document.queryCommandState('justifyCenter')
    fmtState.justifyLeft = document.queryCommandState('justifyLeft')
  } catch {}
}

function execFmt(cmd: string, val?: string) {
  if (composeEditorRef.value && document.activeElement !== composeEditorRef.value) {
    composeEditorRef.value.focus()
  }
  document.execCommand(cmd, false, val)
  updateFmtState()
  syncEditorBody()
}

function onFontSizeSelect(e: Event) {
  const target = e.target as HTMLSelectElement
  const val = target.value
  if (composeEditorRef.value) composeEditorRef.value.focus()
  restoreSelection()
  execFmt('fontSize', val)
  target.value = '3'
}

function insertLinkFmt() {
  saveSelection()
  const url = window.prompt('آدرس لینک (https://...):', 'https://chapenajm.com')
  if (!url) return
  if (composeEditorRef.value) composeEditorRef.value.focus()
  restoreSelection()
  execFmt('createLink', url)
}

function applyMailTemplate(tpl: { subject: string; body: string }) {
  if (!compose.subject) compose.subject = tpl.subject
  if (composeEditorRef.value) {
    composeEditorRef.value.innerText = tpl.body
    syncEditorBody()
  }
}

async function sendMail() {
  syncEditorBody()
  if (!compose.to || !compose.subject) return
  sending.value = true
  sendFeedback.value = ''
  try {
    const res: any = await $fetch('/api/admin/mail/send', {
      method: 'POST',
      body: compose
    })
    if (res?.ok) {
      const sentAddrs = [compose.to, compose.cc, compose.bcc]
        .join(',')
        .split(',')
        .map((e) => e.trim())
        .filter((e) => e.includes('@'))
        .map((email) => ({ email }))
      if (sentAddrs.length) mergeContacts(sentAddrs)
      compose.draftId = ''
      sendFeedback.value = 'ایمیل با موفقیت ارسال شد.'
      setTimeout(() => {
        composeOpen.value = false
        loadInbox()
      }, 650)
    } else {
      sendFeedback.value = res?.error || 'ارسال ناموفق بود.'
    }
  } catch {
    sendFeedback.value = 'خطا در ارسال ایمیل.'
  } finally {
    sending.value = false
  }
}

function onKeyDownEsc(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    if (mailboxModalOpen.value) mailboxModalOpen.value = false
    else if (composeFullscreen.value) composeFullscreen.value = false
    else if (composeOpen.value) composeOpen.value = false
    else if (readerFullscreen.value) readerFullscreen.value = false
  } else if (e.key === '/' && !composeOpen.value && !mailboxModalOpen.value) {
    const tag = (e.target as HTMLElement)?.tagName
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && !(e.target as HTMLElement)?.isContentEditable) {
      e.preventDefault()
      mailSearchInputRef.value?.focus()
    }
  }
}

function onVisibilityChange() {
  if (document.visibilityState === 'visible') {
    loadInbox(true)
  }
}

onMounted(async () => {
  window.addEventListener('keydown', onKeyDownEsc)
  document.addEventListener('visibilitychange', onVisibilityChange)
  loadLocalContacts()
  await loadConfig()
  await Promise.all([refreshStatus(), loadInbox(false), loadDirectoryContacts()])
  // Lightweight background polling every 20s only while tab is visible
  autoRefreshTimer = setInterval(() => {
    if (document.visibilityState === 'visible') loadInbox(true)
  }, 20_000)
  if (!mailHydrated.value) {
    if (mailStatus.value && !mailStatus.value.complete) {
      showSettings.value = true
    }
    mailHydrated.value = true
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDownEsc)
  document.removeEventListener('visibilitychange', onVisibilityChange)
  if (autoRefreshTimer) clearInterval(autoRefreshTimer)
  if (switchTimer) clearTimeout(switchTimer)
})
</script>

<style scoped>
.mail-row-enter-active,
.mail-row-leave-active {
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease;
}
.mail-row-enter-from {
  opacity: 0;
  transform: translateY(-6px);
}
.mail-row-leave-to {
  opacity: 0;
  transform: translateX(-28px);
}
.mail-row-move {
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes mailProgressSlide {
  0% {
    transform: translateX(150%);
  }
  100% {
    transform: translateX(-300%);
  }
}
.mail-progress-bar {
  animation: mailProgressSlide 1.1s ease-in-out infinite;
}

.mail-star-btn,
.mail-ghost-btn {
  background: transparent;
  border: 0;
  appearance: none;
  -webkit-appearance: none;
  -webkit-tap-highlight-color: transparent;
}
.mail-star-btn:hover {
  background: rgba(254, 243, 199, 0.7);
}
.mail-ghost-btn:hover {
  background: rgba(255, 241, 242, 0.9);
}

.mail-icon-btn {
  width: 2rem;
  height: 2rem;
  border-radius: 0.75rem;
  border-width: 1px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
}
.mail-icon-btn:active {
  transform: scale(0.92);
}
.mail-icon-btn:disabled {
  opacity: 0.55;
  cursor: wait;
}

.icon-swap-enter-active,
.icon-swap-leave-active {
  transition: opacity 0.14s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
}
.icon-swap-enter-from {
  opacity: 0;
  transform: scale(0.65) rotate(-12deg);
}
.icon-swap-leave-to {
  opacity: 0;
  transform: scale(0.65) rotate(12deg);
}

.mail-rich-editor :deep(ul) {
  list-style-type: disc;
  padding-inline-start: 1.5rem;
  margin: 0.35rem 0;
}
.mail-rich-editor :deep(ol) {
  list-style-type: decimal;
  padding-inline-start: 1.5rem;
  margin: 0.35rem 0;
}
.mail-rich-editor :deep(a) {
  color: #014439;
  text-decoration: underline;
}
.reader-card--fs {
  animation: mailFsIn 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes mailFsIn {
  from {
    opacity: 0;
    transform: scale(0.97) translate3d(0, 8px, 0);
  }
  to {
    opacity: 1;
    transform: scale(1) translate3d(0, 0, 0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .mail-icon-btn,
  .icon-swap-enter-active,
  .icon-swap-leave-active { transition: none; }
  .mail-rich-editor :deep(ul) {
  list-style-type: disc;
  padding-inline-start: 1.5rem;
  margin: 0.35rem 0;
}
.mail-rich-editor :deep(ol) {
  list-style-type: decimal;
  padding-inline-start: 1.5rem;
  margin: 0.35rem 0;
}
.mail-rich-editor :deep(a) {
  color: #014439;
  text-decoration: underline;
}
.reader-card--fs { animation: none; }
}
</style>
