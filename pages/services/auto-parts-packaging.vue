<!-- pages/services/auto-parts-packaging.vue -->
<template>
  <Wave2ServiceLanding
    :content="activeContent"
    :gallery="galleryItems"
    icon="mdi:car-cog"
    track-prefix="service-auto-parts"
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
    eyebrow: 'خدمات بسته‌بندی صنعتی',
    h1: 'چاپ و تولید جعبه قطعات خودرو',
    introParagraphs: [
      'جعبه قطعات خودرو و لوازم یدکی، علاوه بر معرفی برند، باید با شکل و وزن قطعه و شرایط جابه‌جایی آن تناسب داشته باشد. بسته‌بندی یک فیلتر سبک با جعبه یک قطعه فلزی سنگین یکسان نیست. در چاپ نجم، مشخصات قطعه و نحوه استفاده از جعبه را بررسی می‌کنیم تا جنس مقوا و ساختار مناسب سفارش پیشنهاد شود.'
    ],
    sections: [
      {
        title: 'چه جعبه‌ای برای قطعه شما مناسب است؟',
        icon: 'mdi:package-variant-closed',
        paragraphs: [
          'برای انتخاب جعبه، ابعاد و وزن قطعه، وجود لبه‌های تیز، حساسیت سطح و نحوه چیدمان در انبار یا حمل اهمیت دارند. بسته به این اطلاعات، می‌توان از جعبه تاشوی ساده، جعبه ته‌قفلی با کف محکم‌تر یا جعبه دارای جداکننده داخلی استفاده کرد.',
          'انتخاب نهایی جنس، گرماژ و ساختار پس از بررسی نمونه یا مشخصات محصول انجام می‌شود.'
        ]
      },
      {
        title: 'چاپ اختصاصی بسته‌بندی قطعات',
        icon: 'mdi:printer-check',
        paragraphs: [
          'نام و نشان برند، کد قطعه، مشخصات فنی، بارکد و راهنمای استفاده را می‌توان متناسب با طرح روی جعبه چاپ کرد.',
          'در صورت نیاز، خدمات تکمیلی مانند سلفون یا طلاکوب نیز قابل سفارش است.'
        ]
      },
      {
        title: 'برای شروع سفارش چه اطلاعاتی لازم است؟',
        icon: 'mdi:clipboard-list-outline',
        paragraphs: [
          'نوع قطعه، ابعاد، وزن و تعداد تقریبی جعبه را بفرستید. اگر نمونه جعبه یا فایل طراحی دارید، آن را هم ارسال کنید. پس از بررسی مشخصات، جنس، ساختار، هزینه و زمان تقریبی تولید اعلام می‌شود.'
        ]
      }
    ],
    faqs: [
      {
        q: 'اگر ابعاد جعبه را ندانم چه کنم؟',
        a: 'نمونه خود محصول، ابعاد آن یا یک جعبه مشابه را برای ما ارسال کنید تا ابعاد مناسب جعبه مشخص شود.'
      },
      {
        q: 'آیا ساخت ماکت هزینه دارد؟',
        a: 'ماکت، نمونه دست‌ساز جعبه پیش از تولید است و ممکن است با محصول نهایی تفاوت‌هایی داشته باشد. برای سفارش‌هایی که به چاپ برسند، ساخت ماکت برای هر سفارش یک یا دو بار بدون هزینه است. درخواست شما ابتدا بررسی و با شما هماهنگ می‌شود.'
      },
      {
        q: 'برای قطعات سنگین چه مقوایی مناسب است؟',
        a: 'جنس و ساختار جعبه متناسب با وزن محصول و شرایط حمل انتخاب می‌شوند؛ تنها افزایش گرماژ معیار کافی نیست. برای بعضی قطعات، جعبه لمینتی هم قابل بررسی است؛ یعنی برگه چاپ‌شده روی ورق موج‌دار نازکی به نام ای‌فلوت چسبانده می‌شود.'
      },
      {
        q: 'حداقل تیراژ چقدر است؟',
        a: 'محدودیتی نداریم؛ اما در تعداد کم، هزینه هر جعبه بیشتر می‌شود.'
      }
    ],
    ctaLabel: 'ارسال مشخصات و استعلام قیمت'
  },
  EN: {
    eyebrow: 'Industrial Packaging Services',
    h1: 'Custom Automotive Parts Box Printing & Manufacturing',
    introParagraphs: [
      'Packaging for automotive and spare parts must present your brand clearly while matching the shape, weight, and handling requirements of each part. A lightweight filter box requires a different structure from a heavy metal component. At Najm Printing, we review your part specifications and usage conditions to recommend the right paperboard and box structure.'
    ],
    sections: [
      {
        title: 'Which Box Fits Your Part?',
        icon: 'mdi:package-variant-closed',
        paragraphs: [
          'Dimensions, weight, sharp edges, surface sensitivity, and warehousing or transport stacking all guide box selection. Depending on these factors, options include standard tuck-end cartons, crash-lock bottom boxes for stronger support, or boxes with internal dividers.',
          'Final board grade, grammage, and structure are confirmed after reviewing your product sample or specifications.'
        ]
      },
      {
        title: 'Custom Brand & Technical Printing',
        icon: 'mdi:printer-check',
        paragraphs: [
          'Your brand logo, part number, technical specifications, barcode, and usage instructions can be printed accurately according to your artwork.',
          'Optional finishing services such as lamination or hot foil stamping are also available upon request.'
        ]
      },
      {
        title: 'What Information Do We Need to Start?',
        icon: 'mdi:clipboard-list-outline',
        paragraphs: [
          'Share the part type, dimensions, weight, and approximate quantity—along with any existing sample or artwork file. After technical review, we provide board recommendations, structure, pricing, and estimated production lead time.'
        ]
      }
    ],
    faqs: [
      {
        q: 'What if I do not know the exact box dimensions?',
        a: 'Send us the product sample, its dimensions, or a similar box so we can determine the proper box sizing.'
      },
      {
        q: 'Does making a box mockup cost extra?',
        a: 'A mockup is a handmade pre-production sample and may differ slightly from the final printed run. For orders that proceed to print, one or two mockups per order are provided at no charge after initial review and coordination.'
      },
      {
        q: 'What board is suitable for heavy parts?',
        a: 'Board material and structure are chosen together based on weight and handling—increasing grammage alone is not enough. For certain parts, laminated E-flute cartons (a printed sheet mounted onto thin corrugated board) can also be evaluated.'
      },
      {
        q: 'What is the minimum order quantity?',
        a: 'There is no strict minimum quantity, though unit cost per box is higher in small runs.'
      }
    ],
    ctaLabel: 'Send Specifications & Request Quote'
  },
  AR: {
    eyebrow: 'خدمات التغليف الصناعي',
    h1: 'طباعة وتصنيع علب قطع غيار السيارات',
    introParagraphs: [
      'يجب أن تتناسب علب قطع غيار السيارات، بالإضافة إلى إبراز العلامة التجارية، مع شكل القطعة ووزنها وظروف نقلها وتخزينها. تغليف فلتر خفيف يختلف عن علبة قطعة معدنية ثقيلة. في مطبعة نجم، نراجع مواصفات القطعة وطريقة استخدام العلبة لاقتراح نوع الكرتون والهيكل الأنسب لطلبك.'
    ],
    sections: [
      {
        title: 'ما العلبة المناسبة لقطعتك؟',
        icon: 'mdi:package-variant-closed',
        paragraphs: [
          'تؤثر أبعاد القطعة ووزنها ووجود حواف حادة وحساسية السطح وطريقة الرص في المستودع أو النقل في اختيار العلبة. وبناءً على ذلك يمكن استخدام علبة قابلة للطي، أو علبة بقاع مقفل أكثر متانة، أو علبة بفواصل داخلية.',
          'يتم تحديد نوع الكرتون والوزن والهيكل النهائي بعد فحص العينة أو مواصفات المنتج.'
        ]
      },
      {
        title: 'طباعة مخصصة لتغليف قطع الغيار',
        icon: 'mdi:printer-check',
        paragraphs: [
          'يمكن طباعة اسم وشعار العلامة التجارية، ورقم القطعة، والمواصفات الفنية، والباركود، وإرشادات الاستخدام وفقاً للتصميم.',
          'وعند الحاجة، يمكن طلب خدمات تكميلية مثل السلوفان أو البصمة الحرارية.'
        ]
      },
      {
        title: 'ما المعلومات المطلوبة لبدء الطلب؟',
        icon: 'mdi:clipboard-list-outline',
        paragraphs: [
          'أرسل نوع القطعة والأبعاد والوزن والكمية التقريبية، مع أي عينة أو ملف تصميم متوفر. بعد المراجعة نبلغك بنوع الكرتون والهيكل والتكلفة ومدة الإنتاج التقريبية.'
        ]
      }
    ],
    faqs: [
      {
        q: 'ماذا أفعل إذا لم أكن أعرف أبعاد العلبة؟',
        a: 'أرسل لنا عينة المنتج نفسه أو أبعاده أو علبة مشابهة لتحديد الأبعاد المناسبة.'
      },
      {
        q: 'هل تجهيز الماكيت له تكلفة؟',
        a: 'الماكيت عينة يدوية قبل الإنتاج وقد يختلف قليلاً عن المنتج النهائي. للطلبات التي تصل إلى مرحلة الطباعة، يكون تجهيز ماكيت واحد أو اثنين لكل طلب مجاناً بعد المراجعة والتنسيق المبدئي.'
      },
      {
        q: 'ما الكرتون المناسب للقطع الثقيلة؟',
        a: 'يتم اختيار الخامة والهيكل معاً حسب الوزن وظروف النقل؛ فزيادة الوزن الغرامي وحدها لا تكفي. ولبعض القطع يمكن دراسة العلب المبطنة على ورق E-Flute المموج الرقيق.'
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
    src: '/images/portfolio-2026/auto-parts/wiper-arm-white.avif',
    alt: language.value === 'EN' ? 'Elongated paperboard box for automotive wiper arm' : language.value === 'AR' ? 'علبة كرتون مستطيلة لذراع مساحة السيارة' : 'نمونه تصویری جعبه مقوایی کشیده بازوی برف‌پاک‌کن خودرو',
    caption: language.value === 'EN' ? 'Elongated Wiper Arm Box (Illustrative Sample)' : language.value === 'AR' ? 'علبة ذراع المساحة (نموذج عرض)' : 'جعبه مقوایی کشیده بازوی برف‌پاک‌کن (نمای سفید)'
  },
  {
    src: '/images/portfolio-2026/auto-parts/iremco-spark-plug-closed.avif',
    alt: language.value === 'EN' ? 'IREMCO 10-pack automotive spark plug carton box' : language.value === 'AR' ? 'علبة شمعات إشعال IREMCO عبوة ١٠ قطع' : 'جعبه مقوایی شمع خودرو IREMCO بسته ۱۰ عددی',
    caption: language.value === 'EN' ? 'Spark Plug Carton (10-Pack, Closed)' : language.value === 'AR' ? 'علبة شمعات إشعال (مغلقة)' : 'جعبه شمع خودرو IREMCO (نمای بسته)'
  },
  {
    src: '/images/portfolio-2026/auto-parts/iremco-spark-plug-open.avif',
    alt: language.value === 'EN' ? 'Half-open structure of automotive spark plug paperboard box' : language.value === 'AR' ? 'هيكل علبة شمعات الإشعال نصف المفتوحة' : 'نمای نیمه‌باز ساختار جعبه شمع خودرو IREMCO',
    caption: language.value === 'EN' ? 'Spark Plug Carton (Structure View)' : language.value === 'AR' ? 'علبة شمعات إشعال (عرض الهيكل)' : 'جعبه شمع خودرو (نمای ساختار نیمه‌باز)'
  },
  {
    src: '/images/portfolio-2026/auto-parts/masiha-alpha-part.avif',
    alt: language.value === 'EN' ? 'Masiha ALPHA automotive spare part folding carton' : language.value === 'AR' ? 'علبة قطع غيار سيارات مسيحا ALPHA' : 'جعبه مقوایی قطعات خودرو مسیحا ALPHA',
    caption: language.value === 'EN' ? 'Automotive Spare Part Carton (Masiha ALPHA)' : language.value === 'AR' ? 'علبة قطع غيار مسيحا ALPHA' : 'جعبه قطعات خودرو مسیحا (ALPHA)'
  },
  {
    src: '/images/portfolio-2026/auto-parts/iremco-spark-plug-industrial.avif',
    alt: language.value === 'EN' ? 'Industrial presentation of automotive spark plug packaging' : language.value === 'AR' ? 'عرض صناعي لتغليف شمعات إشعال السيارات' : 'نمای صنعتی جعبه شمع خودرو IREMCO',
    caption: language.value === 'EN' ? 'Industrial Packaging Showcase' : language.value === 'AR' ? 'عرض صناعي للتغليف' : 'نمای تکمیلی صنعتی بسته‌بندی شمع خودرو'
  },
  {
    src: '/images/portfolio-2026/auto-parts/wiper-arm-wood.avif',
    alt: language.value === 'EN' ? 'Automotive wiper arm box on wooden surface' : language.value === 'AR' ? 'علبة ذراع مساحة السيارة على خلفية خشبية' : 'نمای تکمیلی جعبه بازوی برف‌پاک‌کن روی سطح چوبی',
    caption: language.value === 'EN' ? 'Wiper Arm Box (Wood Surface View)' : language.value === 'AR' ? 'علبة ذراع المساحة (عرض تكميلي)' : 'جعبه بازوی برف‌پاک‌کن (نمای تکمیلی روی چوب)'
  }
])

useAppSeo({
  title: {
    fa: 'چاپ جعبه مقوایی قطعات خودرو | چاپ نجم',
    en: 'Custom Automotive Parts Box Printing | Najm Printing',
    ar: 'طباعة علب قطع غيار السيارات | مطبعة نجم'
  },
  description: {
    fa: 'طراحی، چاپ و تولید جعبه اختصاصی قطعات خودرو در چاپ نجم؛ انتخاب جنس مقوا، ساختار و چاپ متناسب با ابعاد، وزن و نوع قطعه.',
    en: 'Custom design, printing, and manufacturing of automotive & spare parts boxes at Najm Printing tailored to part dimensions, weight, and handling.',
    ar: 'تصميم وطباعة وتصنيع علب قطع غيار السيارات في مطبعة نجم باختيار الكرتون والهيكل المناسب لأبعاد ووزن كل قطعة.'
  },
  slug: '/services/auto-parts-packaging',
  breadcrumbs: [
    { name: 'خانه', url: 'https://chapenajm.com' },
    { name: 'خدمات', url: 'https://chapenajm.com/services' },
    { name: 'چاپ جعبه قطعات خودرو', url: 'https://chapenajm.com/services/auto-parts-packaging' }
  ]
})
</script>
