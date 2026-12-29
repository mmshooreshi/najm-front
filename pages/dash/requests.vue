<!-- pages/dash/requests.vue -->
<template>
  <div class="space-y-4 font-d4 text-slate-900">
    <!-- Compact Header + Refresh -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-lg sm:text-xl font-bold text-slate-900">مدیریت استعلام‌ها و لیدهای مشتریان</h2>
        <p class="text-xs text-slate-500 mt-0.5">پیگیری سریع تماس‌ها، ثبت تماس بی‌پاسخ، پیامک و یادداشت تیم فروش</p>
      </div>

      <div class="flex flex-wrap items-center gap-2 self-start">
        <button
          type="button"
          @click="openCreateProjectModal"
          class="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition cursor-pointer"
        >
          <AdminIcon name="plus" class="w-3.5 h-3.5" />
          <span>تشکیل پروژه حضوری</span>
        </button>

        <!-- List / Calendar View Toggle -->
        <div class="p-1 rounded-xl bg-slate-100 border border-slate-200 flex items-center gap-0.5 text-xs">
          <button
            type="button"
            class="h-7 px-3 rounded-lg font-bold transition cursor-pointer"
            :class="viewMode === 'list' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'"
            @click="viewMode = 'list'"
          >
            لیست
          </button>
          <button
            type="button"
            class="h-7 px-3 rounded-lg font-bold transition cursor-pointer"
            :class="viewMode === 'calendar' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'"
            @click="viewMode = 'calendar'"
          >
            تقویم
          </button>
        </div>

        <button
          type="button"
          @click="loadRequests"
          :disabled="loading"
          class="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200 transition cursor-pointer"
        >
          <AdminIcon name="refresh" class="w-3.5 h-3.5" :class="loading ? 'animate-spin' : ''" />
          <span>بروزرسانی</span>
        </button>
      </div>
    </div>

    <!-- Unified Filter & Search Bar -->
    <div class="p-3 rounded-2xl bg-white border border-slate-200 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 text-xs">
      <div class="flex items-center gap-1 overflow-x-auto p-1 rounded-xl bg-slate-100/80 custom-scrollbar">
        <button
          type="button"
          @click="activeTab = 'mine'"
          class="px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap flex items-center gap-1.5"
          :class="activeTab === 'mine' ? 'bg-najmgreen text-white shadow-2xs' : 'text-emerald-800 hover:bg-white/70'"
        >
          <span>ارجاع به من ({{ myAssignedCount }})</span>
        </button>
        <button
          type="button"
          @click="activeTab = 'all'"
          class="px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap"
          :class="activeTab === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-900'"
        >
          همه ({{ activeRequestsCount }})
        </button>
        <button
          type="button"
          @click="activeTab = 'group:lead'"
          class="px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap"
          :class="activeTab === 'group:lead' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-500 hover:text-slate-900'"
        >
          فروش ({{ groupCount('lead') }})
        </button>
        <button
          type="button"
          @click="activeTab = 'group:mockup'"
          class="px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap"
          :class="activeTab === 'group:mockup' ? 'bg-white text-violet-700 shadow-2xs' : 'text-slate-500 hover:text-slate-900'"
        >
          ماکت ({{ groupCount('mockup') }})
        </button>
        <button
          type="button"
          @click="activeTab = 'group:production'"
          class="px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap"
          :class="activeTab === 'group:production' ? 'bg-white text-amber-700 shadow-2xs' : 'text-slate-500 hover:text-slate-900'"
        >
          تولید ({{ groupCount('production') }})
        </button>
        <button
          type="button"
          @click="activeTab = 'group:delivery'"
          class="px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap"
          :class="activeTab === 'group:delivery' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-500 hover:text-slate-900'"
        >
          تحویل ({{ groupCount('delivery') }})
        </button>
        <button
          type="button"
          @click="activeTab = 'archived'"
          class="px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap"
          :class="activeTab === 'archived' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-900'"
        >
          آرشیو ({{ archivedCount }})
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div class="relative flex-1 min-w-0 sm:min-w-[200px]">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="جستجوی نام، شماره، شرکت یا محصول..."
            class="w-full h-9 pr-8 pl-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
          />
          <AdminIcon name="search" class="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
        </div>

        <div class="w-full sm:w-48 shrink-0">
          <DashSelect
            v-model="dateFilter"
            size="sm"
            :options="[
              { value: 'all', label: 'همه تاریخ‌ها' },
              { value: 'today', label: `ثبت امروز (${todayCount})` },
              { value: 'unanswered_urgent', label: `پیگیری فوری (${urgentFollowUpCount})` }
            ]"
          />
        </div>
      </div>
    </div>

    <!-- Clean High-Density Lead List -->
    <div v-if="loading" class="p-14 text-center text-slate-500 text-xs bg-white rounded-2xl border border-slate-200">
      در حال بارگذاری استعلام‌ها...
    </div>

    <DashLeadCalendarView
      v-else-if="viewMode === 'calendar'"
      :leads="filteredRequests"
      @select-lead="openLeadFromCalendar"
    />

    <div v-else-if="filteredRequests.length === 0" class="p-14 text-center text-slate-500 text-xs bg-white rounded-2xl border border-slate-200">
      درخواستی با این فیلتر یافت نشد.
    </div>

    <div v-else class="space-y-2.5">
      <div
        v-for="req in filteredRequests"
        :key="req.id"
        @click="expandedId = expandedId === req.id ? null : req.id"
        class="rounded-2xl bg-white border border-slate-200 hover:border-slate-300 transition-colors duration-150 cursor-pointer group relative"
        :class="[
          expandedId === req.id ? 'border-slate-300 shadow-sm z-20' : '',
          openMenuCardId === req.id ? 'z-40' : 'z-0',
          justUpdatedId === req.id ? 'bg-emerald-50/40 border-emerald-200' : ''
        ]"
      >
        <div class="p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div class="flex items-start gap-3 min-w-0 flex-1">
            <div
              class="w-9 h-9 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 transition-transform group-hover:scale-105"
              :class="req.status === 'new' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : req.status === 'called_no_answer' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-slate-100 text-slate-700'"
            >
              {{ (req.name || 'م').charAt(0) }}
            </div>

            <div class="min-w-0 space-y-1 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-sm font-bold text-slate-900 group-hover:text-najmgreen transition-colors">{{ req.name || 'کاربر سایت' }}</span>
                <span v-if="req.company" class="text-xs text-slate-500">({{ req.company }})</span>
                <span v-if="req.source === 'in_person' || req.referer === 'مراجعه حضوری'" class="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200/80 text-[10px] font-bold">
                  حضوری
                </span>
                <span v-if="req.mockupRequested" class="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200/70 text-[10px] font-bold">
                  درخواست ماکت
                </span>
                <span
                  v-if="req.assignedToName"
                  class="px-2 py-0.5 rounded-md text-[10px] font-bold border"
                  :class="req.assignedTo === 'vojdani'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : req.assignedTo === 'berahmandpour'
                      ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                      : 'bg-sky-50 text-sky-800 border-sky-200'"
                >
                  نزد: {{ req.assignedToName }}
                </span>
                <span
                  v-if="getLastHandoffBadge(req)"
                  class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-[10px] font-bold"
                  :title="getLastHandoffBadge(req)?.note || ''"
                >
                  {{ getLastHandoffBadge(req)?.label }}
                </span>
                <span
                  v-if="req.reviewedBy?.length && !getLastHandoffBadge(req)"
                  class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold"
                >
                  دیده شده: {{ req.reviewedBy[req.reviewedBy.length - 1].name }}
                </span>
                <span v-if="req.archived" class="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 text-[10px] font-bold">
                  آرشیوشده
                </span>
                <span class="text-[11px] text-slate-400">{{ getRelativeTimeText(req) }}</span>
              </div>

              <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <a :href="`tel:${req.phone}`" @click.stop class="font-mono font-bold text-najmgreen hover:underline" dir="ltr">
                  {{ req.phone }}
                </a>
                <span class="font-medium text-slate-800">{{ formatCategory(req.category, req) }}</span>
                <span class="font-mono text-slate-500">{{ req.quantity || 'تیراژ نامشخص' }}</span>
                <span v-if="req.timeSlot" class="text-slate-500">{{ req.timeSlot }}</span>
                <span class="text-[11px] text-slate-400 font-mono">{{ req.created || formatDateTime(req.createdAt) }}</span>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-1.5 shrink-0 w-full lg:w-auto" @click.stop>
            <div class="w-full sm:w-44 shrink-0 relative flex items-center gap-1" @click="openMenuCardId = req.id" @focusout="closeMenuCard">
              <div class="flex-1 min-w-0">
                <DashStageCombobox
                  :model-value="req.status"
                  compact
                  align-left
                  :job-type="req.jobType"
                  :order-taker-id="req.orderTakerId"
                  :actor-id="currentActorId"
                  :is-super-admin="isSuperAdmin"
                  @select="(val: string) => quickRowStageSelect(req, val)"
                />
              </div>
              <button
                v-if="rowNextStep(req)"
                type="button"
                class="h-9 w-8 rounded-xl bg-emerald-50 hover:bg-najmgreen text-najmgreen hover:text-white border border-emerald-200 text-xs font-bold flex items-center justify-center shrink-0 transition cursor-pointer"
                :title="`مرحله بعد: ${rowNextStep(req)?.shortLabel}`"
                @click.stop="quickRowStageSelect(req, rowNextStep(req)!.stage)"
              >
                ←
              </button>
              <span
                v-if="savingStatusId === req.id"
                class="absolute -left-2 -top-2 w-4 h-4 rounded-full bg-white border border-emerald-300 flex items-center justify-center shadow-xs pointer-events-none"
                title="در حال ذخیره..."
              >
                <span class="w-2.5 h-2.5 rounded-full border-2 border-emerald-600 border-t-transparent animate-spin" />
              </span>
            </div>

            <a
              :href="`tel:${req.phone}`"
              class="h-9 sm:h-8 px-3 rounded-lg bg-najmgreen hover:bg-emerald-800 hover:scale-[1.03] active:scale-[0.98] text-white text-[11px] font-bold flex items-center transition"
            >
              تماس
            </a>

            <button
              type="button"
              @click="recordMissedCall(req)"
              class="h-9 sm:h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-rose-50 hover:border-rose-200 text-slate-700 hover:text-rose-700 border border-slate-200 text-[11px] font-bold transition cursor-pointer hover:scale-[1.03] active:scale-[0.98]"
            >
              بی‌پاسخ
            </button>

            <button
              type="button"
              @click="openSmsModal(req)"
              class="h-9 sm:h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-700 text-slate-700 border border-slate-200 text-[11px] font-bold transition cursor-pointer hover:scale-[1.03] active:scale-[0.98]"
            >
              پیامک
            </button>

            <a
              :href="getWhatsAppUrl(req)"
              target="_blank"
              rel="noopener"
              class="h-9 sm:h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:border-emerald-200 text-slate-700 hover:text-emerald-700 border border-slate-200 text-[11px] font-bold flex items-center transition hover:scale-[1.03] active:scale-[0.98]"
            >
              واتساپ
            </a>

            <template v-if="deleteConfirmId === req.id">
              <button
                type="button"
                @click="deleteRequest(req.id)"
                class="h-9 sm:h-8 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition cursor-pointer active:scale-[0.98]"
                title="تأیید حذف همیشگی این درخواست"
              >
                تأیید حذف
              </button>
              <button
                type="button"
                @click="deleteConfirmId = null"
                class="h-9 sm:h-8 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 text-[11px] font-bold transition cursor-pointer"
                title="انصراف"
              >
                انصراف
              </button>
            </template>
            <button
              v-else
              type="button"
              @click="deleteConfirmId = req.id"
              class="h-9 sm:h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-500 border border-slate-200 text-[11px] font-bold transition cursor-pointer hover:scale-[1.03] active:scale-[0.98]"
              title="حذف کامل درخواست از سیستم"
            >
              حذف
            </button>

            <span
              class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 group-hover:text-najmgreen transition-transform duration-200"
              :class="expandedId === req.id ? 'rotate-180 text-najmgreen' : ''"
              title="کلیک برای باز/بسته کردن جزئیات"
            >
              ▾
            </span>
          </div>
        </div>

        <!-- Expandable Rich Details -->
        <div v-if="expandedId === req.id" @click.stop class="px-3 sm:px-5 pb-4 sm:pb-5 pt-3 sm:pt-4 border-t border-slate-100 bg-slate-50/80 rounded-b-2xl space-y-4 text-xs cursor-default">
          <div v-if="req.description" class="p-3.5 rounded-2xl bg-white border border-slate-200 text-slate-700 leading-relaxed">
            <span class="font-bold text-slate-900">توضیحات مشتری: </span>{{ req.description }}
          </div>

          <!-- Structured Info Grid -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div class="p-3 rounded-xl bg-white border border-slate-200/80 space-y-1">
              <div class="text-[11px] text-slate-400">محصول و تیراژ</div>
              <div class="font-bold text-slate-900">{{ formatCategory(req.category, req) }}</div>
              <div class="text-slate-600 font-mono">{{ req.quantity || 'تیراژ نامشخص' }}</div>
              <div v-if="req.dimensions" class="text-[11px] text-slate-500">ابعاد: {{ req.dimensions }}</div>
            </div>
            <div class="p-3 rounded-xl bg-white border border-slate-200/80 space-y-1">
              <div class="text-[11px] text-slate-400">زمان مناسب و ماکت</div>
              <div class="font-bold text-slate-900">{{ req.timeSlot || 'تعیین نشده' }}</div>
              <div class="text-slate-600">ماکت سه‌بعدی: <strong>{{ req.mockupRequested ? 'بله' : 'خیر' }}</strong></div>
              <div v-if="req.deadline" class="text-[11px] text-slate-500">تحویل مدنظر: {{ req.deadline }}</div>
            </div>
            <div class="p-3 rounded-xl bg-white border border-slate-200/80 space-y-1">
              <div class="text-[11px] text-slate-400">منبع ورود و مسیر کاربر</div>
              <div class="font-bold text-slate-900 truncate" dir="ltr">{{ req.referer || 'ورود مستقیم' }}</div>
              <div class="text-slate-600 truncate">{{ req.journey || 'صفحه اصلی' }} · {{ req.timeOnSite || '—' }}</div>
            </div>
            <div class="p-3 rounded-xl bg-white border border-slate-200/80 space-y-1">
              <div class="text-[11px] text-slate-400">سوابق پیگیری و دستگاه</div>
              <div class="font-bold text-slate-900">تلاش تماس: {{ req.callAttempts || 0 }} بار · پیامک: {{ req.smsLogs?.length || 0 }}</div>
              <div class="text-slate-600 truncate" dir="ltr">{{ req.device || req.userAgent || 'نامشخص' }}</div>
            </div>
          </div>

          <!-- Two-Menu Workflow & Audit Bar -->
          <DashLeadWorkflowBar
            :req="req"
            :actor-id="currentActorId"
            :is-super-admin="isSuperAdmin"
            @patch="(payload: any) => patchLeadFields(req, payload)"
          />

          <!-- Financial Sub-Menu (RBAC Gated) -->
          <DashLeadFinancePanel :req="req" @save="(fin: any) => patchLeadFields(req, { finance: fin })" />

          <div class="flex flex-col sm:flex-row gap-2">
            <input
              v-model="req._draftNotes"
              type="text"
              placeholder="یادداشت داخلی تیم فروش (مثلاً: پیش‌فاکتور ارسال شد)..."
              @keyup.enter="saveNotes(req)"
              class="flex-1 h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-base sm:text-xs focus:border-najmgreen focus:outline-none"
            />
            <button
              type="button"
              @click="saveNotes(req)"
              class="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 hover:scale-[1.02] text-white font-bold text-xs cursor-pointer transition"
            >
              ذخیره یادداشت
            </button>
            <button
              type="button"
              @click="toggleArchiveLead(req)"
              class="h-10 px-4 rounded-xl border font-bold text-xs cursor-pointer transition hover:scale-[1.02]"
              :class="req.archived ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'"
            >
              {{ req.archived ? 'خارج کردن از آرشیو' : 'آرشیو درخواست' }}
            </button>
            <template v-if="deleteConfirmId === req.id">
              <button
                type="button"
                @click="deleteRequest(req.id)"
                class="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer transition"
              >
                تأیید حذف کامل
              </button>
              <button
                type="button"
                @click="deleteConfirmId = null"
                class="h-10 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-bold text-xs cursor-pointer transition"
              >
                انصراف
              </button>
            </template>
            <button
              v-else
              type="button"
              @click="deleteConfirmId = req.id"
              class="h-10 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs cursor-pointer transition hover:scale-[1.02]"
            >
              حذف کامل
            </button>
          </div>

          <!-- Workflow Routing & Handoff History -->
          <div class="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-bold text-slate-900">گردش کار و ارجاع سفارش</span>
                <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                  مسئول فعلی: {{ req.assignedToName || 'آقای رحمان‌پور' }}
                </span>
              </div>

              <button
                v-if="req.mockupRequested && req.assignedTo === 'vojdani'"
                type="button"
                @click="forwardLead(req, 'berahmandpour')"
                class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer transition self-start"
              >
                بررسی شد ← ارجاع به آقای برهمندپور (ماکت)
              </button>
              <button
                v-else-if="req.assignedTo === 'berahmandpour'"
                type="button"
                @click="forwardLead(req, 'vojdani', 'ماکت آماده شد — ارجاع به آقای وجدانی برای پیگیری مشتری')"
                class="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer transition self-start"
              >
                ماکت آماده شد ← بازگشت به آقای وجدانی
              </button>
            </div>

            <div class="flex flex-col sm:flex-row gap-2">
              <div class="sm:w-56 shrink-0">
                <DashSelect
                  :model-value="req._forwardTarget || req.assignedTo || 'vojdani'"
                  size="sm"
                  :options="handoffTargetOptions"
                  @change="(val: string) => { req._forwardTarget = val }"
                />
              </div>
              <input
                v-model="req._handoffNote"
                type="text"
                placeholder="یادداشت ارجاع (مثلاً: نیاز مشتری بررسی شد، ابعاد ۱۵×۱۰، لطفاً ماکت زده شود)..."
                @keyup.enter="forwardLead(req, req._forwardTarget || req.assignedTo || 'vojdani')"
                class="flex-1 h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs focus:bg-white focus:border-najmgreen focus:outline-none"
              />
              <button
                type="button"
                @click="forwardLead(req, req._forwardTarget || req.assignedTo || 'vojdani')"
                class="h-9 px-3.5 rounded-xl bg-najmgreen hover:bg-emerald-800 text-white font-bold text-xs cursor-pointer transition shrink-0"
              >
                ثبت یادداشت و ارجاع
              </button>
            </div>

            <div v-if="req.handoffHistory?.length" class="space-y-1.5 pt-2 border-t border-slate-100">
              <div class="text-[11px] font-bold text-slate-500">تاریخچه بررسی و ارجاع:</div>
              <div
                v-for="ho in [...req.handoffHistory].reverse()"
                :key="ho.id || ho.ts"
                class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px]"
              >
                <div class="space-y-0.5 min-w-0">
                  <div class="font-bold text-slate-800">
                    {{ ho.fromName === 'سیستم' ? 'ارجاع خودکار سیستم' : `${ho.fromName} دید و ارجاع داد` }}
                    <span class="text-najmgreen">← {{ ho.toName }}</span>
                  </div>
                  <div v-if="ho.note" class="text-slate-600 leading-relaxed">{{ ho.note }}</div>
                </div>
                <span class="text-[10px] text-slate-400 shrink-0">{{ ho.timeLabel || formatDateTime(ho.ts) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Create In-Person Project Modal -->
    <div
      v-if="createProjectModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs"
      @click.self="createProjectModalOpen = false"
    >
      <div class="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-3xl bg-white border border-slate-200 p-4 sm:p-6 shadow-xl space-y-4 text-slate-900 font-d4">
        <div class="flex items-center justify-between border-b border-slate-200 pb-3">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-xl bg-emerald-100 text-najmgreen flex items-center justify-center">
              <AdminIcon name="plus" class="w-4 h-4" />
            </div>
            <div>
              <h3 class="text-sm font-bold text-slate-900">تشکیل پروژه برای مشتری حضوری</h3>
              <p class="text-[11px] text-slate-500">ثبت پرونده در CRM و شروع پیگیری یا ارجاع مستقیم به واحدهای ماکت، طراحی و تولید</p>
            </div>
          </div>
          <button type="button" @click="createProjectModalOpen = false" class="text-slate-500 hover:text-slate-900 p-1 cursor-pointer">
            <AdminIcon name="x" class="w-4 h-4" />
          </button>
        </div>

        <form @submit.prevent="submitInPersonProject" class="space-y-4 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="space-y-1">
              <label class="font-bold text-slate-700 block">نام مشتری / نماینده <span class="text-rose-500">*</span></label>
              <input
                v-model="newProject.name"
                type="text"
                required
                placeholder="مثلاً: علی محمدی"
                class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs focus:bg-white focus:border-najmgreen focus:outline-none"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-slate-700 block">شماره تماس <span class="text-rose-500">*</span></label>
              <input
                v-model="newProject.phone"
                type="tel"
                dir="ltr"
                required
                placeholder="09123456789"
                class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs font-mono text-left focus:bg-white focus:border-najmgreen focus:outline-none"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-slate-700 block">نام برند / شرکت</label>
              <input
                v-model="newProject.company"
                type="text"
                placeholder="مثلاً: شیرینی سرای نجم"
                class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs focus:bg-white focus:border-najmgreen focus:outline-none"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="font-bold text-slate-700 block">نوع محصول / خدمات</label>
              <DashSelect
                v-model="newProject.category"
                size="sm"
                :options="projectCategoryOptions"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-slate-700 block">تیراژ سفارش</label>
              <input
                v-model="newProject.quantity"
                type="text"
                placeholder="مثلاً: ۱۰۰۰ عدد"
                class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs focus:bg-white focus:border-najmgreen focus:outline-none"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-slate-700 block">ابعاد و مشخصات فنی</label>
              <input
                v-model="newProject.dimensions"
                type="text"
                placeholder="مثلاً: ۲۰×۱۵×۸ سانتی‌متر، مقوای ایندربرد ۳۵۰ گرم"
                class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs focus:bg-white focus:border-najmgreen focus:outline-none"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-slate-700 block">موعد تحویل مدنظر</label>
              <input
                v-model="newProject.deadline"
                type="text"
                placeholder="مثلاً: ۲ هفته آینده"
                class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs focus:bg-white focus:border-najmgreen focus:outline-none"
              />
            </div>
          </div>

          <label class="flex items-center gap-2.5 p-3 rounded-xl bg-purple-50/70 border border-purple-200/80 cursor-pointer select-none">
            <input
              v-model="newProject.mockupRequested"
              type="checkbox"
              class="w-4 h-4 accent-purple-600 rounded cursor-pointer"
            />
            <span class="font-bold text-purple-900">نیاز به ساخت ماکت سه‌بعدی / نمونه اولیه دارد</span>
          </label>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="font-bold text-slate-700 block">مسئول پیگیری / ارجاع اولیه</label>
              <DashSelect
                v-model="newProject.assignedTo"
                size="sm"
                :options="handoffTargetOptions"
              />
            </div>

            <div class="space-y-1">
              <label class="font-bold text-slate-700 block">وضعیت اولیه پرونده</label>
              <DashSelect
                v-model="newProject.status"
                size="sm"
                :options="[
                  { value: 'contacted', label: 'در حال پیگیری (صحبت حضوری انجام شده)' },
                  { value: 'new', label: 'جدید' },
                  { value: 'completed', label: 'تکمیل / پیش‌فاکتور' }
                ]"
              />
            </div>
          </div>

          <div class="space-y-1">
            <label class="font-bold text-slate-700 block">توضیحات پروژه و خواسته‌های مشتری</label>
            <textarea
              v-model="newProject.description"
              rows="2"
              placeholder="خلاصه جلسه حضوری، جزئیات چاپ، روکش، طلاکوب، نوع جعبه..."
              class="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs focus:bg-white focus:border-najmgreen focus:outline-none"
            ></textarea>
          </div>

          <div class="space-y-1">
            <label class="font-bold text-slate-700 block">یادداشت داخلی / دستور کار</label>
            <input
              v-model="newProject.notes"
              type="text"
              placeholder="مثلاً: مشتری نمونه را آورد، ابعاد چک شود و پیش‌فاکتور ارسال گردد..."
              class="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs focus:bg-white focus:border-najmgreen focus:outline-none"
            />
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              @click="createProjectModalOpen = false"
              class="h-10 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              :disabled="creatingProject"
              class="h-10 px-5 rounded-xl bg-najmgreen hover:bg-emerald-800 disabled:opacity-60 text-white font-bold text-xs shadow-sm cursor-pointer transition flex items-center gap-1.5"
            >
              <AdminIcon v-if="creatingProject" name="refresh" class="w-3.5 h-3.5 animate-spin" />
              <span>{{ creatingProject ? 'در حال ثبت...' : 'ثبت پروژه و شروع پیگیری' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- SMS Follow-Up Modal / Drawer -->
    <div
      v-if="smsModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs"
      @click.self="smsModalOpen = false"
    >
      <div class="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl bg-white border border-slate-200 p-4 sm:p-6 shadow-xl space-y-5 text-slate-900">
        <!-- Header -->
        <div class="flex items-center justify-between border-b border-slate-200 pb-3">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <AdminIcon name="mail" class="w-4 h-4" />
            </div>
            <div>
              <h3 class="text-sm font-bold font-d4 text-slate-900">
                ارسال پیامک به {{ activeSmsLead?.name || 'مشتری' }}
              </h3>
              <p class="text-[11px] text-slate-500 font-mono" dir="ltr">
                {{ activeSmsLead?.phone }}
              </p>
            </div>
          </div>
          <button @click="smsModalOpen = false" class="text-slate-500 hover:text-slate-900 p-1 cursor-pointer">
            <AdminIcon name="x" class="w-4 h-4" />
          </button>
        </div>

        <!-- Template Selector -->
        <div class="space-y-3 text-xs">
          <div class="space-y-1.5">
            <label class="font-bold text-slate-700 font-d4 block">انتخاب الگوی پیامک آماده:</label>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                v-for="tpl in smsTemplates"
                :key="tpl.id"
                @click="selectSmsTemplate(tpl.id)"
                class="p-2.5 rounded-xl border text-right font-d4 transition-all cursor-pointer text-xs"
                :class="selectedSmsTemplateId === tpl.id ? 'bg-purple-50 border-purple-300 text-slate-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-900'"
              >
                <div class="font-bold">{{ tpl.title }}</div>
                <div class="text-[10px] text-slate-500 truncate pt-0.5">{{ tpl.desc }}</div>
              </button>
            </div>
          </div>

          <!-- SMS Textarea Editable -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <label class="font-bold text-slate-700 font-d4">متن پیامک قابل ویرایش:</label>
              <span class="text-[10px] text-slate-500 font-mono">{{ smsText.length }} کاراکتر</span>
            </div>
            <textarea
              v-model="smsText"
              rows="5"
              class="w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-900 leading-relaxed focus:border-purple-500 focus:outline-none"
            ></textarea>
          </div>
        </div>

        <!-- Practical 1-Click Fast Dispatch Options -->
        <div class="space-y-3 pt-2 border-t border-slate-200">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <!-- 1-Click Native Mobile SMS -->
            <a
              :href="nativeSmsHref"
              @click="recordNativeSms"
              class="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md font-d4 flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <AdminIcon name="chat" class="w-3.5 h-3.5" />
              <span>باز کردن در پیامک موبایل</span>
            </a>

            <!-- Copy Text Button -->
            <button
              type="button"
              @click="copyText(smsText, 'متن پیامک با موفقیت کپی شد')"
              class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs border border-slate-200 font-d4 flex items-center gap-1.5 cursor-pointer"
            >
              <AdminIcon name="copy" class="w-3.5 h-3.5" />
              <span>کپی متن پیامک</span>
            </button>

            <!-- Send via System API -->
            <button
              type="button"
              @click="sendSystemSms"
              :disabled="sendingSms"
              class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-purple-700 font-semibold text-xs border border-purple-200 font-d4 flex items-center gap-1.5 cursor-pointer"
            >
              <AdminIcon name="mail" class="w-3.5 h-3.5" :class="sendingSms ? 'animate-spin' : ''" />
              <span>{{ sendingSms ? 'در حال ارسال...' : 'ثبت و ارسال سیستمی' }}</span>
            </button>
          </div>

          <p class="text-[10px] text-slate-500 font-d4 text-center">
            نکته: با زدن دکمه «باز کردن در پیامک»، متن فوق مستقیماً در نرم‌افزار پیامک تلفن همراه شما باز می‌شود.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'

import DashSelect from '~/components/dash/DashSelect.vue'
import { useDashboardState, useDashboardHydrated } from '~/composables/useDashboardCache'
import { useDashRole } from '~/composables/useDashRole'
import {
  MAIN_STAGE_MAP,
  getNextWorkflowStep,
  isLeadFollowUpOverdue,
  type WorkflowGroupId
} from '~/utils/crmWorkflow'

definePageMeta({
  layout: 'dash'
})

const { userProfile, isSuperAdmin } = useDashRole()
const currentActorId = computed(() => userProfile.value?.id || '')
const viewMode = useDashboardState<'list' | 'calendar'>('dash-requests-view', () => 'list')

const reqHydrated = useDashboardHydrated('dash-requests')
const loading = ref(!reqHydrated.value)
const searchQuery = useDashboardState<string>('dash-requests-search', () => '')
const activeTab = useDashboardState<string>('dash-requests-tab', () => 'all')
const expandedId = ref<string | null>(null)
const dateFilter = useDashboardState<string>('dash-requests-date', () => 'all')
const requests = useDashboardState<any[]>('dash-requests-list', () => [])
const deleteConfirmId = ref<string | null>(null)

// Create In-Person Project Modal States
const createProjectModalOpen = ref(false)
const creatingProject = ref(false)
const projectCategoryOptions = [
  { value: 'luxury-hardbox', label: 'هاردباکس لوکس (جعبه سخت)' },
  { value: 'folding-carton', label: 'جعبه مقوایی و ایندربرد' },
  { value: 'corrugated', label: 'کارتن و لمینت ۳ و ۵ لایه' },
  { value: 'shopping-bag', label: 'ساک دستی اختصاصی و کرافت' },
  { value: 'commercial', label: 'کاتالوگ، ساک و ست اداری' },
  { value: 'label-special', label: 'لیبل و بسته‌بندی خاص' },
  { value: 'hangtag-labels', label: 'اتیکت و لیبل برجسته' },
  { value: 'بسته‌بندی اختصاصی', label: 'بسته‌بندی اختصاصی / سایر' }
]
const newProject = ref({
  name: '',
  phone: '',
  company: '',
  category: 'luxury-hardbox',
  quantity: '',
  dimensions: '',
  deadline: '',
  mockupRequested: false,
  assignedTo: 'vojdani',
  status: 'contacted',
  description: '',
  notes: ''
})

function openCreateProjectModal() {
  newProject.value = {
    name: '',
    phone: '',
    company: '',
    category: 'luxury-hardbox',
    quantity: '',
    dimensions: '',
    deadline: '',
    mockupRequested: false,
    assignedTo: 'vojdani',
    status: 'contacted',
    description: '',
    notes: ''
  }
  createProjectModalOpen.value = true
}

async function submitInPersonProject() {
  if (!newProject.value.name.trim() || !newProject.value.phone.trim()) {
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'error', text: 'نام مشتری و شماره تماس الزامی است.' }
    }))
    return
  }

  creatingProject.value = true
  try {
    const res = await $fetch<any>('/api/admin/requests', {
      method: 'POST',
      body: { ...newProject.value }
    })
    if (!res?.success || !res?.lead) {
      throw new Error(res?.error || 'خطا در ثبت پروژه')
    }
    const createdLead = {
      ...res.lead,
      _draftNotes: res.lead.notes || '',
      _savingNotes: false,
      _forwardTarget: res.lead.assignedTo || 'vojdani'
    }
    requests.value.unshift(createdLead)
    if (activeTab.value === 'archived' || activeTab.value === 'called_no_answer') {
      activeTab.value = 'all'
    }
    expandedId.value = createdLead.id
    createProjectModalOpen.value = false
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'success', text: 'پروژه حضوری ثبت شد؛ می‌توانید از همین‌جا پیگیری یا ارجاع دهید.' }
    }))
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'error', text: err?.data?.error || err?.message || 'خطا در ثبت پروژه حضوری' }
    }))
  } finally {
    creatingProject.value = false
  }
}

