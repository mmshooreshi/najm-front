<!-- pages/dash/messaging.vue -->
<template>
  <div class="space-y-5 font-d4 text-slate-900">
    <!-- Header + Mode Switcher -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">مرکز ربات‌ها و پیام‌رسان</h2>
        <p class="text-sm text-slate-500 mt-1">اتصال ربات بله و تلگرام، مدیریت گیرنده‌ها و ارسال سریع پیام</p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div class="flex items-center p-1 rounded-xl bg-white border border-slate-200 text-xs">
          <button
            type="button"
            @click="activeSection = 'bots'"
            class="px-3 py-1.5 rounded-lg font-bold transition cursor-pointer"
            :class="activeSection === 'bots' ? 'bg-najmgreen text-white' : 'text-slate-600 hover:text-slate-900'"
          >
            تنظیم ربات و رویدادها
          </button>
          <button
            type="button"
            @click="activeSection = 'compose'"
            class="px-3 py-1.5 rounded-lg font-bold transition cursor-pointer"
            :class="activeSection === 'compose' ? 'bg-najmgreen text-white' : 'text-slate-600 hover:text-slate-900'"
          >
            ارسال سریع و پریست‌ها
          </button>
        </div>

        <button
          v-if="activeSection === 'bots'"
          type="button"
          @click="saveBotSettings"
          :disabled="isSavingBot"
          class="px-4 py-2 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
        >
          {{ isSavingBot ? 'ذخیره...' : 'ذخیره تغییرات' }}
        </button>
      </div>
    </div>

    <!-- SECTION 1: BOT SETUP STUDIO -->
    <template v-if="activeSection === 'bots'">
      <!-- Guided 3-Step Quick Onboarding Banner -->
      <div class="rounded-2xl bg-gradient-to-l from-emerald-50 via-white to-sky-50 border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div class="flex items-start gap-2.5">
          <span class="w-6 h-6 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center shrink-0">۱</span>
          <div>
            <div class="font-bold text-slate-900">اتصال توکن و ثبت وب‌هوک</div>
            <p class="text-slate-500 mt-0.5">توکن ربات را ذخیره کنید و روی «ثبت خودکار وب‌هوک» بزنید.</p>
          </div>
        </div>
        <div class="flex items-start gap-2.5">
          <span class="w-6 h-6 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center shrink-0">۲</span>
          <div>
            <div class="font-bold text-slate-900">ارسال /start توسط همکار</div>
            <p class="text-slate-500 mt-0.5">هر کس استارت بزند بلافاصله پایین ثبت می‌شود ولی تا تأیید شما دسترسی ندارد.</p>
          </div>
        </div>
        <div class="flex items-start gap-2.5">
          <span class="w-6 h-6 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center shrink-0">۳</span>
          <div>
            <div class="font-bold text-slate-900">تأیید و اتصال ایمیل ادمین</div>
            <p class="text-slate-500 mt-0.5">در کارت کاربر، روی «تأیید» بزنید و در صورت نیاز ایمیل ادمینش را متصل کنید.</p>
          </div>
        </div>
      </div>

      <!-- Platform Connection & Auto-Discovery -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 text-sm">
        <!-- Bale Card -->
        <div class="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div class="flex items-center gap-2.5">
              <span class="w-2.5 h-2.5 rounded-full" :class="botConfig.bale.enabled ? 'bg-emerald-500' : 'bg-slate-300'" />
              <h3 class="text-base font-bold text-slate-900">ربات بله (Bale)</h3>
              <span v-if="discovered.bale.botInfo?.username" class="px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 font-mono text-xs" dir="ltr">
                @{{ discovered.bale.botInfo.username }}
              </span>
            </div>
            <label class="inline-flex items-center gap-2 cursor-pointer font-bold text-slate-700 text-sm">
              <input v-model="botConfig.bale.enabled" type="checkbox" class="accent-emerald-600 w-4 h-4" />
              <span>فعال</span>
            </label>
          </div>

          <div class="space-y-2">
            <label class="block font-bold text-slate-700 text-xs">توکن ربات (Bot Token)</label>
            <div class="flex flex-col sm:flex-row gap-2">
              <input
                v-model="botConfig.bale.botToken"
                type="text"
                dir="ltr"
                placeholder="توکن ربات بله را وارد کنید..."
                class="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-base sm:text-sm focus:border-najmgreen focus:outline-none"
              />
              <button
                type="button"
                @click="runDiscover('bale')"
                :disabled="discovered.bale.loading || !botConfig.bale.botToken"
                class="px-4 h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs whitespace-nowrap cursor-pointer disabled:opacity-40 transition-colors"
              >
                {{ discovered.bale.loading ? 'در حال بررسی...' : 'یافتن خودکار چت‌ها' }}
              </button>
            </div>
          </div>

          <!-- Discovered Chats for Bale -->
          <div v-if="discovered.bale.error" class="p-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-[11px]">
            {{ discovered.bale.error }}
          </div>
          <div v-if="discovered.bale.chats.length > 0" class="space-y-1.5">
            <div class="text-[11px] font-bold text-slate-500">چت‌های یافت‌شده (کلیک برای افزودن به گیرنده‌ها):</div>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="chat in discovered.bale.chats"
                :key="chat.chatId"
                type="button"
                @click="addTargetFromDiscovery('bale', chat)"
                class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                <span>+ {{ chat.title }}</span>
                <span class="font-mono text-[10px] opacity-70" dir="ltr">({{ chat.chatId }})</span>
              </button>
            </div>
          </div>
          <div v-else-if="discovered.bale.webhookWarning" class="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
            {{ discovered.bale.webhookWarning }}
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                @click="registerWebhook('bale')"
                class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer transition"
              >
                ثبت خودکار وب‌هوک
              </button>
              <span
                v-if="webhooks.bale?.url"
                class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold"
              >
                ● وب‌هوک متصل
              </span>
              <span
                v-else
                class="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold"
              >
                ○ وب‌هوک ثبت نشده
              </span>
            </div>
            <span class="text-[11px] text-slate-400 font-mono" dir="ltr">/api/bot/webhook</span>
          </div>
        </div>

        <!-- Telegram Card -->
        <div class="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div class="flex items-center gap-2.5">
              <span class="w-2.5 h-2.5 rounded-full" :class="botConfig.telegram.enabled ? 'bg-sky-500' : 'bg-slate-300'" />
              <h3 class="text-base font-bold text-slate-900">ربات تلگرام (Telegram)</h3>
              <span v-if="discovered.telegram.botInfo?.username" class="px-2.5 py-0.5 rounded-lg bg-sky-50 text-sky-800 font-mono text-xs" dir="ltr">
                @{{ discovered.telegram.botInfo.username }}
              </span>
            </div>
            <label class="inline-flex items-center gap-2 cursor-pointer font-bold text-slate-700 text-sm">
              <input v-model="botConfig.telegram.enabled" type="checkbox" class="accent-sky-600 w-4 h-4" />
              <span>فعال</span>
            </label>
          </div>

          <div class="space-y-2">
            <label class="block font-bold text-slate-700 text-xs">توکن ربات (Bot Token)</label>
            <div class="flex flex-col sm:flex-row gap-2">
              <input
                v-model="botConfig.telegram.botToken"
                type="text"
                dir="ltr"
                placeholder="123456:ABC..."
                class="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-base sm:text-sm focus:border-najmgreen focus:outline-none"
              />
              <button
                type="button"
                @click="runDiscover('telegram')"
                :disabled="discovered.telegram.loading || !botConfig.telegram.botToken"
                class="px-4 h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs whitespace-nowrap cursor-pointer disabled:opacity-40 transition-colors"
              >
                {{ discovered.telegram.loading ? 'در حال بررسی...' : 'یافتن خودکار چت‌ها' }}
              </button>
            </div>
          </div>

          <!-- Discovered Chats for Telegram -->
          <div v-if="discovered.telegram.error" class="p-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-[11px]">
            {{ discovered.telegram.error }}
          </div>
          <div v-if="discovered.telegram.chats.length > 0" class="space-y-1.5">
            <div class="text-[11px] font-bold text-slate-500">چت‌های یافت‌شده (کلیک برای افزودن به گیرنده‌ها):</div>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="chat in discovered.telegram.chats"
                :key="chat.chatId"
                type="button"
                @click="addTargetFromDiscovery('telegram', chat)"
                class="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                <span>+ {{ chat.title }}</span>
                <span class="font-mono text-[10px] opacity-70" dir="ltr">({{ chat.chatId }})</span>
              </button>
            </div>
          </div>
          <div v-else-if="discovered.telegram.webhookWarning" class="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
            {{ discovered.telegram.webhookWarning }}
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                @click="registerWebhook('telegram')"
                class="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] cursor-pointer transition"
              >
                ثبت خودکار وب‌هوک
              </button>
              <span
                v-if="webhooks.telegram?.url"
                class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold"
              >
                ● وب‌هوک متصل
              </span>
              <span
                v-else
                class="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold"
              >
                ○ وب‌هوک ثبت نشده
              </span>
            </div>
            <span class="text-[11px] text-slate-400 font-mono" dir="ltr">/api/bot/webhook</span>
          </div>
          <div v-if="webhooks.telegram?.lastErrorMessage" class="text-[11px] text-rose-700 bg-rose-50 p-2 rounded-lg border border-rose-200" dir="ltr">
            {{ webhooks.telegram.lastErrorMessage }}
          </div>
        </div>
      </div>

      <!-- Persistent Bot Users, Stats, Access Control & Admin Email Linking -->
      <DashBotChatsManager
        ref="chatsManagerRef"
        @changed="loadBotConfig"
        @webhooks-loaded="onWebhooksLoaded"
        @toast="onChildToast"
      />

      <!-- Multi-Target Recipients & Manual Add -->
      <div class="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 text-xs">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 class="text-sm font-bold text-slate-900">فهرست گیرنده‌ها (گروه‌ها، کانال‌ها و مدیران)</h3>
            <p class="text-[11px] text-slate-500">می‌توانید چند گروه یا شخص را هم‌زمان اضافه کنید تا اعلان‌ها برای همه ارسال شود</p>
          </div>
          <button
            type="button"
            @click="sendTestBotPing"
            :disabled="isTestingBot"
            class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
          >
            {{ isTestingBot ? 'ارسال تست...' : 'ارسال تست به همه گیرنده‌ها' }}
          </button>
        </div>

        <!-- Existing Targets List -->
        <div v-if="botConfig.targets.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          <div
            v-for="(t, idx) in botConfig.targets"
            :key="t.id"
            class="p-3 rounded-xl border flex items-center justify-between gap-2"
            :class="t.enabled ? 'bg-slate-50 border-slate-200' : 'bg-slate-50/40 border-slate-100 opacity-60'"
          >
            <div class="min-w-0 space-y-0.5">
              <div class="flex items-center gap-1.5">
                <span
                  class="px-1.5 py-0.5 rounded text-[10px] font-bold"
                  :class="t.platform === 'bale' ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'"
                >
                  {{ t.platform === 'bale' ? 'بله' : 'تلگرام' }}
                </span>
                <span class="font-bold text-slate-900 truncate">{{ t.label }}</span>
              </div>
              <div class="font-mono text-[11px] text-slate-500 truncate" dir="ltr">{{ t.chatId }}</div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <input v-model="t.enabled" type="checkbox" class="accent-emerald-600 cursor-pointer" title="فعال/غیرفعال" />
              <button
                type="button"
                @click="removeTarget(idx)"
                class="w-6 h-6 rounded-lg hover:bg-rose-100 text-slate-400 hover:text-rose-700 flex items-center justify-center cursor-pointer"
                title="حذف"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
        <div v-else class="text-[11px] text-slate-400 py-2">
          هنوز گیرنده‌ای اضافه نشده است — از دکمهٔ «getUpdates و یافتن چت» در بالا استفاده کنید یا دستی اضافه کنید.
        </div>

        <!-- Detailed Per-Target Test Delivery Results -->
        <div v-if="lastTestResults.length > 0" class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <div class="text-[11px] font-bold text-slate-700">نتیجهٔ دقیق ارسال آزمایشی:</div>
          <div class="space-y-1.5">
            <div
              v-for="(res, rIdx) in lastTestResults"
              :key="rIdx"
              class="p-2 rounded-lg border text-[11px] flex flex-wrap items-center justify-between gap-2"
              :class="res.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'"
            >
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-bold">{{ res.ok ? '✓ ارسال موفق' : '✕ ناموفق' }}</span>
                <span>{{ res.label || res.chatTitle || res.chatId }}</span>
                <span class="font-mono text-[10px] opacity-75" dir="ltr">({{ res.platform }} · {{ res.chatId }})</span>
              </div>
              <span class="font-mono text-[10px]" dir="ltr">
                {{ res.ok ? `message_id: ${res.messageId || '-'}` : res.error }}
              </span>
            </div>
          </div>
        </div>

        <!-- Manual Quick Add Target -->
        <div class="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100">
          <div class="w-full sm:w-40 shrink-0">
            <DashSelect
              v-model="newTarget.platform"
              :options="[
                { value: 'bale', label: 'بله (Bale)' },
                { value: 'telegram', label: 'تلگرام (Telegram)' }
              ]"
            />
          </div>
          <input v-model="newTarget.label" type="text" placeholder="عنوان (مثلاً: گروه فروش)" class="h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm flex-1 min-w-[160px] focus:border-najmgreen focus:outline-none" />
          <input v-model="newTarget.chatId" type="text" dir="ltr" placeholder="Chat ID (مثلاً -100123456)" class="h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-base sm:text-sm flex-1 min-w-[180px] focus:border-najmgreen focus:outline-none" />
          <button
            type="button"
            @click="addManualTarget"
            class="h-11 px-5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-sm cursor-pointer transition-colors"
          >
            + افزودن گیرنده
          </button>
        </div>
      </div>

      <!-- Granular Event Logging Matrix + WhatsApp Webhook + Recent Dispatch Logs -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
        <!-- Event Matrix -->
        <div class="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 class="text-base font-bold text-slate-900">تنظیم دقیق رویدادها، قالب پیام و فیلدهای ارسالی</h3>
              <p class="text-xs text-slate-500 mt-0.5">برای تنظیم قالب پیام، فیلدها و گیرندگان اختصاصی هر رویداد روی «تنظیم قالب و فیلدها» کلیک کنید</p>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              v-for="ev in eventDefinitions"
              :key="ev.key"
              class="p-3.5 rounded-2xl border transition-colors flex flex-col justify-between gap-3"
              :class="botConfig.events[ev.key] ? 'border-emerald-200 bg-emerald-50/25' : 'border-slate-200 bg-slate-50/60'"
            >
              <label class="flex items-start gap-2.5 cursor-pointer">
                <input v-model="botConfig.events[ev.key]" type="checkbox" class="mt-0.5 accent-emerald-600 w-4 h-4 shrink-0" />
                <div class="min-w-0">
                  <div class="text-sm font-bold text-slate-900">{{ ev.title }}</div>
                  <div class="text-xs text-slate-500 mt-0.5">{{ ev.desc }}</div>
                </div>
              </label>

              <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                <span class="text-[11px] font-bold text-slate-500">
                  {{ getEventRule(ev.key).fields.length }} فیلد · {{ getEventRule(ev.key).targetIds.length ? `${getEventRule(ev.key).targetIds.length} گیرنده خاص` : 'همه گیرنده‌ها' }}
                </span>
                <button
                  type="button"
                  @click="openEventRuleModal(ev.key)"
                  class="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800 cursor-pointer transition-colors"
                >
                  تنظیم قالب و فیلدها ⚙
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- WhatsApp Webhook + Recent Logs -->
        <div class="lg:col-span-5 space-y-4">
          <div class="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="font-bold text-slate-900">وب‌هوک واتس‌اپ (اختیاری)</span>
              <label class="inline-flex items-center gap-1.5 cursor-pointer">
                <input v-model="botConfig.whatsapp.enabled" type="checkbox" class="accent-emerald-600" />
                <span class="text-[11px]">فعال</span>
              </label>
            </div>
            <input v-model="botConfig.whatsapp.webhookUrl" type="url" dir="ltr" placeholder="https://..." class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-base sm:text-xs" />
          </div>

          <div class="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="font-bold text-slate-900">آخرین لاگ ارسال ربات‌ها</span>
              <span class="text-[11px] font-mono text-slate-400">{{ botLogs.length }}</span>
            </div>
            <div v-if="botLogs.length === 0" class="text-[11px] text-slate-400 py-3 text-center">
              هنوز ارسالی ثبت نشده است.
            </div>
            <div v-else class="space-y-1.5 max-h-48 overflow-y-auto">
              <div
                v-for="(log, idx) in botLogs"
                :key="idx"
                class="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between text-[11px]"
              >
                <span class="truncate">
                  <strong :class="log.ok ? 'text-emerald-700' : 'text-rose-700'">{{ log.ok ? '✓' : '✕' }}</strong>
                  {{ log.targetLabel }} — {{ log.eventKey }}
                </span>
                <span class="font-mono text-[10px] text-slate-400 shrink-0">{{ log.detail }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- SECTION 2: MULTI-CHANNEL COMPOSER & EDITABLE PRESETS -->
    <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
      <!-- Editable Presets Column -->
      <div class="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div class="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <span class="font-bold text-slate-800">پریست‌های آماده (قابل ویرایش و افزودن)</span>
          <button
            type="button"
            @click="addNewPreset"
            class="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[11px] cursor-pointer"
          >
            + پریست جدید
          </button>
        </div>

        <div class="space-y-2 max-h-[460px] overflow-y-auto">
          <div
            v-for="(tpl, tIdx) in botConfig.templates"
            :key="tpl.id"
            class="rounded-xl border transition-all p-3 space-y-2"
            :class="selectedTemplateId === tpl.id
              ? 'bg-emerald-50/70 border-najmgreen'
              : 'bg-slate-50 border-slate-200/80'"
          >
            <template v-if="editingPresetId === tpl.id">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input v-model="tpl.title" type="text" placeholder="عنوان پریست" class="h-9 sm:h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-base sm:text-xs font-bold" />
                <input v-model="tpl.tag" type="text" placeholder="برچسب (فروش، طراحی...)" class="h-9 sm:h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-base sm:text-xs" />
              </div>
              <textarea v-model="tpl.text" rows="3" class="w-full p-2 rounded-lg bg-white border border-slate-200 text-base sm:text-xs leading-relaxed" />
              <div class="flex justify-end gap-1.5">
                <button
                  type="button"
                  @click="savePresetEdits(tpl)"
                  class="px-3 py-1 rounded-lg bg-najmgreen text-white font-bold text-[11px] cursor-pointer"
                >
                  ذخیره پریست
                </button>
              </div>
            </template>

            <template v-else>
              <div class="flex items-center justify-between gap-2">
                <button
                  type="button"
                  @click="selectTemplate(tpl)"
                  class="font-bold text-slate-900 hover:text-najmgreen text-right flex-1 cursor-pointer truncate"
                >
                  {{ tpl.title }}
                </button>
                <div class="flex items-center gap-1 shrink-0">
                  <span class="text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">{{ tpl.tag }}</span>
                  <button
                    type="button"
                    @click="editingPresetId = tpl.id"
                    class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-[10px] text-slate-700 cursor-pointer"
                  >
                    ویرایش
                  </button>
                  <button
                    type="button"
                    @click="deletePreset(tIdx)"
                    class="px-1.5 py-0.5 rounded bg-white hover:bg-rose-50 border border-slate-200 text-[10px] text-rose-600 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <p @click="selectTemplate(tpl)" class="text-[11px] text-slate-600 line-clamp-2 leading-relaxed cursor-pointer">
                {{ tpl.text }}
              </p>
            </template>
          </div>
        </div>
      </div>

      <!-- Multi-Channel Composer -->
      <div class="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <span class="text-sm font-bold text-slate-900">ارسال مستقیم پیام به تلگرام، بله یا واتس‌اپ</span>
          <div class="flex items-center gap-1 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              @click="sendChannel = 'telegram'"
              class="px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer transition"
              :class="sendChannel === 'telegram' ? 'bg-sky-600 text-white' : 'text-slate-600'"
            >
              ربات تلگرام
            </button>
            <button
              type="button"
              @click="sendChannel = 'bale'"
              class="px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer transition"
              :class="sendChannel === 'bale' ? 'bg-emerald-700 text-white' : 'text-slate-600'"
            >
              ربات بله
            </button>
            <button
              type="button"
              @click="sendChannel = 'whatsapp'"
              class="px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer transition"
              :class="sendChannel === 'whatsapp' ? 'bg-emerald-600 text-white' : 'text-slate-600'"
            >
              واتس‌اپ
            </button>
          </div>
        </div>

        <!-- Target Inputs based on channel -->
        <div v-if="sendChannel === 'whatsapp'" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="space-y-1">
            <label class="font-bold text-slate-700">نام مشتری (جایگزین [نام]):</label>
            <input v-model="customerName" type="text" class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs" />
          </div>
          <div class="space-y-1">
            <label class="font-bold text-slate-700">شماره موبایل:</label>
            <input v-model="customerPhone" type="text" dir="ltr" class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-base sm:text-xs" />
          </div>
        </div>

        <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="space-y-1">
            <label class="font-bold text-slate-700">نام مخاطب (اختیاری برای [نام]):</label>
            <input v-model="customerName" type="text" class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs" />
          </div>
          <div class="space-y-1">
            <label class="font-bold text-slate-700">گیرنده در {{ sendChannel === 'bale' ? 'بله' : 'تلگرام' }} (Chat ID):</label>
            <div class="flex flex-col sm:flex-row gap-2">
              <input v-model="directChatId" type="text" dir="ltr" placeholder="مثلاً 333379709" class="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-base sm:text-sm focus:border-najmgreen focus:outline-none" />
              <div v-if="channelTargets.length > 0" class="w-full sm:w-44 shrink-0">
                <DashSelect
                  :model-value="directChatId"
                  :options="channelTargets.map(t => ({ value: t.chatId, label: t.label }))"
                  placeholder="انتخاب سریع..."
                  @change="(val: string) => { if (val) directChatId = val }"
                />
              </div>
            </div>
          </div>
        </div>

        <textarea v-model="messageBody" rows="6" class="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 leading-relaxed text-base sm:text-xs"></textarea>

        <div v-if="directSendResult" class="p-2.5 rounded-xl border text-[11px] flex items-center justify-between" :class="directSendResult.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'">
          <span>{{ directSendResult.ok ? `✓ پیام ارسال شد (message_id: ${directSendResult.messageId || '-'})` : `✕ خطا: ${directSendResult.error}` }}</span>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            v-if="sendChannel === 'whatsapp'"
            type="button"
            @click="openWhatsApp"
            :disabled="!cleanPhone"
            class="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer disabled:opacity-40"
          >
            ارسال در واتس‌اپ
          </button>
          <button
            v-else
            type="button"
            @click="sendDirectViaBot"
            :disabled="isSendingDirect || !directChatId"
            class="flex-1 px-4 py-2.5 rounded-xl text-white font-bold cursor-pointer disabled:opacity-40"
            :class="sendChannel === 'telegram' ? 'bg-sky-600 hover:bg-sky-500' : 'bg-emerald-700 hover:bg-emerald-600'"
          >
            {{ isSendingDirect ? 'در حال ارسال...' : `ارسال مستقیم با ربات ${sendChannel === 'telegram' ? 'تلگرام' : 'بله'}` }}
          </button>
          <button
            type="button"
            @click="copyMessage"
            class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
          >
            کپی
          </button>
        </div>
      </div>
    </div>

    <!-- Granular Event Rule Modal -->
    <div
      v-if="editingEventKey"
      class="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      @click.self="editingEventKey = null"
    >
      <div class="w-full max-w-2xl rounded-3xl bg-white border border-slate-200 shadow-2xl p-4 sm:p-6 space-y-5 max-h-[90dvh] overflow-y-auto">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div>
            <h3 class="text-base font-bold text-slate-900">
              تنظیمات دقیق رویداد: {{ eventDefinitions.find(e => e.key === editingEventKey)?.title }}
            </h3>
            <p class="text-xs text-slate-500 mt-0.5">سفارشی‌سازی قالب پیام، متغیرها، فیلدهای ارسالی و گیرندگان اختصاصی</p>
          </div>
          <button type="button" @click="editingEventKey = null" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer">
            بستن
          </button>
        </div>

        <!-- Template & Variables -->
        <div class="space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label class="text-sm font-bold text-slate-800">قالب پیام ارسالی:</label>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="v in ['{name}', '{phone}', '{product}', '{quantity}', '{timeSlot}', '{notes}', '{page}', '{status}', '{device}', '{time}']"
                :key="v"
                type="button"
                @click="insertRuleVar(editingEventKey, v)"
                class="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200 font-mono text-[11px] cursor-pointer"
                dir="ltr"
              >
                + {{ v }}
              </button>
            </div>
          </div>
          <textarea
            v-model="getEventRule(editingEventKey).template"
            rows="6"
            class="w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-base sm:text-sm leading-relaxed focus:border-najmgreen focus:outline-none"
          />
        </div>

        <!-- Included Fields -->
        <div class="space-y-2">
          <label class="block text-sm font-bold text-slate-800">فیلدهای مجاز در پیام:</label>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <label
              v-for="f in eventFieldCatalog"
              :key="f.key"
              class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <input
                type="checkbox"
                :checked="getEventRule(editingEventKey).fields.includes(f.key)"
                @change="toggleRuleField(editingEventKey, f.key)"
                class="accent-emerald-600 w-4 h-4"
              />
              <span>{{ f.label }}</span>
            </label>
          </div>
        </div>

        <!-- Inline Buttons & Target Routing -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <label class="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-bold text-slate-800 cursor-pointer">
            <input v-model="getEventRule(editingEventKey).includeButtons" type="checkbox" class="accent-emerald-600 w-4 h-4" />
            <span>ارسال دکمه‌های شیشه‌ای پیگیری (تماس/پاسخ نداد)</span>
          </label>

          <div class="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
            <div class="text-xs font-bold text-slate-800">گیرنده‌های اختصاصی (خالی = همه گیرنده‌ها):</div>
            <div v-if="botConfig.targets.length === 0" class="text-[11px] text-slate-400">هنوز گیرنده‌ای تعریف نشده است.</div>
            <div v-else class="flex flex-wrap gap-1.5">
              <label
                v-for="t in botConfig.targets"
                :key="t.id"
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold cursor-pointer"
              >
                <input
                  type="checkbox"
                  :checked="getEventRule(editingEventKey).targetIds.includes(t.id)"
                  @change="toggleRuleTarget(editingEventKey, t.id)"
                  class="accent-emerald-600"
                />
                <span>{{ t.label }}</span>
              </label>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            @click="editingEventKey = null; saveBotSettings()"
            class="px-5 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
          >
            تأیید و ذخیره تنظیمات رویداد
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'

definePageMeta({
  layout: 'dash'
})

import DashSelect from '~/components/dash/DashSelect.vue'

const activeSection = ref<'bots' | 'whatsapp'>('bots')

const eventDefinitions = [
  { key: 'new_lead', title: 'ثبت استعلام و فرم جدید', desc: 'ارسال مشخصات مشتری با دکمه‌های شیشه‌ای پیگیری' },
  { key: 'status_change', title: 'تغییر وضعیت در CRM', desc: 'اطلاع‌رسانی وقتی هماهنگ‌کننده وضعیت سفارش را عوض می‌کند' },
  { key: 'sales_handoff', title: 'کلیک تماس یا واتساپ', desc: 'وقتی کاربر روی شماره تماس یا واتساپ کلیک می‌کند' },
  { key: 'dieline_download', title: 'دانلود قالب تیغ', desc: 'لاگ دانلود فایل‌های دی‌لاین از مرکز منابع' },
  { key: 'spec_configured', title: 'محاسبه‌گر ابعاد سه‌بعدی', desc: 'استفاده کاربر از محاسبه‌گر ابعاد جعبه' },
  { key: 'daily_digest', title: 'خلاصه روزانه آمار', desc: 'ارسال گزارش ترافیک ۲۴ ساعته (/stats)' },
  { key: 'ui_error', title: 'خطاهای فنی سایت', desc: 'گزارش فوری خطاهای غیرمنتظره' }
] as const

import { useDashboardState } from '~/composables/useDashboardCache'

const botConfig = useDashboardState<any>('dash-messaging-bot-config', () => ({
  bale: { enabled: false, botToken: '', chatId: '' },
  telegram: { enabled: false, botToken: '', chatId: '' },
  whatsapp: { enabled: false, webhookUrl: '', defaultPhone: '09333204203' },
  targets: [],
  events: {
    new_lead: true,
    status_change: true,
    sales_handoff: false,
    dieline_download: false,
    spec_configured: false,
    daily_digest: false,
    ui_error: false
  }
}))

const botLogs = useDashboardState<any[]>('dash-messaging-bot-logs', () => [])
const lastTestResults = ref<any[]>([])
const isSavingBot = ref(false)
const isTestingBot = ref(false)

const discovered = reactive<Record<'bale' | 'telegram', { loading: boolean; error: string; webhookWarning: string; botInfo: any; chats: any[] }>>({
  bale: { loading: false, error: '', webhookWarning: '', botInfo: null, chats: [] },
  telegram: { loading: false, error: '', webhookWarning: '', botInfo: null, chats: [] }
})

const chatsManagerRef = ref<any>(null)
const webhooks = ref<{ telegram: any; bale: any }>({ telegram: null, bale: null })

function onWebhooksLoaded(wh: any) {
  webhooks.value = wh || { telegram: null, bale: null }
}

function onChildToast(text: string, isError = false) {
  window.dispatchEvent(new CustomEvent('toast', { detail: { type: isError ? 'error' : 'success', text } }))
}

const newTarget = ref<{ platform: 'bale' | 'telegram'; label: string; chatId: string }>({
  platform: 'bale',
  label: '',
  chatId: ''
})

async function loadBotConfig() {
  try {
    const res: any = await $fetch('/api/admin/bot/config')
    if (res?.ok && res.config) {
      botConfig.value = res.config
      if (!messageBody.value && Array.isArray(res.config.templates) && res.config.templates[0]) {
        selectTemplate(res.config.templates[0])
      }
    }
    if (Array.isArray(res?.logs)) {
      botLogs.value = res.logs
    }
  } catch {}
}

function onKeyDownEsc(e: KeyboardEvent) {
  if (e.key === 'Escape' && editingEventKey.value) {
    editingEventKey.value = null
  }
}

onMounted(() => {
  loadBotConfig()
  window.addEventListener('keydown', onKeyDownEsc)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDownEsc)
})

