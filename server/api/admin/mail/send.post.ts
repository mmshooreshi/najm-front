// server/api/admin/mail/send.post.ts
import { defineEventHandler, readBody, getCookie, getHeader, createError } from 'h3'
import { sendEmailViaJmap } from '~/server/utils/mailClient'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const body = await readBody(event)
  if (!body?.to || !body?.subject) {
    return { ok: false, error: 'گیرنده و موضوع ایمیل الزامی است.' }
  }
  return sendEmailViaJmap(
    String(body.to),
    String(body.subject),
    String(body.body || ''),
    body.from ? String(body.from) : undefined,
    {
      cc: body.cc ? String(body.cc) : undefined,
      bcc: body.bcc ? String(body.bcc) : undefined,
      htmlBody: body.htmlBody ? String(body.htmlBody) : undefined
    }
  )
})
