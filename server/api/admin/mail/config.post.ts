// server/api/admin/mail/config.post.ts
import { defineEventHandler, readBody, getCookie, getHeader, createError } from 'h3'
import { writeMailConfigAsync } from '~/server/utils/mailClient'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const body = await readBody(event)
  const updated = await writeMailConfigAsync(body || {})
  return {
    ok: true,
    config: {
      ...updated,
      hasPassword: Boolean(updated.password),
      password: ''
    }
  }
})
