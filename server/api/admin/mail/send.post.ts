// server/api/admin/mail/send.post.ts
import { defineEventHandler, readBody, getCookie, getHeader, createError } from 'h3'
import { sendEmailViaJmap, updateEmailActionViaJmap } from '~/server/utils/mailClient'
import { getScopedMailContext } from '~/server/utils/mailAccess'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const body = await readBody(event)
  if (!body?.to || !body?.subject) {
    return { ok: false, error: 'گیرنده و موضوع ایمیل الزامی است.' }
  }

  const { allowedMailboxes } = await getScopedMailContext(event)
  const requestedFrom = body.from ? String(body.from).trim().toLowerCase() : undefined
  if (requestedFrom && allowedMailboxes.length > 0 && !allowedMailboxes.includes(requestedFrom)) {
    return { ok: false, error: 'ارسال ایمیل از این نشانی مجاز نیست.' }
  }
  const fromMailbox = requestedFrom || allowedMailboxes[0]

  const res = await sendEmailViaJmap(
    String(body.to),
    String(body.subject),
    String(body.body || ''),
    fromMailbox,
    {
      cc: body.cc ? String(body.cc) : undefined,
      bcc: body.bcc ? String(body.bcc) : undefined,
      htmlBody: body.htmlBody ? String(body.htmlBody) : undefined
    }
  )
  if (res?.ok && body.draftId) {
    await updateEmailActionViaJmap(fromMailbox, String(body.draftId), 'delete').catch(() => {})
  }
  return res
})
