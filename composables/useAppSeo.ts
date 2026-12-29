// composables/useAppSeo.ts
import { computed, toValue, type Ref, type ComputedRef } from 'vue'
import { useHead, useRoute } from '#app'
import { useLocale } from '~/composables/useLocale'
import { adminEditState } from '@/store/adminEditState'
import { usePageUI } from '~/composables/ui/usePageUI'

export interface SeoOptions {
  title?: string | Ref<string> | ComputedRef<string> | { fa?: string; en?: string; ar?: string }
  description?: string | Ref<string> | ComputedRef<string> | { fa?: string; en?: string; ar?: string }
  keywords?: string | string[] | Ref<any> | ComputedRef<any>
  image?: string | Ref<string> | ComputedRef<string>
  type?: 'website' | 'article' | 'product' | 'service' | 'faq' | 'resource' | 'about' | 'contact'
  slug?: string | Ref<string> | ComputedRef<string>
  noindex?: boolean
  faOnly?: boolean
  extraSchemas?: any[] | Ref<any[]> | ComputedRef<any[]>
  faqItems?: Array<{ question: string; answer: string }> | Ref<any> | ComputedRef<any>
  breadcrumbs?: Array<{ name: string; url: string }> | Ref<any> | ComputedRef<any>
  datePublished?: string | Ref<string> | ComputedRef<string>
  dateModified?: string | Ref<string> | ComputedRef<string>
  author?: string | Ref<string> | ComputedRef<string>
  category?: string | Ref<string> | ComputedRef<string>
}

// Safely unwraps any Vue reactive structures (Refs, ComputedRefs, getters) and prevents circular loops
function safeUnwrap(val: any, seen = new WeakSet()): any {
  const unwrapped = toValue(val)
  if (unwrapped === null || unwrapped === undefined) return unwrapped
  if (typeof unwrapped !== 'object') return unwrapped
  if (unwrapped instanceof Date || unwrapped instanceof RegExp) return unwrapped
  if (seen.has(unwrapped)) return undefined
  seen.add(unwrapped)

  if (Array.isArray(unwrapped)) {
    return unwrapped.map(item => safeUnwrap(item, seen)).filter(item => item !== undefined)
  }

  const result: Record<string, any> = {}
  for (const [key, value] of Object.entries(unwrapped)) {
    // Exclude Vue reactive internals like .dep, .effect, __v_isRef
    if (key.startsWith('_') || key === 'dep' || key === 'effect') continue
    const v = safeUnwrap(value, seen)
    if (v !== undefined) {
      result[key] = v
    }
  }
  return result
}

