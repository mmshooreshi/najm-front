export interface ApplicationItem {
  name: string
  desc: string
  feature: string
}

export interface ApplicationCopy {
  badge: string
  title: string
  description: string
  itemsTitle: string
  items: ApplicationItem[]
  cta: { title: string; description: string; button: string }
}

type Lang = 'fa' | 'en' | 'ar'

const COMMON_CTA: Record<Lang, { title: string; description: string; button: string }> = {
  fa: {
    title: 'نیاز به سفارشی‌سازی این بسته‌بندی دارید؟',
    description: 'ابعاد، نوع مقوا، پوشش‌های تکمیلی و تیراژ متناسب با مشخصات محصول شما بررسی و هماهنگ می‌شود.',
    button: 'درخواست مشاوره و استعلام'
  },
  en: {
    title: 'Need Custom Dimensions or Paperboard Specs?',
    description: 'Our packaging team reviews your product dimensions, paperboard stock, finishing options, and target run volume before production.',
    button: 'Request Consultation'
  },
  ar: {
    title: 'هل تحتاجون إلى تخصيص الأبعاد أو الخامات؟',
    description: 'يراجع فريقنا أبعاد المنتج ونوع الكرتون وخيارات التشطيب والكمية المطلوبة بما يناسب مشروعكم.',
    button: 'طلب استشارة وتسعير'
  }
}

