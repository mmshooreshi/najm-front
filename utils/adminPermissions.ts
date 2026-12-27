// utils/adminPermissions.ts
import { DASH_ROLES, type DashRoleId } from '~/utils/dashRoles'

export type DashActionKey = 'view' | 'create' | 'edit' | 'delete' | 'send' | 'publish' | 'restore' | 'manage'

export interface DashModulePermission {
  view: boolean
  create?: boolean
  edit?: boolean
  delete?: boolean
  send?: boolean
  publish?: boolean
  restore?: boolean
  manage?: boolean
}

export type DashModuleId =
  | 'dashboard'
  | 'requests'
  | 'warehouse'
  | 'messaging'
  | 'mail'
  | 'blog'
  | 'products'
  | 'content'
  | 'media'
  | 'resources'
  | 'traffic'
  | 'backups'
  | 'settings'
  | 'links'
  | 'calendar'
  | 'sections'
  | 'design'

export interface DashPermissionsMap {
  modules: Record<DashModuleId, DashModulePermission>
  visualEdit: boolean
}

export interface DashModuleCatalogItem {
  id: DashModuleId
  label: string
  route: string
  icon: string
  description: string
  actions: Array<{ key: DashActionKey; label: string }>
  sidebar?: boolean
}

export const DASH_MODULES_CATALOG: DashModuleCatalogItem[] = [
  {
    id: 'dashboard',
    label: 'پیشخوان',
    route: '/dash',
    icon: 'dashboard',
    description: 'نمای کلی و خلاصه وضعیت پنل',
    actions: [{ key: 'view', label: 'مشاهده' }],
    sidebar: true
  },
  {
    id: 'requests',
    label: 'درخواست‌ها و استعلام',
    route: '/dash/requests',
    icon: 'mail',
    description: 'مدیریت سرنخ‌ها، تماس بی‌پاسخ و پیگیری مشتریان',
    actions: [
      { key: 'view', label: 'مشاهده' },
      { key: 'edit', label: 'ویرایش وضعیت و یادداشت' },
      { key: 'send', label: 'ارسال پیامک' },
      { key: 'delete', label: 'حذف' }
    ],
    sidebar: true
  },
  {
    id: 'warehouse',
    label: 'انبار و موجودی',
    route: '/dash/warehouse',
    icon: 'layers',
    description: 'کنترل موجودی کاغذ، مقوا، ملزومات و کاردکس ورود و خروج',
    actions: [
      { key: 'view', label: 'مشاهده' },
      { key: 'create', label: 'ثبت کالا' },
      { key: 'edit', label: 'ثبت ورود/خروج و ویرایش' },
      { key: 'delete', label: 'حذف' }
    ],
    sidebar: true
  },
  {
    id: 'messaging',
    label: 'پیام‌رسان و ربات‌ها',
    route: '/dash/messaging',
    icon: 'chat',
    description: 'ارتباط با پیام‌رسان‌ها و مدیریت ربات‌های متصل',
    actions: [
      { key: 'view', label: 'مشاهده' },
      { key: 'send', label: 'ارسال پیام' },
      { key: 'manage', label: 'تنظیمات ربات' }
    ],
    sidebar: true
  },
  {
    id: 'mail',
    label: 'ایمیل سازمانی',
    route: '/dash/mail',
    icon: 'envelope',
    description: 'صندوق‌های پستی دامنه chapenajm.com',
    actions: [
      { key: 'view', label: 'مشاهده' },
      { key: 'send', label: 'ارسال ایمیل' },
      { key: 'manage', label: 'مدیریت تنظیمات ایمیل' }
    ],
    sidebar: true
  },
  {
    id: 'blog',
    label: 'نوشته‌ها و مقالات',
    route: '/dash/blog',
    icon: 'file',
    description: 'انتشار و مدیریت مقالات وبلاگ',
    actions: [
      { key: 'view', label: 'مشاهده' },
      { key: 'create', label: 'ایجاد' },
      { key: 'edit', label: 'ویرایش' },
      { key: 'delete', label: 'حذف' }
    ],
    sidebar: true
  },
  {
    id: 'products',
    label: 'محصولات و نمونه‌کارها',
    route: '/dash/products',
    icon: 'crop',
    description: 'کاتالوگ بسته‌بندی، جعبه و نمونه‌کارها',
    actions: [
      { key: 'view', label: 'مشاهده' },
      { key: 'create', label: 'ایجاد' },
      { key: 'edit', label: 'ویرایش' },
      { key: 'delete', label: 'حذف' }
    ],
    sidebar: true
  },
  {
    id: 'content',
    label: 'متن‌ها، سئو و صفحات',
    route: '/dash/content',
    icon: 'edit',
    description: 'مدیریت محتوای صفحات و تنظیمات سئو',
    actions: [
      { key: 'view', label: 'مشاهده' },
      { key: 'edit', label: 'ویرایش' },
      { key: 'publish', label: 'انتشار' }
    ],
    sidebar: true
  },
  {
    id: 'media',
    label: 'رسانه‌ها و فایل‌ها',
    route: '/dash/media',
    icon: 'photo',
    description: 'استودیو رسانه و مدیریت تصاویر و فایل‌ها',
    actions: [
      { key: 'view', label: 'مشاهده' },
      { key: 'create', label: 'آپلود' },
      { key: 'edit', label: 'ویرایش/جابجایی' },
      { key: 'delete', label: 'حذف' }
    ],
    sidebar: true
  },
  {
    id: 'resources',
    label: 'قالب‌های تیغ و دانلودها',
    route: '/dash/resources',
    icon: 'download',
    description: 'مدیریت فایل‌های راهنما و قالب‌های فنی',
    actions: [
      { key: 'view', label: 'مشاهده' },
      { key: 'create', label: 'ایجاد' },
      { key: 'edit', label: 'ویرایش' },
      { key: 'delete', label: 'حذف' }
    ],
    sidebar: true
  },
  {
    id: 'traffic',
    label: 'آمار بازدید و ترافیک',
    route: '/dash/traffic',
    icon: 'chart-pie',
    description: 'رصد بازدیدکنندگان، منابع ورودی و تحلیل سفر کاربر',
    actions: [
      { key: 'view', label: 'مشاهده' },
      { key: 'manage', label: 'تحلیل پیشرفته' }
    ],
    sidebar: true
  },
  {
    id: 'backups',
    label: 'پشتیبان‌گیری و بازیابی',
    route: '/dash/backups',
    icon: 'history',
    description: 'مدیریت نسخه‌های پشتیبان و بازیابی اطلاعات',
    actions: [
      { key: 'view', label: 'مشاهده' },
      { key: 'create', label: 'ایجاد بکاپ' },
      { key: 'restore', label: 'بازیابی' }
    ],
    sidebar: true
  },
  {
    id: 'settings',
    label: 'تنظیمات سایت',
    route: '/dash/settings',
    icon: 'settings',
    description: 'اطلاعات تماس، تنظیمات عمومی و پیکربندی سایت',
    actions: [
      { key: 'view', label: 'مشاهده' },
      { key: 'edit', label: 'ویرایش' }
    ],
    sidebar: true
  },
  {
    id: 'links',
    label: 'لینک‌های سئو',
    route: '/dash/links',
    icon: 'link',
    description: 'مدیریت لینک‌سازی و مسیرهای سئو',
    actions: [
      { key: 'view', label: 'مشاهده' },
      { key: 'edit', label: 'ویرایش' }
    ]
  },
  {
    id: 'calendar',
    label: 'تقویم',
    route: '/dash/calendar',
    icon: 'calendar',
    description: 'تقویم کاری و زمان‌بندی',
    actions: [{ key: 'view', label: 'مشاهده' }]
  },
  {
    id: 'sections',
    label: 'بخش‌های سایت',
    route: '/dash/sections',
    icon: 'layout',
    description: 'چیدمان و بخش‌های صفحه اصلی',
    actions: [
      { key: 'view', label: 'مشاهده' },
      { key: 'edit', label: 'ویرایش' }
    ]
  },
  {
    id: 'design',
    label: 'طراحی و ظاهر',
    route: '/dash/design',
    icon: 'wand',
    description: 'تنظیمات ظاهری و هویت بصری',
    actions: [
      { key: 'view', label: 'مشاهده' },
      { key: 'edit', label: 'ویرایش' }
    ]
  }
]

