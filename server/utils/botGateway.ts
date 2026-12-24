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

export interface BotDispatchLog {
  timestamp: string
  platform: string
  targetLabel: string
  eventKey: string
  ok: boolean
  detail?: string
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
}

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
  events: { ...DEFAULT_EVENTS }
}

export function readBotConfig(): BotGatewayConfig {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'))
      return {
        bale: { ...DEFAULT_CONFIG.bale, ...(raw?.bale || {}) },
        telegram: { ...DEFAULT_CONFIG.telegram, ...(raw?.telegram || {}) },
        whatsapp: { ...DEFAULT_CONFIG.whatsapp, ...(raw?.whatsapp || {}) },
        targets: Array.isArray(raw?.targets) ? raw.targets : [],
        events: { ...DEFAULT_EVENTS, ...(raw?.events || {}) }
      }
    }
  } catch {}
  return JSON.parse(JSON.stringify(DEFAULT_CONFIG))
}

export function writeBotConfig(cfg: Partial<BotGatewayConfig>): BotGatewayConfig {
  const current = readBotConfig()
  const next: BotGatewayConfig = {
    bale: { ...current.bale, ...(cfg.bale || {}) },
    telegram: { ...current.telegram, ...(cfg.telegram || {}) },
    whatsapp: { ...current.whatsapp, ...(cfg.whatsapp || {}) },
    targets: Array.isArray(cfg.targets) ? cfg.targets : current.targets,
    events: { ...current.events, ...(cfg.events || {}) }
  }
  try {
    const dir = path.dirname(CONFIG_PATH)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2), 'utf-8')
  } catch {}
  return next
}

export function readBotLogs(): BotDispatchLog[] {
  try {
    if (fs.existsSync(LOGS_PATH)) {
      const raw = JSON.parse(fs.readFileSync(LOGS_PATH, 'utf-8'))
      if (Array.isArray(raw)) return raw.slice(0, 20)
    }
  } catch {}
  return []
}

function appendBotLog(entry: BotDispatchLog) {
  try {
    const dir = path.dirname(LOGS_PATH)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    const list = [entry, ...readBotLogs()].slice(0, 20)
    fs.writeFileSync(LOGS_PATH, JSON.stringify(list, null, 2), 'utf-8')
  } catch {}
}

function buildLeadMessage(lead: any): string {
  const lines = [
    `🔔 درخواست استعلام جدید در سایت چاپ نجم`,
    `👤 نام: ${lead?.name || 'کاربر سایت'}${lead?.company ? ` (${lead.company})` : ''}`,
    `📞 تماس: ${lead?.phone || '---'}`,
    `📦 محصول: ${lead?.category || lead?.productContext || 'مشاوره بسته‌بندی'}`,
    `🔢 تیراژ: ${lead?.quantity || 'نامشخص'}`,
    lead?.timeSlot ? `⏰ زمان تماس: ${lead.timeSlot}` : '',
    lead?.mockupRequested ? `🎨 درخواست ماکت سه‌بعدی/دستی: بله` : '',
    lead?.referer ? `🌐 منبع ورود: ${lead.referer}` : '',
    lead?.description ? `📝 توضیحات: ${lead.description}` : ''
  ].filter(Boolean)
  return lines.join('\n')
}

function buildInlineKeyboard(leadId: string) {
  return {
    inline_keyboard: [
      [
        { text: '📞 تماس گرفتم', callback_data: `lead:${leadId}:contacted` },
        { text: '📵 پاسخ نداد', callback_data: `lead:${leadId}:called_no_answer` }
      ],
      [
        { text: '✅ در حال پیگیری / پیش‌فاکتور', callback_data: `lead:${leadId}:completed` }
      ]
    ]
  }
}

