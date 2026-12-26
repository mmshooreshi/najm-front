// server/api/admin/mail/inbox.get.ts
import { defineEventHandler, getQuery, getCookie, getHeader, createError } from 'h3'
import { fetchInboxViaJmap } from '~/server/utils/mailClient'
import { getScopedMailContext } from '~/server/utils/mailAccess'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const { allowedMailboxes } = await getScopedMailContext(event)
  const query = getQuery(event)
  const requested = query.mailbox ? String(query.mailbox).trim().toLowerCase() : undefined
  if (requested && allowedMailboxes.length > 0 && !allowedMailboxes.includes(requested)) {
    return { ok: false, error: 'دسترسی به این صندوق ایمیل مجاز نیست.' }
  }
  const mailbox = requested || allowedMailboxes[0]
  const rawFolder = String(query.folder || 'inbox').toLowerCase()
  const folder = (['inbox', 'sent', 'drafts', 'archive', 'junk', 'trash'].includes(rawFolder) ? rawFolder : 'inbox') as any
  return fetchInboxViaJmap(mailbox, 100, folder)
})