async function runDiscover(platform: 'bale' | 'telegram') {
  const state = discovered[platform]
  state.loading = true
  state.error = ''
  state.webhookWarning = ''
  try {
    const token = botConfig.value[platform].botToken
    const res: any = await $fetch('/api/admin/bot/discover', {
      method: 'POST',
      body: { platform, botToken: token }
    })
    if (res?.ok) {
      state.botInfo = res.botInfo
      state.chats = res.chats || []
      state.webhookWarning = res.webhookWarning || ''
      if (res.webhookInfo) {
        webhooks.value = { ...webhooks.value, [platform]: res.webhookInfo }
      }
      chatsManagerRef.value?.loadChats?.()
      if (state.chats.length === 0 && !state.webhookWarning) {
        state.webhookWarning = 'هنوز چتی ثبت نشده؛ کافی است یک پیام یا /start به ربات ارسال کنید تا بلافاصله در لیست زیر ظاهر شود.'
      }
    } else {
      state.error = res?.error || 'بررسی توکن ناموفق بود.'
    }
  } catch {
    state.error = 'خطا در ارتباط با سرور پیام‌رسان.'
  } finally {
    state.loading = false
  }
}

function addTargetFromDiscovery(platform: 'bale' | 'telegram', chat: { chatId: string; title: string }) {
  const exists = botConfig.value.targets.some((t: any) => t.platform === platform && t.chatId === chat.chatId)
  if (exists) return
  botConfig.value.targets.push({
    id: `${platform}-${Date.now()}`,
    platform,
    label: chat.title,
    chatId: chat.chatId,
    enabled: true
  })
  botConfig.value[platform].enabled = true
  if (!botConfig.value[platform].chatId) {
    botConfig.value[platform].chatId = chat.chatId
  }
  window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: `«${chat.title}» به گیرنده‌ها اضافه شد. ذخیره تغییرات را بزنید.` } }))
}

