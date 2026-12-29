// server/api/posts/index.get.ts
import { defineEventHandler, getQuery, getCookie } from 'h3'

let postsCache: { items: any[]; expiresAt: number } | null = null
const POSTS_CACHE_TTL_MS = 30_000

export function invalidatePostsCache() {
  postsCache = null
}

const DEFAULT_FALLBACK_POSTS = [
  {
    id: 'art-cardboard-box-price',
    slug: 'cardboard-box-production-price',
    title: 'چرا بدون دانستن مشخصات جعبه، نمی‌توان قیمت درستی به مشتری اعلام کرد؟',
    seoTitle: 'قیمت تولید جعبه مقوایی به چه چیزهایی بستگی دارد؟ | چاپ نجم',
    seoDescription: 'ابعاد، چیدمان روی ورق، تیراژ، جنس مقوا و مراحل چاپ چگونه بر هزینهٔ جعبه اثر می‌گذارند؟ ببینید برای استعلام قیمت چه اطلاعاتی بفرستید.',
    excerpt: 'ابعاد، چیدمان روی ورق، تیراژ، جنس مقوا و مراحل چاپ چگونه بر هزینهٔ جعبه اثر می‌گذارند؟ ببینید برای استعلام قیمت چه اطلاعاتی بفرستید.',
    content: `<h2>قیمت تولید <a href="/products/packaging/boxes">جعبه مقوایی</a> به چه چیزهایی بستگی دارد؟</h2>
<p>دو جعبه با طول، عرض و ارتفاع یکسان ممکن است هزینه‌های متفاوتی داشته باشند. مثلاً تغییر مدل کف جعبه می‌تواند اندازهٔ زبانه‌ها و مقدار مقوای مصرفی را تغییر دهد.</p>
<p><strong>۱. ابعاد و چیدمان:</strong> اگر جعبه را باز و روی سطح صاف پهن کنید، شکل گستردهٔ آن را می‌بینید. زبانه‌ها و محل چسب هم بخشی از این شکل‌اند. تعداد گسترده‌هایی که روی یک ورق جا می‌گیرند بر مصرف مقوا اثر می‌گذارد.</p>
<p><strong>۲. تیراژ:</strong> در چاپ افست، هزینه‌هایی مانند تهیهٔ زینک و آماده‌سازی دستگاه بین جعبه‌ها تقسیم می‌شوند. با ثابت ماندن سایر مشخصات، افزایش تیراژ معمولاً سهم این هزینه‌ها را برای هر جعبه کاهش می‌دهد.</p>
<p><strong>۳. جنس و گرماژ:</strong> گرماژ، در واقع وزن یک مترمربع مقوا بر حسب گرم است. برای مقایسهٔ گزینه‌هایی مثل ایندربرد، پشت‌طوسی و کرافت، وزن محصول، شرایط نگهداری و ظاهر مورد انتظار را در نظر بگیرید.</p>
<p><strong>۴. رنگ و چاپ:</strong> تعداد رنگ‌ها و چاپ یک‌رو یا دورو در برآورد مؤثرند. استفاده از رنگ اختصاصی باعث افزایش قیمت می‌شود.</p>
<p><strong>۵. خدمات تکمیلی:</strong> پوشش سطح یا اجرای جلوه‌ای مثل طلاکوب، یووی، سلفون، طرح برجسته و... می‌تواند هزینه را تغییر دهد. اگر نمونه‌ای مدنظر دارید، عکس آن را بفرستید تا امکان اجرا بررسی شود.</p>
<p><strong>۶. قالب و نوع قفل:</strong> ابعاد، خطوط برش و تا و شکل قفل تعیین می‌کنند چه قالبی مناسب است. نوع قفل بر چیدمان و روش مونتاژ هم اثر می‌گذارد.</p>
<p><strong>۷. موعد موردنظر:</strong> تاریخ موردنیاز را هنگام استعلام اعلام کنید تا امکان تولید در آن بازه بررسی شود.</p>
<h2>پرسش‌های متداول</h2>
<p><strong>آیا چند میلی‌متر تغییر ابعاد مؤثر است؟</strong> گاهی همین تغییر باعث می‌شود یک جعبه بیشتر روی ورق جا بگیرد. ابتدا مطمئن شوید محصول همچنان در جعبه جا می‌گیرد.</p>
<p><strong>فایل طراحی ندارم، از کجا شروع کنم؟</strong> ابعاد محصول یا عکس نمونه را همراه تیراژ تقریبی بفرستید.</p>
<p><strong>ایندربرد یا پشت‌طوسی؟</strong> هزینه را برای ابعاد و تیراژ یکسان و با گرماژ مناسب هر گزینه مقایسه کنید.</p>
<p><strong>در سفارش مجدد هزینهٔ قالب چطور محاسبه می‌شود؟</strong> اگر هزینهٔ قالب را در سفارش اول پرداخت کرده باشید، قالب متعلق به شماست و برای سفارش مجدد با همان قالب، دوباره هزینهٔ قالب نمی‌پردازید. اگر قالب به‌مرور فرسوده شود و ساخت دوباره لازم باشد، هزینهٔ آن با شماست.</p>
<p>برای استعلام در <a href="/consultation">صفحهٔ مشاورهٔ چاپ نجم</a>، نوع محصول، تیراژ تقریبی و راه تماس خود را وارد کنید. اگر ابعاد، جنس، طرح یا عکس نمونه دارید، آن‌ها را هم بفرستید.</p>`,
    category: 'packaging',
    categoryLabel: 'راهنمای سفارش و قیمت',
    image: '/images/services/box-mockup/white-mockups-trio.avif',
    date: '۸ دی ۱۴۰۵',
    readTime: '۴ دقیقه',
    published: true,
    isFallback: false,
    noindex: false,
    author: 'تیم فنی چاپ نجم'
  },
  {
    id: 'art-why-box-mockup',
    slug: 'why-build-box-mockup-before-printing',
    title: 'چرا پیش از چاپ جعبه باید ماکت بسازیم؟',
    seoTitle: 'چرا پیش از چاپ جعبه باید ماکت بسازیم؟ | چاپ نجم',
    seoDescription: 'ماکت سفید جعبه نشان می‌دهد محصول درست جا می‌گیرد یا نه، پیش از آنکه برای قالب و چاپ هزینه کنید. ببینید در ماکت چه چیزهایی را بررسی کنید.',
    excerpt: 'ماکت سفید جعبه نشان می‌دهد محصول درست جا می‌گیرد یا نه، پیش از آنکه برای قالب و چاپ هزینه کنید. ببینید در ماکت چه چیزهایی را بررسی کنید.',
    content: `<p>جعبه روی صفحهٔ نمایش بی‌نقص به نظر می‌رسد، ولی ممکن است در عمل محصول در آن لق بزند یا درِ آن بسته نشود. اگر این ایراد بعد از چاپ پیدا شود، هزینهٔ تولید از دست رفته است. ماکت کمک می‌کند آن را زودتر ببینید.</p>
<h2>ماکت جعبه چیست؟</h2>
<p>ماکت، جعبه‌ای سفید و بدون چاپ است که در اندازهٔ واقعی ساخته می‌شود. با آن می‌توانید فرم و اندازهٔ جعبه را پیش از ساخت قالب بررسی کنید.</p>
<h2>در ماکت چه چیزهایی را بررسی کنیم؟</h2>
<p><strong>جا گرفتن محصول:</strong> خود محصول را با هر چیزی که همراهش می‌فروشید، مثل بروشور یا کیسهٔ داخلی در ماکت بگذارید.</p>
<p><strong>باز و بسته شدن:</strong> درِ جعبه را چند بار باز و بسته کنید و ببینید قفل و کف آن درست جا می‌افتند یا نه.</p>
<h2>ماکت چه چیزی را نشان نمی‌دهد؟</h2>
<p>رنگ، سلفون و طلاکوب در ماکت دیده نمی‌شود. تا حد امکان، ماکت با همان مقوای کار نهایی ساخته می‌شود. اگر آن مقوا موجود نباشد، از نزدیک‌ترین مقوای موجود استفاده می‌کنیم. در این صورت، استحکام جعبهٔ نهایی را از روی ماکت قضاوت نکنید.</p>
<h2>ماکت در کدام مرحله ساخته می‌شود؟</h2>
<p>اول ابعاد محصول یا یک جعبهٔ نمونه را می‌گیریم و نوع جعبه را با شما نهایی می‌کنیم. بعد ماکت ساخته می‌شود و شما آن را با محصول واقعی بررسی می‌کنید. خط تیغ و فایل چاپ پس از تأیید شما آماده می‌شود.</p>
<h2>پرسش‌های متداول</h2>
<p><strong>ساخت ماکت چقدر طول می‌کشد؟</strong> پس از نهایی شدن ابعاد و نوع جعبه، ماکت جعبه‌های معمولی همان روز و جعبه‌های خاص دو تا سه روزه آماده می‌شود. ماکت کارتن‌های لمینتی به زمان بیشتری نیاز دارد و زمان آن جداگانه بررسی می‌شود.</p>
<p><strong>هزینهٔ ماکت چقدر است؟</strong> برای سفارش‌هایی که به چاپ برسند، ساخت ماکت برای هر سفارش یک یا دو بار بدون هزینه است. درخواست شما ابتدا بررسی و با شما هماهنگ می‌شود.</p>
<p><strong>فایل طراحی لازم است؟</strong> خیر. ابعاد محصول یا یک جعبهٔ نمونه کافی است.</p>
<p>برای <a href="/services/box-mockup">ساخت ماکت جعبه</a>، ابعاد محصول یا عکس نمونه را از <a href="/consultation">صفحهٔ مشاورهٔ چاپ نجم</a> بفرستید.</p>`,
    category: 'packaging',
    categoryLabel: 'طراحی و ماکت جعبه',
    image: '/images/services/box-mockup/white-mockup-window-box.avif',
    date: '۸ دی ۱۴۰۵',
    readTime: '۴ دقیقه',
    published: true,
    isFallback: false,
    noindex: false,
    author: 'تیم فنی چاپ نجم'
  },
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
              seoTitle: seo.title || '',
              seoDescription: seo.description || '',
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
    } else {
      const existingSlugs = new Set(baseItems.map((p: any) => p.slug))
      const missingDefaults = DEFAULT_FALLBACK_POSTS.filter((p) => !existingSlugs.has(p.slug))
      baseItems = [...baseItems, ...missingDefaults]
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