// SMS Modal States
const smsModalOpen = ref(false)
const activeSmsLead = ref<any>(null)
const selectedSmsTemplateId = ref('missed_call')
const smsText = ref('')
const sendingSms = ref(false)

const smsTemplates = [
  {
    id: 'missed_call',
    title: 'عدم پاسخگویی تماس 📵',
    desc: 'پیگیری تماس و اعلام آمادگی'
  },
  {
    id: 'quote_ready',
    title: 'صدور پیش‌فاکتور 📄',
    desc: 'اطلاع‌رسانی آماده‌شدن قیمت'
  },
  {
    id: 'mockup_ready',
    title: 'ماکت ۳D و تیغ 📦',
    desc: 'آماده‌سازی فایل فنی قالب'
  }
]

// Counters (active non-archived vs archived)
const activeRequestsCount = computed(() => requests.value.filter(r => !r.archived).length)
const newCount = computed(() => requests.value.filter(r => !r.archived && r.status === 'new').length)
const noAnswerCount = computed(() => requests.value.filter(r => !r.archived && r.status === 'called_no_answer').length)
const contactedCount = computed(() => requests.value.filter(r => !r.archived && r.status === 'contacted').length)
const completedCount = computed(() => requests.value.filter(r => !r.archived && r.status === 'completed').length)
const handoffTargetOptions = [
  { value: 'vojdani', label: 'سعید وجدانی (مدیر اجرایی - بررسی اولیه)' },
  { value: 'berahmandpour', label: 'آقای برهمندپور (ساخت ماکت و صحافی)' },
  { value: 'rahmanpour', label: 'آقای رحمان‌پور (مدیر سفارشات)' },
  { value: 'keleidary', label: 'خانم کلیدری (طراحی و فایل)' },
  { value: 'saeed-dt', label: 'سعید درویش‌توانگر (مدیر مجتمع)' },
  { value: 'rahmani', label: 'آقای رحمانی (ناظر چاپ و پساچاپ)' },
  { value: 'chahi', label: 'مهندس چاهی (مدیر فنی)' },
  { value: 'hasanpour', label: 'خانم حسن‌پور (امور مالی)' }
]

