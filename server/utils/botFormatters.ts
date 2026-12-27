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

export const LEAD_STAGE_FA: Record<string, string> = {
  triage: 'بررسی اولیه / نیازسنجی',
  sales: 'واحد فروش و پیش‌فاکتور',
  mockup: 'واحد ماکت و نمونه‌سازی',
  design: 'واحد طراحی و قالب تیغ',
  finance: 'واحد مالی',
  production: 'واحد تولید و چاپ'
}

export const MAIL_FOLDER_FA: Record<string, string> = {
  inbox: 'ورودی',
  sent: 'ارسال‌شده',
  drafts: 'پیش‌نویس',
  archive: 'آرشیو',
  junk: 'هرزنامه',
  trash: 'سطل زباله'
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
      { text: '🟢 کاربران آنلاین', callback_data: 'cmd:live:15' },
      { text: '📥 استعلام‌های CRM', callback_data: 'cmd:leads:0:priority' }
    ],
    [
      { text: '⚡ ۱ ساعت', callback_data: 'cmd:stats:1h' },
      { text: '🕒 ۳ ساعت', callback_data: 'cmd:stats:3h' },
      { text: '🕕 ۶ ساعت', callback_data: 'cmd:stats:6h' },
      { text: '🕛 ۱۲ ساعت', callback_data: 'cmd:stats:12h' }
    ],
    [
      { text: '📊 ۲۴ ساعت', callback_data: 'cmd:stats:24h' },
      { text: '📅 ۷ روز', callback_data: 'cmd:stats:7d' },
      { text: '🗓 ۳۰ روز', callback_data: 'cmd:stats:30d' },
      { text: '⏱ دلخواه', callback_data: 'cmd:customrange:stats' }
    ],
    [
      { text: '👥 بازدیدکنندگان یکتا', callback_data: 'cmd:users:real:all:0' },
      { text: '🔥 صفحات پربازدید', callback_data: 'cmd:pages:all:all:0' }
    ],
    [
      { text: '🎯 قیف و وب‌وایتالز', callback_data: 'cmd:funnel:all' },
      { text: '📬 ایمیل‌های من', callback_data: 'cmd:mail:0:inbox:0' }
    ],
    [
      { text: '🏠 آمار تیم خودمون', callback_data: 'cmd:users:self:all:0' },
      { text: '🔄 بروزرسانی', callback_data: 'cmd:home' }
    ]
  ]
}

