export interface LocalizedProductPatch {
  categoryLabel: string
  title: string
  description: string
  material: string
  minQty: string
  leadTime: string
  badge?: string
}

const LEAD_EN = 'Lead time varies by quantity and box style, and your order is delivered as soon as possible.'
const LEAD_AR = 'تختلف مدة التسليم حسب الكمية ونوع العلبة، ويتم تسليم طلبكم في أسرع وقت ممكن.'

export const PRODUCTS_EN_AR: Record<number, { en: LocalizedProductPatch; ar: LocalizedProductPatch }> = {
  1: {
    en: { categoryLabel: 'Folding Cartons', title: 'Pharmaceutical & Cosmetic Folding Cartons', description: 'Offset-printed folding cartons for medicines, cosmetics, and health products with auto-lock bottoms and precision die-cutting.', material: '300–400 gsm FBB (Inderboard)', minQty: 'No minimum run', leadTime: LEAD_EN, badge: 'Popular' },
    ar: { categoryLabel: 'علب كرتونية', title: 'علب كرتونية دوائية وتجميلية', description: 'إنتاج علب الأدوية ومستحضرات التجميل بقفل سفلي آلي وتكسير دايكات دقيق.', material: 'إندربورد ٣٠٠ إلى ٤٠٠ جم', minQty: 'بدون حد أدنى', leadTime: LEAD_AR, badge: 'الأكثر طلباً' }
  },
  2: {
    en: { categoryLabel: 'Luxury Rigid Box', title: 'Magnetic & Two-Piece Export Rigid Boxes', description: 'Heavy rigid board boxes wrapped in coated, velvet, or textured paper with custom hot foil stamping.', material: '2 mm Rigid Greyboard', minQty: 'No minimum run', leadTime: LEAD_EN, badge: 'Export Grade' },
    ar: { categoryLabel: 'هاردبوكس فاخر', title: 'علب هاردبوكس مغناطيسية وبغطاء منفصل للتصدير', description: 'علب صلبة مغلفة بورق مصقول أو مخملي مع بصمة حرارية وتشطيب فاخر.', material: 'كرتون صلب ٢ مم', minQty: 'بدون حد أدنى', leadTime: LEAD_AR, badge: 'جودة تصدير' }
  },
  3: {
    en: { categoryLabel: 'Shopping Bags', title: 'Coated & Kraft Paper Shopping Bags', description: 'Reinforced boutique carrier bags with cardboard base and ribbon, cotton, or twisted paper handles.', material: '200 gsm Coated / Kraft', minQty: 'No minimum run', leadTime: LEAD_EN },
    ar: { categoryLabel: 'أكياس تسوق', title: 'أكياس تسوق ورقية مصقولة وكرافت', description: 'أكياس تسوق مقوّاة القاعدة والحواف مع مقابض شريطية أو قطنية متينة.', material: 'ورق مصقول ٢٠٠ جم / كرافت', minQty: 'بدون حد أدنى', leadTime: LEAD_AR }
  },
  4: {
    en: { categoryLabel: 'Food Packaging', title: 'Bakery, Pastry & Confectionery Cartons', description: 'Hygienic virgin paperboard cartons with grease-resistant coating for food, tea, and sweets.', material: 'Hygienic FBB Paperboard', minQty: 'No minimum run', leadTime: LEAD_EN },
    ar: { categoryLabel: 'تغليف الأغذية', title: 'علب الحلويات والشاي والمنتجات الغذائية', description: 'علب من كرتون الإندربورد الصحي بطبقة حماية مناسبة للأغذية والحلويات.', material: 'كرتون إندربورد صحي', minQty: 'بدون حد أدنى', leadTime: LEAD_AR }
  },
  5: {
    en: { categoryLabel: 'Shipping Cartons', title: 'E-Commerce & Laminated Mailer Cartons', description: 'Sturdy laminated corrugated mailer boxes engineered for parcel delivery and safe transit.', material: 'Laminated Corrugated Board', minQty: 'No minimum run', leadTime: LEAD_EN },
    ar: { categoryLabel: 'كراتين الشحن', title: 'علب الشحن البريدي والتجارة الإلكترونية', description: 'كراتين مبطنة متينة مناسبة للشحن البريدي وحماية الطلبات الإلكترونية.', material: 'كرتون مضلع مبطن', minQty: 'بدون حد أدنى', leadTime: LEAD_AR }
  },
  6: {
    en: { categoryLabel: 'Catalogs & Books', title: 'Hardcover & PUR-Bound Industrial Catalogs', description: '5-color sheetfed offset catalogs with PUR binding, soft-touch lamination, and spot UV.', material: '200 gsm Art Paper + Hardcover', minQty: 'No minimum run', leadTime: LEAD_EN, badge: 'PUR Binding' },
    ar: { categoryLabel: 'كتالوجات وكتيبات', title: 'كتالوجات فاخرة بغلاف صلب وتجليد PUR', description: 'طباعة أوفست ٥ ألوان مع تجليد حراري وسلوفان مخملي ويوفي موضعي.', material: 'ورق كوشيه ٢٠٠ جم + غلاف صلب', minQty: 'بدون حد أدنى', leadTime: LEAD_AR, badge: 'تجليد PUR' }
  },
  7: {
    en: { categoryLabel: 'Stationery', title: 'Letterheads, Envelopes & Corporate Sets', description: 'Coordinated A4/A5 letterheads, peel-and-seal envelopes, and pocket folders for offices.', material: '100 gsm Uncoated / Textured', minQty: 'No minimum run', leadTime: LEAD_EN },
    ar: { categoryLabel: 'مطبوعات مكتبية', title: 'الورق الرسمي والأظرف والمطبوعات التجارية', description: 'طباعة متكاملة للورق الرسمي والأظرف والفولدرات بهوية بصرية موحدة.', material: 'ورق تحرير ١٠٠ جم وكتان', minQty: 'بدون حد أدنى', leadTime: LEAD_AR }
  },
  8: {
    en: { categoryLabel: 'Labels', title: 'Waterproof Roll & Bottle Labels', description: 'Self-adhesive glossy, transparent, and metallized labels die-cut for automated labeling.', material: 'PP Film / Adhesive Gloss', minQty: 'No minimum run', leadTime: LEAD_EN },
    ar: { categoryLabel: 'ملصقات صناعية', title: 'ملصقات مقاومة للماء للعبوات والأدوية', description: 'ملصقات ذاتية اللصق لامعة وشفافة ومعدنية مقصوصة بدقة لخطوط التعبئة.', material: 'فيلم PP / ورق لاصق لامع', minQty: 'بدون حد أدنى', leadTime: LEAD_AR }
  },
  9: {
    en: { categoryLabel: 'Handle Boxes', title: 'Carry-Handle Gift & Retail Boxes', description: 'One-piece handle cartons with fast assembly and clean structural support.', material: '350 gsm FBB Paperboard', minQty: 'No minimum run', leadTime: LEAD_EN },
    ar: { categoryLabel: 'علب بمقبض', title: 'علب هدايا وتجزئة بمقبض مدمج', description: 'علب بمقبض مدمج سهلة التجميع ومناسبة للهدايا والمنتجات الترويجية.', material: 'إندربورد ٣٥٠ جم', minQty: 'بدون حد أدنى', leadTime: LEAD_AR }
  },
  10: {
    en: { categoryLabel: 'Perfume & Gift Box', title: 'Drawer-Style Rigid & Perfume Boxes', description: 'Custom rigid drawer boxes with precision foam inserts for perfume, jewelry, and corporate gifts.', material: '2 mm Rigid Board + Velvet', minQty: 'No minimum run', leadTime: LEAD_EN },
    ar: { categoryLabel: 'علب العطور والهدايا', title: 'علب هاردبوكس سحّابية وعلب عطور مخصصة', description: 'علب صلبة مع حشوة فوم دقيقة للعطور والمجوهرات وهدايا الشركات.', material: 'كرتون صلب ٢ مم + مخمل', minQty: 'بدون حد أدنى', leadTime: LEAD_AR }
  },
  11: {
    en: { categoryLabel: 'Brand Sets', title: 'Event Packaging & Branded Carrier Suite', description: 'Coordinated carrier bags, boxes, catalogs, and envelopes printed with consistent brand colors.', material: 'Kraft & 300 gsm FBB', minQty: 'No minimum run', leadTime: LEAD_EN },
    ar: { categoryLabel: 'باقات العلامة', title: 'مجموعة التغليف وأكياس المعارض للعلامات', description: 'إنتاج متناسق لأكياس التسوق والعلب والكتالوجات والأظرف بألوان موحدة.', material: 'كرافت وإندربورد ٣٠٠ جم', minQty: 'بدون حد أدنى', leadTime: LEAD_AR }
  },
  12: {
    en: { categoryLabel: 'Marketing Print', title: 'Pocket Presentation Folders & Tri-Fold Brochures', description: 'Die-cut document folders with self-locking pockets and business card slots.', material: '300 gsm Art Card + Matte Lamination', minQty: 'No minimum run', leadTime: LEAD_EN },
    ar: { categoryLabel: 'مطبوعات دعائية', title: 'فولدرات بجيب داخلي وبروشورات ثلاثية الطي', description: 'فولدرات وثائق بجيب مدمج ومكان مخصص لبطاقة العمل.', material: 'ورق كوشيه ٣٠٠ جم + سلوفان مطفي', minQty: 'بدون حد أدنى', leadTime: LEAD_AR }
  }
}
