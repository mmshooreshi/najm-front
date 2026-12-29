// server/api/admin/mail/inbox.get.ts
import { defineEventHandler, getQuery, getCookie, getHeader, createError } from 'h3'
import { fetchInboxViaJmap } from '~/server/utils/mailClient'
import { getScopedMailContext } from '~/server/utils/mailAccess'
import {
  applyOverridesToInboxResult,
  getUserMailboxOverrides,
  isSharedOrSystemMailbox
} from '~/server/utils/mailReadState'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const { allowedMailboxes, adminKey } = await getScopedMailContext(event)
  if (allowedMailboxes.length === 0) {
    return { ok: false, error: 'صندوق ایمیلی برای حساب شما تعریف نشده است.', messages: [], folders: [] }
  }

  const query = getQuery(event)
  const requested = query.mailbox ? String(query.mailbox).trim().toLowerCase() : undefined
  if (requested && !allowedMailboxes.includes(requested)) {
    return { ok: false, error: 'دسترسی به این صندوق ایمیل مجاز نیست.', messages: [], folders: [] }
  }
  const mailbox = requested || allowedMailboxes[0]
  const rawFolder = String(query.folder || 'inbox').toLowerCase()
  const folder = (['inbox', 'sent', 'drafts', 'archive', 'junk', 'trash'].includes(rawFolder) ? rawFolder : 'inbox') as any
  const res = await fetchInboxViaJmap(mailbox, 100, folder)

  // Apply per-user read/unread state from PocketBase for shared & system mailboxes
  // so reading an email in info@ / sales@ NEVER marks it read for other admins!
  if (res?.ok && isSharedOrSystemMailbox(mailbox)) {
    const overrides = await getUserMailboxOverrides(adminKey, mailbox)
    return applyOverridesToInboxResult(res, overrides, folder)
  }

  return res
})
