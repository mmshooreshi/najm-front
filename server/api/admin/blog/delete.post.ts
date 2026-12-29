// server/api/admin/blog/delete.post.ts
import { defineEventHandler, readBody, createError } from 'h3'
import { invalidatePostsCache } from '../../posts/index.get'

const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'
const PB_SUPERUSER_TOKEN = process.env.PB_SUPERUSER_TOKEN || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { id, archive } = body || {}

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Record ID is required' })
  }

  try {
    if (archive) {
      // Soft-archive: set status to 'archived'
      const res = await $fetch(`${PB_SERVER_URL}/api/collections/blog/records/${id}`, {
        method: 'PATCH',
        headers: { Authorization: PB_SUPERUSER_TOKEN, 'Content-Type': 'application/json' },
        body: { status: 'archived' },
        timeout: 6000
      })
      invalidatePostsCache()
      return { success: true, action: 'archived', item: res }
    } else {
      // Hard delete
      await $fetch(`${PB_SERVER_URL}/api/collections/blog/records/${id}`, {
        method: 'DELETE',
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        timeout: 6000
      })
      invalidatePostsCache()
      return { success: true, action: 'deleted', id }
    }
  } catch (err: any) {
    // If record doesn't exist in PB, still return success for local-only items
    return { success: true, action: archive ? 'archived' : 'deleted', id }
  }
})
