// server/api/bot/webhook.post.ts
import { defineEventHandler, readBody } from 'h3'
import { updateLead } from '~/server/utils/leadsStore'
import { readBotConfig } from '~/server/utils/botGateway'

const STATUS_LABELS: Record<string, string> = {
  contacted: 'تماس موفق ثبت شد',
  called_no_answer: 'تماس بی‌پاسخ ثبت شد',
  completed: 'درخواست به مرحله پیش‌فاکتور/تکمیل منتقل شد'
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event).catch(() => null)
  const callback = body?.callback_query
  if (!callback?.data) {
    return { ok: true, ignored: true }
  }

  const dataStr = String(callback.data)
  if (!dataStr.startsWith('lead:')) {
    return { ok: true, ignored: true }
  }

  const [, leadId, nextStatus] = dataStr.split(':')
  if (!leadId || !nextStatus) {
    return { ok: false, error: 'Invalid callback payload' }
  }

  const updated = await updateLead(leadId, { status: nextStatus as any })
  const answerText = updated
    ? STATUS_LABELS[nextStatus] || 'وضعیت در داشبورد به‌روزرسانی شد'
    : 'درخواست یافت نشد'

  // Acknowledge callback in Bale / Telegram if configured
  const cfg = readBotConfig()
  const callbackId = callback.id
  if (callbackId) {
    const isBale = Boolean(callback.message?.chat?.type && cfg.bale.enabled && cfg.bale.botToken)
    const targetBase = isBale ? 'https://tapi.bale.ai' : 'https://api.telegram.org'
    const token = isBale ? cfg.bale.botToken : cfg.telegram.botToken
    if (token) {
      await $fetch(`${targetBase}/bot${token}/answerCallbackQuery`, {
        method: 'POST',
        body: { callback_query_id: callbackId, text: answerText },
        timeout: 4000
      }).catch(() => {})
    }
  }

  return { ok: Boolean(updated), leadId, status: nextStatus }
})
