// server/utils/botGateway.ts
import fs from 'node:fs'
import path from 'node:path'

export type BotEventKey =
  | 'new_lead'
  | 'status_change'
  | 'sales_handoff'
  | 'dieline_download'
  | 'spec_configured'
  | 'daily_digest'
  | 'ui_error'

export interface BotTarget {
  id: string
  platform: 'bale' | 'telegram' | 'whatsapp'
  label: string
  chatId: string
  enabled: boolean
}

export interface BotPresetTemplate {
  id: string
  title: string
  tag: string
  text: string
}

export interface BotDispatchLog {
  timestamp: string
  platform: string
  targetLabel: string
  chatId?: string
  eventKey: string
  ok: boolean
  messageId?: number | string
  detail?: string
}

export interface BotEventRule {
  template: string
  fields: string[]
  includeButtons: boolean
  targetIds: string[]
}

export interface BotGatewayConfig {
  bale: {
    enabled: boolean
    botToken: string
    chatId: string
  }
  telegram: {
    enabled: boolean
    botToken: string
    chatId: string
  }
  whatsapp: {
    enabled: boolean
    webhookUrl: string
    defaultPhone: string
  }
  targets: BotTarget[]
  events: Record<BotEventKey, boolean>
  eventRules?: Partial<Record<BotEventKey, BotEventRule>>
  templates: BotPresetTemplate[]
}

const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'
const PB_SUPERUSER_TOKEN =
  process.env.PB_SUPERUSER_TOKEN ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'
const PB_CONFIG_SLUG = 'bot-config'

const CONFIG_PATH = path.resolve(process.cwd(), '.data', 'bot_config.json')
const LOGS_PATH = path.resolve(process.cwd(), '.data', 'bot_logs.json')

const DEFAULT_EVENTS: Record<BotEventKey, boolean> = {
  new_lead: true,
  status_change: true,
  sales_handoff: false,
  dieline_download: false,
  spec_configured: false,
  daily_digest: false,
  ui_error: false
}

export const DEFAULT_EVENT_RULES: Record<BotEventKey, BotEventRule> = {
  new_lead: {
    template:
      '🟢 استعلام / درخواست جدید\n👤 مشتری: {name}\n📱 تلفن: {phone}\n📦 محصول: {product}\n🔢 تیراژ: {quantity}\n⏰ زمان تماس: {timeSlot}\n📝 توضیحات: {notes}',
    fields: ['name', 'phone', 'product', 'quantity', 'timeSlot', 'mockup', 'page', 'notes'],
    includeButtons: true,
    targetIds: []
  },
  status_change: {
    template: '🔄 تغییر وضعیت در CRM\n👤 مشتری: {name}\n📌 وضعیت جدید: {status}\n📝 یادداشت: {notes}',
    fields: ['name', 'phone', 'status', 'notes'],
    includeButtons: false,
    targetIds: []
  },
  sales_handoff: {
    template: '📞 کلیک تماس / واتساپ\n🔗 مسیر: {page}\n📱 دستگاه: {device}\n🕒 زمان: {time}',
    fields: ['page', 'device'],
    includeButtons: false,
    targetIds: []
  },
  dieline_download: {
    template: '📐 دانلود قالب تیغ\n📄 فایل: {product}\n🔗 صفحه: {page}\n🕒 زمان: {time}',
    fields: ['product', 'page'],
    includeButtons: false,
    targetIds: []
  },
  spec_configured: {
    template: '🧊 محاسبه‌گر ابعاد سه‌بعدی\n📦 ابعاد/مدل: {product}\n🔗 صفحه: {page}',
    fields: ['product', 'page', 'device'],
    includeButtons: false,
    targetIds: []
  },
  daily_digest: {
    template: '📊 خلاصه روزانه آمار سایت\n👥 نشست‌ها: {quantity}\n📄 بازدید صفحات: {page}',
    fields: ['quantity', 'page'],
    includeButtons: false,
    targetIds: []
  },
  ui_error: {
    template: '⚠️ خطای فنی سایت\n🔗 صفحه: {page}\n📝 جزئیات: {notes}',
    fields: ['page', 'notes', 'device'],
    includeButtons: false,
    targetIds: []
  }
}