function addManualTarget() {
  if (!newTarget.value.chatId.trim()) return
  botConfig.value.targets.push({
    id: `${newTarget.value.platform}-${Date.now()}`,
    platform: newTarget.value.platform,
    label: newTarget.value.label.trim() || newTarget.value.chatId.trim(),
    chatId: newTarget.value.chatId.trim(),
    enabled: true
  })
  newTarget.value.label = ''
  newTarget.value.chatId = ''
}

function removeTarget(idx: number) {
  botConfig.value.targets.splice(idx, 1)
}

async function saveBotSettings() {
  isSavingBot.value = true
  try {
    const res: any = await $fetch('/api/admin/bot/config', {
      method: 'POST',
      body: botConfig.value
    })
    if (res?.ok) {
      window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'تنظیمات ربات با موفقیت ذخیره شد.' } }))
    }
  } catch {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: 'خطا در ذخیره تنظیمات ربات.' } }))
  } finally {
    isSavingBot.value = false
  }
}

async function sendTestBotPing() {
  isTestingBot.value = true
  lastTestResults.value = []
  try {
    await saveBotSettings()
    const res: any = await $fetch('/api/admin/bot/test', { method: 'POST' })
    lastTestResults.value = Array.isArray(res?.results) ? res.results : []
    if (Array.isArray(res?.logs)) botLogs.value = res.logs
    if (res?.ok) {
      window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'تست ارسال موفق بود. جزئیات در جدول نمایش داده شد.' } }))
    } else {
      window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: res?.error || 'ارسال به یک یا چند گیرنده ناموفق بود.' } }))
    }
  } catch {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: 'ارسال تست ناموفق بود.' } }))
  } finally {
    isTestingBot.value = false
  }
}