function getLastHandoffBadge(req: any): { label: string; note: string } | null {
  const hist = req?.handoffHistory
  if (!Array.isArray(hist) || hist.length === 0) return null
  const lastHuman = [...hist].reverse().find((h: any) => h.fromId && h.fromId !== 'system')
  if (!lastHuman) return null
  const fromShort = String(lastHuman.fromName || '').replace('آقای ', '').replace('خانم ', '')
  const toShort = String(lastHuman.toName || '').replace('آقای ', '').replace('خانم ', '')
  const noteSuffix = lastHuman.note ? ' + یادداشت' : ''
  return {
    label: `${fromShort} دید${noteSuffix} ← ${toShort}`,
    note: lastHuman.note || ''
  }
}

async function forwardLead(req: any, targetId: string, presetNote?: string) {
  const note = String(presetNote || req._handoffNote || req.notes || '').trim()
  try {
    const res = await $fetch<any>(`/api/admin/requests/${req.id}`, {
      method: 'PATCH',
      body: {
        forwardTo: targetId,
        handoffNote: note
      }
    })
    if (res?.lead) {
      Object.assign(req, res.lead)
    }
    req._handoffNote = ''
    req._forwardTarget = targetId
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'success', text: `درخواست با موفقیت به ${req.assignedToName} ارجاع داده شد.` }
    }))
  } catch {
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'error', text: 'خطا در ارجاع درخواست.' }
    }))
  }
}

