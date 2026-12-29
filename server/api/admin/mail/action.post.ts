// server/api/admin/mail/action.post.ts
import { defineEventHandler, readBody, getCookie, getHeader, createError } from 'h3'
import { updateEmailActionViaJmap } from '~/server/utils/mailClient'
import { getScopedMailContext } from '~/server/utils/mailAccess'
import { isSharedOrSystemMailbox, setUserMailboxReadOverride } from '~/server/utils/mailReadState'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const body = await readBody(event)
  const id = String(body?.id || '').trim()
  const action = String(body?.action || '').trim() as
    | 'read'
    | 'unread'
    | 'flag'
    | 'unflag'
    | 'label_add'
    | 'label_remove'
    | 'archive'
    | 'trash'
    | 'delete'
    | 'restore'
    | 'spam'
    | 'empty_trash'
  const label = body?.label ? String(body.label).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '') : undefined
  const allowed = ['read', 'unread', 'flag', 'unflag', 'label_add', 'label_remove', 'archive', 'trash', 'delete', 'restore', 'spam', 'empty_trash']
  if ((!id && action !== 'empty_trash') || !allowed.includes(action)) {
    return { ok: false, error: 'درخواست نامعتبر است.' }
  }

  const { allowedMailboxes, adminKey } = await getScopedMailContext(event)
  if (allowedMailboxes.length === 0) {
    return { ok: false, error: 'صندوق ایمیلی برای حساب شما تعریف نشده است.' }
  }
  const requested = body?.mailbox ? String(body.mailbox).trim().toLowerCase() : undefined
  if (requested && !allowedMailboxes.includes(requested)) {
    return { ok: false, error: 'دسترسی به این صندوق مجاز نیست.' }
  }
  const mailbox = requested || allowedMailboxes[0]

  // Shared & system mailboxes: persist read/unread PER USER in PocketBase
  // so reading info@ / sales@ NEVER affects other admins (e.g. Houman)
  if ((action === 'read' || action === 'unread') && isSharedOrSystemMailbox(mailbox)) {
    await setUserMailboxReadOverride(adminKey, mailbox, id, action === 'read')
    return { ok: true, scoped: 'user' }
  }

  return updateEmailActionViaJmap(mailbox, id || 'trash', action, label)
})
