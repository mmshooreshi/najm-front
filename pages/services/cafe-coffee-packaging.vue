<!-- pages/services/cafe-coffee-packaging.vue -->
<template>
  <Wave2ServiceLanding
    :content="activeContent"
    :gallery="galleryItems"
    icon="mdi:coffee-outline"
    track-prefix="service-cafe-coffee"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Wave2ServiceLanding, { type Wave2ServiceContent } from '~/components/services/Wave2ServiceLanding.vue'
import { useLocale } from '~/composables/useLocale'

definePageMeta({ layout: 'default' })

const { language } = useLocale()

const CONTENT: Record<'FA' | 'EN' | 'AR', Wave2ServiceContent> = {
  FA: {
    eyebrow: 'بسته‌بندی اختصاصی کافه و قهوه',
    h1: 'چاپ جعبه قهوه و بسته‌بندی کافه',
    introParagraphs: [
      'بسته‌بندی یکی از بخش‌های هویت بصری کافه و برند قهوه است. جعبه‌ای که با محصول تناسب داشته باشد، علاوه بر نمایش نشان تجاری، به مرتب ماندن بسته‌ها هنگام ارائه و جابه‌جایی کمک می‌کند.',
      'در چاپ نجم، جعبه‌های مقوایی اختصاصی برای بسته‌های قهوه، مجموعه‌های هدیه و محصولات خوراکی طراحی و تولید می‌شوند. در این نوع بسته‌بندی، مواد خوراکی ابتدا در پاکت یا بسته‌بندی مخصوص مواد غذایی قرار می‌گیرند و سپس داخل جعبه مقوایی گذاشته می‌شوند؛ به‌طوری‌که تماس مستقیمی با مقوای جعبه ندارند. تهیه بسته‌بندی داخلی بر عهده مشتری است.'
    ],
    sections: [
      {
        title: 'چه نوع جعبه‌ای برای کافه و قهوه مناسب است؟',
        icon: 'mdi:package-variant',
        paragraphs: [
          'برای پاکت‌های دربسته قهوه، جعبه تاشو و برای مجموعه‌های هدیه، جعبه دارای جداکننده داخلی از گزینه‌های قابل بررسی است.',
          'نوع مقوا و ساختار جعبه با توجه به وزن، ابعاد و شیوه ارائه محصول انتخاب می‌شود.',
          'اگر محصول شما خوراکی است، هنگام استعلام مشخص کنید که محصول در چه نوع پاکت یا بسته‌بندی‌ای قرار دارد تا جعبه متناسب با آن طراحی شود.'
        ]
      },
      {
        title: 'چاپ و ظاهر جعبه',
        icon: 'mdi:palette-outline',
        paragraphs: [
          'رنگ‌های برند، نشان تجاری، نام محصول و اطلاعات موردنیاز را می‌توان روی جعبه چاپ کرد. انتخاب سلفون مات یا براق و خدماتی مانند طلاکوب به طرح، جنس مقوا و نیاز سفارش بستگی دارد. برای مجموعه‌های مناسبتی نیز امکان بررسی طرح اختصاصی وجود دارد.'
        ]
      },
      {
        title: 'چگونه سفارش را شروع کنیم؟',
        icon: 'mdi:clipboard-list-outline',
        paragraphs: [
          'ابعاد بسته قهوه یا محصول، وزن، تعداد تقریبی و نوع جعبه موردنظر را بفرستید. اگر طرح یا نمونه‌ای دارید، آن را نیز ارسال کنید. جنس، ساختار، هزینه و زمان تقریبی تولید پس از بررسی مشخصات اعلام می‌شود.'
        ]
      }
    ],
    faqs: [
      {
        q: 'آیا می‌توان چند محصول را در یک جعبه قرار داد؟',
        a: 'بله؛ در صورت نیاز، جداکننده داخلی متناسب با ابعاد و وزن محصولات در نظر گرفته می‌شود.'
      },
      {
        q: 'آیا ساخت ماکت هزینه دارد؟',
        a: 'ماکت، نمونه دست‌ساز جعبه پیش از تولید است و ممکن است با محصول نهایی تفاوت‌هایی داشته باشد. برای سفارش‌هایی که به چاپ برسند، ساخت ماکت برای هر سفارش یک یا دو بار بدون هزینه است. درخواست شما ابتدا بررسی و با شما هماهنگ می‌شود.'
      },
      {
        q: 'آیا داشتن فایل طراحی برای شروع لازم است؟',
        a: 'خیر؛ برای شروع بررسی، مشخصات محصول یا نمونه جعبه کافی است.'
      },
      {
        q: 'حداقل تیراژ چقدر است؟',
        a: 'محدودیتی نداریم؛ اما در تعداد کم، هزینه هر جعبه بیشتر می‌شود.'
      }
    ],
    ctaLabel: 'ارسال مشخصات و استعلام قیمت'
  },
  EN: {
    eyebrow: 'Cafe & Coffee Brand Packaging',
    h1: 'Custom Coffee Box & Cafe Packaging Printing',
    introParagraphs: [
      'Packaging is a core part of a cafe or coffee brand visual identity. A well-proportioned carton highlights your brand mark while keeping sealed coffee packs neat during presentation and handling.',
      'At Najm Printing, we design and produce custom outer paperboard boxes for sealed coffee packs, gift sets, and pre-packaged cafe items. Edible products are first sealed in dedicated inner pouches or containers so they have no direct contact with the outer paperboard box. Inner primary packaging is supplied by the customer.'
    ],
    sections: [
      {
        title: 'Which Box Style Fits Cafe & Coffee Products?',
        icon: 'mdi:package-variant',
        paragraphs: [
          'Folding cartons work well for sealed coffee pouches and capsule packs, while boxes with internal dividers are well suited for gift sets.',
          'Board type and structure are selected based on weight, dimensions, and presentation style.',
          'For edible products, please note the inner pouch or container format when requesting a quote so the outer box is engineered to fit accurately.'
        ]
      },
      {
        title: 'Printing & Box Appearance',
        icon: 'mdi:palette-outline',
        paragraphs: [
          'Brand colors, logos, product names, and key details can be printed cleanly across the carton. Matte or gloss lamination and optional finishes such as hot foil stamping depend on your design, paperboard, and order needs. Custom seasonal gift sets can also be reviewed.'
        ]
      },
      {
        title: 'How to Start Your Order',
        icon: 'mdi:clipboard-list-outline',
        paragraphs: [
          'Send the dimensions of your coffee pack or product, weight, approximate quantity, and preferred box style along with any sample or artwork. We will review and confirm board, structure, pricing, and estimated lead time.'
        ]
      }
    ],
    faqs: [
      {
        q: 'Can multiple items be placed inside one box?',
        a: 'Yes; internal dividers can be designed to fit the dimensions and weight of each item.'
      },
      {
        q: 'Does making a box mockup cost extra?',
        a: 'A mockup is a handmade pre-production sample and may differ slightly from the final printed run. For orders that proceed to print, one or two mockups per order are provided at no charge after initial review and coordination.'
      },
      {
        q: 'Do I need a finished design file to start?',
        a: 'No; product specifications or a sample box are enough to begin the review.'
      },
      {
        q: 'What is the minimum order quantity?',
        a: 'There is no strict minimum quantity, though unit cost per box is higher in small runs.'
      }
    ],
    ctaLabel: 'Send Specifications & Request Quote'
  },
  AR: {
    eyebrow: 'تغليف المقاهي والقهوة',
    h1: 'طباعة علب القهوة وتغليف المقاهي',
    introParagraphs: [
      'يُعد التغليف جزءاً أساسياً من الهوية البصرية للمقهى وعلامة القهوة. فالعلبة المتناسقة مع المنتج تبرز شعارك وتحافظ على ترتيب العبوات أثناء العرض والنقل.',
      'في مطبعة نجم، نصمم وننتج علباً كرتونية خارجية مخصصة لعبوات القهوة المغلفة ومجموعات الهدايا ومنتجات المقاهي المغلفة. توضع المواد الغذائية أولاً داخل أكياس أو عبوات مخصصة للأغذية ثم داخل العلبة الكرتونية دون تلامس مباشر مع الكرتون، ويتولى العميل توفير التغليف الداخلي.'
    ],
    sections: [
      {
        title: 'ما نوع العلبة المناسب للمقاهي والقهوة؟',
        icon: 'mdi:package-variant',
        paragraphs: [
          'تُعد العلب القابلة للطي مناسبة لأكياس وعبوات القهوة المغلقة، بينما تناسب العلب المزودة بفواصل داخلية مجموعات الهدايا.',
          'يتم اختيار نوع الكرتون وهيكل العلبة بناءً على الوزن والأبعاد وطريقة العرض.',
          'عند الاستعلام عن منتج غذائي، يرجى توضيح نوع الكيس أو العبوة الداخلية لتصميم العلبة الخارجية بدقة.'
        ]
      },
      {
        title: 'الطباعة ومظهر العلبة',
        icon: 'mdi:palette-outline',
        paragraphs: [
          'يمكن طباعة ألوان العلامة التجارية والشعار واسم المنتج والمعلومات المطلوبة على العلبة. ويعتمد اختيار السلوفان المطفي أو اللامع أو البصمة الحرارية على التصميم ونوع الكرتون واحتياج الطلب، كما يمكن دراسة تصاميم خاصة لمجموعات المناسبات.'
        ]
      },
      {
        title: 'كيف تبدأ الطلب؟',
        icon: 'mdi:clipboard-list-outline',
        paragraphs: [
          'أرسل أبعاد عبوة القهوة أو المنتج والوزن والكمية التقريبية ونوع العلبة المطلوب، مع أي تصميم أو عينة متوفرة. بعد المراجعة نبلغك بالخامة والهيكل والتكلفة ومدة الإنتاج التقريبية.'
        ]
      }
    ],
    faqs: [
      {
        q: 'هل يمكن وضع عدة منتجات داخل علبة واحدة؟',
        a: 'نعم؛ يمكن تصميم فواصل داخلية متناسبة مع أبعاد وأوزان المنتجات.'
      },
      {
        q: 'هل تجهيز الماكيت له تكلفة؟',
        a: 'الماكيت عينة يدوية قبل الإنتاج وقد يختلف قليلاً عن المنتج النهائي. للطلبات التي تصل إلى مرحلة الطباعة، يكون تجهيز ماكيت واحد أو اثنين لكل طلب مجاناً بعد المراجعة والتنسيق المبدئي.'
      },
      {
        q: 'هل يلزم وجود ملف تصميم للبدء؟',
        a: 'لا؛ تكفي مواصفات المنتج أو عينة من العلبة لبدء المراجعة.'
      },
      {
        q: 'ما هو الحد الأدنى للكمية؟',
        a: 'لا يوجد حد أدنى مقيد، لكن تكلفة العلبة الواحدة تكون أعلى في الكميات القليلة.'
      }
    ],
    ctaLabel: 'إرسال المواصفات وطلب التسعير'
  }
}

