// server/api/admin/mail/draft.post.ts
import { defineEventHandler, readBody, getCookie, getHeader, createError } from 'h3'
import { saveDraftViaJmap } from '~/server/utils/mailClient'
import { getScopedMailContext } from '~/server/utils/mailAccess'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const body = await readBody(event)
  const { allowedMailboxes } = await getScopedMailContext(event)
  const requestedFrom = body?.from ? String(body.from).trim().toLowerCase() : undefined
  if (requestedFrom && allowedMailboxes.length > 0 && !allowedMailboxes.includes(requestedFrom)) {
    return { ok: false, error: 'ذخیره پیش‌نویس در این صندوق مجاز نیست.' }
  }
  const fromEmail = requestedFrom || allowedMailboxes[0]
  return saveDraftViaJmap({
    fromEmail,
    draftId: body?.draftId ? String(body.draftId) : undefined,
    to: body?.to ? String(body.to) : '',
    cc: body?.cc ? String(body.cc) : '',
    bcc: body?.bcc ? String(body.bcc) : '',
    subject: body?.subject ? String(body.subject) : '',
    body: body?.body ? String(body.body) : ''
  })
})
