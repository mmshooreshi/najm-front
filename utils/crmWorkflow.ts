// utils/crmWorkflow.ts
// Single source of truth for Najm Print two-menu CRM workflow & RBAC rules.

export type JobType = 'print_only' | 'print_and_postpress'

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

export const MAIN_STAGE_OPTIONS: Array<{ value: MainWorkflowStage; label: string; postPressOnly?: boolean }> = [
  { value: 'new', label: '۱. جدید' },
  { value: 'called_no_answer', label: '۲. تماس بی‌پاسخ' },
  { value: 'contacted', label: '۳. در حال پیگیری' },
  { value: 'waiting_customer_info', label: '۴. منتظر اطلاعات یا فایل مشتری' },
  { value: 'mockup_in_progress', label: '۵. در حال ساخت ماکت' },
  { value: 'mockup_done', label: '۶. ماکت ساخته شد' },
  { value: 'waiting_customer_approval', label: '۷. منتظر تأیید مشتری' },
  { value: 'proforma_sent', label: '۸. پیش‌فاکتور ارسال شد' },
  { value: 'order_confirmed', label: '۹. سفارش تأیید شد' },
  { value: 'design_in_progress', label: '۱۰. در حال طراحی یا اصلاح فایل' },
  { value: 'printing', label: '۱۱. در حال چاپ' },
  { value: 'sent_to_postpress', label: '۱۲. ارسال به پساچاپ', postPressOnly: true },
  { value: 'postpress', label: '۱۳. در حال پساچاپ', postPressOnly: true },
  { value: 'ready_for_delivery', label: '۱۴. آماده تحویل' },
  { value: 'delivered', label: '۱۵. تحویل شد' },
  { value: 'cancelled', label: '۱۶. انصراف' }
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

export const MAIN_STAGE_LABELS: Record<string, string> = Object.fromEntries(
  MAIN_STAGE_OPTIONS.map((o) => [o.value, o.label])
)

export const FINANCE_STAGE_LABELS: Record<string, string> = Object.fromEntries(
  FINANCE_STAGE_OPTIONS.map((o) => [o.value, o.label])
)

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
      if (jobType === 'print_and_postpress') {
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