const archivedCount = computed(() => requests.value.filter(r => Boolean(r.archived)).length)

async function toggleArchiveLead(req: any) {
  const nextVal = !req.archived
  try {
    await $fetch(`/api/admin/requests/${req.id}`, {
      method: 'PATCH',
      body: { archived: nextVal }
    })
    req.archived = nextVal
    if (expandedId.value === req.id) expandedId.value = null
  } catch (err) {
    console.error('Failed to archive lead:', err)
  }
}

const todayCount = computed(() => {
  return requests.value.filter(r => isToday(r)).length
})

const urgentFollowUpCount = computed(() => {
  return requests.value.filter(r => r.status === 'new' || r.status === 'called_no_answer').length
})

function isToday(req: any): boolean {
  const ts = req.timestamp || (req.createdAt ? new Date(req.createdAt).getTime() : 0)
  if (!ts) return false
  const d = new Date(ts)
  const today = new Date()
  return d.toDateString() === today.toDateString()
}

// Counters & smart group helpers
function isAssignedToMe(r: any): boolean {
  const me = currentActorId.value
  if (!me || r.archived) return false
  if (r.assignedTo === me || r.orderTakerId === me || r.deliveryAssigneeId === me) return true
  return Array.isArray(r.assignedToIds) && r.assignedToIds.includes(me)
}

