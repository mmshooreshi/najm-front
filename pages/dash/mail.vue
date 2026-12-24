<template>
  <div class="space-y-5 font-d4" dir="rtl">
    <!-- Top Header -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <h1 class="text-xl sm:text-2xl font-bold text-slate-900">ایمیل سازمانی</h1>
        <span
          v-if="mailStatus"
          class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border"
          :class="mailStatus.complete
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : 'bg-amber-50 text-amber-700 border-amber-200'"
        >
          <span class="w-2 h-2 rounded-full" :class="mailStatus.complete ? 'bg-emerald-500' : 'bg-amber-500'" />
          {{ mailStatus.complete ? 'متصل و آماده' : 'نیازمند تکمیل راه‌اندازی' }}
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          @click="showSettings = !showSettings"
          class="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
        >
          <AdminIcon name="cog" class="w-4 h-4" />
          <span>{{ showSettings ? 'بستن تنظیمات سرور' : 'تنظیمات سرور' }}</span>
        </button>

        <a
          :href="config.webmailUrl || 'https://webmail.chapenajm.com'"
          target="_blank"
          rel="noopener"
          class="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-bold flex items-center gap-2 transition-colors"
        >
          <AdminIcon name="external-link" class="w-4 h-4" />
          <span>وب‌میل</span>
        </a>

        <button
          @click="openCompose()"
          class="px-4 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
        >
          <AdminIcon name="mail" class="w-4 h-4" />
          <span>ارسال ایمیل جدید</span>
        </button>
      </div>
    </div>

    <!-- Setup Wizard (Only shows incomplete steps prominently; auto-hides when complete!) -->
    <div v-if="showWizard" class="rounded-3xl bg-white border border-slate-200 p-6 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div class="flex flex-wrap items-center gap-3">
          <h2 class="text-base font-bold text-slate-900">وضعیت اتصال سرور ایمیل</h2>
          <div v-if="mailStatus" class="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span v-if="mailStatus.steps?.dns?.ok" class="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">✓ DNS تکمیل</span>
            <span v-if="mailStatus.steps?.server?.ok" class="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">✓ سرور Stalwart آنلاین</span>
            <span v-if="mailStatus.steps?.auth?.ok" class="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">✓ صندوق متصل</span>
          </div>
        </div>
        <button
          @click="refreshStatus"
          :disabled="statusLoading"
          class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
        >
          {{ statusLoading ? 'در حال بررسی...' : 'بررسی مجدد' }}
        </button>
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
              <input v-model="config.jmapUrl" type="text" dir="ltr" class="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono focus:border-najmgreen focus:outline-none" />
            </div>
            <div class="space-y-1">
              <label class="text-xs font-bold text-slate-700">Webmail URL</label>
              <input v-model="config.webmailUrl" type="text" dir="ltr" class="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono focus:border-najmgreen focus:outline-none" />
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 space-y-3" :class="mailStatus?.steps?.dns?.ok ? 'lg:col-span-2' : ''">
          <div class="text-sm font-bold text-slate-900">صندوق پیش‌فرض و گذرواژه</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="text-xs font-bold text-slate-700">ایمیل اصلی</label>
              <input v-model="config.primaryEmail" type="email" dir="ltr" class="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono focus:border-najmgreen focus:outline-none" />
            </div>
            <div class="space-y-1">
              <label class="text-xs font-bold text-slate-700">گذرواژه پیش‌فرض</label>
              <input
                v-model="config.password"
                type="password"
                dir="ltr"
                :placeholder="config.hasPassword ? '•••••••• (ذخیره شده)' : 'گذرواژه را وارد کنید'"
                class="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono focus:border-najmgreen focus:outline-none"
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

    <!-- Mailbox Selector & Per-Mailbox Config Bar -->
    <div class="rounded-2xl bg-white border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2">
        <button
          v-for="mb in mailboxes"
          :key="mb"
          @click="selectMailbox(mb)"
          class="px-3.5 py-2 rounded-xl text-sm font-mono font-bold transition-all cursor-pointer"
          :class="activeMailbox === mb ? 'bg-najmgreen text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'"
          dir="ltr"
        >
          {{ mb }}
        </button>

        <button
          type="button"
          @click="openMailboxModal(activeMailbox)"
          class="px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer transition"
          title="تنظیم گذرواژه، نام فرستنده و امضای این ایمیل"
        >
          <AdminIcon name="cog" class="w-3.5 h-3.5" />
          <span>تنظیمات این صندوق</span>
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <input
          v-model="mailSearch"
          type="text"
          placeholder="جستجو در ایمیل‌ها..."
          class="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:border-najmgreen focus:outline-none w-44"
        />
        <button
          @click="unreadOnly = !unreadOnly"
          class="h-9 px-3 rounded-xl text-xs font-bold border transition cursor-pointer"
          :class="unreadOnly ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-600'"
        >
          خوانده‌نشده
        </button>
        <button
          @click="loadInbox"
          :disabled="loadingInbox"
          class="h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
        >
          {{ loadingInbox ? 'دریافت...' : 'بروزرسانی' }}
        </button>
      </div>
    </div>

    <!-- Inbox + Reader Split -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <!-- Message List -->
      <div class="lg:col-span-5 rounded-3xl bg-white border border-slate-200 overflow-hidden flex flex-col min-h-[540px]">
        <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <span class="text-sm font-bold text-slate-800" dir="ltr">{{ activeMailbox }}</span>
          <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">{{ filteredMessages.length }}</span>
        </div>

        <div v-if="inboxError" class="p-8 text-center my-auto space-y-3">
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
          پیامی یافت نشد.
        </div>

        <div v-else class="divide-y divide-slate-100 overflow-y-auto max-h-[580px]">
          <button
            v-for="msg in filteredMessages"
            :key="msg.id"
            @click="selectedMessage = msg"
            class="w-full text-right p-4 hover:bg-slate-50 transition-colors space-y-1.5 cursor-pointer"
            :class="selectedMessage?.id === msg.id ? 'bg-emerald-50/60' : ''"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-sm font-bold text-slate-900 truncate">{{ msg.from }}</span>
              <span class="text-xs text-slate-400 shrink-0" dir="ltr">{{ formatMailDate(msg.receivedAt) }}</span>
            </div>
            <div class="text-sm font-bold truncate" :class="msg.unread ? 'text-najmgreen' : 'text-slate-700'">
              {{ msg.subject }}
            </div>
            <p class="text-xs text-slate-500 line-clamp-1">{{ msg.preview }}</p>
          </button>
        </div>
      </div>

      <!-- Reader Pane -->
      <div class="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-6 min-h-[540px] flex flex-col">
        <template v-if="selectedMessage">
          <div class="border-b border-slate-100 pb-4 space-y-2">
            <h2 class="text-lg font-bold text-slate-900">{{ selectedMessage.subject }}</h2>
            <div class="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
              <span>از: <strong class="text-slate-800" dir="ltr">{{ selectedMessage.fromEmail || selectedMessage.from }}</strong></span>
              <span dir="ltr">{{ formatMailDate(selectedMessage.receivedAt) }}</span>
            </div>
            <div v-if="selectedMessage.to" class="text-xs text-slate-400" dir="ltr">
              To: {{ selectedMessage.to }} <span v-if="selectedMessage.cc">· CC: {{ selectedMessage.cc }}</span>
            </div>
          </div>
          <div class="py-5 text-base text-slate-700 leading-relaxed whitespace-pre-wrap flex-1 overflow-y-auto">
            {{ selectedMessage.body || selectedMessage.preview }}
          </div>
          <div class="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              @click="openCompose('', `Fwd: ${selectedMessage.subject}`, `\n\n--- پیام هدایت‌شده ---\nاز: ${selectedMessage.fromEmail || selectedMessage.from}\n\n${selectedMessage.body || selectedMessage.preview}`)"
              class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold transition-colors cursor-pointer"
            >
              هدایت (Forward)
            </button>
            <button
              @click="openCompose(selectedMessage.fromEmail, `Re: ${selectedMessage.subject}`)"
              class="px-5 py-2.5 rounded-xl bg-najmgreen hover:bg-emerald-700 text-white text-sm font-bold transition-colors cursor-pointer"
            >
              پاسخ به این ایمیل
            </button>
          </div>
        </template>
        <div v-else class="m-auto text-center space-y-2 text-slate-400">
          <AdminIcon name="mail" class="w-10 h-10 mx-auto opacity-30" />
          <p class="text-sm">یک ایمیل را از فهرست انتخاب کنید</p>
        </div>
      </div>
    </div>

    <!-- Per-Mailbox Configuration Modal -->
    <div
      v-if="mailboxModalOpen"
      class="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      @click.self="mailboxModalOpen = false"
    >
      <div class="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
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
            <input v-model="mailboxDraft.displayName" type="text" placeholder="مثلاً: واحد فروش مجتمع چاپ نجم" class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:border-najmgreen focus:outline-none" />
          </div>
          <div class="space-y-1">
            <label class="text-xs font-bold text-slate-700">گذرواژه اختصاصی این صندوق</label>
            <input v-model="mailboxDraft.password" type="password" dir="ltr" placeholder="در صورت خالی بودن از گذرواژه اصلی استفاده می‌شود" class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono focus:border-najmgreen focus:outline-none" />
          </div>
          <div class="space-y-1">
            <label class="text-xs font-bold text-slate-700">امضای خودکار ایمیل (Signature)</label>
            <textarea v-model="mailboxDraft.signature" rows="3" placeholder="با احترام، مجتمع چاپ و بسته‌بندی نجم | ۰۲۱-۶۶۷۹۷۹۱۱" class="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm leading-relaxed focus:border-najmgreen focus:outline-none" />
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

    <!-- Spacious Rich-Text Compose Modal -->
    <div
      v-if="composeOpen"
      class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      @click.self="composeOpen = false"
    >
      <div class="w-full max-w-4xl rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7 space-y-4 max-h-[92vh] flex flex-col">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3.5 shrink-0">
          <div class="flex items-center gap-3">
            <h3 class="text-lg font-bold text-slate-900">نوشتن و ارسال ایمیل</h3>
            <span class="text-xs text-slate-400">Esc برای بستن</span>
          </div>
          <button @click="composeOpen = false" class="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
            بستن
          </button>
        </div>

        <div class="space-y-3 overflow-y-auto flex-1 pr-0.5">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="text-xs font-bold text-slate-700">فرستنده</label>
              <DashSelect v-model="compose.from" dir="ltr" :options="mailboxes" />
            </div>
            <div class="space-y-1">
              <div class="flex items-center justify-between">
                <label class="text-xs font-bold text-slate-700">گیرنده</label>
                <button type="button" @click="showCcBcc = !showCcBcc" class="text-xs font-bold text-najmgreen hover:underline cursor-pointer">
                  {{ showCcBcc ? 'بستن CC / BCC' : '+ افزودن CC / BCC' }}
                </button>
              </div>
              <input v-model="compose.to" type="email" dir="ltr" placeholder="client@example.com" class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono focus:border-najmgreen focus:outline-none" />
            </div>
          </div>

          <div v-if="showCcBcc" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="text-xs font-bold text-slate-700">رونوشت (CC)</label>
              <input v-model="compose.cc" type="text" dir="ltr" placeholder="a@domain.com, b@domain.com" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono" />
            </div>
            <div class="space-y-1">
              <label class="text-xs font-bold text-slate-700">رونوشت مخفی (BCC)</label>
              <input v-model="compose.bcc" type="text" dir="ltr" placeholder="c@domain.com" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono" />
            </div>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-bold text-slate-700">موضوع ایمیل</label>
            <input v-model="compose.subject" type="text" placeholder="موضوع پیام را بنویسید..." class="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:border-najmgreen focus:outline-none" />
          </div>

          <!-- Writing Toolbar & Presets -->
          <div class="rounded-2xl border border-slate-200 overflow-hidden bg-white">
            <div class="px-3 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1">
                <button type="button" @click="execFmt('bold')" class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold cursor-pointer">B</button>
                <button type="button" @click="execFmt('italic')" class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs italic font-bold cursor-pointer">I</button>
                <button type="button" @click="execFmt('insertUnorderedList')" class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold cursor-pointer">• فهرست</button>
                <button type="button" @click="insertLinkFmt" class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold cursor-pointer">🔗 لینک</button>
                <button type="button" @click="composeDir = composeDir === 'rtl' ? 'ltr' : 'rtl'" class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold cursor-pointer">
                  جهت: {{ composeDir.toUpperCase() }}
                </button>
              </div>

              <div class="flex flex-wrap items-center gap-1.5">
                <button
                  v-for="tpl in mailTemplates"
                  :key="tpl.title"
                  type="button"
                  @click="applyMailTemplate(tpl)"
                  class="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold cursor-pointer"
                >
                  + {{ tpl.title }}
                </button>
                <button
                  type="button"
                  @click="appendSignature"
                  class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  + درج امضا
                </button>
              </div>
            </div>

            <div
              ref="composeEditorRef"
              contenteditable="true"
              :dir="composeDir"
              class="min-h-[240px] max-h-[340px] overflow-y-auto p-4 text-sm sm:text-base text-slate-800 leading-relaxed focus:outline-none"
              @input="syncEditorBody"
            ></div>
          </div>
        </div>

        <div class="flex items-center justify-between pt-3 border-t border-slate-100 shrink-0">
          <span class="text-xs font-bold text-emerald-700">{{ sendFeedback }}</span>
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
</template>