const DEFAULT_TEMPLATES: BotPresetTemplate[] = [
  {
    id: 'quote',
    title: 'ارسال پیش‌فاکتور چاپی',
    tag: 'فروش',
    text: 'سلام [نام] گرامی، وقت بخیر.\nپیش‌فاکتور استعلام قیمت سفارش جعبه/کارتن شما محاسبه و آماده گردید. لطفاً جهت هماهنگی با ما در ارتباط باشید.'
  },
  {
    id: 'mockup',
    title: 'آماده شدن ماکت و قالب',
    tag: 'طراحی',
    text: 'سلام [نام] عزیز.\nماکت ابعادی دقیق جعبه درخواستی شما آماده شد. جهت بررسی خطوط تا و برش با شما هماهنگ می‌شویم.'
  },
  {
    id: 'ready',
    title: 'آماده شدن سفارش و بارگیری',
    tag: 'تحویل',
    text: 'سلام [نام] عزیز.\nسفارش بسته‌بندی شما تولید و در انبار مجتمع چاپ نجم آماده بارگیری می‌باشد.'
  }
]

const DEFAULT_CONFIG: BotGatewayConfig = {
  bale: {
    enabled: Boolean(process.env.BALE_BOT_TOKEN && process.env.BALE_CHAT_ID),
    botToken: process.env.BALE_BOT_TOKEN || '',
    chatId: process.env.BALE_CHAT_ID || ''
  },
  telegram: {
    enabled: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
    botToken: process.env.TELEGRAM_BOT_TOKEN || '',
    chatId: process.env.TELEGRAM_CHAT_ID || ''
  },
  whatsapp: {
    enabled: Boolean(process.env.WHATSAPP_WEBHOOK_URL),
    webhookUrl: process.env.WHATSAPP_WEBHOOK_URL || '',
    defaultPhone: '09333204203'
  },
  targets: [],
  events: { ...DEFAULT_EVENTS },
  templates: [...DEFAULT_TEMPLATES]
}

function mergeConfig(raw: any): BotGatewayConfig {
  const envTgToken = process.env.TELEGRAM_BOT_TOKEN || ''
  const envTgChatId = process.env.TELEGRAM_CHAT_ID || ''
  const envBaleToken = process.env.BALE_BOT_TOKEN || ''
  const envBaleChatId = process.env.BALE_CHAT_ID || ''

  const tgToken = raw?.telegram?.botToken || envTgToken
  const baleToken = raw?.bale?.botToken || envBaleToken

  return {
    bale: {
      ...DEFAULT_CONFIG.bale,
      ...(raw?.bale || {}),
      enabled: raw?.bale?.enabled ?? Boolean(baleToken),
      botToken: baleToken,
      chatId: raw?.bale?.chatId || envBaleChatId
    },
    telegram: {
      ...DEFAULT_CONFIG.telegram,
      ...(raw?.telegram || {}),
      enabled: raw?.telegram?.enabled ?? Boolean(tgToken),
      botToken: tgToken,
      chatId: raw?.telegram?.chatId || envTgChatId
    },
    whatsapp: { ...DEFAULT_CONFIG.whatsapp, ...(raw?.whatsapp || {}) },
    targets: Array.isArray(raw?.targets) ? raw.targets : [],
    events: { ...DEFAULT_EVENTS, ...(raw?.events || {}) },
    templates: Array.isArray(raw?.templates) && raw.templates.length > 0 ? raw.templates : [...DEFAULT_TEMPLATES]
  }
}

export function readBotConfig(): BotGatewayConfig {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      return mergeConfig(JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8')))
    }
  } catch {}
  return mergeConfig({})
}

let botConfigCache: { value: BotGatewayConfig; expiresAt: number } | null = null
const BOT_CONFIG_CACHE_TTL_MS = 60_000