const myAssignedCount = computed(() => requests.value.filter(isAssignedToMe).length)

function groupCount(groupId: WorkflowGroupId): number {
  return requests.value.filter((r) => !r.archived && (MAIN_STAGE_MAP[r.status]?.group || 'lead') === groupId).length
}

function rowNextStep(req: any) {
  return getNextWorkflowStep(req?.status, req?.jobType, req?.orderTakerId)
}

function quickRowStageSelect(req: any, next: string) {
  if (next === 'cancelled') {
    const reason = window.prompt('دلیل انصراف را وارد کنید:')
    if (!reason || !reason.trim()) return
    patchLeadFields(req, { status: 'cancelled', cancelReason: reason.trim() })
    return
  }
  patchLeadFields(req, { status: next })
}

function openLeadFromCalendar(id: string) {
  viewMode.value = 'list'
  expandedId.value = id
}

// Filtered & smart-sorted Requests
const filteredRequests = computed(() => {
  const list = requests.value.filter(r => {
    // Archive filter
    if (activeTab.value === 'archived') {
      if (!r.archived) return false
    } else {
      if (r.archived) return false
      if (activeTab.value === 'mine') {
        if (!isAssignedToMe(r)) return false
      } else if (activeTab.value.startsWith('group:')) {
        const g = activeTab.value.slice(6)
        if ((MAIN_STAGE_MAP[r.status]?.group || 'lead') !== g) return false
      } else if (activeTab.value !== 'all' && r.status !== activeTab.value) {
        return false
      }
    }

    // Date filter
    if (dateFilter.value === 'today' && !isToday(r)) return false
    if (dateFilter.value === 'unanswered_urgent' && r.status !== 'new' && r.status !== 'called_no_answer') return false

    // Search query
    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase()
      return (
        r.name?.toLowerCase().includes(q) ||
        r.phone?.includes(q) ||
        r.company?.toLowerCase().includes(q) ||
        r.category?.toLowerCase().includes(q) ||
        r.notes?.toLowerCase().includes(q) ||
        r._draftNotes?.toLowerCase().includes(q) ||
        r.created?.includes(q)
      )
    }

    return true
  })
  return list.sort((a: any, b: any) => {
    const aOver = isLeadFollowUpOverdue(a.followUpDate, a.archived) ? 1 : 0
    const bOver = isLeadFollowUpOverdue(b.followUpDate, b.archived) ? 1 : 0
    if (aOver !== bOver) return bOver - aOver
    const aMine = isAssignedToMe(a) ? 1 : 0
    const bMine = isAssignedToMe(b) ? 1 : 0
    if (aMine !== bMine) return bMine - aMine
    return 0
  })
})

