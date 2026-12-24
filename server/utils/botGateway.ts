// server/utils/botGateway.ts
import fs from 'node:fs'
import path from 'node:path'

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
}

const CONFIG_PATH = path.resolve(process.cwd(), '.data', 'bot_config.json')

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
  }
}

export function readBotConfig(): BotGatewayConfig {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'))
      return {
        bale: { ...DEFAULT_CONFIG.bale, ...(raw?.bale || {}) },
        telegram: { ...DEFAULT_CONFIG.telegram, ...(raw?.telegram || {}) },
        whatsapp: { ...DEFAULT_CONFIG.whatsapp, ...(raw?.whatsapp || {}) }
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
    whatsapp: { ...current.whatsapp, ...(cfg.whatsapp || {}) }
  }
  try {
    const dir = path.dirname(CONFIG_PATH)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2), 'utf-8')
  } catch {}
  return next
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

export async function notifyNewLead(lead: any) {
  const cfg = readBotConfig()
  const text = buildLeadMessage(lead)
  const keyboard = lead?.id ? buildInlineKeyboard(String(lead.id)) : undefined

  const results: Record<string, any> = {}

  if (cfg.bale.enabled && cfg.bale.botToken && cfg.bale.chatId) {
    results.bale = await sendMessengerBotMessage('https://tapi.bale.ai', cfg.bale.botToken, cfg.bale.chatId, text, keyboard)
  }

  if (cfg.telegram.enabled && cfg.telegram.botToken && cfg.telegram.chatId) {
    results.telegram = await sendMessengerBotMessage('https://api.telegram.org', cfg.telegram.botToken, cfg.telegram.chatId, text, keyboard)
  }

  if (cfg.whatsapp.enabled && cfg.whatsapp.webhookUrl) {
    try {
      const res: any = await $fetch(cfg.whatsapp.webhookUrl, {
        method: 'POST',
        body: {
          event: 'new_lead',
          lead,
          message: text
        },
        timeout: 5000
      })
      results.whatsapp = { ok: true, data: res }
    } catch (err: any) {
      results.whatsapp = { ok: false, error: err?.message || 'Webhook failed' }
    }
  }

  return results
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