const activeContent = computed(() => CONTENT[language.value] || CONTENT.FA)

const galleryItems = computed(() => [
  {
    src: '/images/portfolio-2026/cafe-coffee/bonmano-coffee-capsules.avif',
    alt: language.value === 'EN' ? 'Bonmano coffee capsule paperboard outer box on wooden background' : language.value === 'AR' ? 'علبة كرتون خارجية لكبسولات قهوة بونمانو على خلفية خشبية' : 'جعبه مقوایی کپسول قهوه بن‌مانو روی زمینه چوبی',
    caption: language.value === 'EN' ? 'Outer Paperboard Box for Sealed Coffee Capsules (Bonmano Vanilla+)' : language.value === 'AR' ? 'علبة كرتون خارجية لكبسولات القهوة المغلفة' : 'جعبه مقوایی بیرونی کپسول قهوه (Bonmano Vanilla+)'
  }
])

useAppSeo({
  title: {
    fa: 'چاپ جعبه قهوه و بسته‌بندی کافه | چاپ نجم',
    en: 'Custom Coffee Box & Cafe Packaging Printing | Najm Printing',
    ar: 'طباعة علب القهوة وتغليف المقاهي | مطبعة نجم'
  },
  description: {
    fa: 'جعبه مقوایی اختصاصی برای بسته‌های قهوه، محصولات بسته‌بندی‌شده کافه و مجموعه‌های هدیه؛ انتخاب ساختار و چاپ بر اساس مشخصات سفارش.',
    en: 'Custom outer paperboard boxes for sealed coffee packs, cafe gift sets, and pre-packaged items with tailored structure and offset printing.',
    ar: 'علب كرتونية مخصصة لعبوات القهوة المغلفة ومنتجات المقاهي ومجموعات الهدايا؛ اختيار الهيكل والطباعة حسب مواصفات الطلب.'
  },
  slug: '/services/cafe-coffee-packaging',
  breadcrumbs: [
    { name: 'خانه', url: 'https://chapenajm.com' },
    { name: 'خدمات', url: 'https://chapenajm.com/services' },
    { name: 'چاپ جعبه قهوه و بسته‌بندی کافه', url: 'https://chapenajm.com/services/cafe-coffee-packaging' }
  ]
})
</script>
