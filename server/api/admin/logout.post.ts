// server/api/admin/logout.post.ts
import { defineEventHandler } from 'h3'
import { clearAllAdminCookies } from '~/server/utils/adminAuth'

export default defineEventHandler((event) => {
  clearAllAdminCookies(event)
  return { ok: true }
})
