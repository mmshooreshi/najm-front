// server/api/admin/requests/[id].patch.ts
import { defineEventHandler, getRouterParam, readBody } from 'h3'
import { updateLeadStatus } from '~/server/utils/leadsStore'
import { dispatchBotMessage } from '~/server/utils/botGateway'

const STATUS_PERSIAN: Record<string, string> = {
  new: 'جدید',
  called_no_answer: 'تماس بی‌پاسخ',
  contacted: 'تماس موفق',
  completed: 'تکمیل / پیش‌فاکتور',
  cancelled: 'انصراف'
}

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    return { success: false, error: 'ID is required' }
  }

  const body = await readBody(event)
  const ok = await updateLeadStatus(id, body)

  if (ok && body?.status) {
    const label = STATUS_PERSIAN[body.status] || body.status
    await dispatchBotMessage(
      'status_change',
      `🔄 تغییر وضعیت درخواست (${id}):\nوضعیت جدید: ${label}${body.notes ? `\nیادداشت: ${body.notes}` : ''}`
    ).catch(() => {})
  }

  return {
    success: ok,
    message: 'وضعیت استعلام به‌روزرسانی شد'
  }
})