async function registerWebhook(platform: 'bale' | 'telegram') {
  await saveBotSettings()
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://chapenajm.com'
  const webhookUrl = `${origin}/api/bot/webhook`
  try {
    const res: any = await $fetch('/api/admin/bot/register-webhook', {
      method: 'POST',
      body: { platform, webhookUrl }
    })
    if (res?.ok) {
      window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: `وب‌هوک ${platform === 'bale' ? 'بله' : 'تلگرام'} ثبت شد.` } }))
      chatsManagerRef.value?.loadChats?.()
    } else {
      window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: res?.error || 'ثبت وب‌هوک ناموفق بود.' } }))
    }
  } catch {
    window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', text: 'خطا در ارتباط با سرور ربات.' } }))
  }
}

// Multi-channel quick sender & editable presets
const customerName = ref('مهندس حسینی')
const customerPhone = ref('09123456789')
const selectedTemplateId = ref('quote')
const editingPresetId = ref<string | null>(null)
const sendChannel = ref<'telegram' | 'bale' | 'whatsapp'>('telegram')
const directChatId = ref('')
const isSendingDirect = ref(false)
const directSendResult = ref<any>(null)
const messageBody = ref('')

const channelTargets = computed(() =>
  (botConfig.value.targets || []).filter((t: any) => t.platform === sendChannel.value)
)