function formatCategory(cat?: string, req?: any): string {
  if (req?.machineTitle) return `استعلام ظرفیت: ${req.machineTitle}`
  if (typeof req?.productContext === 'string' && req.productContext.startsWith('capacity:')) {
    return `استعلام ظرفیت: ${req.productContext.slice('capacity:'.length)}`
  }
  if (!cat) return 'بسته‌بندی اختصاصی'
  const dict: Record<string, string> = {
    'folding-carton': 'جعبه مقوایی و ایندربرد',
    'hardbox': 'هاردباکس و جعبه لوکس',
    'luxury-hardbox': 'هاردباکس لوکس (جعبه سخت)',
    'commercial': 'کاتالوگ، ساک و ست اداری',
    'label-special': 'لیبل و بسته‌بندی خاص',
    'corrugated': 'کارتن و لمینت ۳ و ۵ لایه',
    'shopping-bag': 'ساک دستی اختصاصی و کرافت',
    'hangtag-labels': 'اتیکت و لیبل برجسته',
    'line-capacity': 'استعلام ظرفیت خط تولید'
  }
  return dict[cat] || cat
}

function statusText(status: string) {
  switch (status) {
    case 'new': return 'استعلام جدید'
    case 'called_no_answer': return 'تماس بی‌پاسخ 📵'
    case 'contacted': return 'تماس گرفته شد'
    case 'completed': return 'پیش‌فاکتور / تکمیل'
    case 'cancelled': return 'لغو شده'
    default: return status || 'جدید'
  }
}

