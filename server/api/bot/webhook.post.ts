// server/api/bot/webhook.post.ts
import { defineEventHandler, readBody } from 'h3'
import { updateLead, getAllLeads } from '~/server/utils/leadsStore'
import { readBotConfigAsync, sendMessengerReply } from '~/server/utils/botGateway'
import { getTrafficStatsOverview } from '~/server/utils/telemetryDb'

const STATUS_LABELS: Record<string, string> = {
  contacted: 'تماس موفق ثبت شد',
  called_no_answer: 'تماس بی‌پاسخ ثبت شد',
  completed: 'درخواست به مرحله پیش‌فاکتور/تکمیل منتقل شد'
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event).catch(() => null)
  const cfg = await readBotConfigAsync()

  // 1) Handle text commands (/stats, /leads, /help)
  const message = body?.message
  if (message?.text && message?.chat?.id) {
    const txt = String(message.text).trim()
    const chatId = message.chat.id
    const platform: 'bale' | 'telegram' =
      cfg.bale.enabled && String(cfg.bale.chatId) === String(chatId)
        ? 'bale'
        : (cfg.telegram.enabled && cfg.telegram.botToken ? 'telegram' : 'bale')

    if (txt.startsWith('/stats')) {
      const stats = getTrafficStatsOverview({ timeRange: '24h', excludeAdmin: true })
      const reply = [
        '📊 گزارش ۲۴ ساعت گذشته سایت چاپ نجم:',
        `• کل نشست‌ها: ${stats.total_sessions}`,
        `• بازدید صفحات: ${stats.total_pageviews}`,
        `• کاربران یکتا: ${stats.unique_visitors ?? stats.total_sessions}`,
        `• میانگین ماندگاری: ${stats.avg_duration_sec} ثانیه`
      ].join('\n')
      await sendMessengerReply(platform, chatId, reply)
      return { ok: true, command: 'stats' }
    }

    if (txt.startsWith('/leads')) {
      const leads = await getAllLeads().catch(() => [])
      const newCount = leads.filter((l: any) => l.status === 'new').length
      const noAnsCount = leads.filter((l: any) => l.status === 'called_no_answer').length
      const reply = [
        '📥 وضعیت درخواست‌های استعلام:',
        `• کل درخواست‌ها: ${leads.length}`,
        `• جدید (نیازمند تماس): ${newCount}`,
        `• تماس بی‌پاسخ: ${noAnsCount}`
      ].join('\n')
      await sendMessengerReply(platform, chatId, reply)
      return { ok: true, command: 'leads' }
    }

    if (txt.startsWith('/help') || txt.startsWith('/start')) {
      const reply = [
        '🤖 دستیار داشبورد چاپ نجم:',
        '/stats — آمار بازدید ۲۴ ساعت گذشته',
        '/leads — وضعیت درخواست‌های استعلام جدید',
        'همچنین با ثبت هر استعلام جدید، پیام همراه دکمه‌های تغییر وضعیت برایتان ارسال می‌شود.'
      ].join('\n')
      await sendMessengerReply(platform, chatId, reply)
      return { ok: true, command: 'help' }
    }
  }

  // 2) Handle inline button callback_query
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

  const callbackId = callback.id
  if (callbackId) {
    const isBale = Boolean(cfg.bale.enabled && cfg.bale.botToken && String(callback.message?.chat?.id) === String(cfg.bale.chatId))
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