function selectTemplate(tpl: any) {
  selectedTemplateId.value = tpl.id
  messageBody.value = (tpl.text || '').replace(/\[نام\]/g, customerName.value || 'مشتری')
}

function addNewPreset() {
  const id = `tpl-${Date.now()}`
  const item = { id, title: 'پریست جدید', tag: 'عمومی', text: 'سلام [نام] عزیز،\n' }
  if (!Array.isArray(botConfig.value.templates)) botConfig.value.templates = []
  botConfig.value.templates.unshift(item)
  editingPresetId.value = id
  selectTemplate(item)
}

async function savePresetEdits(tpl: any) {
  editingPresetId.value = null
  selectTemplate(tpl)
  await saveBotSettings()
}

async function deletePreset(idx: number) {
  botConfig.value.templates.splice(idx, 1)
  await saveBotSettings()
}

async function sendDirectViaBot() {
  if (!directChatId.value.trim() || !messageBody.value.trim()) return
  isSendingDirect.value = true
  directSendResult.value = null
  try {
    await saveBotSettings()
    const res: any = await $fetch('/api/admin/bot/send', {
      method: 'POST',
      body: {
        platform: sendChannel.value,
        chatId: directChatId.value.trim(),
        text: messageBody.value
      }
    })
    directSendResult.value = res
    if (Array.isArray(res?.logs)) botLogs.value = res.logs
  } catch {
    directSendResult.value = { ok: false, error: 'خطا در ارسال پیام' }
  } finally {
    isSendingDirect.value = false
  }
}