export function useAppSeo(options: SeoOptions = {}) {
  const route = useRoute()
  const { language, localePath } = useLocale()

  const currentLang = computed(() => {
    // 1. Inspect route path first for search engine crawlers without cookies
    const p = route?.path || ''
    if (p.startsWith('/en/') || p === '/en') return 'EN'
    if (p.startsWith('/ar/') || p === '/ar') return 'AR'
    // 2. Client cookie / state fallback
    const l = (language.value || 'FA').toUpperCase()
    return l === 'EN' ? 'EN' : l === 'AR' ? 'AR' : 'FA'
  })

  const isRTL = computed(() => currentLang.value === 'FA' || currentLang.value === 'AR')

  const rawSlug = String(toValue(options.slug) || route?.path || '')
    .replace(/^\/(?:en|ar)(?=\/|$)/, '')
    .replace(/^\/+|\/+$/g, '')
    .replace(/\//g, '-')
  const cleanSlug = rawSlug || 'home'
  const { allUi } = usePageUI(cleanSlug)

  // Dynamic SEO overrides from active admin editing session or authoritative database content
  const adminSeoOverrides = computed(() => {
    const langLower = currentLang.value.toLowerCase()
    const langUpper = currentLang.value.toUpperCase()

    // 1. Live in-place admin client override
    const live = (adminEditState?.clientOverrides?.[cleanSlug]?.[langLower] as any)?.seo ||
                 (adminEditState?.clientOverrides?.[cleanSlug]?.[langUpper] as any)?.seo ||
                 (adminEditState?.allLangUIBySlug?.[cleanSlug]?.[langLower] as any)?.seo
    if (live) return live

    // 2. Authoritative UI schema from PocketBase
    const pbSeo = (allUi.value?.[langLower] as any)?.seo || (allUi.value?.[langUpper] as any)?.seo
    if (pbSeo) return pbSeo

    return null
  })

  // Brand Name localized
  const brandName = computed(() => {
    if (currentLang.value === 'EN') return 'Najm Printing & Packaging'
    if (currentLang.value === 'AR') return 'مجمع نجم للطباعة والتغليف'
    return 'مجتمع چاپ و بسته‌بندی نجم'
  })

  // Title calculation
  const pageTitle = computed(() => {
    const knownBrands = [
      brandName.value,
      'چاپ و بسته‌بندی نجم',
      'چاپ نجم',
      'مجتمع چاپ نجم',
      'Najm Printing & Packaging',
      'Najm Printing',
      'Najm Complex',
      'مجمع نجم للطباعة والتغليف',
      'مجمع نجم للطباعة',
      'مجمع نجم'
    ]

    if (adminSeoOverrides.value?.title) {
      const raw = adminSeoOverrides.value.title
      if (knownBrands.some(b => raw.includes(b))) return raw
      return `${raw} | ${brandName.value}`
    }

    const t = toValue(options.title)
    let raw = ''
    if (typeof t === 'object' && t !== null) {
      raw = (t as any)[currentLang.value.toLowerCase() as 'fa' | 'en' | 'ar'] || (t as any).fa || ''
    } else if (typeof t === 'string') {
      raw = t
    }
    if (!raw) {
      if (currentLang.value === 'EN') return `${brandName.value} | Industrial Printing & Luxury Packaging`
      if (currentLang.value === 'AR') return `${brandName.value} | طباعة أوفست وتغليف فاخر`
      return `${brandName.value} | چاپ افست و جعبه‌سازی صنعتی`
    }
    if (knownBrands.some(b => raw.includes(b))) {
      return raw
    }
    return `${raw} | ${brandName.value}`
  })

  // Description calculation
  const metaDescription = computed(() => {
    if (adminSeoOverrides.value?.description) {
      return adminSeoOverrides.value.description
    }

    const d = toValue(options.description)
    if (typeof d === 'object' && d !== null) {
      return (d as any)[currentLang.value.toLowerCase() as 'fa' | 'en' | 'ar'] || (d as any).fa || ''
    }
    if (typeof d === 'string' && d) {
      return d
    }
    if (currentLang.value === 'EN') {
      return 'Najm Printing & Packaging Complex: Custom cardboard boxes, luxury rigid boxes, and premium packaging solutions with highest printing quality in Tehran.'
    }
    if (currentLang.value === 'AR') {
      return 'مجمع نجم للطباعة والتغليف: تصميم وتصنيع علب الكرتون الفاخرة، هاردبوكس، والتغليف الدوائي بأعلى معايير الجودة في طهران.'
    }
    return 'مجتمع چاپ و بسته‌بندی نجم؛ طراحی و تولید انواع جعبه‌های مقوایی، هاردباکس و بسته‌بندی‌های لوکس با بالاترین استانداردهای چاپ در تهران.'
  })

  // Canonical base URL & Clean Path for Multi-Lingual Alternate Links
  const baseUrl = 'https://chapenajm.com'
  const cleanPath = computed(() => {
    const s = toValue(options.slug)
    let p = s ? (s.startsWith('/') ? s : `/${s}`) : (route?.path || '/')
    return p.replace(/^\/(?:en|ar)(?=\/|$)/, '') || '/'
  })

  const faUrl = computed(() => `${baseUrl}${cleanPath.value === '/' ? '' : cleanPath.value}`)
  const enUrl = computed(() => `${baseUrl}/en${cleanPath.value === '/' ? '' : cleanPath.value}`)
  const arUrl = computed(() => `${baseUrl}/ar${cleanPath.value === '/' ? '' : cleanPath.value}`)

  const canonicalUrl = computed(() => {
    if (adminSeoOverrides.value?.canonical) {
      return adminSeoOverrides.value.canonical
    }
    if (currentLang.value === 'EN') return enUrl.value
    if (currentLang.value === 'AR') return arUrl.value
    return faUrl.value
  })

  const socialImage = computed(() => {
    if (adminSeoOverrides.value?.image) {
      return adminSeoOverrides.value.image
    }
    const img = toValue(options.image)
    if (typeof img === 'string' && img) {
      return img.startsWith('http') ? img : `${baseUrl}${img.startsWith('/') ? '' : '/'}${img}`
    }
    return `${baseUrl}/social-image.png`
  })

  // Official Brand Logos per language (Persian/Arabic: najm-logo.svg / najm-logo-ar.svg, English: najm-logo-en.svg)
  const brandLogoUrl = computed(() => {
    if (currentLang.value === 'EN') return `${baseUrl}/najm-logo-en.svg`
    if (currentLang.value === 'AR') return `${baseUrl}/najm-logo-ar.svg`
    return `${baseUrl}/najm-logo.svg`
  })

  // Industrial FAQs localized per locale
  const defaultFaqs = computed(() => {
    if (currentLang.value === 'EN') {
      return [
        {
          question: 'What is the minimum order quantity (MOQ) for custom packaging at Najm Complex?',
          answer: 'We have no minimum order quantity; unit cost decreases as order volume increases.'
        },
        {
          question: 'What printing and finishing machinery operates in Najm facilities?',
          answer: 'Our facility operates two Heidelberg Speedmaster 5-color B2 offset presses (including Speedmaster 74, up to 52×74 cm), a German-made 4-color MAN Roland 700 press (74×104 cm), an Autobond automatic thermal laminator (UK, up to 105×76 cm), and a Heidelberg Trendsetter 3244 thermal CtP system.'
        },
        {
          question: 'What is the turnaround time for sample prototyping and delivery?',
          answer: 'Physical mockups are free for orders that proceed to print; requests are reviewed and coordinated first. Delivery time varies depending on run volume and box type.'
        },
        {
          question: 'Do you manufacture certified sanitary and pharmaceutical packaging?',
          answer: 'Yes, all pharmaceutical and cosmetic boxes are manufactured using certified food-grade Ivory paperboard with certified moisture-resistant coatings.'
        }
      ]
    }
    if (currentLang.value === 'AR') {
      return [
        {
          question: 'ما هو الحد الأدنى لكمية الطلب (MOQ) لإنتاج العلب في مجمع نجم؟',
          answer: 'لا يوجد حد أدنى للطلب؛ ترتفع تكلفة القطعة عند الطلب بكميات قليلة.'
        },
        {
          question: 'ما هي الآلات وخطوط الطباعة المتوفرة في مصنع مجمع نجم؟',
          answer: 'يضم المصنع ماكينتي طباعة أوفست هايدلبرغ سبيدماستر ٥ ألوان (بما في ذلك سبيدماستر ٧٤ حتى مقاس ٥٢×٧٤ سم)، وماكينة رولند ٧٠٠ الألمانية ٤ ألوان (حتى ٧٤×١٠٤ سم)، وماكينة سلفان حراري أوتوماتيكية أوتوباند البريطانية (حتى ١٠٥×٧٦ سم)، وجهاز ليثوغرافيا هايدلبرغ ترندستر ٣٢٤٤.'
        },
        {
          question: 'كم يستغرق تجهيز النموذج الأولي وتسليم الطلب النهائي؟',
          answer: 'تصنيع الماكيت مجاني للطلبات التي تصل إلى مرحلة الطباعة؛ يتم مراجعة الطلب والتنسيق معك أولاً. تختلف مدة التسليم حسب الكمية ونوع العلبة.'
        },
        {
          question: 'هل تصنعون عبوات صحية معتمدة للأدوية والمواد الغذائية؟',
          answer: 'نعم، جميع عبوات الأدوية ومستحضرات التجميل تُصنع باستخدام كرتون إنفربورد صحي معتمد ومقاوم للرطوبة.'
        }
      ]
    }
    return [
      {
        question: 'حداقل تیراژ سفارش تولید جعبه و بسته‌بندی در مجتمع نجم چقدر است؟',
        answer: 'حداقل تیراژ نداریم؛ هرچه تیراژ بالاتر باشد، قیمت هر عدد کمتر می‌شود.'
      },
      {
        question: 'چه ماشین‌آلات و خطوط چاپی در چاپ نجم مستقر هستند؟',
        answer: 'تجهیزات فعال چاپ نجم شامل دو دستگاه چاپ افست دو ورقی هایدلبرگ اسپیدمستر پنج رنگ (از جمله اسپیدمستر ۷۴ با ابعاد حداکثر ۵۲×۷۴ سانتی‌متر)، ماشین چاپ چهار و نیم ورقی رولند ۷۰۰ چهار رنگ ساخت آلمان (۷۴×۱۰۴ سانتی‌متر)، دستگاه سلفون حرارتی اتوماتیک اتوباند ساخت انگلستان (تا ۱۰۵×۷۶ سانتی‌متر) و لیتوگرافی هایدلبرگ ترندستر ۳۲۴۴ (CtP) است.'
      },
      {
        question: 'مدت زمان نمونه‌سازی و تحویل نهایی سفارشات چقدر است؟',
        answer: 'پس از نهایی شدن ابعاد و نوع جعبه، ماکت سفید و بدون چاپ برای جعبه‌های معمولی در همان روز و برای جعبه‌های خاص دو تا سه روز کاری آماده می‌شود.'
      },
      {
        question: 'آیا امکان سفارش بسته‌بندی‌های بهداشتی و دارویی وجود دارد؟',
        answer: 'بله، تمامی سفارشات دارویی، آرایشی و غذایی با مقوای بهداشتی ایندربرد دارای گواهی سلامت و پوشش‌های بهداشتی ضدچربی و رطوبت تولید می‌شوند.'
      }
    ]
  })

  const activeFaqs = computed(() => {
    if (adminSeoOverrides.value?.faqs && Array.isArray(adminSeoOverrides.value.faqs) && adminSeoOverrides.value.faqs.length > 0) {
      return adminSeoOverrides.value.faqs
    }
    const customFaqs = toValue(options.faqItems)
    if (customFaqs && Array.isArray(customFaqs) && customFaqs.length > 0) {
      return customFaqs
    }
    if (options.type === 'faq') {
      return defaultFaqs.value
    }
    return null
  })

  // Breadcrumbs (Strictly hierarchical: root is omitted if single-item)
  const breadcrumbItems = computed(() => {
    const customCrumbs = toValue(options.breadcrumbs)
    if (customCrumbs && customCrumbs.length > 0) {
      return customCrumbs.map((c: any) => {
        let name = c.name
        if (typeof name === 'object' && name !== null) {
          name = name[currentLang.value.toLowerCase()] || name.fa || ''
        }
        let url = c.url || ''
        if (url && !url.startsWith('http')) {
          const clean = url.replace(/^\/(?:en|ar)(?=\/|$)/, '') || '/'
          url = currentLang.value === 'EN'
            ? `${baseUrl}/en${clean === '/' ? '' : clean}`
            : currentLang.value === 'AR'
            ? `${baseUrl}/ar${clean === '/' ? '' : clean}`
            : `${baseUrl}${clean === '/' ? '' : clean}`
        }
        return { name, url }
      })
    }

    const pathSegments = cleanPath.value.replace(/^\//, '').split('/').filter(Boolean)
    if (pathSegments.length === 0) {
      return []
    }

    const homeName = currentLang.value === 'EN' ? 'Home' : (currentLang.value === 'AR' ? 'الرئيسية' : 'خانه')
    const homeUrl = currentLang.value === 'EN' ? `${baseUrl}/en` : (currentLang.value === 'AR' ? `${baseUrl}/ar` : baseUrl)
    const items = [{ name: homeName, url: homeUrl }]
    let acc = ''
    for (const segment of pathSegments) {
      acc += `/${segment}`
      let segName = segment
      if (currentLang.value === 'EN') {
        segName = segment === 'catalog' ? 'Catalog'
          : segment === 'products' ? 'Products'
          : segment === 'packaging' ? 'Packaging'
          : segment === 'printing' ? 'Printing'
          : segment === 'industries' ? 'Industries'
          : segment === 'applications' ? 'Applications'
          : segment === 'services' ? 'Services'
          : segment === 'facilities' ? 'Machinery'
          : segment === 'contact' ? 'Contact'
          : segment === 'consultation' ? 'Consultation'
          : segment === 'about' ? 'About Us'
          : segment === 'history' ? 'History'
          : segment === 'faq' ? 'FAQ'
          : segment === 'blog' ? 'Blog'
          : segment === 'news' ? 'News'
          : segment === 'resources' ? 'Resources'
          : segment === 'guides' ? 'Guides'
          : segment === 'dielines' ? 'Dielines'
          : segment.replace(/-/g, ' ')
      } else if (currentLang.value === 'AR') {
        segName = segment === 'catalog' ? 'الكتالوج'
          : segment === 'products' ? 'المنتجات'
          : segment === 'packaging' ? 'التغليف'
          : segment === 'printing' ? 'الطباعة'
          : segment === 'industries' ? 'القطاعات'
          : segment === 'applications' ? 'الاستخدامات'
          : segment === 'services' ? 'الخدمات'
          : segment === 'facilities' ? 'التجهيزات'
          : segment === 'contact' ? 'اتصل بنا'
          : segment === 'consultation' ? 'استشارة'
          : segment === 'about' ? 'من نحن'
          : segment === 'history' ? 'التاريخ'
          : segment === 'faq' ? 'الأسئلة الشائعة'
          : segment === 'blog' ? 'المدونة'
          : segment === 'news' ? 'الأخبار'
          : segment === 'resources' ? 'المصادر'
          : segment === 'guides' ? 'الأدلة'
          : segment === 'dielines' ? 'قوالب الدايكات'
          : segment.replace(/-/g, ' ')
      } else {
        segName = segment === 'catalog' ? 'کاتالوگ'
          : segment === 'products' ? 'محصولات'
          : segment === 'packaging' ? 'بسته‌بندی و جعبه‌سازی'
          : segment === 'printing' ? 'چاپ تجاری'
          : segment === 'industries' ? 'صنایع'
          : segment === 'applications' ? 'کاربردها'
          : segment === 'services' ? 'خدمات'
          : segment === 'facilities' ? 'تجهیزات و ماشین‌آلات'
          : segment === 'contact' ? 'تماس با ما'
          : segment === 'consultation' ? 'مشاوره و استعلام'
          : segment === 'about' ? 'درباره ما'
          : segment === 'history' ? 'تاریخچه'
          : segment === 'faq' ? 'پرسش‌های متداول'
          : segment === 'blog' ? 'وبلاگ'
          : segment === 'news' ? 'اخبار'
          : segment === 'resources' ? 'منابع و قالب‌ها'
          : segment === 'guides' ? 'راهنماهای فنی'
          : segment === 'dielines' ? 'قالب‌های تیغ'
          : segment.replace(/-/g, ' ')
      }
      const segUrl = currentLang.value === 'EN'
        ? `${baseUrl}/en${acc}`
        : (currentLang.value === 'AR' ? `${baseUrl}/ar${acc}` : `${baseUrl}${acc}`)
      items.push({ name: segName, url: segUrl })
    }
    return items
  })

  // Full Schema.org @graph
  const schemaGraph = computed(() => {
    const isRoot = cleanPath.value === '/'
    const pageType = options.type || 'website'

    const graph: any[] = [
      // 1. Primary Organization Schema (Canonical Google Standard Entity)
      {
        '@type': 'Organization',
        '@id': `${baseUrl}/#organization`,
        name: brandName.value,
        legalName: computed(() => {
          if (currentLang.value === 'EN') return 'Najm Industrial Printing & Packaging Complex'
          if (currentLang.value === 'AR') return 'مجمع نجم للطباعة والتغليف الصناعي'
          return 'مجتمع چاپ و بسته‌بندی نجم'
        }).value,
        url: baseUrl,
        logo: {
          '@type': 'ImageObject',
          '@id': `${baseUrl}/#logo`,
          url: brandLogoUrl.value,
          contentUrl: brandLogoUrl.value,
          caption: brandName.value
        },
        image: socialImage.value,
        description: metaDescription.value,
        foundingDate: '2014',
        telephone: '+98 21 6679 7911',
        email: 'info@chapenajm.com',
        address: {
          '@type': 'PostalAddress',
          streetAddress: computed(() => {
            if (currentLang.value === 'EN') return 'No. 166, Corner of Telephone-Khaneh Alley, 45-Metri Zarand, Fath Expressway, Tehran, Iran'
            if (currentLang.value === 'AR') return 'رقم ۱۶۶، زاوية زقاق تلفن‌خانه، بداية شارع ۴۵ متري زرند، طريق فتح السريع، طهران، إيران'
            return 'تهران، بزرگراه فتح، زیر پل شیر پاستوریزه، ابتدای ۴۵ متری زرند، نبش کوچه تلفن‌خانه، پلاک ۱۶۶'
          }).value,
          addressLocality: 'Tehran',
          addressRegion: 'Tehran Province',
          postalCode: '1387813111',
          addressCountry: 'IR'
        },
        contactPoint: [
          {
            '@type': 'ContactPoint',
            telephone: '+98 21 6679 7911',
            contactType: 'customer service',
            areaServed: ['IR', 'AE', 'IQ', 'OM', 'TR'],
            availableLanguage: ['Persian', 'English', 'Arabic']
          },
          {
            '@type': 'ContactPoint',
            telephone: '+98 912 613 9374',
            contactType: 'management',
            areaServed: ['IR'],
            availableLanguage: ['Persian']
          },
          {
            '@type': 'ContactPoint',
            telephone: '+98 933 320 4203',
            contactType: 'sales',
            areaServed: ['IR'],
            availableLanguage: ['Persian']
          },
          {
            '@type': 'ContactPoint',
            telephone: '+98 912 596 0029',
            contactType: 'management',
            areaServed: ['IR'],
            availableLanguage: ['Persian']
          },
          {
            '@type': 'ContactPoint',
            telephone: '+98 990 340 0074',
            contactType: 'customer service',
            areaServed: ['IR'],
            availableLanguage: ['Persian']
          }
        ],
        knowsAbout: computed(() => {
          if (currentLang.value === 'EN') {
            return [
              'Heidelberg Speedmaster 5-Color Sheetfed Offset Printing',
              'Roland 700 Industrial Offset Press',
              'Automatic Thermal Lamination (Auto Band)',
              'Pharmaceutical & Cosmetic Carton Packaging',
              'Luxury Rigid Boxes & Custom Magnetic Boxes',
              'Precision Letterpress, Creasing & Embossing',
              'Hot Foil Stamping & Cylinder Spot UV Varnishing',
              'Muller Martini Saddle Stitching & Stahl Folding',
              'Polar 115 Computerized High-Precision Guillotine'
            ]
          }
          if (currentLang.value === 'AR') {
            return [
              'طباعة أوفست ملونة بماكينات هايدلبرغ الألمانية SM74',
              'ماكينات رولاند ۷۰۰ الصناعية',
              'سلفان حراري أوتوماتيكي ومات وبراق',
              'تصنيع علب الكرتون الصلب والفاخر (هاردبوكس)',
              'تغليف عبوات الأدوية ومستحضرات التجميل المعتمدة',
              'علب المنتجات الغذائية الصحية المقاومة للرطوبة',
              'بصمة حرارية ذهبية وفضية ويو في موضعي',
              'ليتربرس وتشكيل وتغليف دقيق للعلب',
              'خطوط لصق وتجميع العلب الأوتوماتيكية'
            ]
          }
          return [
            'چاپ افست هایدلبرگ دوورقی ۵ رنگ SM74',
            'چاپ افست رولند ۷۰۰',
            'سلفون حرارتی اتوماتیک Auto band',
            'تولید انواع جعبه مقوایی و بهداشتی',
            'جعبه‌های دارویی طبق استانداردهای بهداشت',
            'تولید هاردباکس لوکس و جعبه‌های فانتزی',
            'یووی سیلندری و طلاکوب',
            'صحافی، تاکنی اشتال و مفتول ریلی مولر مارتینی',
            'برش پولار ۱۱۵ برنامه‌دار'
          ]
        }).value,
        sameAs: [
          'https://www.instagram.com/chape_najm/',
          'https://t.me/chapenajm',
          'https://ir.linkedin.com/in/chape-najm-638103334'
        ]
      }
    ]

    // 2. WebSite Schema (Canonical Identity on Root or Linked)
    if (isRoot) {
      graph.push(
        {
          '@type': 'WebSite',
          '@id': `${baseUrl}/#website`,
          url: baseUrl,
          name: brandName.value,
          alternateName: ['چاپ نجم', 'Najm Printing', 'Najm Packaging', 'مجمع نجم', 'مجتمع چاپ و جعبه سازی نجم'],
          description: metaDescription.value,
          inLanguage: ['fa-IR', 'en-US', 'ar-SA'],
          publisher: {
            '@id': `${baseUrl}/#organization`
          }
        },
        {
          '@type': 'LocalBusiness',
          '@id': `${baseUrl}/#localbusiness`,
          name: brandName.value,
          parentOrganization: {
            '@id': `${baseUrl}/#organization`
          },
          url: baseUrl,
          logo: {
            '@id': `${baseUrl}/#logo`
          },
          image: socialImage.value,
          telephone: '+98 21 6679 7911',
          priceRange: '$$$',
          currenciesAccepted: 'IRR, AED, EUR, USD',
          paymentAccepted: 'Cash, Credit Card, Bank Wire',
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'تهران، بزرگراه فتح، زیر پل شیر پاستوریزه، ابتدای ۴۵ متری زرند، نبش کوچه تلفن‌خانه، پلاک ۱۶۶',
            addressLocality: 'Tehran',
            addressRegion: 'Tehran Province',
            postalCode: '1387813111',
            addressCountry: 'IR'
          },
          geo: {
            '@type': 'GeoCoordinates',
            latitude: 35.6735935,
            longitude: 51.3085833
          },
          hasMap: 'https://maps.app.goo.gl/z4fFFJ4UwzQSuiEDA',
          openingHoursSpecification: [
            {
              '@type': 'OpeningHoursSpecification',
              dayOfWeek: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday'],
              opens: '08:30',
              closes: '17:30'
            },
            {
              '@type': 'OpeningHoursSpecification',
              dayOfWeek: ['Thursday'],
              opens: '08:30',
              closes: '12:30'
            }
          ]
        }
      )
    }

    // 3. WebPage Node (Semantic page type resolution; FAQPage emitted cleanly once in node 6)
    const webPageType = pageType === 'about' ? 'AboutPage'
      : pageType === 'contact' ? 'ContactPage'
      : pageType === 'product' ? 'ItemPage'
      : 'WebPage'

    const webPageNode: any = {
      '@type': webPageType,
      '@id': `${canonicalUrl.value}/#webpage`,
      url: canonicalUrl.value,
      name: pageTitle.value,
      description: metaDescription.value,
      inLanguage: currentLang.value === 'FA' ? 'fa-IR' : (currentLang.value === 'AR' ? 'ar-SA' : 'en-US'),
      primaryImageOfPage: {
        '@type': 'ImageObject',
        '@id': `${canonicalUrl.value}/#primaryimage`,
        url: socialImage.value
      },
      isPartOf: {
        '@id': `${baseUrl}/#website`
      },
      about: {
        '@id': `${baseUrl}/#organization`
      }
    }

    if (breadcrumbItems.value.length > 1) {
      webPageNode.breadcrumb = {
        '@id': `${canonicalUrl.value}/#breadcrumb`
      }
    }

    graph.push(webPageNode)

    // 4. BreadcrumbList (Only emitted on subpages with depth > 1 to avoid single-item root breadcrumbs)
    if (breadcrumbItems.value.length > 1) {
      graph.push({
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl.value}/#breadcrumb`,
        itemListElement: breadcrumbItems.value.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          item: item.url
        }))
      })
    }

    // 5. Page-Specific Semantic Entity Nodes
    if (pageType === 'article') {
      graph.push({
        '@type': 'Article',
        '@id': `${canonicalUrl.value}/#article`,
        isPartOf: {
          '@id': `${canonicalUrl.value}/#webpage`
        },
        headline: pageTitle.value,
        description: metaDescription.value,
        mainEntityOfPage: canonicalUrl.value,
        image: socialImage.value,
        inLanguage: currentLang.value === 'FA' ? 'fa-IR' : (currentLang.value === 'AR' ? 'ar-SA' : 'en-US'),
        author: {
          '@type': 'Organization',
          name: toValue(options.author) || brandName.value,
          url: baseUrl
        },
        publisher: {
          '@id': `${baseUrl}/#organization`
        },
        datePublished: toValue(options.datePublished) || '2025-05-15T08:00:00+03:30',
        dateModified: toValue(options.dateModified) || '2026-09-13T10:00:00+03:30'
      })
    } else if (pageType === 'product') {
      graph.push({
        '@type': 'Product',
        '@id': `${canonicalUrl.value}/#product`,
        name: pageTitle.value,
        description: metaDescription.value,
        image: {
          '@type': 'ImageObject',
          '@id': `${socialImage.value}#primaryimage`,
          url: socialImage.value,
          contentUrl: socialImage.value,
          caption: pageTitle.value
        },
        brand: {
          '@id': `${baseUrl}/#organization`
        },
        manufacturer: {
          '@id': `${baseUrl}/#organization`
        },
        category: toValue(options.category) || 'Industrial Packaging & Custom Boxes',
        offers: {
          '@type': 'Offer',
          url: canonicalUrl.value,
          availability: 'https://schema.org/InStock',
          seller: {
            '@id': `${baseUrl}/#organization`
          }
        }
      })
    } else if (pageType === 'service') {
      graph.push({
        '@type': 'Service',
        '@id': `${canonicalUrl.value}/#service`,
        name: pageTitle.value,
        description: metaDescription.value,
        provider: {
          '@id': `${baseUrl}/#organization`
        },
        serviceType: 'Industrial Offset Printing & Packaging Converting',
        areaServed: {
          '@type': 'Country',
          name: 'Iran'
        }
      })
    } else if (pageType === 'resource') {
      graph.push({
        '@type': 'DigitalDocument',
        '@id': `${canonicalUrl.value}/#document`,
        name: pageTitle.value,
        description: metaDescription.value,
        fileFormat: 'application/pdf',
        publisher: {
          '@id': `${baseUrl}/#organization`
        },
        author: {
          '@id': `${baseUrl}/#organization`
        }
      })
    }

    // 6. FAQPage Schema (Only included if explicit FAQs or pageType is faq)
    if (activeFaqs.value && activeFaqs.value.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        '@id': `${canonicalUrl.value}/#faq`,
        mainEntity: activeFaqs.value.map(faq => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer
          }
        }))
      })
    }

    // Append AEO Knowledge Graph Node if configured
    if (adminSeoOverrides.value?.aeoSummary) {
      graph.push({
        '@type': 'AboutPage',
        '@id': `${canonicalUrl.value}/#aeo`,
        name: `${brandName.value} - AEO Knowledge`,
        description: adminSeoOverrides.value.aeoSummary,
        keywords: adminSeoOverrides.value.entities || undefined
      })
    }

    // Append custom schemas from admin overrides (if configured)
    const customAdminSchemas = adminSeoOverrides.value?.customSchemas
    if (customAdminSchemas && Array.isArray(customAdminSchemas) && customAdminSchemas.length > 0) {
      const safeCustom = safeUnwrap(customAdminSchemas)
      if (Array.isArray(safeCustom)) {
        graph.push(...safeCustom)
      }
    }

    // Append extra schemas passed by the caller
    const extra = toValue(options.extraSchemas)
    if (extra && Array.isArray(extra) && extra.length > 0) {
      const safeExtra = safeUnwrap(extra)
      if (Array.isArray(safeExtra)) {
        graph.push(...safeExtra)
      }
    }

    return {
      '@context': 'https://schema.org',
      '@graph': graph
    }
  })

  // Apply to Head with reactive getter function
  useHead(() => {
    let jsonLd = ''
    try {
      jsonLd = JSON.stringify(safeUnwrap(schemaGraph.value))
    } catch (e) {
      console.error('Failed to serialize Schema.org JSON-LD:', e)
    }

    const isIndexable = adminSeoOverrides.value ? (adminSeoOverrides.value.indexable !== false) : !options.noindex
    const isFollowable = adminSeoOverrides.value ? (adminSeoOverrides.value.followLinks !== false) : true
    const robotsDirective = isIndexable
      ? `${isFollowable ? 'index, follow' : 'index, nofollow'}, max-snippet:-1, max-image-preview:large, max-video-preview:-1`
      : 'noindex, nofollow'

    const ogTitle = adminSeoOverrides.value?.ogTitle || pageTitle.value
    const ogDesc = adminSeoOverrides.value?.ogDescription || metaDescription.value

    return {
      title: pageTitle.value,
      htmlAttrs: {
        lang: currentLang.value === 'FA' ? 'fa-IR' : (currentLang.value === 'AR' ? 'ar-SA' : 'en-US'),
        dir: isRTL.value ? 'rtl' : 'ltr'
      },
      meta: [
        { name: 'description', content: metaDescription.value },
        { name: 'robots', content: robotsDirective },
        { name: 'author', content: brandName.value },
        { name: 'theme-color', content: '#115247' },

        // Open Graph
        { property: 'og:site_name', content: brandName.value },
        { property: 'og:title', content: ogTitle },
        { property: 'og:description', content: ogDesc },
        { property: 'og:type', content: options.type === 'article' ? 'article' : (options.type === 'product' ? 'product' : 'website') },
        { property: 'og:url', content: canonicalUrl.value },
        { property: 'og:image', content: socialImage.value },
        { property: 'og:image:secure_url', content: socialImage.value },
        { property: 'og:image:alt', content: brandName.value },
        { property: 'og:locale', content: currentLang.value === 'FA' ? 'fa_IR' : (currentLang.value === 'AR' ? 'ar_SA' : 'en_US') },
        ...(currentLang.value === 'FA'
          ? [
              { property: 'og:locale:alternate', content: 'en_US' },
              { property: 'og:locale:alternate', content: 'ar_SA' }
            ]
          : currentLang.value === 'EN'
          ? [
              { property: 'og:locale:alternate', content: 'fa_IR' },
              { property: 'og:locale:alternate', content: 'ar_SA' }
            ]
          : [
              { property: 'og:locale:alternate', content: 'fa_IR' },
              { property: 'og:locale:alternate', content: 'en_US' }
            ]
        ),
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:site', content: '@NajmPrinting' },
        { name: 'twitter:title', content: ogTitle },
        { name: 'twitter:description', content: ogDesc },
        { name: 'twitter:image', content: socialImage.value }
      ],
      link: [
        { rel: 'canonical', href: canonicalUrl.value },
        { rel: 'alternate', hreflang: 'fa', href: faUrl.value },
        ...(options.faOnly
          ? []
          : [
              { rel: 'alternate', hreflang: 'en', href: enUrl.value },
              { rel: 'alternate', hreflang: 'ar', href: arUrl.value }
            ]),
        { rel: 'alternate', hreflang: 'x-default', href: faUrl.value },
        // AI Engine & LLM Knowledge File Link
        { rel: 'alternate', type: 'text/plain', href: '/llms.txt', title: 'LLM Knowledge File' }
      ],
      script: jsonLd ? [
        {
          type: 'application/ld+json',
          children: jsonLd
        }
      ] : []
    }
  })

  return {
    pageTitle,
    metaDescription,
    canonicalUrl,
    schemaGraph
  }
}

