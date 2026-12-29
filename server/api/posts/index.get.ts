// server/api/posts/index.get.ts
import { defineEventHandler, getQuery, getCookie } from 'h3'

let postsCache: { items: any[]; expiresAt: number } | null = null
const POSTS_CACHE_TTL_MS = 30_000

export function invalidatePostsCache() {
  postsCache = null
}

const DEFAULT_FALLBACK_POSTS = [
  {
    id: 'art-inboard-vs-greyboard',
    slug: 'inboard-vs-greyboard-packaging',
    title: 'مقایسه جامع مقوای ایندربرد و پشت طوسی در بسته‌بندی دارویی و بهداشتی',
    excerpt: 'کدام مقوا برای بسته‌بندی محصولات شما مناسب‌تر است؟ بررسی تفاوت‌های بهداشتی، گرماژ، سفتی و رفتار مقوا در برابر رطوبت و تیغ دایکات.',
    content: '',
    category: 'materials',
    categoryLabel: 'متریال و مقوا',
    image: '/videos/09.webp',
    date: '۲۵ اردیبهشت ۱۴۰۴',
    readTime: '۶ دقیقه',
    published: true,
    isFallback: true,
    noindex: false,
    author: 'مهندسی متریال نجم'
  },
  {
    id: 'art-luxury-hardbox',
    slug: 'luxury-hardbox-finishing-guide',
    title: 'راهنمای انتخاب سلفون مخملی، یووی موضعی و طلاکوب در ساخت هاردباکس',
    excerpt: 'چگونه با ترکیب جلوه‌های ویژه پس از چاپ، ارزش ادراک‌شده برند را ارتقا دهیم؟ نکات کلیدی برای جلوگیری از خطای هم‌پوشانی طلا و سلفون.',
    content: '',
    category: 'finishing',
    categoryLabel: 'تکنیک‌های چاپ',
    image: '/videos/01.webp',
    date: '۱۸ اردیبهشت ۱۴۰۴',
    readTime: '۸ دقیقه',
    published: true,
    isFallback: true,
    noindex: true,
    author: 'تیم تحقیق و توسعه'
  },
  {
    id: 'art-offset-vs-digital',
    slug: 'offset-vs-digital-printing-guide',
    title: 'تفاوت چاپ افست ورقی و چاپ دیجیتال در تیراژهای صنعتی و تجاری',
    excerpt: 'تحلیل دقیق نقطه سربی (Break-even Point) اقتصادی در انتخاب میان افست و دیجیتال بر اساس تیراژ، سرعت، ثبات رنگ و سایز فرم.',
    content: '',
    category: 'finishing',
    categoryLabel: 'تکنیک‌های چاپ',
    image: '/images/sections/printing/Free_Stationery_Mockup_psd-960x640.jpg',
    date: '۱۰ اردیبهشت ۱۴۰۴',
    readTime: '۵ دقیقه',
    published: true,
    isFallback: true,
    noindex: true,
    author: 'سرپرست خطوط افست'
  }
]

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const category = query.category as string | undefined
  const search = query.search as string | undefined
  const includeDrafts = query.includeDrafts === '1' && Boolean(getCookie(event, 'pb_admin'))

  const runtimeConfig = useRuntimeConfig()
  const pbUrl = (runtimeConfig.public?.pbUrl || process.env.PB_URL || 'http://188.212.98.234:8090').replace(/\/+$/, '')
  const token =
    process.env.PB_SUPERUSER_TOKEN ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'

  try {
    let baseItems = postsCache && Date.now() < postsCache.expiresAt ? postsCache.items : null
    if (!baseItems) {
      const res: any = await $fetch(`${pbUrl}/api/collections/blog/records`, {
        headers: { Authorization: token },
        query: { perPage: 50, sort: '-created' },
        timeout: 2500
      }).catch(() => null)

      if (res?.items && res.items.length > 0) {
        baseItems = res.items
          .map((b: any) => {
            const seo = b.seo && typeof b.seo === 'object' ? b.seo : {}
            const fallbackImage = seo.image || '/videos/09.webp'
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
          .filter((i: any) => (includeDrafts || i.published !== false) && !/^(test|sample|demo)\b/i.test(i.title || '') && !/آزمایشی/.test(i.title || ''))
        if (!includeDrafts) {
          postsCache = { items: baseItems, expiresAt: Date.now() + POSTS_CACHE_TTL_MS }
        }
      }
    }

    if (!baseItems || baseItems.length === 0) {
      baseItems = DEFAULT_FALLBACK_POSTS
    }

    if (baseItems && baseItems.length > 0) {
      let items = baseItems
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
