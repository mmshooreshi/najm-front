// utils/crmWorkflow.ts
// Single source of truth for Najm Print two-menu CRM workflow, UI metadata & RBAC rules.

export type JobType = 'print_only' | 'print_and_postpress' | 'no_print'

/** Stage list for a job type: print-only hides post-press, no-print (plain box) hides printing. */
export function stagesForJobType<T extends { postPressOnly?: boolean; printOnly?: boolean }>(opts: T[], jobType?: JobType | null): T[] {
  if (jobType === 'print_only') return opts.filter((o) => !o.postPressOnly)
  if (jobType === 'no_print') return opts.filter((o) => !o.printOnly)
  return opts
}

export type WorkflowGroupId = 'lead' | 'mockup' | 'production' | 'delivery'

export type MainWorkflowStage =
  | 'new'
  | 'called_no_answer'
  | 'contacted'
  | 'waiting_customer_info'
  | 'mockup_in_progress'
  | 'mockup_done'
  | 'waiting_customer_approval'
  | 'proforma_sent'
  | 'order_confirmed'
  | 'design_in_progress'
  | 'printing'
  | 'sent_to_postpress'
  | 'postpress'
  | 'ready_for_delivery'
  | 'delivered'
  | 'cancelled'

export type FinanceWorkflowStage =
  | 'none'
  | 'deposit_received'
  | 'invoice_prep'
  | 'invoice_issued'
  | 'invoice_delivered'
  | 'partial_payment'
  | 'settled'

export interface FinancePaymentEntry {
  id: string
  amount: number
  date: string
  note?: string
  recordedById: string
  recordedByName: string
}

export interface LeadFinanceState {
  active: boolean
  status: FinanceWorkflowStage
  totalAmount: number | null
  deposit: { amount: number; date: string; note?: string } | null
  payments: FinancePaymentEntry[]
}

export interface WorkflowAuditEntry {
  id: string
  ts: string
  timeLabel: string
  actorId: string
  actorName: string
  scope: 'main' | 'finance' | 'assign' | 'archive' | 'followup'
  field: string
  from?: string
  to?: string
  note?: string
}

export interface StageOptionMeta {
  value: MainWorkflowStage
  label: string
  shortLabel: string
  group: WorkflowGroupId
  dot: string
  pillClass: string
  postPressOnly?: boolean
  printOnly?: boolean
  restrictedToConfirm?: boolean
}

export const WORKFLOW_GROUPS: Array<{ id: WorkflowGroupId; label: string; shortLabel: string; dot: string }> = [
  { id: 'lead', label: 'پیگیری اولیه و فروش', shortLabel: 'فروش', dot: 'bg-sky-500' },
  { id: 'mockup', label: 'ماکت و پیش‌فاکتور', shortLabel: 'ماکت', dot: 'bg-violet-500' },
  { id: 'production', label: 'تأیید و خط تولید', shortLabel: 'تولید', dot: 'bg-amber-500' },
  { id: 'delivery', label: 'تحویل و پایان', shortLabel: 'تحویل', dot: 'bg-emerald-500' }
]