export const WEEKDAYS_FA = [
  { key: 6, label: 'شنبه', short: 'ش' },
  { key: 0, label: 'یکشنبه', short: 'ی' },
  { key: 1, label: 'دوشنبه', short: 'د' },
  { key: 2, label: 'سه‌شنبه', short: 'س' },
  { key: 3, label: 'چهارشنبه', short: 'چ' },
  { key: 4, label: 'پنجشنبه', short: 'پ' },
  { key: 5, label: 'جمعه', short: 'ج' }
] as const

export function buildDefaultPermissionsForRole(role: DashRoleId = 'sales'): DashPermissionsMap {
  const profile = DASH_ROLES[role] || DASH_ROLES.sales
  const isOwner = role === 'owner'
  const modules = {} as Record<DashModuleId, DashModulePermission>

  for (const item of DASH_MODULES_CATALOG) {
    const allowed =
      isOwner ||
      profile.allowedRoutes.some((r) => r === item.route || (r !== '/dash' && item.route.startsWith(r)))
    const perms: DashModulePermission = { view: allowed }
    for (const action of item.actions) {
      if (action.key === 'view') continue
      if (isOwner) {
        perms[action.key] = true
      } else if (!allowed) {
        perms[action.key] = false
      } else if (role === 'production' || role === 'finance') {
        perms[action.key] = (action.key === 'edit' && item.id === 'requests') || item.id === 'mail'
      } else if (role === 'warehouse') {
        perms[action.key] = item.id === 'warehouse' || item.id === 'mail'
      } else {
        perms[action.key] = action.key !== 'delete' && action.key !== 'restore'
      }
    }
    modules[item.id] = perms
  }

  return {
    modules,
    visualEdit: isOwner ? true : Boolean(profile.canVisualEdit)
  }
}