<script setup lang="ts">
import DashSelect from '~/components/dash/DashSelect.vue'

definePageMeta({ layout: 'dash' })

const showSettings = ref(false)
const savingConfig = ref(false)
const statusLoading = ref(false)
const statusMsg = ref('')
const loadingInbox = ref(false)
const inboxError = ref('')
const messages = ref<any[]>([])
const selectedMessage = ref<any>(null)
const mailStatus = ref<any>(null)
const mailSearch = ref('')
const unreadOnly = ref(false)

const config = reactive<any>({
  jmapUrl: 'https://mail.chapenajm.com/jmap',
  webmailUrl: 'https://webmail.chapenajm.com',
  primaryEmail: 'info@chapenajm.com',
  password: '',
  hasPassword: false,
  mailboxes: ['info@chapenajm.com', 'sales@chapenajm.com', 'noreply@chapenajm.com', 'postmaster@chapenajm.com'],
  mailboxConfigs: {}
})

const activeMailbox = ref('info@chapenajm.com')
const mailboxes = computed(() => config.mailboxes)
const showWizard = computed(() => showSettings.value || (mailStatus.value && !mailStatus.value.complete))

const filteredMessages = computed(() => {
  const q = mailSearch.value.trim().toLowerCase()
  return messages.value.filter((m) => {
    if (unreadOnly.value && !m.unread) return false
    if (!q) return true
    return (
      String(m.subject || '').toLowerCase().includes(q) ||
      String(m.from || '').toLowerCase().includes(q) ||
      String(m.fromEmail || '').toLowerCase().includes(q) ||
      String(m.preview || '').toLowerCase().includes(q)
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

// Spacious Rich Compose
const composeOpen = ref(false)
const showCcBcc = ref(false)
const sending = ref(false)
const sendFeedback = ref('')
const composeDir = ref<'rtl' | 'ltr'>('rtl')
const composeEditorRef = ref<HTMLElement | null>(null)
const compose = reactive({
  from: 'info@chapenajm.com',
  to: '',
  cc: '',
  bcc: '',
  subject: '',
  body: '',
  htmlBody: ''
})

const mailTemplates = [
  {
    title: 'ارسال پیش‌فاکتور',
    subject: 'ارسال پیش‌فاکتور چاپ و بسته‌بندی — چاپ نجم',
    body: 'سلام و وقت بخیر،\nپیش‌فاکتور سفارش بسته‌بندی درخواستی شما بر اساس تیراژ و متریال مشخص‌شده آماده گردیده است.\nلطفاً پس از بررسی، جهت تایید نهایی با واحد فروش در ارتباط باشید.'
  },
  {
    title: 'پاسخ استعلام',
    subject: 'پاسخ استعلام قیمت و زمان تحویل — چاپ نجم',
    body: 'سلام و احترام،\nدرخواست شما در مجتمع چاپ و بسته‌بندی نجم بررسی شد. همکاران ما جهت هماهنگی جزئیات فنی و ارسال نمونه با شما تماس خواهند گرفت.'
  }
]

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
      if (!config.mailboxes.includes(activeMailbox.value)) {
        activeMailbox.value = res.config.primaryEmail || 'info@chapenajm.com'
      }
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

async function loadInbox() {
  loadingInbox.value = true
  inboxError.value = ''
  try {
    const res: any = await $fetch('/api/admin/mail/inbox', {
      query: { mailbox: activeMailbox.value }
    })
    if (res?.ok) {
      messages.value = res.messages || []
      selectedMessage.value = messages.value[0] || null
    } else {
      messages.value = []
      selectedMessage.value = null
      inboxError.value = res?.error || 'دریافت ایمیل ناموفق بود.'
    }
  } catch {
    inboxError.value = 'خطا در ارتباط با سرور ایمیل.'
  } finally {
    loadingInbox.value = false
  }
}

function selectMailbox(mb: string) {
  activeMailbox.value = mb
  selectedMessage.value = null
  loadInbox()
}

function openCompose(to = '', subject = '', initialBody = '') {
  compose.from = activeMailbox.value
  compose.to = to
  compose.cc = ''
  compose.bcc = ''
  compose.subject = subject
  compose.body = initialBody
  compose.htmlBody = ''
  sendFeedback.value = ''
  composeOpen.value = true
  nextTick(() => {
    if (composeEditorRef.value) {
      composeEditorRef.value.innerText = initialBody
      syncEditorBody()
    }
  })
}

function syncEditorBody() {
  if (!composeEditorRef.value) return
  compose.body = composeEditorRef.value.innerText || ''
  compose.htmlBody = composeEditorRef.value.innerHTML || ''
}

function execFmt(cmd: string, val?: string) {
  document.execCommand(cmd, false, val)
  syncEditorBody()
}

function insertLinkFmt() {
  const url = window.prompt('آدرس لینک (https://...):', 'https://chapenajm.com')
  if (url) execFmt('createLink', url)
}

function applyMailTemplate(tpl: { subject: string; body: string }) {
  if (!compose.subject) compose.subject = tpl.subject
  if (composeEditorRef.value) {
    composeEditorRef.value.innerText = tpl.body
    syncEditorBody()
  }
}

function appendSignature() {
  const sig = config.mailboxConfigs?.[compose.from]?.signature || 'با احترام،\nمجتمع چاپ و بسته‌بندی نجم | ۰۲۱-۶۶۷۹۷۹۱۱'
  if (composeEditorRef.value) {
    composeEditorRef.value.innerText = (composeEditorRef.value.innerText || '').trimEnd() + '\n\n' + sig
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
      sendFeedback.value = 'ایمیل با موفقیت ارسال شد.'
      setTimeout(() => { composeOpen.value = false }, 700)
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
    else if (composeOpen.value) composeOpen.value = false
  }
}

onMounted(async () => {
  window.addEventListener('keydown', onKeyDownEsc)
  await loadConfig()
  await Promise.all([refreshStatus(), loadInbox()])
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDownEsc)
})
</script>