export const MAIN_STAGE_OPTIONS: StageOptionMeta[] = [
  { value: 'new', label: '۱. جدید', shortLabel: 'جدید', group: 'lead', dot: 'bg-emerald-500', pillClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { value: 'called_no_answer', label: '۲. تماس بی‌پاسخ', shortLabel: 'بی‌پاسخ', group: 'lead', dot: 'bg-rose-500', pillClass: 'bg-rose-50 text-rose-700 border-rose-200' },
  { value: 'contacted', label: '۳. در حال پیگیری', shortLabel: 'در حال پیگیری', group: 'lead', dot: 'bg-sky-500', pillClass: 'bg-sky-50 text-sky-800 border-sky-200' },
  { value: 'waiting_customer_info', label: '۴. منتظر اطلاعات یا فایل مشتری', shortLabel: 'منتظر مشتری', group: 'lead', dot: 'bg-amber-500', pillClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  { value: 'mockup_in_progress', label: '۵. در حال ساخت ماکت', shortLabel: 'ساخت ماکت', group: 'mockup', dot: 'bg-violet-500', pillClass: 'bg-violet-50 text-violet-800 border-violet-200' },
  { value: 'mockup_done', label: '۶. ماکت ساخته شد', shortLabel: 'ماکت آماده', group: 'mockup', dot: 'bg-indigo-500', pillClass: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  { value: 'waiting_customer_approval', label: '۷. منتظر تأیید مشتری', shortLabel: 'تأیید مشتری', group: 'mockup', dot: 'bg-amber-500', pillClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  { value: 'proforma_sent', label: '۸. پیش‌فاکتور ارسال شد', shortLabel: 'پیش‌فاکتور', group: 'mockup', dot: 'bg-cyan-500', pillClass: 'bg-cyan-50 text-cyan-800 border-cyan-200' },
  { value: 'order_confirmed', label: '۹. سفارش تأیید شد', shortLabel: 'تأیید سفارش', group: 'production', dot: 'bg-emerald-600', pillClass: 'bg-emerald-100 text-emerald-900 border-emerald-300', restrictedToConfirm: true },
  { value: 'design_in_progress', label: '۱۰. در حال طراحی یا اصلاح فایل', shortLabel: 'طراحی فایل', group: 'production', dot: 'bg-fuchsia-500', pillClass: 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200' },
  { value: 'printing', label: '۱۱. در حال چاپ', shortLabel: 'در حال چاپ', group: 'production', dot: 'bg-blue-600', pillClass: 'bg-blue-50 text-blue-800 border-blue-200', printOnly: true },
  { value: 'sent_to_postpress', label: '۱۲. ارسال به پساچاپ', shortLabel: 'ارسال پساچاپ', group: 'production', dot: 'bg-orange-500', pillClass: 'bg-orange-50 text-orange-800 border-orange-200', postPressOnly: true },
  { value: 'postpress', label: '۱۳. در حال پساچاپ', shortLabel: 'در حال پساچاپ', group: 'production', dot: 'bg-amber-600', pillClass: 'bg-amber-50 text-amber-900 border-amber-200', postPressOnly: true },
  { value: 'ready_for_delivery', label: '۱۴. آماده تحویل', shortLabel: 'آماده تحویل', group: 'delivery', dot: 'bg-teal-600', pillClass: 'bg-teal-50 text-teal-800 border-teal-200' },
  { value: 'delivered', label: '۱۵. تحویل شد', shortLabel: 'تحویل شد', group: 'delivery', dot: 'bg-emerald-600', pillClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { value: 'cancelled', label: '۱۶. انصراف', shortLabel: 'انصراف', group: 'delivery', dot: 'bg-slate-400', pillClass: 'bg-slate-100 text-slate-600 border-slate-200' }
]

export const FINANCE_STAGE_OPTIONS: Array<{ value: FinanceWorkflowStage; label: string }> = [
  { value: 'none', label: 'فعال — در انتظار اقدام مالی' },
  { value: 'deposit_received', label: 'بیعانه دریافت شد (اختیاری)' },
  { value: 'invoice_prep', label: '۱. تهیه فاکتور و برآورد هزینه‌ها' },
  { value: 'invoice_issued', label: '۲. صدور فاکتور' },
  { value: 'invoice_delivered', label: '۳. تحویل فاکتور به مشتری' },
  { value: 'partial_payment', label: '۴. مبلغ پرداخت شده (بخشی)' },
  { value: 'settled', label: '۵. تسویه شد' }
]

export const MAIN_STAGE_MAP: Record<string, StageOptionMeta> = Object.fromEntries(
  MAIN_STAGE_OPTIONS.map((o) => [o.value, o])
)

export const MAIN_STAGE_LABELS: Record<string, string> = Object.fromEntries(
  MAIN_STAGE_OPTIONS.map((o) => [o.value, o.label])
)

export const FINANCE_STAGE_LABELS: Record<string, string> = Object.fromEntries(
  FINANCE_STAGE_OPTIONS.map((o) => [o.value, o.label])
)

export const STAFF_LABEL_MAP: Record<string, string> = {
  vojdani: 'آقای وجدانی',
  berahmandpour: 'آقای برهمندپور',
  rahmanpour: 'آقای رحمان‌پور',
  piri: 'خانم پیری',
  keleidary: 'خانم کلیدری',
  'saeed-dt': 'آقای سعید توانگر',
  rahmani: 'آقای رحمانی',
  chahi: 'مهندس چاهی',
  hasanpour: 'خانم حسن‌پور',
  masoud: 'مهندس مسعود توانگر',
  shooreshi: 'آقای شورشی',
  'h.safari': 'آقای صفری'
}

export function getShortStaffName(id?: string | null): string {
  if (!id) return ''
  return STAFF_LABEL_MAP[id] || id
}

const FINANCE_READONLY_AFTER_INVOICE: ReadonlySet<FinanceWorkflowStage> = new Set([
  'invoice_issued',
  'invoice_delivered',
  'partial_payment',
  'settled'
])

export const SUPER_ADMIN_IDS = new Set(['shooreshi', 'h.safari', 'masoud', 'admin'])
export const ALL_LEADS_VIEWERS = new Set(['vojdani', 'shooreshi', 'h.safari', 'masoud', 'admin'])

export function mapLegacyStatus(status?: string): MainWorkflowStage {
  if (!status) return 'new'
  if (status === 'completed') return 'order_confirmed'
  if (MAIN_STAGE_OPTIONS.some((o) => o.value === status)) return status as MainWorkflowStage
  return 'new'
}

export function getStageAutoAssignees(
  stage: MainWorkflowStage,
  jobType?: JobType | null,
  orderTakerId?: string | null
): { assignees: string[]; primary: string | null; notifyFinance: boolean; routeDeliveryTo?: string | null } {
  switch (stage) {
    case 'new':
      return { assignees: ['vojdani'], primary: 'vojdani', notifyFinance: false }
    case 'mockup_in_progress':
      return { assignees: ['berahmandpour'], primary: 'berahmandpour', notifyFinance: false }
    case 'mockup_done':
      return { assignees: ['vojdani'], primary: 'vojdani', notifyFinance: false }
    case 'order_confirmed':
      return { assignees: ['rahmanpour', 'piri'], primary: 'rahmanpour', notifyFinance: true }
    case 'design_in_progress':
      return { assignees: ['keleidary'], primary: 'keleidary', notifyFinance: false }
    case 'printing':
      return { assignees: ['saeed-dt'], primary: 'saeed-dt', notifyFinance: false }
    case 'sent_to_postpress':
      return { assignees: ['vojdani'], primary: 'vojdani', notifyFinance: false }
    case 'postpress':
      return { assignees: ['rahmani'], primary: 'rahmani', notifyFinance: false }
    case 'ready_for_delivery': {
      if (jobType === 'print_and_postpress' || jobType === 'no_print') {
        const target = orderTakerId || 'rahmanpour'
        return {
          assignees: Array.from(new Set([target, 'hasanpour'])),
          primary: target,
          notifyFinance: true,
          routeDeliveryTo: target
        }
      }
      return {
        assignees: ['saeed-dt', 'rahmanpour', 'hasanpour'],
        primary: 'rahmanpour',
        notifyFinance: true,
        routeDeliveryTo: 'rahmanpour'
      }
    }
    default:
      return { assignees: [], primary: null, notifyFinance: false }
  }
}

export function getStageAssigneeHint(
  stage: MainWorkflowStage,
  jobType?: JobType | null,
  orderTakerId?: string | null
): string {
  const r = getStageAutoAssignees(stage, jobType, orderTakerId)
  if (!r.assignees.length) return ''
  const names = r.assignees.slice(0, 2).map(getShortStaffName)
  return r.assignees.length > 2 ? `${names.join('، ')} + مالی` : names.join(' و ')
}

export function getNextWorkflowStep(
  current: string,
  jobType?: JobType | null,
  orderTakerId?: string | null
): { stage: MainWorkflowStage; shortLabel: string; assigneeHint: string } | null {
  const s = mapLegacyStatus(current)
  const flow: Record<string, MainWorkflowStage | null> = {
    new: 'contacted',
    called_no_answer: 'contacted',
    contacted: 'waiting_customer_info',
    waiting_customer_info: 'proforma_sent',
    mockup_in_progress: 'mockup_done',
    mockup_done: 'waiting_customer_approval',
    waiting_customer_approval: 'proforma_sent',
    proforma_sent: 'order_confirmed',
    order_confirmed: 'design_in_progress',
    design_in_progress: jobType === 'no_print' ? 'sent_to_postpress' : 'printing',
    printing: jobType === 'print_only' ? 'ready_for_delivery' : 'sent_to_postpress',
    sent_to_postpress: 'postpress',
    postpress: 'ready_for_delivery',
    ready_for_delivery: 'delivered',
    delivered: null,
    cancelled: null
  }
  const next = flow[s]
  if (!next) return null
  return {
    stage: next,
    shortLabel: MAIN_STAGE_MAP[next]?.shortLabel || next,
    assigneeHint: getStageAssigneeHint(next, jobType, orderTakerId)
  }
}

export function canSeeAllLeads(actorId: string, isSuperAdmin: boolean): boolean {
  return isSuperAdmin || ALL_LEADS_VIEWERS.has(actorId)
}

export function canConfirmOrder(actorId: string, isSuperAdmin: boolean): boolean {
  return isSuperAdmin || actorId === 'vojdani' || SUPER_ADMIN_IDS.has(actorId)
}

export function canEditFinance(actorId: string, isSuperAdmin: boolean): boolean {
  return isSuperAdmin || actorId === 'hasanpour' || SUPER_ADMIN_IDS.has(actorId)
}

export function canViewFinance(
  actorId: string,
  isSuperAdmin: boolean,
  financeStatus?: FinanceWorkflowStage | null
): boolean {
  if (canEditFinance(actorId, isSuperAdmin)) return true
  if ((actorId === 'masoud' || actorId === 'saeed-dt') && financeStatus && FINANCE_READONLY_AFTER_INVOICE.has(financeStatus)) {
    return true
  }
  return false
}

export function computeRemainingBalance(finance?: LeadFinanceState | null): number {
  if (!finance || typeof finance.totalAmount !== 'number') return 0
  const deposit = finance.deposit?.amount || 0
  const paid = Array.isArray(finance.payments)
    ? finance.payments.reduce((sum, p) => sum + (Number(p?.amount) || 0), 0)
    : 0
  return Math.max(0, finance.totalAmount - deposit - paid)
}

export function shouldAutoArchiveLead(mainStatus?: string, financeStatus?: string): boolean {
  if (mainStatus === 'cancelled') return true
  return mainStatus === 'delivered' && financeStatus === 'settled'
}

export function isLeadFollowUpOverdue(followUpDate?: string | null, archived?: boolean): boolean {
  if (!followUpDate || archived) return false
  const todayTehran = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' }).format(new Date())
  return String(followUpDate).slice(0, 10) < todayTehran
}

export function stripFinanceForActor(lead: any, actorId: string, isSuperAdmin: boolean): any {
  const status = lead?.finance?.status as FinanceWorkflowStage | undefined
  if (canViewFinance(actorId, isSuperAdmin, status)) {
    return {
      ...lead,
      _canEditFinance: canEditFinance(actorId, isSuperAdmin),
      _canViewFinance: true
    }
  }
  return {
    ...lead,
    finance: lead?.finance
      ? { active: Boolean(lead.finance.active), status: 'hidden', totalAmount: null, deposit: null, payments: [] }
      : { active: false, status: 'hidden', totalAmount: null, deposit: null, payments: [] },
    _canEditFinance: false,
    _canViewFinance: false
  }
}

// ── Parallel tracks & multi-assignee helpers ─────────────────────────────
export interface LeadTrack {
  id: string
  stage: MainWorkflowStage
  assigneeIds: string[]
  startedAt: string
  startedByName?: string
  timeLabel?: string
}

/** Every staff id currently responsible for a lead (primary + co-owners + parallel tracks). */
export function getLeadAllAssigneeIds(lead: any): string[] {
  const ids = new Set<string>()
  if (lead?.assignedTo) ids.add(String(lead.assignedTo))
  if (Array.isArray(lead?.assignedToIds)) lead.assignedToIds.forEach((id: any) => id && ids.add(String(id)))
  if (Array.isArray(lead?.tracks)) {
    for (const t of lead.tracks) {
      if (Array.isArray(t?.assigneeIds)) t.assigneeIds.forEach((id: any) => id && ids.add(String(id)))
    }
  }
  return Array.from(ids)
}

const AVATAR_PALETTE = [
  'bg-sky-100 text-sky-800',
  'bg-violet-100 text-violet-800',
  'bg-amber-100 text-amber-900',
  'bg-rose-100 text-rose-800',
  'bg-teal-100 text-teal-800',
  'bg-indigo-100 text-indigo-800',
  'bg-lime-100 text-lime-800',
  'bg-fuchsia-100 text-fuchsia-800'
]

export function staffAvatarClass(id?: string | null): string {
  if (!id) return 'bg-slate-100 text-slate-600'
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return AVATAR_PALETTE[h % AVATAR_PALETTE.length]
}

export function staffBareName(id?: string | null): string {
  return getShortStaffName(id).replace(/^(آقای|خانم|مهندس)\s+/, '')
}

export function staffInitial(id?: string | null): string {
  return staffBareName(id).charAt(0) || '؟'
}
