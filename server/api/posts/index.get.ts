// server/api/posts/index.get.ts
import { defineEventHandler, getQuery } from 'h3'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const category = query.category as string | undefined
  const search = query.search as string | undefined

  const runtimeConfig = useRuntimeConfig()
  const pbUrl = (runtimeConfig.public?.pbUrl || process.env.PB_URL || 'http://188.212.98.234:8090').replace(/\/+$/, '')
  const token =
    process.env.PB_SUPERUSER_TOKEN ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'

  try {
    const res: any = await $fetch(`${pbUrl}/api/collections/blog/records`, {
      headers: { Authorization: token },
      query: { perPage: 50, sort: '-created' },
      timeout: 4000
    }).catch(() => null)

    if (res?.items && res.items.length > 0) {
      let items = res.items
        .map((b: any) => {
          const seo = b.seo && typeof b.seo === 'object' ? b.seo : {}
          const fallbackImage = seo.image || '/images/svg/open-paper-box-mockup-half-side-view-2-8943.svg'
          return {
            id: b.id,
            slug: b.slug || b.id,
            title: b.title,
            excerpt: b.excerpt || '',
            content: b.content || '',
            category: b.tags?.[0] || 'technical',
            categoryLabel: b.tags?.[0] || 'مقالات تخصصی',
            image: b.cover_image ? `${pbUrl}/api/files/blog/${b.id}/${b.cover_image}` : fallbackImage,
            date: b.created || b.updated ? new Date(b.created || b.updated).toLocaleDateString('fa-IR') : 'ثبت‌شده',
            readTime: seo.readTime || '۵ دقیقه',
            published: seo.published !== false,
            locales: seo.locales || {
              fa: { title: b.title, excerpt: b.excerpt || '', content: b.content || '' },
              en: { title: '', excerpt: '', content: '' },
              ar: { title: '', excerpt: '', content: '' }
            },
            author: 'تیم فنی چاپ نجم'
          }
        })
        .filter((i: any) => i.published !== false && !/^(test|sample|demo)\b/i.test(i.title || '') && !/آزمایشی/.test(i.title || ''))

      if (category && category !== 'all') {
        items = items.filter((i: any) => i.category === category)
      }
      if (search) {
        const q = search.toLowerCase()
        items = items.filter((i: any) => i.title.toLowerCase().includes(q) || i.excerpt.toLowerCase().includes(q))
      }

      return { ok: true, items, total: items.length }
    }
  } catch {}

  return { ok: true, items: [], total: 0 }
})