export function normalizePermissions(
  raw: Partial<DashPermissionsMap> | null | undefined,
  fallbackRole: DashRoleId = 'sales'
): DashPermissionsMap {
  const base = buildDefaultPermissionsForRole(fallbackRole)
  if (!raw || typeof raw !== 'object') return base

  const mergedModules = { ...base.modules }
  if (raw.modules && typeof raw.modules === 'object') {
    for (const item of DASH_MODULES_CATALOG) {
      const incoming = raw.modules[item.id]
      if (!incoming || typeof incoming !== 'object') continue
      const next: DashModulePermission = { view: Boolean(incoming.view) }
      for (const action of item.actions) {
        if (action.key === 'view') continue
        const val = incoming[action.key]
        next[action.key] = val !== undefined ? Boolean(val) : Boolean(base.modules[item.id]?.[action.key])
      }
      mergedModules[item.id] = next
    }
  }

  return {
    modules: mergedModules,
    visualEdit: raw.visualEdit !== undefined ? Boolean(raw.visualEdit) : base.visualEdit
  }
}

export function getAllowedRoutesFromPermissions(permissions?: DashPermissionsMap | null): string[] {
  if (!permissions?.modules) return ['/dash']
  return DASH_MODULES_CATALOG.filter((m) => permissions.modules[m.id]?.view).map((m) => m.route)
}