async function sendMessengerBotMessage(
  baseUrl: string,
  botToken: string,
  chatId: string,
  text: string,
  replyMarkup?: any
) {
  if (!botToken || !chatId) return { ok: false, error: 'Missing token or chatId' }
  try {
    const res: any = await $fetch(`${baseUrl}/bot${botToken}/sendMessage`, {
      method: 'POST',
      body: {
        chat_id: chatId,
        text,
        ...(replyMarkup ? { reply_markup: replyMarkup } : {})
      },
      timeout: 5000
    })
    return { ok: Boolean(res?.ok), data: res }
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Send failed' }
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
  const cfg = readBotConfig()
  if (eventKey !== 'new_lead' && !cfg.events?.[eventKey]) {
    return { skipped: true }
  }
  if (eventKey === 'new_lead' && cfg.events?.new_lead === false) {
    return { skipped: true }
  }

  const targets = resolveTargets(cfg)
  const results: any[] = []

  for (const target of targets) {
    if (target.platform === 'bale' && cfg.bale.enabled && cfg.bale.botToken) {
      const r = await sendMessengerBotMessage('https://tapi.bale.ai', cfg.bale.botToken, target.chatId, text, replyMarkup)
      appendBotLog({
        timestamp: new Date().toISOString(),
        platform: 'bale',
        targetLabel: target.label || target.chatId,
        eventKey,
        ok: r.ok,
        detail: r.ok ? 'ارسال شد' : r.error
      })
      results.push({ target: target.id, ...r })
    } else if (target.platform === 'telegram' && cfg.telegram.enabled && cfg.telegram.botToken) {
      const r = await sendMessengerBotMessage('https://api.telegram.org', cfg.telegram.botToken, target.chatId, text, replyMarkup)
      appendBotLog({
        timestamp: new Date().toISOString(),
        platform: 'telegram',
        targetLabel: target.label || target.chatId,
        eventKey,
        ok: r.ok,
        detail: r.ok ? 'ارسال شد' : r.error
      })
      results.push({ target: target.id, ...r })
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
      results.push({ target: 'whatsapp', ok: true, data: res })
    } catch (err: any) {
      appendBotLog({
        timestamp: new Date().toISOString(),
        platform: 'whatsapp',
        targetLabel: 'WhatsApp Webhook',
        eventKey,
        ok: false,
        detail: err?.message || 'Webhook failed'
      })
      results.push({ target: 'whatsapp', ok: false, error: err?.message })
    }
  }

  return results
}

export async function notifyNewLead(lead: any) {
  const text = buildLeadMessage(lead)
  const keyboard = lead?.id ? buildInlineKeyboard(String(lead.id)) : undefined
  return dispatchBotMessage('new_lead', text, keyboard, { lead })
}

export async function discoverBotChats(platform: 'bale' | 'telegram', tokenOverride?: string) {
  const cfg = readBotConfig()
  const baseUrl = platform === 'bale' ? 'https://tapi.bale.ai' : 'https://api.telegram.org'
  const token = tokenOverride || (platform === 'bale' ? cfg.bale.botToken : cfg.telegram.botToken)
  if (!token) {
    return { ok: false, error: 'ابتدا Bot Token را وارد کنید.' }
  }

  try {
    const meRes: any = await $fetch(`${baseUrl}/bot${token}/getMe`, { timeout: 5000 })
    const botInfo = meRes?.result || null

    let updates: any[] = []
    let webhookWarning = ''
    try {
      const updRes: any = await $fetch(`${baseUrl}/bot${token}/getUpdates?limit=30`, { timeout: 5000 })
      updates = Array.isArray(updRes?.result) ? updRes.result : []
    } catch (err: any) {
      webhookWarning = 'اگر وب‌هوک فعال باشد، getUpdates ممکن است خالی باشد؛ کافی است یک پیام به ربات یا گروه بفرستید.'
    }

    const chatsMap = new Map<string, { chatId: string; title: string; type: string; username?: string }>()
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
            username: chat.username
          })
        }
      }
    }

    return {
      ok: true,
      botInfo,
      chats: Array.from(chatsMap.values()),
      webhookWarning
    }
  } catch (err: any) {
    return { ok: false, error: err?.data?.description || err?.message || 'توکن نامعتبر است یا ارتباط برقرار نشد.' }
  }
}

export async function registerBotWebhook(platform: 'bale' | 'telegram', webhookUrl: string) {
  const cfg = readBotConfig()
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
    return { ok: Boolean(res?.ok), data: res }
  } catch (err: any) {
    return { ok: false, error: err?.message || 'خطا در ثبت وب‌هوک' }
  }
}

export async function sendMessengerReply(
  platform: 'bale' | 'telegram',
  chatId: string | number,
  text: string
) {
  const cfg = readBotConfig()
  const baseUrl = platform === 'bale' ? 'https://tapi.bale.ai' : 'https://api.telegram.org'
  const token = platform === 'bale' ? cfg.bale.botToken : cfg.telegram.botToken
  if (!token || !chatId) return { ok: false }
  return sendMessengerBotMessage(baseUrl, token, String(chatId), text)
}
