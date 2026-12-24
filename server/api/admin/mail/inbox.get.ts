// server/api/admin/mail/inbox.get.ts
import { defineEventHandler, getQuery, getCookie, getHeader, createError } from 'h3'
import { fetchInboxViaJmap } from '~/server/utils/mailClient'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const query = getQuery(event)
  const mailbox = query.mailbox ? String(query.mailbox) : undefined
  return fetchInboxViaJmap(mailbox, 25)
})