export function buildMainMenuKeyboard(opts?: {
  onlineCount?: number
  openLeads?: number
  unreadMail?: number
  showMail?: boolean
}) {
  const onlineBadge = opts?.onlineCount ? ` (${toFa(opts.onlineCount)})` : ''
  const leadsBadge = opts?.openLeads ? ` (${toFa(opts.openLeads)})` : ''
  const mailBadge = opts?.unreadMail ? ` (${toFa(opts.unreadMail)})` : ''
  const rows: any[][] = [
    [
      { text: `🟢 آنلاین${onlineBadge}`, callback_data: 'cmd:live:15' },
      { text: `📥 استعلام‌ها${leadsBadge}`, callback_data: 'cmd:leads:0:priority' }
    ],
    [
      { text: '۱س', callback_data: 'cmd:stats:1h' },
      { text: '۳س', callback_data: 'cmd:stats:3h' },
      { text: '۶س', callback_data: 'cmd:stats:6h' },
      { text: '۱۲س', callback_data: 'cmd:stats:12h' },
      { text: '۲۴س', callback_data: 'cmd:stats:24h' }
    ],
    [
      { text: '۴۸س', callback_data: 'cmd:stats:48h' },
      { text: '۷ روز', callback_data: 'cmd:stats:7d' },
      { text: '۳۰ روز', callback_data: 'cmd:stats:30d' },
      { text: 'کل', callback_data: 'cmd:stats:all' },
      { text: '⏱ دلخواه', callback_data: 'cmd:customrange:stats' }
    ],
    [
      { text: '👥 بازدیدکنندگان', callback_data: 'cmd:users:real:all:0' },
      { text: '🔥 صفحات', callback_data: 'cmd:pages:all:all:0' },
      { text: '🎯 قیف', callback_data: 'cmd:funnel:all' }
    ]
  ]
  if (opts?.showMail !== false) {
    rows.push([
      { text: `📬 ایمیل‌ها${mailBadge}`, callback_data: 'cmd:mail:0:inbox:0' },
      { text: '🏠 تیم خودمون', callback_data: 'cmd:users:self:all:0' }
    ])
  } else {
    rows.push([
      { text: '🏠 آمار تیم خودمون', callback_data: 'cmd:users:self:all:0' },
      { text: '🆔 وضعیت حساب', callback_data: 'cmd:id' }
    ])
  }
  rows.push([{ text: '🔄 بروزرسانی داشبورد', callback_data: 'cmd:home' }])
  return { inline_keyboard: rows }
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

/** Italic HTML helper (escaped) */
export function italic(val: string | number): string {
  return `<i>${escHtml(val)}</i>`
}

/** Monospace HTML code pill inside LRI isolation */
export function code(val: string | number): string {
  return `\u2066<code>${escHtml(val)}</code>\u2069`
}

/** Preformatted monospace block (ideal for sparklines and aligned tables) */
export function pre(val: string): string {
  return `<pre>${escHtml(val)}</pre>`
}

/** Blockquote helper (optionally collapsible in Telegram Bot API 7.4+) */
export function quote(val: string | number, expandable = false): string {
  const safe = escHtml(val)
  return expandable ? `<blockquote expandable>${safe}</blockquote>` : `<blockquote>${safe}</blockquote>`
}

/** Normalize Persian/Arabic digits to ASCII digits */
export function toEnDigits(val: string | number): string {
  return String(val)
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
}

/** Parse arbitrary user range input (e.g. "3", "5h", "6 ساعت", "30m", "2d", "7d", "all") */
export function parseTimeRangeInput(raw?: string | null, fallback = '24h'): string {
  const clean = toEnDigits(raw || '').trim().toLowerCase()
  if (!clean) return fallback
  if (clean === 'all' || clean === 'کل' || clean === 'همه') return 'all'
  const mMatch = clean.match(/^(\d{1,4})\s*(?:m|min|mins|د|دقیقه)$/)
  if (mMatch) {
    const mins = Math.max(1, Math.min(43200, Number(mMatch[1])))
    return `${mins}m`
  }
  const hMatch = clean.match(/^(\d{1,4})\s*(?:h|hr|hrs|س|ساعت)?$/)
  if (hMatch) {
    const hrs = Math.max(1, Math.min(720, Number(hMatch[1])))
    return `${hrs}h`
  }
  const dMatch = clean.match(/^(\d{1,3})\s*(?:d|day|days|ر|روز)$/)
  if (dMatch) {
    const days = Math.max(1, Math.min(365, Number(dMatch[1])))
    return `${days}d`
  }
  return fallback
}

export function formatRangeLabel(range?: string): string {
  const r = String(range || '24h').trim().toLowerCase()
  if (r === 'all') return 'کل تاریخچه'
  const mMatch = r.match(/^(\d+)m$/)
  if (mMatch) return `${toFa(mMatch[1])} دقیقه اخیر`
  const hMatch = r.match(/^(\d+)h$/)
  if (hMatch) return `${toFa(hMatch[1])} ساعت اخیر`
  const dMatch = r.match(/^(\d+)d$/)
  if (dMatch) return `${toFa(dMatch[1])} روز اخیر`
  return `${toFa(r)}`
}

export function rangeToHours(range?: string): number | null {
  const r = String(range || '').trim().toLowerCase()
  const mMatch = r.match(/^(\d+)m$/)
  if (mMatch) return Number(mMatch[1]) / 60
  const hMatch = r.match(/^(\d+)h$/)
  if (hMatch) return Number(hMatch[1])
  const dMatch = r.match(/^(\d+)d$/)
  if (dMatch) return Number(dMatch[1]) * 24
  return null
}

/** Build a smooth inline range switcher with presets, -/+ hour stepper, and custom input trigger */
export function buildRangeKeyboardRows(
  callbackForRange: (range: string) => string,
  activeRange: string,
  customTarget: 'stats' | 'funnel' = 'stats'
): any[][] {
  const cur = String(activeRange || '24h').toLowerCase()
  const chip = (label: string, key: string) => ({
    text: cur === key ? `• ${label} •` : label,
    callback_data: callbackForRange(key)
  })
  const rows: any[][] = [
    [chip('۱س', '1h'), chip('۳س', '3h'), chip('۶س', '6h'), chip('۱۲س', '12h'), chip('۲۴س', '24h')],
    [chip('۴۸س', '48h'), chip('۷ر', '7d'), chip('۳۰ر', '30d'), chip('کل', 'all'), { text: '⏱ دلخواه', callback_data: `cmd:customrange:${customTarget}` }]
  ]
  const hMatch = cur.match(/^(\d+)h$/)
  if (hMatch) {
    const h = Number(hMatch[1])
    const prevH = Math.max(1, h - 1)
    const nextH = Math.min(720, h + 1)
    const stepRow: any[] = []
    if (h > 1) stepRow.push({ text: `➖ ${toFa(prevH)} ساعت`, callback_data: callbackForRange(`${prevH}h`) })
    stepRow.push({ text: `• ${toFa(h)} ساعت •`, callback_data: callbackForRange(`${h}h`) })
    if (h < 720) stepRow.push({ text: `➕ ${toFa(nextH)} ساعت`, callback_data: callbackForRange(`${nextH}h`) })
    rows.push(stepRow)
  }
  return rows
}

export function formatBytesFa(bytes?: number): string {
  const n = Number(bytes || 0)
  if (!n || n <= 0) return '۰ بایت'
  if (n < 1024) return `${toFa(n)} بایت`
  if (n < 1024 * 1024) return `${toFa(Math.round(n / 1024))} کیلوبایت`
  return `${toFa((n / (1024 * 1024)).toFixed(1).replace('.', '٫'))} مگابایت`
}

export function deltaBadge(current: number, previous: number): string {
  if (!previous && !current) return '—'
  if (!previous && current > 0) return '▲ جدید'
  const pct = Math.round(((current - previous) / previous) * 100)
  if (pct === 0) return '• بدون تغییر'
  return pct > 0 ? `▲ +${toFa(pct)}٪` : `▼ −${toFa(Math.abs(pct))}٪`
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