function statusBadge(status: string) {
  switch (status) {
    case 'new': return 'bg-emerald-50 text-emerald-700 border border-emerald-200'
    case 'called_no_answer': return 'bg-rose-50 text-rose-700 border border-rose-200'
    case 'contacted': return 'bg-amber-50 text-amber-700 border border-amber-200'
    case 'completed': return 'bg-blue-50 text-blue-700 border border-blue-200'
    case 'cancelled': return 'bg-slate-100 text-slate-500 border border-slate-200/80'
    default: return 'bg-slate-100 text-slate-500'
  }
}

function getAvatarClass(status: string) {
  switch (status) {
    case 'new': return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    case 'called_no_answer': return 'bg-rose-50 text-rose-700 border-rose-200'
    case 'contacted': return 'bg-amber-50 text-amber-700 border-amber-200'
    case 'completed': return 'bg-blue-50 text-blue-700 border-blue-200'
    default: return 'bg-slate-100 text-slate-500 border-slate-200'
  }
}

function getRelativeTimeText(req: any): string {
  const ts = req.timestamp || (req.createdAt ? new Date(req.createdAt).getTime() : 0)
  if (!ts) return req.created || 'اخیراً'

  const diffMs = Date.now() - ts
  const diffMinutes = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMinutes / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMinutes < 1) return 'همین الان'
  if (diffMinutes < 60) return `${diffMinutes} دقیقه پیش`
  if (diffHours < 24) {
    const isT = new Date(ts).toDateString() === new Date().toDateString()
    if (isT) return `امروز (${diffHours} ساعت پیش)`
    return 'دیروز'
  }
  if (diffDays === 1) return 'دیروز'
  if (diffDays < 7) return `${diffDays} روز پیش`
  return `${Math.floor(diffDays / 7)} هفته پیش`
}

function getRelativeBadgeClass(req: any): string {
  if (isToday(req)) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
  return 'bg-slate-100/80 text-slate-500 border-slate-200'
}

function getTimingOpportunity(req: any) {
  const slot = req.timeSlot || ''
  if (!isToday(req)) {
    if (req.status === 'new' || req.status === 'called_no_answer') {
      return {
        text: '⚡ ثبت شده در روزهای گذشته: در اولین فرصت ساعات کاری تماس گرفته شود.',
        color: 'bg-amber-50 text-amber-700 border-amber-200'
      }
    }
    return null
  }

  const currentHour = new Date().getHours()
  if (slot.includes('عصر') || slot.includes('۱۵') || slot.includes('۱۸')) {
    if (currentHour < 18) {
      return {
        text: '⚡ بازه مناسب تماس: امروز بعدازظهر (ساعت ۱۵ الی ۱۸) - در صورت امکان در همین بازه تماس بگیرید.',
        color: 'bg-emerald-50 text-emerald-700 border-emerald-300'
      }
    }
  } else if (slot.includes('ظهر') || slot.includes('۱۲')) {
    if (currentHour < 15) {
      return {
        text: '⚡ بازه مناسب تماس: امروز ظهر (ساعت ۱۲ الی ۱۵)',
        color: 'bg-cyan-50 text-cyan-700 border-cyan-300'
      }
    }
  } else if (slot.includes('صبح') || slot.includes('۹')) {
    if (currentHour < 12) {
      return {
        text: '⚡ بازه مناسب تماس: امروز صبح (ساعت ۹ الی ۱۲)',
        color: 'bg-teal-50 text-teal-700 border-teal-300'
      }
    }
  }

  return {
    text: `بازه انتخابی مشتری: ${slot || 'ساعات کاری رسمی'}`,
    color: 'bg-slate-50 text-slate-700 border-slate-200'
  }
}

function formatDateTime(isoStr?: string): string {
  if (!isoStr) return ''
  try {
    const d = new Date(isoStr)
    return new Intl.DateTimeFormat('fa-IR', {
      timeZone: 'Asia/Tehran',
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(d)
  } catch {
    return ''
  }
}

function getWhatsAppUrl(req: any): string {
  const cleanPhone = (req.phone || '').replace(/^0/, '98').replace(/\s+/g, '')
  const msg = `سلام ${req.name || 'همکار'} عزیز، از مجتمع چاپ و بسته‌بندی نجم در خصوص درخواست مشاوره ${formatCategory(req.category)} با شما در ارتباطیم.`
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
}

const savingStatusId = ref<string | null>(null)
const justUpdatedId = ref<string | null>(null)
const openMenuCardId = ref<string | null>(null)
function closeMenuCard() {
  setTimeout(() => { openMenuCardId.value = null }, 120)
}

// Status Updates with loading indicator, card color flash & server confirmation toast
async function onStatusSelect(req: any, newStatus: string) {
  if (!req?.id || req.status === newStatus) return
  const prevStatus = req.status
  req.status = newStatus
  savingStatusId.value = req.id
  try {
    const res = await $fetch<any>(`/api/admin/requests/${req.id}`, {
      method: 'PATCH',
      body: { status: newStatus }
    })
    if (res?.success === false) {
      throw new Error('save failed')
    }
    justUpdatedId.value = req.id
    setTimeout(() => {
      if (justUpdatedId.value === req.id) justUpdatedId.value = null
    }, 1200)
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'success', text: `وضعیت استعلام به «${statusText(newStatus)}» ذخیره شد.` }
    }))
  } catch {
    req.status = prevStatus
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'error', text: 'خطا در ذخیره وضعیت! لطفاً دوباره تلاش کنید.' }
    }))
  } finally {
    if (savingStatusId.value === req.id) savingStatusId.value = null
  }
}

async function patchLeadFields(req: any, payload: Record<string, any>) {
  try {
    const res: any = await $fetch(`/api/admin/requests/${req.id}`, {
      method: 'PATCH',
      body: payload
    })
    if (res?.lead) {
      Object.assign(req, res.lead, { _draftNotes: res.lead.notes || '' })
    }
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'success', text: res?.message || 'پرونده با موفقیت به‌روزرسانی شد.' }
    }))
    window.dispatchEvent(new CustomEvent('dash-badges-refresh'))
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'error', text: err?.data?.statusMessage || 'خطا در به‌روزرسانی پرونده' }
    }))
  }
}