export function resolveModuleByRoute(path: string): DashModuleCatalogItem | undefined {
  if (path === '/dash' || path === '/dash/') {
    return DASH_MODULES_CATALOG.find((m) => m.id === 'dashboard')
  }
  return DASH_MODULES_CATALOG.find((m) => m.route !== '/dash' && path.startsWith(m.route))
}

export function getModuleLabelByRoute(path: string): string {
  if (path.startsWith('/dash/admins')) return 'مدیریت ادمین‌ها'
  return resolveModuleByRoute(path)?.label || 'پیشخوان'
}

export function getFirstAllowedRoute(
  permissions?: DashPermissionsMap | null,
  fallback = '/dash'
): string {
  if (!permissions?.modules) return fallback
  if (permissions.modules.dashboard?.view) return '/dash'
  const first = DASH_MODULES_CATALOG.find((m) => permissions.modules[m.id]?.view)
  return first?.route || fallback
}

export function isRouteAllowedByPermissions(
  path: string,
  permissions?: DashPermissionsMap | null,
  isSuperAdmin = false
): boolean {
  if (path.startsWith('/dash/admins')) {
    return isSuperAdmin
  }
  if (isSuperAdmin) return true
  if (!permissions?.modules) return path === '/dash'
  const mod = resolveModuleByRoute(path)
  if (!mod) return true
  return Boolean(permissions.modules[mod.id]?.view)
}

export function canPerformAction(
  permissions: DashPermissionsMap | null | undefined,
  moduleId: DashModuleId,
  action: DashActionKey = 'view',
  isSuperAdmin = false
): boolean {
  if (isSuperAdmin) return true
  const mod = permissions?.modules?.[moduleId]
  if (!mod) return false
  if (action === 'view') return Boolean(mod.view)
  return Boolean(mod.view && mod[action])
}

export function toPersianDigits(input: string | number): string {
  const map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
  return String(input).replace(/\d/g, (d) => map[Number(d)] ?? d)
}

export function formatTehranDateTime(iso?: string | null): string {
  if (!iso) return 'تاکنون وارد نشده'
  try {
    const dt = new Date(iso)
    if (Number.isNaN(dt.getTime())) return 'نامشخص'
    const formatted = new Intl.DateTimeFormat('fa-IR', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(dt)
    return toPersianDigits(formatted)
  } catch {
    return 'نامشخص'
  }
}

export function formatTehranRelativeTime(iso?: string | null): string {
  if (!iso) return 'تاکنون وارد نشده'
  try {
    const dt = new Date(iso)
    if (Number.isNaN(dt.getTime())) return 'نامشخص'
    const now = new Date()
    const diffMs = Math.max(0, now.getTime() - dt.getTime())

    if (diffMs < 60_000) return 'هم‌اکنون'
    if (diffMs < 3_600_000) return `${toPersianDigits(Math.floor(diffMs / 60_000))} دقیقه پیش`

    const dayFmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
    const [ny, nm, nd] = dayFmt.format(now).split('-').map(Number)
    const [dy, dm, dd] = dayFmt.format(dt).split('-').map(Number)
    const diffDays = Math.round((Date.UTC(ny, nm - 1, nd) - Date.UTC(dy, dm - 1, dd)) / 86_400_000)

    const timeStr = toPersianDigits(
      new Intl.DateTimeFormat('fa-IR', {
        timeZone: 'Asia/Tehran',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(dt)
    )

    if (diffDays <= 0) {
      const hrs = Math.floor(diffMs / 3_600_000)
      return hrs < 6 ? `${toPersianDigits(hrs)} ساعت پیش` : `امروز، ${timeStr}`
    }
    if (diffDays === 1) return `دیروز، ${timeStr}`
    if (diffDays < 7) return `${toPersianDigits(diffDays)} روز پیش`
    if (diffDays < 30) return `${toPersianDigits(Math.floor(diffDays / 7))} هفته پیش`
    return formatTehranDateTime(iso)
  } catch {
    return 'نامشخص'
  }
}