const cleanPhone = computed(() => (customerPhone.value || '').trim().replace(/^0/, '98'))
function openWhatsApp() {
  if (!cleanPhone.value) return
  window.open(`https://wa.me/${cleanPhone.value}?text=${encodeURIComponent(messageBody.value)}`, '_blank')
}
function copyMessage() {
  navigator.clipboard?.writeText(messageBody.value)
  window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'متن کپی شد.' } }))
}

const editingEventKey = ref<string | null>(null)
const eventFieldCatalog = [
  { key: 'name', label: 'نام مشتری' },
  { key: 'phone', label: 'شماره تماس' },
  { key: 'product', label: 'محصول / موضوع' },
  { key: 'quantity', label: 'تیراژ / تعداد' },
  { key: 'timeSlot', label: 'بازه تماس' },
  { key: 'mockup', label: 'درخواست ماکت ۳D' },
  { key: 'page', label: 'صفحه مبدأ' },
  { key: 'status', label: 'وضعیت CRM' },
  { key: 'device', label: 'دستگاه کاربر' },
  { key: 'notes', label: 'توضیحات / جزئیات' }
]

const defaultRuleTemplates: Record<string, { template: string; fields: string[]; includeButtons: boolean }> = {
  new_lead: {
    template: '🟢 استعلام / درخواست جدید\n👤 مشتری: {name}\n📱 تلفن: {phone}\n📦 محصول: {product}\n🔢 تیراژ: {quantity}\n⏰ زمان تماس: {timeSlot}\n📝 توضیحات: {notes}',
    fields: ['name', 'phone', 'product', 'quantity', 'timeSlot', 'mockup', 'page', 'notes'],
    includeButtons: true
  },
  status_change: {
    template: '🔄 تغییر وضعیت در CRM\n👤 مشتری: {name}\n📌 وضعیت جدید: {status}\n📝 یادداشت: {notes}',
    fields: ['name', 'phone', 'status', 'notes'],
    includeButtons: false
  },
  sales_handoff: {
    template: '📞 کلیک تماس / واتساپ\n🔗 مسیر: {page}\n📱 دستگاه: {device}\n🕒 زمان: {time}',
    fields: ['page', 'device'],
    includeButtons: false
  },
  dieline_download: {
    template: '📐 دانلود قالب تیغ\n📄 فایل: {product}\n🔗 صفحه: {page}\n🕒 زمان: {time}',
    fields: ['product', 'page'],
    includeButtons: false
  },
  spec_configured: {
    template: '🧊 محاسبه‌گر ابعاد سه‌بعدی\n📦 ابعاد/مدل: {product}\n🔗 صفحه: {page}',
    fields: ['product', 'page', 'device'],
    includeButtons: false
  },
  daily_digest: {
    template: '📊 خلاصه روزانه آمار سایت\n👥 نشست‌ها: {quantity}\n📄 بازدید صفحات: {page}',
    fields: ['quantity', 'page'],
    includeButtons: false
  },
  ui_error: {
    template: '⚠️ خطای فنی سایت\n🔗 صفحه: {page}\n📝 جزئیات: {notes}',
    fields: ['page', 'notes', 'device'],
    includeButtons: false
  }
}