export const APPLICATION_CATALOG: Record<string, Record<Lang, ApplicationCopy>> = {
  'luxury-packaging': {
    fa: {
      badge: 'بسته‌بندی لوکس و هدیه',
      title: 'بسته‌بندی لوکس و هاردباکس اختصاصی',
      description: 'طراحی و تولید جعبه‌های سخت (هاردباکس)، جعبه‌های مگنتی و پکیج‌های هدیه با پوشش‌های تکمیلی دقیق برای برندهای عطر، پوشاک، شکلات و هدایای سازمانی.',
      itemsTitle: 'اقلام پیشنهادی برای بسته‌بندی لوکس',
      items: [
        { name: 'هاردباکس مگنتی و دو‌تکه', desc: 'ساخته‌شده با مقوای سخت و روکش گلاسه یا کاغذهای بافت‌دار همراه با قالب داخلی متناسب با محصول.', feature: 'سلفون مخملی، طلاکوب و یووی موضعی' },
        { name: 'جعبه مقوایی لوکس با پنجره یا برجسته‌سازی', desc: 'چاپ افست ورقی با دقت بالا روی مقوای ایندربرد و گلاسه برای نمایش متمایز در قفسه فروشگاه.', feature: 'امباس، دایکات دقیق و پوشش مات یا براق' },
        { name: 'ساک دستی اختصاصی برند', desc: 'ساک دستی مقوایی هماهنگ با طراحی جعبه برای تکمیل تجربه تحویل محصول به مشتری.', feature: 'کفی تقویت‌شده و بند روبانی یا کتان' }
      ],
      cta: COMMON_CTA.fa
    },
    en: {
      badge: 'Luxury & Presentation Packaging',
      title: 'Luxury Rigid & Presentation Packaging',
      description: 'Custom rigid boxes (hardboxes), magnetic closure gift boxes, and premium folding cartons engineered for cosmetics, perfumes, confectionery, and corporate gifts.',
      itemsTitle: 'Recommended Luxury Packaging Formats',
      items: [
        { name: 'Magnetic & Two-Piece Rigid Boxes', desc: 'Rigid greyboard construction wrapped in coated or textured papers with custom inner trays tailored to your product.', feature: 'Soft-touch lamination, hot foil & spot UV' },
        { name: 'Premium Offset Folding Cartons', desc: 'Sheetfed offset printed cartons on virgin FBB paperboard with crisp embossing and structural precision.', feature: 'Embossing, precision die-cut & matte/gloss finish' },
        { name: 'Matching Branded Shopping Bags', desc: 'Reinforced paperboard carrier bags coordinated with your primary box design for retail presentation.', feature: 'Reinforced base with ribbon or cotton handles' }
      ],
      cta: COMMON_CTA.en
    },
    ar: {
      badge: 'التغليف الفاخر والهدايا',
      title: 'التغليف الفاخر والعلب الصلبة',
      description: 'تصميم وإنتاج العلب الصلبة (الهاردبوكس) والعلب المغناطيسية وعلب الهدايا بلمسات تشطيب دقيقة للعطور ومستحضرات التجميل والشوكولاتة وهدايا الشركات.',
      itemsTitle: 'منتجات التغليف الفاخر المقترحة',
      items: [
        { name: 'علب هاردبوكس مغناطيسية وعلب بغطاء منفصل', desc: 'هيكل كرتون صلب مغلّف بورق مصقول أو محبّب مع فواصل داخلية مصممة على مقاس المنتج.', feature: 'سلوفان مخملي، بصمة حرارية ويوفي موضعي' },
        { name: 'علب كرتونية فاخرة بالطباعة الأوفست', desc: 'طباعة أوفست عالية الدقة على كرتون الإندربورد مع بروز وتكسير دقيق للعرض التجاري.', feature: 'بروز (إمبوس)، تكسير دقيق وتشطيب مطفي أو لامع' },
        { name: 'أكياس تسوق ورقية متناسقة مع العلامة', desc: 'أكياس مقواة متناسقة بصرياً مع تصميم العلبة لتجربة تقديم متكاملة للعميل.', feature: 'قاعدة مقوّاة مع مقابض شريطية أو قطنية' }
      ],
      cta: COMMON_CTA.ar
    }
  },
  'shipping-cartons': {
    fa: {
      badge: 'کارتن ارسال و حمل ایمن',
      title: 'کارتن‌های پستی، حمل و ارسال ایمن',
      description: 'تولید جعبه‌های لمینتی و کارتن‌های ارسال مقاوم برای فروشگاه‌های اینترنتی، پخش عمده و جابه‌جایی ایمن کالا بدون آسیب در مسیر حمل.',
      itemsTitle: 'اقلام پیشنهادی برای ارسال و حمل‌ونقل',
      items: [
        { name: 'جعبه کیبوردی و پستی لمینتی', desc: 'ساختار مقاوم با قفل مطمئن و چاپ اختصاصی روی رویه گلاسه یا کرافت لمینت‌شده روی ورق فلوت.', feature: 'مناسب ارسال پستی و فروشگاه اینترنتی' },
        { name: 'کارتن مادر و بسته‌بندی چیدمان پالت', desc: 'ابعاد مهندسی‌شده متناسب با تعداد جعبه‌های داخلی جهت محافظت در انبارداری و حمل بین‌شهری.', feature: 'مقاومت بالا در برابر فشار و چیدمان' },
        { name: 'منقسم و جداکننده داخلی کارتن', desc: 'فواصل مقوایی و کارتنی برای جلوگیری از برخورد شیشه‌ها، بطری‌ها و قطعات حساس هنگام جابه‌جایی.', feature: 'طراحی قالب اختصاصی بر اساس ابعاد کالا' }
      ],
      cta: COMMON_CTA.fa
    },
    en: {
      badge: 'Shipping & Protective Cartons',
      title: 'Shipping & E-Commerce Cartons',
      description: 'Durable laminated mailer boxes and protective transit cartons engineered for e-commerce fulfillment, wholesale distribution, and safe product transport.',
      itemsTitle: 'Recommended Shipping & Transit Formats',
      items: [
        { name: 'Laminated Mailer & Roll-End Boxes', desc: 'Sturdy locking structures combining offset-printed top sheets laminated onto fluted corrugated board.', feature: 'Built for parcel shipping & e-commerce' },
        { name: 'Master Cartons for Palletizing', desc: 'Sized to fit your inner retail cartons cleanly, reducing movement and compression damage during transit.', feature: 'High stacking & transit protection' },
        { name: 'Custom Corrugated & Board Dividers', desc: 'Internal inserts and partitions that separate jars, bottles, and fragile units inside shipping cartons.', feature: 'Custom die-cut fit for product safety' }
      ],
      cta: COMMON_CTA.en
    },
    ar: {
      badge: 'كراتين الشحن والنقل الآمن',
      title: 'كراتين الشحن والتغليف البريدي',
      description: 'إنتاج علب الشحن المبطنة وكراتين النقل المتينة للمتاجر الإلكترونية والتوزيع بالجملة لحماية المنتجات أثناء النقل والتخزين.',
      itemsTitle: 'حلول الشحن والنقل المقترحة',
      items: [
        { name: 'علب بريدية وكيبوردية مبطنة (لامينيت)', desc: 'هياكل متينة بقفل محكم تجمع بين طباعة الأوفست والتبطين على ورق الكرتون المضلع.', feature: 'مناسبة للشحن البريدي والمتاجر الإلكترونية' },
        { name: 'كراتين تجميع خارجية للشحن والتخزين', desc: 'مقاسات مدروسة تتوافق مع العلب الداخلية لتقليل الحركة وحماية البضائع أثناء التكديس والنقل.', feature: 'تحمل عالٍ للضغط أثناء النقل' },
        { name: 'فواصل وحواجز داخلية مخصصة', desc: 'قواطع كرتونية داخلية لحماية العبوات الزجاجية والمنتجات الحساسة من الصدمات.', feature: 'تكسير مخصص حسب أبعاد المنتج' }
      ],
      cta: COMMON_CTA.ar
    }
  },
  'office-packaging': {
    fa: {
      badge: 'اوراق و پکیج اداری',
      title: 'پکیج سازمانی و ست اداری یکپارچه',
      description: 'تولید یکپارچه سربرگ، پاکت، فولدر و کاتالوگ سازمانی با چاپ افست دقیق برای حفظ یکدستی هویت بصری شرکت‌ها.',
      itemsTitle: 'اقلام موجود در پکیج سازمانی',
      items: [
        { name: 'ست اداری (سربرگ، پاکت، کارت ویزیت)', desc: 'چاپ افست دقیق روی کاغذ تحریر، کتان یا گلاسه متناسب با هویت بصری سازمان.', feature: 'یکدستی رنگ و برش دقیق در کل مجموعه' },
        { name: 'فولدر شرکتی و پوشه اسناد', desc: 'فولدرهای مقوایی با جیب داخلی و جای کارت ویزیت برای جلسات و ارائه پیشنهادها.', feature: 'سلفون مات یا براق و طلاکوب لوگو' },
        { name: 'دفتر یادداشت و بروشور معرفی', desc: 'چاپ و صحافی حرفه‌ای برای هدایای سازمانی و معرفی خدمات شرکت.', feature: 'صحافی تمیز و کاغذ استاندارد' }
      ],
      cta: COMMON_CTA.fa
    },
    en: {
      badge: 'Corporate Identity & Print',
      title: 'Corporate Identity & Office Suite',
      description: 'Coordinated letterheads, envelopes, presentation folders, and corporate print collateral produced on sheetfed offset presses for consistent brand presentation.',
      itemsTitle: 'Included Corporate Print Items',
      items: [
        { name: 'Office Stationery (Letterheads, Envelopes, Cards)', desc: 'Crisp offset printing on uncoated, textured, or coated paper stocks matched to your brand palette.', feature: 'Consistent color & clean guillotine trim' },
        { name: 'Corporate Presentation Folders', desc: 'Heavy paperboard folders with die-cut pockets and business card slits for proposals and meetings.', feature: 'Matte/gloss lamination & foil stamping' },
        { name: 'Branded Notebooks & Company Brochures', desc: 'Professionally printed and bound notebooks and brochures for corporate communications.', feature: 'Precision binding & durable paper stocks' }
      ],
      cta: COMMON_CTA.en
    },
    ar: {
      badge: 'المطبوعات والهوية المكتبية',
      title: 'باقة الهوية المؤسسية والمكتبية',
      description: 'طباعة متكاملة للورق الرسمي والأظرف والملفات والكتيبات التعريفية بدقة الأوفست للحفاظ على تناسق الهوية البصرية للشركات.',
      itemsTitle: 'مكونات الباقة المؤسسية',
      items: [
        { name: 'المطبوعات المكتبية (ورق رسمي، أظرف، بطاقات)', desc: 'طباعة أوفست دقيقة على ورق تحرير أو كتان أو مصقول متناسق مع ألوان العلامة التجارية.', feature: 'ثبات لوني وقص دقيق لكامل المجموعة' },
        { name: 'ملفات وفولدرات الشركات', desc: 'ملفات مقواة بجيب داخلي ومكان لبطاقة العمل للاجتماعات وتقديم العروض.', feature: 'سلوفان مطفي أو لامع وبصمة للشعار' },
        { name: 'دفاتر ملاحظات وبروشورات تعريفية', desc: 'طباعة وتجليد احترافي لتعريف خدمات الشركة وهدايا العملاء.', feature: 'تجليد متقن وخامات ورقية قياسية' }
      ],
      cta: COMMON_CTA.ar
    }
  }
}