export async function readBotConfigAsync(): Promise<BotGatewayConfig> {
  if (botConfigCache && Date.now() < botConfigCache.expiresAt) {
    return botConfigCache.value
  }
  try {
    const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      query: { filter: `slug="${PB_CONFIG_SLUG}"` },
      timeout: 2000
    }).catch(() => null)
    const item = res?.items?.[0]
    if (item?.uiData) {
      let data = item.uiData
      if (typeof data === 'string') {
        try { data = JSON.parse(data) } catch {}
      }
      if (data && typeof data === 'object') {
        const merged = mergeConfig(data)
        botConfigCache = { value: merged, expiresAt: Date.now() + BOT_CONFIG_CACHE_TTL_MS }
        try {
          const dir = path.dirname(CONFIG_PATH)
          if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
          fs.writeFileSync(CONFIG_PATH, JSON.stringify(merged, null, 2), 'utf-8')
        } catch {}
        return merged
      }
    }
  } catch {}
  const localCfg = readBotConfig()
  botConfigCache = { value: localCfg, expiresAt: Date.now() + 5_000 }
  return localCfg
}

export async function writeBotConfigAsync(cfg: Partial<BotGatewayConfig>): Promise<BotGatewayConfig> {
  const current = await readBotConfigAsync()
  const next = mergeConfig({
    ...current,
    ...cfg,
    bale: { ...current.bale, ...(cfg.bale || {}) },
    telegram: { ...current.telegram, ...(cfg.telegram || {}) },
    whatsapp: { ...current.whatsapp, ...(cfg.whatsapp || {}) },
    targets: Array.isArray(cfg.targets) ? cfg.targets : current.targets,
    events: { ...current.events, ...(cfg.events || {}) },
    templates: Array.isArray(cfg.templates) ? cfg.templates : current.templates
  })

  try {
    const dir = path.dirname(CONFIG_PATH)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2), 'utf-8')
  } catch {}

  // Persist to PocketBase so Vercel serverless lambdas share the exact same config
  try {
    const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      query: { filter: `slug="${PB_CONFIG_SLUG}"` },
      timeout: 4000
    }).catch(() => null)
    const existing = res?.items?.[0]
    if (existing?.id) {
      await $fetch(`${PB_SERVER_URL}/api/collections/pages/records/${existing.id}`, {
        method: 'PATCH',
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        body: { uiData: next, title: 'Bot Gateway Config' },
        timeout: 4000
      })
      for (const dup of (res?.items || []).slice(1)) {
        if (dup?.id) {
          await $fetch(`${PB_SERVER_URL}/api/collections/pages/records/${dup.id}`, {
            method: 'DELETE',
            headers: { Authorization: PB_SUPERUSER_TOKEN },
            timeout: 3000
          }).catch(() => {})
        }
      }
    } else {
      await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
        method: 'POST',
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        body: { slug: PB_CONFIG_SLUG, title: 'Bot Gateway Config', uiData: next },
        timeout: 4000
      })
    }
  } catch {}

  botConfigCache = { value: next, expiresAt: Date.now() + BOT_CONFIG_CACHE_TTL_MS }
  return next
}

export function readBotLogs(): BotDispatchLog[] {
  try {
    if (fs.existsSync(LOGS_PATH)) {
      const raw = JSON.parse(fs.readFileSync(LOGS_PATH, 'utf-8'))
      if (Array.isArray(raw)) return raw.slice(0, 25)
    }
  } catch {}
  return []
}

function appendBotLog(entry: BotDispatchLog) {
  try {
    const dir = path.dirname(LOGS_PATH)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    const list = [entry, ...readBotLogs()].slice(0, 25)
    fs.writeFileSync(LOGS_PATH, JSON.stringify(list, null, 2), 'utf-8')
  } catch {}
}