// 1-Click "تماس گرفتیم پاسخ نداد" Flow
async function recordMissedCall(req: any) {
  const now = new Date()
  const timeStr = new Intl.DateTimeFormat('fa-IR', {
    timeZone: 'Asia/Tehran',
    hour: '2-digit',
    minute: '2-digit'
  }).format(now)

  const prevAttempts = typeof req.callAttempts === 'number' ? req.callAttempts : 0
  const newAttempts = prevAttempts + 1
  const lastCalledAt = `امروز ساعت ${timeStr}`

  req.status = 'called_no_answer'
  req.callAttempts = newAttempts
  req.lastCalledAt = lastCalledAt

  // Persist to backend
  await $fetch(`/api/admin/requests/${req.id}`, {
    method: 'PATCH',
    body: {
      status: 'called_no_answer',
      callAttempts: newAttempts,
      lastCalledAt
    }
  }).catch(() => null)

  window.dispatchEvent(new CustomEvent('toast', {
    detail: { type: 'info', text: `عدم پاسخ ثبت شد (تلاش ${newAttempts} بار). الگوی پیامک آماده شد.` }
  }))

  // Automatically open SMS modal with Reihane's missed call template pre-selected
  openSmsModal(req, 'missed_call')
}

// Save internal staff notes
async function saveNotes(req: any) {
  req._savingNotes = true
  try {
    const text = req._draftNotes || ''
    req.notes = text
    await $fetch(`/api/admin/requests/${req.id}`, {
      method: 'PATCH',
      body: { notes: text }
    })
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'success', text: 'یادداشت داخلی با موفقیت ذخیره شد.' }
    }))
  } catch {
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'error', text: 'خطا در ثبت یادداشت' }
    }))
  } finally {
    req._savingNotes = false
  }
}

// SMS Drawer / Modal Logic
function openSmsModal(req: any, templateId = 'missed_call') {
  activeSmsLead.value = req
  selectedSmsTemplateId.value = templateId
  selectSmsTemplate(templateId)
  smsModalOpen.value = true
}

function selectSmsTemplate(tplId: string) {
  selectedSmsTemplateId.value = tplId
  const name = activeSmsLead.value?.name || 'مشتری گرامی'

  if (tplId === 'missed_call') {
    // Exact template requested by Reihane
    smsText.value = `سلام وقت بخیر
از مجتمع چاپ و بسته‌بندی نجم تماس گرفتم خدمتتون جهت پیگیری سفارشتون. هر زمان تمایل داشتید تماس بگیرید در خدمتتون هستیم.
با تشکر
📞 ۰۲۱۶۶۷۹۷۹۱۱
📱 ۰۹۹۰۳۴۰۰۰۷۴`
  } else if (tplId === 'quote_ready') {
    smsText.value = `${name} عزیز، پیش‌فاکتور استعلام سفارش شما در مجتمع چاپ و بسته‌بندی نجم صادر گردید. جهت دریافت فایل یا هماهنگی نهایی با شماره ۰۲۱۶۶۷۹۷۹۱۱ یا واتس‌اپ ۰۹۹۰۳۴۰۰۰۷۴ در تماس باشید.`
  } else if (tplId === 'mockup_ready') {
    smsText.value = `${name} عزیز، ماکت سه‌بعدی و فایل قالب تیغ بسته‌بندی شما آماده بررسی است. کارشناسان ما آماده پاسخگویی و اعمال تغییرات هستند. مجتمع چاپ نجم ۰۲۱۶۶۷۹۷۹۱۱`
  }
}

const nativeSmsHref = computed(() => {
  const phone = (activeSmsLead.value?.phone || '').replace(/\s+/g, '')
  return `sms:${phone}?body=${encodeURIComponent(smsText.value)}`
})

async function recordNativeSms() {
  if (!activeSmsLead.value) return
  const lead = activeSmsLead.value
  lead.smsSentCount = (lead.smsSentCount || 0) + 1

  await $fetch(`/api/admin/requests/${lead.id}`, {
    method: 'PATCH',
    body: { smsSentCount: lead.smsSentCount }
  }).catch(() => null)

  window.dispatchEvent(new CustomEvent('toast', {
    detail: { type: 'success', text: 'پیامک در اپلیکیشن باز شد و در سیستم ثبت گردید.' }
  }))
}

async function sendSystemSms() {
  if (!activeSmsLead.value) return
  sendingSms.value = true
  try {
    const res: any = await $fetch('/api/admin/requests/sms', {
      method: 'POST',
      body: {
        leadId: activeSmsLead.value.id,
        phone: activeSmsLead.value.phone,
        name: activeSmsLead.value.name,
        message: smsText.value,
        templateTitle: smsTemplates.find(t => t.id === selectedSmsTemplateId.value)?.title
      }
    })

    activeSmsLead.value.smsSentCount = (activeSmsLead.value.smsSentCount || 0) + 1
    smsModalOpen.value = false

    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'success', text: res.message || 'پیامک در سامانه ثبت گردید.' }
    }))
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'error', text: err?.data?.error || 'خطا در ارسال پیامک' }
    }))
  } finally {
    sendingSms.value = false
  }
}

function copyText(str: string, successMsg: string) {
  if (!str) return
  if (navigator?.clipboard?.writeText) {
    navigator.clipboard.writeText(str).then(() => {
      window.dispatchEvent(new CustomEvent('toast', {
        detail: { type: 'success', text: successMsg }
      }))
    }).catch(() => {})
  }
}

async function deleteRequest(id: string) {
  try {
    await $fetch(`/api/admin/requests/${id}`, {
      method: 'DELETE'
    })
    requests.value = requests.value.filter(r => r.id !== id)
    if (expandedId.value === id) expandedId.value = null
    deleteConfirmId.value = null
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { type: 'success', text: 'استعلام با موفقیت از سیستم حذف گردید.' }
    }))
  } catch {
    requests.value = requests.value.filter(r => r.id !== id)
    if (expandedId.value === id) expandedId.value = null
    deleteConfirmId.value = null
  }
}

async function loadRequests() {
  if (!reqHydrated.value) loading.value = true
  try {
    const res: any = await $fetch('/api/admin/requests')
    const rawItems = res?.items || []
    requests.value = rawItems.map((item: any) => ({
      ...item,
      _draftNotes: item.notes || '',
      _savingNotes: false
    }))
    reqHydrated.value = true
  } catch (err) {
  } finally {
    loading.value = false
  }
}

function onKeyDownEsc(e: KeyboardEvent) {
  if (e.key === 'Escape' && smsModalOpen.value) {
    smsModalOpen.value = false
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDownEsc)
  loadRequests()
})
</script>
