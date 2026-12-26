// server/api/admin/mail/attachment.get.ts
import { defineEventHandler, getQuery, getCookie, getHeader, setResponseHeader, createError, send } from 'h3'
import { downloadAttachmentViaJmap } from '~/server/utils/mailClient'
import { getScopedMailContext } from '~/server/utils/mailAccess'

const INLINE_SAFE_TYPES = /^(application\/pdf|image\/(png|jpe?g|webp|gif)|text\/plain)/i

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const { allowedMailboxes } = await getScopedMailContext(event)
  const query = getQuery(event)
  const requested = query.mailbox ? String(query.mailbox).trim().toLowerCase() : undefined
  if (requested && allowedMailboxes.length > 0 && !allowedMailboxes.includes(requested)) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden mailbox' })
  }
  const mailbox = requested || allowedMailboxes[0]
  const blobId = String(query.blobId || '').trim()
  const name = String(query.name || 'attachment').trim()
  const type = String(query.type || 'application/octet-stream').trim()
  const preview = query.preview === '1' || query.preview === 'true'

  if (!mailbox || !blobId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing mailbox or blobId' })
  }

  const res = await downloadAttachmentViaJmap({ mailboxEmail: mailbox, blobId, name, type })
  if (!res.ok || !res.data) {
    throw createError({ statusCode: 502, statusMessage: res.error || 'Attachment download failed' })
  }

  const ct = res.contentType || type
  const filename = res.filename || 'attachment'
  const encoded = encodeURIComponent(filename)
  const useInline = preview && INLINE_SAFE_TYPES.test(ct)

  setResponseHeader(event, 'Content-Type', ct)
  setResponseHeader(event, 'Content-Disposition', `${useInline ? 'inline' : 'attachment'}; filename="${filename.replace(/[^\x20-\x7E]/g, '_')}"; filename*=UTF-8''${encoded}`)
  setResponseHeader(event, 'Cache-Control', 'private, max-age=300')
  setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')

  return send(event, Buffer.from(res.data))
})
