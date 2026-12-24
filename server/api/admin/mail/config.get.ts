// server/api/admin/mail/config.get.ts
import { defineEventHandler, getCookie, getHeader, createError } from 'h3'
import { readMailConfigAsync } from '~/server/utils/mailClient'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const cfg = await readMailConfigAsync()
  return {
    ok: true,
    config: {
      ...cfg,
      hasPassword: Boolean(cfg.password),
      password: ''
    }
  }
})