function toFaDigits(val: number | string): string {
  return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function leadCmdToken(id: string): string {
  return String(id || '')
    .replace(/^req[-_]?/i, '')
    .replace(/[^a-zA-Z0-9]/g, '_')
}

function buildLeadMessage(lead: any, rule?: BotEventRule): string {
  const fields = Array.isArray(rule?.fields) && rule!.fields.length > 0
    ? rule!.fields
    : ['name', 'phone', 'product', 'quantity', 'timeSlot', 'mockup', 'page', 'notes']

  const tokens: Record<string, string> = {
    '{name}': fields.includes('name') ? `${lead?.name || 'کاربر سایت'}${lead?.company ? ` (${lead.company})` : ''}` : '-',
    '{phone}': fields.includes('phone') ? (lead?.phone || '---') : '-',
    '{product}': fields.includes('product') ? (lead?.category || lead?.productContext || 'مشاوره بسته‌بندی') : '-',
    '{quantity}': fields.includes('quantity') ? toFaDigits(lead?.quantity || 'نامشخص') : '-',
    '{timeSlot}': fields.includes('timeSlot') ? toFaDigits(lead?.timeSlot || 'نامشخص') : '-',
    '{notes}': fields.includes('notes') ? (lead?.description || '-') : '-',
    '{page}': fields.includes('page') ? (lead?.sourcePage || lead?.referer || '/') : '-',
    '{status}': lead?.status || 'جدید',
    '{device}': lead?.device || 'نامشخص',
    '{time}': new Date().toLocaleTimeString('fa-IR', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit' })
  }

  if (rule?.template && rule.template.trim()) {
    let out = rule.template
    for (const [k, v] of Object.entries(tokens)) {
      out = out.split(k).join(v)
    }
    return out
      .split('\n')
      .map((l) => (l ? `\u200F${l}` : ''))
      .join('\n')
      .trim()
  }

  const esc = (s: any) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const code = (s: any) => `\u2066<code>${esc(s)}</code>\u2069`
  const nameLabel = `${lead?.name || 'کاربر سایت'}${lead?.company ? ` (${lead.company})` : ''}`

  const headerTitle = lead?.source === 'in_person'
    ? '◆ <b>پروژه حضوری جدید در چاپ نجم</b>'
    : '◆ <b>استعلام / درخواست جدید در چاپ نجم</b>'

  const lines = [
    `\u200F${headerTitle}`,
    `\u200F──────────────────────`,
    fields.includes('name') ? `\u200F┌ نام مشتری: <b>${esc(nameLabel)}</b>` : '',
    fields.includes('phone') ? `\u200F│ تماس: ${code(lead?.phone || '---')}` : '',
    fields.includes('product') ? `\u200F│ محصول: <b>${esc(lead?.category || lead?.productContext || 'مشاوره بسته‌بندی')}</b>` : '',
    fields.includes('quantity') ? `\u200F│ تیراژ: ${code(toFaDigits(lead?.quantity || 'نامشخص'))}` : '',
    lead?.assignedToName ? `\u200F│ مسئول پیگیری: <b>${esc(lead.assignedToName)}</b>` : '',
    fields.includes('timeSlot') && lead?.timeSlot ? `\u200F│ زمان تماس: ${esc(toFaDigits(lead.timeSlot))}` : '',
    fields.includes('mockup') && lead?.mockupRequested ? `\u200F│ ماکت ابعادی: <b>بله</b>` : '',
    fields.includes('page') && (lead?.sourcePage || lead?.referer)
      ? `\u200F│ صفحه ثبت: ${code(lead?.sourcePage || '/')}${lead?.referer && lead?.referer !== 'ورود مستقیم' ? ` · منبع: ${esc(lead.referer)}` : ''}`
      : '',
    lead?.journey ? `\u200F│ مسیر کاربر: \u2066<code>${esc(lead.journey)}</code>\u2069` : '',
    fields.includes('notes') && lead?.description
      ? `\u200F└ توضیحات:\n<blockquote expandable>${esc(String(lead.description).slice(0, 700))}</blockquote>`
      : `\u200F└ ثبت‌شده در پنل CRM`,
    lead?.id ? `\n\u200F▸ پرونده و اقدام: \u2066/l_${leadCmdToken(String(lead.id))}\u2069` : ''
  ].filter(Boolean)
  return lines.join('\n')
}

function buildInlineKeyboard(leadId: string) {
  return {
    inline_keyboard: [
      [
        { text: '✓ تماس گرفتم', callback_data: `lead:${leadId}:contacted` },
        { text: '○ پاسخ نداد', callback_data: `lead:${leadId}:called_no_answer` }
      ],
      [
        { text: '◆ تکمیل / پیش‌فاکتور', callback_data: `lead:${leadId}:completed` },
        { text: '▸ جزئیات پرونده', callback_data: `cmd:lead:${leadId}` }
      ]
    ]
  }
}

function stripHtmlForPlainMessenger(text: string): string {
  return text
    .replace(/<\/?(?:b|i|code|pre|u|s|a|blockquote)(?:\s[^>]*)?>/gi, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

async function sendMessengerBotMessage(
  baseUrl: string,
  botToken: string,
  chatId: string,
  text: string,
  replyMarkup?: any
) {
  if (!botToken || !chatId) return { ok: false, error: 'توکن یا Chat ID خالی است' }
  const isTelegram = baseUrl.includes('api.telegram.org')
  const payloadText = isTelegram ? text : stripHtmlForPlainMessenger(text)
  try {
    const res: any = await $fetch(`${baseUrl}/bot${botToken}/sendMessage`, {
      method: 'POST',
      body: {
        chat_id: chatId,
        text: payloadText,
        ...(isTelegram ? { parse_mode: 'HTML', disable_web_page_preview: true } : {}),
        ...(replyMarkup ? { reply_markup: replyMarkup } : {})
      },
      timeout: 7000
    })
    return {
      ok: Boolean(res?.ok),
      messageId: res?.result?.message_id,
      chatTitle: res?.result?.chat?.title || res?.result?.chat?.first_name || res?.result?.chat?.username || chatId,
      data: res
    }
  } catch (err: any) {
    const desc = err?.data?.description || err?.response?._data?.description || err?.message || 'Send failed'
    return { ok: false, error: desc }
  }
}

function resolveTargets(cfg: BotGatewayConfig): BotTarget[] {
  const list: BotTarget[] = [...(cfg.targets || []).filter((t) => t.enabled && t.chatId)]
  if (cfg.bale.enabled && cfg.bale.chatId && !list.some((t) => t.platform === 'bale' && t.chatId === cfg.bale.chatId)) {
    list.push({ id: 'default-bale', platform: 'bale', label: 'بله اصلی', chatId: cfg.bale.chatId, enabled: true })
  }
  if (cfg.telegram.enabled && cfg.telegram.chatId && !list.some((t) => t.platform === 'telegram' && t.chatId === cfg.telegram.chatId)) {
    list.push({ id: 'default-tg', platform: 'telegram', label: 'تلگرام اصلی', chatId: cfg.telegram.chatId, enabled: true })
  }
  return list
}

export async function dispatchBotMessage(
  eventKey: BotEventKey,
  text: string,
  replyMarkup?: any,
  extraPayload?: any
) {
  const cfg = await readBotConfigAsync()
  if (eventKey !== 'new_lead' && !cfg.events?.[eventKey]) {
    return { ok: false, skipped: true, reason: `رویداد ${eventKey} غیرفعال است`, results: [] }
  }
  if (eventKey === 'new_lead' && cfg.events?.new_lead === false && !extraPayload?.forceTest) {
    return { ok: false, skipped: true, reason: 'رویداد ثبت استعلام غیرفعال است', results: [] }
  }

  const rule = cfg.eventRules?.[eventKey]
  let targets = resolveTargets(cfg)
  if (Array.isArray(rule?.targetIds) && rule!.targetIds.length > 0) {
    targets = targets.filter((t) => rule!.targetIds.includes(t.id))
  }
  const effectiveMarkup = rule?.includeButtons === false ? undefined : replyMarkup
  const results: any[] = []

  for (const target of targets) {
    if (target.platform === 'bale') {
      if (!cfg.bale.enabled || !cfg.bale.botToken) {
        results.push({ targetId: target.id, platform: 'bale', label: target.label, chatId: target.chatId, ok: false, error: 'ربات بله غیرفعال است یا توکن ندارد' })
        continue
      }
      const r: any = await sendMessengerBotMessage('https://tapi.bale.ai', cfg.bale.botToken, target.chatId, text, effectiveMarkup)
      appendBotLog({
        timestamp: new Date().toISOString(),
        platform: 'bale',
        targetLabel: target.label || target.chatId,
        chatId: target.chatId,
        eventKey,
        ok: r.ok,
        messageId: r.messageId,
        detail: r.ok ? `ارسال شد (#${r.messageId || '-'})` : r.error
      })
      results.push({ targetId: target.id, platform: 'bale', label: target.label, chatId: target.chatId, ...r })
    } else if (target.platform === 'telegram') {
      if (!cfg.telegram.enabled || !cfg.telegram.botToken) {
        results.push({ targetId: target.id, platform: 'telegram', label: target.label, chatId: target.chatId, ok: false, error: 'ربات تلگرام غیرفعال است یا توکن ندارد' })
        continue
      }
      const r: any = await sendMessengerBotMessage('https://api.telegram.org', cfg.telegram.botToken, target.chatId, text, effectiveMarkup)
      appendBotLog({
        timestamp: new Date().toISOString(),
        platform: 'telegram',
        targetLabel: target.label || target.chatId,
        chatId: target.chatId,
        eventKey,
        ok: r.ok,
        messageId: r.messageId,
        detail: r.ok ? `ارسال شد (#${r.messageId || '-'})` : r.error
      })
      results.push({ targetId: target.id, platform: 'telegram', label: target.label, chatId: target.chatId, ...r })
    }
  }

  if (cfg.whatsapp.enabled && cfg.whatsapp.webhookUrl) {
    try {
      const res: any = await $fetch(cfg.whatsapp.webhookUrl, {
        method: 'POST',
        body: { event: eventKey, message: text, ...(extraPayload || {}) },
        timeout: 5000
      })
      appendBotLog({
        timestamp: new Date().toISOString(),
        platform: 'whatsapp',
        targetLabel: 'WhatsApp Webhook',
        eventKey,
        ok: true,
        detail: 'ارسال شد'
      })
      results.push({ targetId: 'whatsapp', platform: 'whatsapp', label: 'WhatsApp Webhook', ok: true, data: res })
    } catch (err: any) {
      appendBotLog({
        timestamp: new Date().toISOString(),
        platform: 'whatsapp',
        targetLabel: 'WhatsApp Webhook',
        eventKey,
        ok: false,
        detail: err?.message || 'Webhook failed'
      })
      results.push({ targetId: 'whatsapp', platform: 'whatsapp', label: 'WhatsApp Webhook', ok: false, error: err?.message })
    }
  }

  return { ok: results.some((r) => r.ok), results }
}

export async function notifyNewLead(lead: any, forceTest = false) {
  const cfg = await readBotConfigAsync()
  const rule = cfg.eventRules?.new_lead
  const text = buildLeadMessage(lead, rule)
  const keyboard = lead?.id && rule?.includeButtons !== false ? buildInlineKeyboard(String(lead.id)) : undefined
  return dispatchBotMessage('new_lead', text, keyboard, { lead, forceTest })
}

export async function sendDirectBotMessage(platform: 'bale' | 'telegram', chatId: string, text: string) {
  const cfg = await readBotConfigAsync()
  const baseUrl = platform === 'bale' ? 'https://tapi.bale.ai' : 'https://api.telegram.org'
  const token = platform === 'bale' ? cfg.bale.botToken : cfg.telegram.botToken
  if (!token) return { ok: false, error: `توکن ربات ${platform === 'bale' ? 'بله' : 'تلگرام'} تنظیم نشده است.` }
  const res: any = await sendMessengerBotMessage(baseUrl, token, chatId, text)
  appendBotLog({
    timestamp: new Date().toISOString(),
    platform,
    targetLabel: `ارسال مستقیم (${chatId})`,
    chatId,
    eventKey: 'direct_message',
    ok: res.ok,
    messageId: res.messageId,
    detail: res.ok ? `ارسال شد (#${res.messageId || '-'})` : res.error
  })
  return res
}

export async function getBotWebhookInfo(platform: 'bale' | 'telegram', tokenOverride?: string) {
  const cfg = await readBotConfigAsync()
  const baseUrl = platform === 'bale' ? 'https://tapi.bale.ai' : 'https://api.telegram.org'
  const token = tokenOverride || (platform === 'bale' ? cfg.bale.botToken : cfg.telegram.botToken)
  if (!token) return null
  try {
    const res: any = await $fetch(`${baseUrl}/bot${token}/getWebhookInfo`, { timeout: 5000 })
    const info = res?.result || {}
    return {
      url: String(info.url || ''),
      hasCustomCertificate: Boolean(info.has_custom_certificate),
      pendingUpdateCount: Number(info.pending_update_count) || 0,
      lastErrorDate: info.last_error_date ? new Date(info.last_error_date * 1000).toISOString() : null,
      lastErrorMessage: info.last_error_message ? String(info.last_error_message) : null
    }
  } catch {
    return null
  }
}

export async function discoverBotChats(platform: 'bale' | 'telegram', tokenOverride?: string) {
  const cfg = await readBotConfigAsync()
  const baseUrl = platform === 'bale' ? 'https://tapi.bale.ai' : 'https://api.telegram.org'
  const token = tokenOverride || (platform === 'bale' ? cfg.bale.botToken : cfg.telegram.botToken)
  if (!token) {
    return { ok: false, error: 'ابتدا Bot Token را وارد کنید.' }
  }

  try {
    const [meRes, webhookInfo] = await Promise.all([
      $fetch<any>(`${baseUrl}/bot${token}/getMe`, { timeout: 5000 }),
      getBotWebhookInfo(platform, token)
    ])
    const botInfo = meRes?.result || null

    const chatsMap = new Map<string, { chatId: string; title: string; type: string; username?: string; source?: string; access?: string; messageCount?: number }>()

    // 1) Load permanently captured chats from webhook directory (never misses chats!)
    try {
      const { readBotDirectoryAsync } = await import('~/server/utils/botDirectory')
      const dir = await readBotDirectoryAsync(true)
      for (const c of dir.chats) {
        if (c.platform === platform && c.chatId) {
          chatsMap.set(String(c.chatId), {
            chatId: String(c.chatId),
            title: c.title,
            type: c.type || 'private',
            username: c.username,
            source: 'webhook',
            access: c.access,
            messageCount: c.messageCount
          })
        }
      }
    } catch {}

    // 2) Only try getUpdates if no webhook is active
    let webhookWarning = ''
    if (!webhookInfo?.url) {
      try {
        const updRes: any = await $fetch(`${baseUrl}/bot${token}/getUpdates?limit=50`, { timeout: 5000 })
        const updates = Array.isArray(updRes?.result) ? updRes.result : []
        for (const u of updates) {
          const chat = u?.message?.chat || u?.channel_post?.chat || u?.callback_query?.message?.chat || u?.my_chat_member?.chat
          if (chat?.id !== undefined) {
            const idStr = String(chat.id)
            if (!chatsMap.has(idStr)) {
              const title = chat.title || [chat.first_name, chat.last_name].filter(Boolean).join(' ') || chat.username || idStr
              chatsMap.set(idStr, {
                chatId: idStr,
                title,
                type: chat.type || 'private',
                username: chat.username,
                source: 'getUpdates'
              })
            }
          }
        }
      } catch {
        webhookWarning = 'دریافت getUpdates ناموفق بود؛ از لیست وب‌هوک بالا استفاده کنید.'
      }
    }

    return {
      ok: true,
      botInfo,
      webhookInfo,
      chats: Array.from(chatsMap.values()),
      webhookWarning
    }
  } catch (err: any) {
    return { ok: false, error: err?.data?.description || err?.message || 'توکن نامعتبر است یا ارتباط برقرار نشد.' }
  }
}

export async function registerBotWebhook(platform: 'bale' | 'telegram', webhookUrl: string) {
  const cfg = await readBotConfigAsync()
  const baseUrl = platform === 'bale' ? 'https://tapi.bale.ai' : 'https://api.telegram.org'
  const token = platform === 'bale' ? cfg.bale.botToken : cfg.telegram.botToken
  if (!token) {
    return { ok: false, error: 'توکن ربات وارد نشده است.' }
  }
  try {
    const res: any = await $fetch(`${baseUrl}/bot${token}/setWebhook`, {
      method: 'POST',
      body: { url: webhookUrl },
      timeout: 6000
    })
    if (platform === 'telegram' && res?.ok) {
      await $fetch(`${baseUrl}/bot${token}/setMyCommands`, {
        method: 'POST',
        body: {
          commands: [
            { command: 'home', description: 'داشبورد اجرایی و وضعیت لحظه‌ای' },
            { command: 'live', description: 'کاربران آنلاین و تعاملات زنده' },
            { command: 'stats', description: 'آمار سایت (مثلاً /stats 3 یا /stats 6h)' },
            { command: 'h', description: 'میانبر بازه ساعتی (مثلاً /h 5)' },
            { command: 'leads', description: 'استعلام‌ها و پرونده‌های CRM' },
            { command: 'mail', description: 'صندوق‌های ایمیل مجاز شما' },
            { command: 'users', description: 'بازدیدکنندگان یکتا و مسیرها' },
            { command: 'pages', description: 'صفحات پربازدید با فیلتر' },
            { command: 'funnel', description: 'قیف تبدیل، بازگشت و وب‌وایتالز' },
            { command: 'self', description: 'آمار دستگاه‌های تیم خودمون' },
            { command: 'id', description: 'شناسه تلگرام و وضعیت اتصال ایمیل' },
            { command: 'help', description: 'راهنما و لیست دستورات' }
          ]
        },
        timeout: 4000
      }).catch(() => {})
    }
    return { ok: Boolean(res?.ok), data: res }
  } catch (err: any) {
    return { ok: false, error: err?.message || 'خطا در ثبت وب‌هوک' }
  }
}

export async function sendMessengerReply(
  platform: 'bale' | 'telegram',
  chatId: string | number,
  text: string,
  replyMarkup?: any,
  editMessageId?: number,
  cfgOverride?: BotGatewayConfig
) {
  const cfg = cfgOverride || await readBotConfigAsync()
  const baseUrl = platform === 'bale' ? 'https://tapi.bale.ai' : 'https://api.telegram.org'
  const token = platform === 'bale' ? cfg.bale.botToken : cfg.telegram.botToken
  if (!token || !chatId) return { ok: false }
  if (editMessageId) {
    const isTelegram = baseUrl.includes('api.telegram.org')
    const payloadText = isTelegram ? text : stripHtmlForPlainMessenger(text)
    try {
      const editRes: any = await $fetch(`${baseUrl}/bot${token}/editMessageText`, {
        method: 'POST',
        body: {
          chat_id: String(chatId),
          message_id: editMessageId,
          text: payloadText,
          ...(isTelegram ? { parse_mode: 'HTML', disable_web_page_preview: true } : {}),
          ...(replyMarkup ? { reply_markup: replyMarkup } : {})
        },
        timeout: 7000
      })
      if (editRes?.ok) {
        return {
          ok: true,
          messageId: editRes?.result?.message_id || editMessageId,
          data: editRes
        }
      }
    } catch (err: any) {
      const desc = String(err?.data?.description || err?.response?._data?.description || '')
      if (desc.toLowerCase().includes('message is not modified')) {
        return { ok: true, messageId: editMessageId, unchanged: true }
      }
      // Fallback cleanly to sending a fresh message if edit fails (e.g. unsupported message)
    }
  }
  return sendMessengerBotMessage(baseUrl, token, String(chatId), text, replyMarkup)
}
