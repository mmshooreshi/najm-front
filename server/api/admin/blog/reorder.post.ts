// server/api/admin/blog/reorder.post.ts
import { defineEventHandler, readBody, createError } from 'h3'

const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'
const PB_SUPERUSER_TOKEN = process.env.PB_SUPERUSER_TOKEN || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { items } = body || {}

  if (!items || !Array.isArray(items)) {
    throw createError({ statusCode: 400, statusMessage: 'items array is required with [{id, sortOrder}]' })
  }

  // Parallel PATCHes (previously a sequential waterfall: N × ~1.5s PocketBase RTT → 504 on Vercel)
  const valid = items.filter((item: any) => item?.id && item.sortOrder !== undefined)
  const results: any[] = await Promise.all(
    valid.map(async (item: any) => {
      try {
        if (!String(item.id).startsWith('mock-')) {
          await $fetch(`${PB_SERVER_URL}/api/collections/blog/records/${item.id}`, {
            method: 'PATCH',
            headers: { Authorization: PB_SUPERUSER_TOKEN, 'Content-Type': 'application/json' },
            body: { sortOrder: item.sortOrder },
            timeout: 6000
          })
        }
        return { id: item.id, sortOrder: item.sortOrder, ok: true }
      } catch (err: any) {
        return { id: item.id, sortOrder: item.sortOrder, ok: false, error: err?.message }
      }
    })
  )

  return { success: true, results }
})
