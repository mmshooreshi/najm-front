// server/utils/botFormatters.ts
export const RLM = '\u200F'
export const LRM = '\u200E'

export const LEAD_STATUS_FA: Record<string, string> = {
  new: '◆ جدید',
  called_no_answer: '○ بی‌پاسخ',
  contacted: '▸ در حال پیگیری',
  completed: '✓ تکمیل / پیش‌فاکتور',
  cancelled: '✕ انصراف'
}

export const LEAD_STATUS_SHORT: Record<string, string> = {
  new: 'جدید',
  called_no_answer: 'بی‌پاسخ',
  contacted: 'در پیگیری',
  completed: 'تکمیل',
  cancelled: 'انصراف'
}

export const CATEGORY_FA: Record<string, string> = {
  hardbox: 'هاردباکس لوکس',
  'folding-carton': 'جعبه مقوایی و ایندربرد',
  folding_carton: 'جعبه مقوایی و ایندربرد',
  'laminated-carton': 'کارتن لمینتی صادراتی',
  laminated_carton: 'کارتن لمینتی صادراتی',
  'shopping-bag': 'ساک دستی تبلیغاتی',
  shopping_bag: 'ساک دستی تبلیغاتی',
  catalog_brochure: 'کاتالوگ و بروشور',
  'offset-print': 'چاپ افست اختصاصی'
}

export const SOURCE_FA: Record<string, string> = {
  google_organic: 'جست‌وجوی گوگل',
  google_ads: 'تبلیغات گوگل',
  chatgpt: 'ChatGPT',
  ai_assistant: 'هوش مصنوعی',
  social: 'شبکه اجتماعی',
  utm: 'کمپین UTM',
  referral: 'ارجاعی',
  direct: 'مستقیم',
  other: 'سایر'
}

export const MAIN_MENU_KEYBOARD = {
  inline_keyboard: [
    [
      { text: '● کاربران آنلاین', callback_data: 'cmd:live' },
      { text: '◆ استعلام‌های CRM', callback_data: 'cmd:leads:0:priority' }
    ],
    [
      { text: '▪ آمار ۲۴ ساعت', callback_data: 'cmd:stats' },
      { text: '▪ ۷ روز اخیر', callback_data: 'cmd:7d' },
      { text: '▪ کل تاریخچه', callback_data: 'cmd:all' }
    ],
    [
      { text: '▸ بازدیدکنندگان یکتا', callback_data: 'cmd:users:real:all:0' },
      { text: '▸ صفحات پربازدید', callback_data: 'cmd:pages:all:all:0' }
    ],
    [
      { text: '▸ قیف تبدیل و سرعت', callback_data: 'cmd:funnel:all' },
      { text: '▪ آمار تیم خودمون', callback_data: 'cmd:users:self:all:0' }
    ],
    [
      { text: '↻ بروزرسانی داشبورد', callback_data: 'cmd:home' }
    ]
  ]
}

export const HR = '──────────────────────'

export function toFa(val: number | string): string {
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

export function escHtml(val: number | string): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/** Isolate LTR tokens (URLs, metrics, IDs, commands) so BiDi never flips surrounding Persian */
export function ltr(val: string | number): string {
  return `\u2066${String(val)}\u2069`
}

/** Bold HTML helper (escaped) */
export function b(val: string | number): string {
  return `<b>${escHtml(val)}</b>`
}

/** Monospace HTML code pill inside LRI isolation */
export function code(val: string | number): string {
  return `\u2066<code>${escHtml(val)}</code>\u2069`
}

/** Anchor every non-empty line with RLM (\u200F) so Telegram always renders paragraphs RTL */
export function rtlLine(line: string): string {
  if (!line) return ''
  return line.startsWith(RLM) ? line : `${RLM}${line}`
}

export function rtlDoc(lines: string[]): string {
  return lines.map(rtlLine).join('\n')
}

export function formatDurationFa(sec = 0): string {
  if (!sec || sec <= 0) return '۰ ثانیه'
  if (sec < 60) return `${toFa(Math.round(sec))} ثانیه`
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = Math.round(sec % 60)
  if (h > 0) return m > 0 ? `${toFa(h)} س ${toFa(m)} د` : `${toFa(h)} ساعت`
  return s > 0 ? `${toFa(m)} د ${toFa(s)} ث` : `${toFa(m)} دقیقه`
}

export function formatTimeAgoFa(input?: string | number | null): string {
  if (!input) return 'نامشخص'
  const ms = typeof input === 'number' ? input : new Date(input).getTime()
  if (!ms || Number.isNaN(ms)) return 'نامشخص'
  const diff = Math.max(0, Math.round((Date.now() - ms) / 1000))
  if (diff < 45) return 'چند لحظه پیش'
  if (diff < 60) return `${toFa(diff)} ثانیه پیش`
  const mins = Math.floor(diff / 60)
  if (mins < 60) return `${toFa(mins)} دقیقه پیش`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${toFa(hours)} ساعت پیش`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${toFa(days)} روز پیش`
  const weeks = Math.floor(days / 7)
  if (days < 30) return `${toFa(weeks)} هفته پیش`
  const months = Math.floor(days / 30)
  return `${toFa(months)} ماه پیش`
}

export function formatTehranDateTime(input?: string | number | null): string {
  if (!input) return ''
  const d = typeof input === 'number' ? new Date(input) : new Date(input)
  if (Number.isNaN(d.getTime())) return ''
  try {
    const dateStr = new Intl.DateTimeFormat('fa-IR', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(d)
    const timeStr = new Intl.DateTimeFormat('fa-IR', {
      timeZone: 'Asia/Tehran',
      hour: '2-digit',
      minute: '2-digit'
    }).format(d)
    return `${dateStr} · ${timeStr}`
  } catch {
    return ''
  }
}

export function makeBar(pct: number, width = 10): string {
  const filled = Math.max(0, Math.min(width, Math.round((pct / 100) * width)))
  return `\u2066<code>${'▓'.repeat(filled)}${'░'.repeat(width - filled)}</code>\u2069`
}

export function leadCmdToken(id: string): string {
  return String(id || '')
    .replace(/^req[-_]?/i, '')
    .replace(/[^a-zA-Z0-9]/g, '_')
}

export function findLeadByToken(leads: any[], token: string): any | undefined {
  const clean = String(token || '').trim()
  if (!clean) return undefined
  return (
    leads.find((l) => l.id === clean || leadCmdToken(l.id) === clean) ||
    leads.find((l) => leadCmdToken(l.id).startsWith(clean))
  )
}

export function formatJourneyCompact(pages?: Array<{ url: string }> | string[]): string {
  if (!Array.isArray(pages) || pages.length === 0) return ''
  const urls: string[] = []
  for (const item of pages) {
    const u = (typeof item === 'string' ? item : item?.url || '/').split('?')[0] || '/'
    if (urls[urls.length - 1] !== u) urls.push(u)
  }
  if (urls.length === 0) return ''
  if (urls.length <= 3) {
    return `\u2066${urls.map((u) => `<code>${escHtml(u)}</code>`).join(' → ')}\u2069`
  }
  return `\u2066<code>${escHtml(urls[0])}</code> → <code>${escHtml(urls[1])}</code> → (+${toFa(urls.length - 3)}) → <code>${escHtml(urls[urls.length - 1])}</code>\u2069`
}

export function getUniqueOnlineCount(live: any): number {
  const list = live?.active_sessions || []
  if (list.length === 0) return live?.active_visitors || 0
  return new Set(list.map((s: any) => s.visitor_id || s.fingerprint || s.ip_hash || s.session_id)).size
}
