// utils/dashRoles.ts
export type DashRoleId = 'owner' | 'sales' | 'marketing' | 'design' | 'production' | 'finance' | 'warehouse'

export interface DashRoleProfile {
  id: DashRoleId
  label: string
  description: string
  defaultRoute: string
  canVisualEdit: boolean
  allowedRoutes: string[]
}

export interface DashStaffMember {
  id: string
  name: string
  title: string
  role: DashRoleId
  phone: string
}

export const DASH_ROLES: Record<DashRoleId, DashRoleProfile> = {
  owner: {
    id: 'owner',
    label: 'مدیریت کل',
    description: 'دسترسی کامل به تمام بخش‌های پنل، آمار، درخواست‌ها، محتوا و پشتیبان‌گیری',
    defaultRoute: '/dash',
    canVisualEdit: true,
    allowedRoutes: [
      '/dash',
      '/dash/requests',
      '/dash/warehouse',
      '/dash/messaging',
      '/dash/mail',
      '/dash/blog',
      '/dash/products',
      '/dash/content',
      '/dash/media',
      '/dash/resources',
      '/dash/traffic',
      '/dash/backups',
      '/dash/settings',
      '/dash/links',
      '/dash/calendar',
      '/dash/sections',
      '/dash/design'
    ]
  },
  sales: {
    id: 'sales',
    label: 'هماهنگی سفارش و فروش',
    description: 'مدیریت درخواست‌ها، تماس بی‌پاسخ، پیام‌رسان و ارجاع سفارش به واحدها',
    defaultRoute: '/dash/requests',
    canVisualEdit: false,
    allowedRoutes: ['/dash', '/dash/requests', '/dash/messaging', '/dash/mail']
  },
  marketing: {
    id: 'marketing',
    label: 'بازاریابی، سئو و محتوا',
    description: 'آمار بازدید و ترافیک، مقالات وبلاگ، صفحات و لینک‌های سئو',
    defaultRoute: '/dash/traffic',
    canVisualEdit: true,
    allowedRoutes: ['/dash', '/dash/requests', '/dash/mail', '/dash/traffic', '/dash/blog', '/dash/content', '/dash/links']
  },
  design: {
    id: 'design',
    label: 'طراحی و اصلاح فایل',
    description: 'بررسی سفارش‌های نیازمند فایل، قالب‌های تیغ و گالری رسانه',
    defaultRoute: '/dash/requests',
    canVisualEdit: false,
    allowedRoutes: ['/dash', '/dash/requests', '/dash/mail', '/dash/media', '/dash/resources']
  },
  production: {
    id: 'production',
    label: 'تولید، فنی، ماکت و صحافی',
    description: 'نمای ساده و متمرکز برای پیگیری سفارش‌ها و ساخت ماکت',
    defaultRoute: '/dash/requests',
    canVisualEdit: false,
    allowedRoutes: ['/dash', '/dash/requests', '/dash/mail']
  },
  finance: {
    id: 'finance',
    label: 'امور مالی',
    description: 'پیگیری درخواست‌های تاییدشده و صدور پیش‌فاکتور',
    defaultRoute: '/dash/requests',
    canVisualEdit: false,
    allowedRoutes: ['/dash', '/dash/requests', '/dash/mail']
  },
  warehouse: {
    id: 'warehouse',
    label: 'انباردار',
    description: 'مدیریت موجودی کاغذ، مقوا، ملزومات و ثبت ورود و خروج انبار',
    defaultRoute: '/dash/warehouse',
    canVisualEdit: false,
    allowedRoutes: ['/dash', '/dash/warehouse', '/dash/mail']
  }
}

export const NAJM_STAFF_DIRECTORY: DashStaffMember[] = [
  { id: 'masoud', name: 'مسعود درویش‌توانگر', title: 'مدیریت چاپخانه', role: 'owner', phone: '۰۹۱۲۶۱۳۹۳۷۴' },
  { id: 'shooreshi', name: 'محمدمهدی شورشی', title: 'مدیریت کل و توسعه', role: 'owner', phone: 'تلفن ثابت' },
  { id: 'h.safari', name: 'هومن صفری', title: 'مدیریت کل', role: 'owner', phone: 'تلفن ثابت' },
  { id: 'saeed-dt', name: 'سعید درویش‌توانگر', title: 'مدیر مجتمع', role: 'production', phone: '۰۹۱۲۵۹۶۰۰۲۹' },
  { id: 'chahi', name: 'مهندس چاهی', title: 'مدیر فنی', role: 'production', phone: 'تلفن ثابت' },
  { id: 'vojdani', name: 'سعید وجدانی', title: 'مدیر اجرایی', role: 'marketing', phone: '۰۹۱۲۵۳۰۸۷۶۹' },
  { id: 'rahmanpour', name: 'آقای رحمان‌پور', title: 'مدیر سفارشات', role: 'sales', phone: '۰۹۳۳۳۲۰۴۲۰۳' },
  { id: 'piri', name: 'خانم پیری', title: 'هماهنگی سفارش مشتری و تحویل به سالن چاپ', role: 'sales', phone: 'تلفن ثابت' },
  { id: 'keleidary', name: 'خانم کلیدری', title: 'مسئول واحد طراحی و اصلاح فایل‌های مشتری', role: 'design', phone: 'تلفن ثابت' },
  { id: 'rahmani', name: 'آقای رحمانی', title: 'ناظر چاپ و مدیر پساچاپ', role: 'production', phone: 'تلفن ثابت' },
  { id: 'berahmandpour', name: 'آقای برهمندپور', title: 'ساخت ماکت و صحافی', role: 'production', phone: 'تلفن ثابت' },
  { id: 'hasanpour', name: 'خانم حسن‌پور', title: 'مسئول امور مالی', role: 'finance', phone: 'تلفن ثابت' }
]

export function getRoleProfile(role?: string | null): DashRoleProfile {
  if (role && role in DASH_ROLES) {
    return DASH_ROLES[role as DashRoleId]
  }
  return DASH_ROLES.owner
}

export function isRouteAllowedForRole(path: string, role?: string | null): boolean {
  const profile = getRoleProfile(role)
  if (profile.id === 'owner') return true
  return profile.allowedRoutes.some((allowed) => path === allowed || (allowed !== '/dash' && path.startsWith(allowed)))
}
