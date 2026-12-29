// server/api/admin/blog/save.post.ts
import { defineEventHandler, readBody, getCookie, createError } from 'h3'
import { invalidatePostsCache } from '../../posts/index.get'

const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'
const PB_SUPERUSER_TOKEN =
  process.env.PB_SUPERUSER_TOKEN ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'

export default defineEventHandler(async (event) => {
  const token = getCookie(event, 'pb_admin') || PB_SUPERUSER_TOKEN
  const pbUrl = (useRuntimeConfig().public?.pbUrl || PB_SERVER_URL).replace(/\/+$/, '')
  const body = await readBody(event)
  if (!body || !body.title) {
    throw createError({ statusCode: 400, statusMessage: 'عنوان مقاله الزامی است.' })
  }

  const slug = (body.slug || `post-${Date.now()}`).toString().trim()
  const faLocale = body.locales?.fa || {}
  const pbPayload = {
    slug,
    title: faLocale.title || body.title,
    excerpt: faLocale.excerpt || body.excerpt || '',
    content: faLocale.content || body.content || '',
    tags: Array.isArray(body.tags) ? body.tags : body.category ? [body.category] : ['technical'],
    seo: {
      ...(body.seo || {}),
      image: body.image || '',
      readTime: body.readTime || '۵ دقیقه',
      published: body.published !== false,
      locales: body.locales || {
        fa: { title: body.title, excerpt: body.excerpt || '', content: body.content || '' }
      }
    }
  }

  if (body.id && !String(body.id).startsWith('mock-') && !String(body.id).startsWith('art-')) {
    const res = await $fetch(`${pbUrl}/api/collections/blog/records/${encodeURIComponent(body.id)}`, {
      method: 'PATCH',
      headers: { Authorization: token, 'Content-Type': 'application/json' },
      body: pbPayload,
      timeout: 8000
    })
    invalidatePostsCache()
    return { success: true, item: res }
  }

  const res = await $fetch(`${pbUrl}/api/collections/blog/records`, {
    method: 'POST',
    headers: { Authorization: token, 'Content-Type': 'application/json' },
    body: pbPayload,
    timeout: 8000
  })
  invalidatePostsCache()
  return { success: true, item: res }
})