function getEventRule(key: string) {
  if (!botConfig.value.eventRules) botConfig.value.eventRules = {}
  if (!botConfig.value.eventRules[key]) {
    const def = defaultRuleTemplates[key] || { template: '', fields: ['name', 'phone'], includeButtons: false }
    botConfig.value.eventRules[key] = {
      template: def.template,
      fields: [...def.fields],
      includeButtons: def.includeButtons,
      targetIds: []
    }
  }
  return botConfig.value.eventRules[key]
}

function openEventRuleModal(key: string) {
  getEventRule(key)
  editingEventKey.value = key
}

function toggleRuleField(key: string, fieldKey: string) {
  const rule = getEventRule(key)
  const idx = rule.fields.indexOf(fieldKey)
  if (idx >= 0) rule.fields.splice(idx, 1)
  else rule.fields.push(fieldKey)
}

function toggleRuleTarget(key: string, targetId: string) {
  const rule = getEventRule(key)
  const idx = rule.targetIds.indexOf(targetId)
  if (idx >= 0) rule.targetIds.splice(idx, 1)
  else rule.targetIds.push(targetId)
}

function insertRuleVar(key: string, token: string) {
  const rule = getEventRule(key)
  rule.template = (rule.template ? rule.template + ' ' : '') + token
}
</script>
