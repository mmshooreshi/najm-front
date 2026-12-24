// server/api/admin/bot/test.post.ts
import { defineEventHandler, getCookie, getHeader, createError } from 'h3'
import { notifyNewLead } from '~/server/utils/botGateway'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token = getCookie(event, 'pb_admin') || getHeader(event, 'authorization')
  if (!token && !isDev) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  const results = await notifyNewLead({
    id: 'test-ping',
    name: 'آزمایشی - تیم چاپ نجم',
    phone: '۰۹۳۳۳۲۰۴۲۰۳',
    category: 'جعبه مقوایی / هاردباکس',
    quantity: '۱,۰۰۰ عدد',
    referer: 'تست اتصال ربات داشبورد'
  })

  return { ok: true, results }
})
