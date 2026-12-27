// server/utils/botMailReports.ts
import { readAdminDirectory, type AdminAccount } from '~/server/utils/adminStore'
import { resolveAllowedMailboxesForAdmin } from '~/server/utils/mailAccess'
import {
  fetchInboxViaJmap,
  readMailConfigAsync,
  updateEmailActionViaJmap,
  type MailFolderRole,
  type MailSystemConfig
} from '~/server/utils/mailClient'
import type { BotGatewayConfig } from '~/server/utils/botGateway'
import {
  HR,
  MAIN_MENU_KEYBOARD,
  MAIL_FOLDER_FA,
  b,
  code,
  escHtml,
  formatBytesFa,
  formatTehranDateTime,
  formatTimeAgoFa,
  italic,
  ltr,
  quote,
  rtlDoc,
  toFa
} from '~/server/utils/botFormatters'

export interface TelegramActorContext {
  chatId: string
  admin: AdminAccount | null
  isLinkedAdmin: boolean
  isPrimaryBotChat: boolean
  isSuperAdmin: boolean
  displayName: string
  personalMailbox: string | null
  allowedMailboxes: string[]
  canSharedMail: boolean
  mailCfg: MailSystemConfig
}

const VALID_FOLDERS: MailFolderRole[] = ['inbox', 'sent', 'drafts', 'archive', 'junk', 'trash']

export async function resolveTelegramActor(
  chatId: string | number | undefined | null,
  cfg?: BotGatewayConfig
): Promise<TelegramActorContext> {
  const idStr = String(chatId || '').trim()
  const [dir, mailCfg] = await Promise.all([
    readAdminDirectory().catch(() => ({ updatedAt: '', admins: [] as AdminAccount[] })),
    readMailConfigAsync().catch(() => ({
      jmapUrl: '',
      webmailUrl: '',
      imapHost: '',
      smtpHost: '',
      primaryEmail: 'info@chapenajm.com',
      password: '',
      mailboxes: []
    } as MailSystemConfig))
  ])

  const admin = idStr
    ? dir.admins.find(
        (a) => a.active !== false && String(a.telegramChatId || '').trim() === idStr
      ) || null
    : null

  const isPrimaryBotChat = Boolean(
    idStr &&
      ((cfg?.telegram?.chatId && String(cfg.telegram.chatId).trim() === idStr) ||
        (Array.isArray(cfg?.targets) &&
          cfg!.targets.some(
            (t) =>
              t.enabled &&
              t.platform === 'telegram' &&
              String(t.chatId || '').trim() === idStr
          )))
  )

  if (admin) {
    const allowedMailboxes = resolveAllowedMailboxesForAdmin(admin, mailCfg, {
      isSuperAdmin: admin.isSuperAdmin,
      role: admin.role
    })
    const canSharedMail =
      allowedMailboxes.includes('info@chapenajm.com') ||
      allowedMailboxes.includes('sales@chapenajm.com')

    return {
      chatId: idStr,
      admin,
      isLinkedAdmin: true,
      isPrimaryBotChat,
      isSuperAdmin: Boolean(admin.isSuperAdmin || admin.role === 'owner'),
      displayName: admin.name || admin.email,
      personalMailbox: admin.mailboxAddress ? admin.mailboxAddress.trim().toLowerCase() : null,
      allowedMailboxes,
      canSharedMail,
      mailCfg
    }
  }

  // Primary bot owner chat (configured in Bot Gateway) gets super-admin shared mailboxes
  if (isPrimaryBotChat) {
    const base = new Set<string>(['info@chapenajm.com', 'sales@chapenajm.com'])
    if (mailCfg.primaryEmail) base.add(mailCfg.primaryEmail.trim().toLowerCase())
    return {
      chatId: idStr,
      admin: null,
      isLinkedAdmin: false,
      isPrimaryBotChat: true,
      isSuperAdmin: true,
      displayName: 'مدیریت اصلی',
      personalMailbox: null,
      allowedMailboxes: Array.from(base),
      canSharedMail: true,
      mailCfg
    }
  }

  return {
    chatId: idStr,
    admin: null,
    isLinkedAdmin: false,
    isPrimaryBotChat: false,
    isSuperAdmin: false,
    displayName: 'کاربر متصل‌نشده',
    personalMailbox: null,
    allowedMailboxes: [],
    canSharedMail: false,
    mailCfg
  }
}

export async function getQuickUnreadMailCount(allowedMailboxes: string[]): Promise<number | null> {
  if (!allowedMailboxes.length) return null
  try {
    const targets = allowedMailboxes.slice(0, 3)
    const results = await Promise.race([
      Promise.allSettled(targets.map((mb) => fetchInboxViaJmap(mb, 30, 'inbox'))),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1600))
    ])
    if (!results) return null
    let total = 0
    let anyOk = false
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value?.ok) {
        anyOk = true
        total += (r.value.messages || []).filter((m: any) => m.unread).length
      }
    }
    return anyOk ? total : null
  } catch {
    return null
  }
}

function shortMbLabel(mb: string): string {
  const user = mb.split('@')[0] || mb
  if (user === 'info') return 'info'
  if (user === 'sales') return 'sales'
  return user.length > 12 ? `${user.slice(0, 12)}…` : user
}

function normalizeFolder(folder?: string): MailFolderRole {
  const f = String(folder || 'inbox').toLowerCase() as MailFolderRole
  return VALID_FOLDERS.includes(f) ? f : 'inbox'
}

export async function buildMailListReport(
  actor: TelegramActorContext,
  mbIdx = 0,
  folderRaw: string = 'inbox',
  page = 0
) {
  if (!actor.allowedMailboxes.length) {
    return {
      text: rtlDoc([
        `📬 ${b('صندوق ایمیل سازمانی')}`,
        HR,
        'حساب تلگرام شما هنوز به هیچ ادمینی متصل نشده است.',
        `شناسه تلگرام شما: ${code(actor.chatId || 'نامشخص')}`,
        '',
        italic('از سوپر ادمین بخواهید این شناسه را در بخش «مدیریت ادمین‌ها» ثبت کند تا ایمیل شخصی و صندوق‌های مجاز شما اینجا فعال شوند.')
      ]),
      replyMarkup: {
        inline_keyboard: [
          [{ text: '🆔 نمایش وضعیت حساب', callback_data: 'cmd:id' }],
          [{ text: '🏠 منوی اصلی', callback_data: 'cmd:help' }]
        ]
      }
    }
  }

  const safeIdx = Math.max(0, Math.min(mbIdx, actor.allowedMailboxes.length - 1))
  const activeMailbox = actor.allowedMailboxes[safeIdx]
  const folder = normalizeFolder(folderRaw)

  const res = await fetchInboxViaJmap(activeMailbox, 60, folder).catch((err: any) => ({
    ok: false,
    error: err?.message || 'خطا در اتصال به سرور ایمیل',
    messages: [],
    folders: []
  }))

  if (!res.ok) {
    const mbButtons = actor.allowedMailboxes.slice(0, 4).map((mb, i) => ({
      text: i === safeIdx ? `• ${shortMbLabel(mb)} •` : shortMbLabel(mb),
      callback_data: `cmd:mail:${i}:${folder}:0`
    }))
    return {
      text: rtlDoc([
        `📬 ${b('صندوق ایمیل')} · ${code(activeMailbox)}`,
        HR,
        `⚠️ امکان دریافت ایمیل‌ها وجود نداشت:`,
        quote(res.error || 'خطای اتصال به سرور JMAP'),
        '',
        italic('اطمینان حاصل کنید گذرواژه این صندوق در تنظیمات ایمیل پنل ثبت شده است.')
      ]),
      replyMarkup: {
        inline_keyboard: [
          ...(mbButtons.length > 1 ? [mbButtons] : []),
          [
            { text: '🔄 تلاش مجدد', callback_data: `cmd:mail:${safeIdx}:${folder}:0` },
            { text: '🏠 منوی اصلی', callback_data: 'cmd:help' }
          ]
        ]
      }
    }
  }

  const messages = res.messages || []
  const unreadCount = messages.filter((m: any) => m.unread).length
  const perPage = 5
  const totalPages = Math.max(1, Math.ceil(messages.length / perPage))
  const safePage = Math.max(0, Math.min(page, totalPages - 1))
  const slice = messages.slice(safePage * perPage, safePage * perPage + perPage)

  const folderLabel = MAIL_FOLDER_FA[folder] || folder
  const lines = [
    `📬 ${b('صندوق ایمیل سازمانی')} · ${b(folderLabel)}`,
    `📧 صندوق فعال: ${code(activeMailbox)}`,
    `📊 مجموع: ${b(toFa(messages.length))} پیام  ·  🔵 خوانده‌نشده: ${b(toFa(unreadCount))}`,
    `📄 صفحه ${toFa(safePage + 1)} از ${toFa(totalPages)}`,
    HR
  ]

  if (slice.length === 0) {
    lines.push('', italic(`در پوشه «${folderLabel}» پیامی وجود ندارد.`))
  } else {
    slice.forEach((m: any, i: number) => {
      const num = safePage * perPage + i + 1
      const badge = m.unread ? '🔵 ' : m.flagged ? '⭐ ' : ''
      const att = m.hasAttachment ? ' 📎' : ''
      const sender = folder === 'sent' ? `به: ${m.to || '---'}` : `${m.from || m.fromEmail || 'فرستنده نامشخص'}`
      const subj = String(m.subject || '(بدون موضوع)').trim()
      const preview = String(m.preview || '').replace(/\s+/g, ' ').trim()
      const when = m.receivedAt ? formatTimeAgoFa(m.receivedAt) : ''

      lines.push('')
      lines.push(`${toFa(num)}. ${badge}${b(subj.length > 52 ? `${subj.slice(0, 52)}…` : subj)}${att}`)
      lines.push(`   👤 ${escHtml(sender)} · 🕒 ${when}`)
      if (preview) {
        lines.push(`   ${italic(preview.length > 72 ? `${preview.slice(0, 72)}…` : preview)}`)
      }
      lines.push(`   🔍 خواندن: ${ltr(`/m_${safeIdx}_${m.id}`)}`)
    })
  }

  const buttons: any[][] = []

  // Mailbox switcher row
  if (actor.allowedMailboxes.length > 1) {
    const mbRow = actor.allowedMailboxes.slice(0, 4).map((mb, i) => ({
      text: i === safeIdx ? `• ${shortMbLabel(mb)} •` : shortMbLabel(mb),
      callback_data: `cmd:mail:${i}:${folder}:0`
    }))
    buttons.push(mbRow)
  }

  // Folder tabs row
  const folderRow = (['inbox', 'sent', 'archive', 'drafts', 'junk'] as MailFolderRole[]).map((f) => ({
    text: f === folder ? `• ${MAIL_FOLDER_FA[f]}` : MAIL_FOLDER_FA[f],
    callback_data: `cmd:mail:${safeIdx}:${f}:0`
  }))
  buttons.push(folderRow.slice(0, 3))
  buttons.push(folderRow.slice(3))

  // Pagination
  const navRow: any[] = []
  if (safePage > 0) navRow.push({ text: '⬅️ قبلی', callback_data: `cmd:mail:${safeIdx}:${folder}:${safePage - 1}` })
  if (safePage + 1 < totalPages) navRow.push({ text: 'بعدی ➡️', callback_data: `cmd:mail:${safeIdx}:${folder}:${safePage + 1}` })
  if (navRow.length) buttons.push(navRow)

  buttons.push([
    { text: '🔄 بروزرسانی', callback_data: `cmd:mail:${safeIdx}:${folder}:${safePage}` },
    { text: '🏠 منوی اصلی', callback_data: 'cmd:help' }
  ])

  return { text: rtlDoc(lines), replyMarkup: { inline_keyboard: buttons } }
}

export async function buildMailDetailReport(
  actor: TelegramActorContext,
  mbIdx = 0,
  emailId: string,
  folderRaw: string = 'inbox'
) {
  if (!actor.allowedMailboxes.length) {
    return buildMailListReport(actor, 0, 'inbox', 0)
  }
  const safeIdx = Math.max(0, Math.min(mbIdx, actor.allowedMailboxes.length - 1))
  const activeMailbox = actor.allowedMailboxes[safeIdx]
  const folder = normalizeFolder(folderRaw)

  // Search requested folder first, fallback to inbox/sent
  const searchOrder: MailFolderRole[] = Array.from(new Set([folder, 'inbox', 'sent', 'archive', 'drafts', 'junk', 'trash']))
  let found: any = null
  let foundFolder: MailFolderRole = folder

  for (const f of searchOrder.slice(0, 3)) {
    const res = await fetchInboxViaJmap(activeMailbox, 60, f).catch(() => null)
    const m = res?.ok ? (res.messages || []).find((x: any) => x.id === emailId) : null
    if (m) {
      found = m
      foundFolder = f
      break
    }
  }

  if (!found) {
    return {
      text: rtlDoc([
        `❌ پیام ایمیل ${code(emailId)} در صندوق ${code(activeMailbox)} یافت نشد.`,
        '',
        italic('ممکن است پیام جابه‌جا یا حذف شده باشد.')
      ]),
      replyMarkup: {
        inline_keyboard: [
          [{ text: '🔙 بازگشت به صندوق', callback_data: `cmd:mail:${safeIdx}:${folder}:0` }],
          [{ text: '🏠 منوی اصلی', callback_data: 'cmd:help' }]
        ]
      }
    }
  }

  const fullBody = String(found.body || found.preview || '').trim()
  const truncatedBody = fullBody.length > 2600 ? `${fullBody.slice(0, 2600)}\n…(ادامه در پنل وب)` : fullBody
  const dateStr = found.receivedAt
    ? `${formatTimeAgoFa(found.receivedAt)} (${toFa(formatTehranDateTime(found.receivedAt))})`
    : 'نامشخص'

  const lines = [
    `📧 ${b(found.subject || '(بدون موضوع)')}`,
    `📬 صندوق: ${code(activeMailbox)} · پوشه: ${b(MAIL_FOLDER_FA[foundFolder] || foundFolder)}`,
    HR,
    `👤 از: ${b(found.from || 'نامشخص')}${found.fromEmail ? ` ${code(found.fromEmail)}` : ''}`,
    `📥 به: ${code(found.to || activeMailbox)}`,
    ...(found.cc ? [`📋 رونوشت (CC): ${code(found.cc)}`] : []),
    `🕒 زمان: ${dateStr}`,
    `🏷 وضعیت: ${found.unread ? '🔵 خوانده‌نشده' : '✓ خوانده‌شده'}${found.flagged ? ' · ⭐ نشان‌دار' : ''}`
  ]

  if (Array.isArray(found.attachments) && found.attachments.length > 0) {
    lines.push('', `📎 ${b(`پیوست‌ها (${toFa(found.attachments.length)} فایل):`)}`)
    found.attachments.slice(0, 6).forEach((a: any) => {
      lines.push(`  ▸ ${code(a.name)} — ${formatBytesFa(a.size)}`)
    })
  }

  lines.push('', truncatedBody ? quote(truncatedBody, truncatedBody.length > 320) : italic('(متن پیام خالی است)'))

  const buttons: any[][] = [
    [
      {
        text: found.unread ? '✓ خوانده شد' : '🔵 علامت خوانده‌نشده',
        callback_data: `mact:${safeIdx}:${foundFolder}:${found.id}:${found.unread ? 'read' : 'unread'}`
      },
      {
        text: found.flagged ? '☆ برداشتن ستاره' : '⭐ ستاره‌دار',
        callback_data: `mact:${safeIdx}:${foundFolder}:${found.id}:${found.flagged ? 'unflag' : 'flag'}`
      }
    ],
    [
      {
        text: '↩️ پاسخ سریع',
        callback_data: `mreply:${safeIdx}:${foundFolder}:${found.id}`
      },
      {
        text: '🗂 آرشیو',
        callback_data: `mact:${safeIdx}:${foundFolder}:${found.id}:archive`
      },
      {
        text: '🗑 حذف',
        callback_data: `mact:${safeIdx}:${foundFolder}:${found.id}:trash`
      }
    ],
    [
      { text: '🔙 بازگشت به لیست', callback_data: `cmd:mail:${safeIdx}:${foundFolder}:0` },
      { text: '🏠 منوی اصلی', callback_data: 'cmd:help' }
    ]
  ]

  return { text: rtlDoc(lines), replyMarkup: { inline_keyboard: buttons } }
}

export async function performTelegramMailAction(
  actor: TelegramActorContext,
  mbIdx: number,
  folderRaw: string,
  emailId: string,
  action: 'read' | 'unread' | 'flag' | 'unflag' | 'archive' | 'trash'
) {
  const safeIdx = Math.max(0, Math.min(mbIdx, actor.allowedMailboxes.length - 1))
  const mailbox = actor.allowedMailboxes[safeIdx]
  if (!mailbox) {
    return { ok: false, message: 'دسترسی به این صندوق ایمیل مجاز نیست.' }
  }
  const res = await updateEmailActionViaJmap(mailbox, emailId, action)
  if (!res.ok) {
    return { ok: false, message: res.error || 'اجرای عملیات روی ایمیل ناموفق بود.' }
  }
  const labels: Record<string, string> = {
    read: 'پیام خوانده شد',
    unread: 'پیام به عنوان خوانده‌نشده علامت خورد',
    flag: 'پیام ستاره‌دار شد',
    unflag: 'ستاره پیام برداشته شد',
    archive: 'پیام به آرشیو منتقل شد',
    trash: 'پیام به سطل زباله منتقل شد'
  }
  return { ok: true, message: labels[action] || 'انجام شد', mailbox, folder: normalizeFolder(folderRaw) }
}

export async function buildWhoamiReport(actor: TelegramActorContext) {
  const lines = [
    `🆔 ${b('وضعیت حساب تلگرام و دسترسی‌ها')}`,
    HR,
    `• شناسه تلگرام (Chat ID): ${code(actor.chatId || 'نامشخص')}`,
    `• وضعیت اتصال: ${actor.isLinkedAdmin ? `✅ متصل به ادمین ${b(actor.displayName)}` : actor.isPrimaryBotChat ? '✅ چت اصلی مدیریت ربات' : '○ متصل‌نشده به پروفایل ادمین'}`,
    ...(actor.admin?.roleLabel || actor.admin?.role
      ? [`• نقش سازمانی: ${b(actor.admin.roleLabel || actor.admin.role)}`]
      : []),
    ...(actor.admin?.email ? [`• ایمیل ورود پنل: ${code(actor.admin.email)}`] : []),
    `• دسترسی سوپر ادمین: ${actor.isSuperAdmin ? '✅ بله' : '✕ خیر'}`,
    `• صندوق‌های مشترک (info/sales): ${actor.canSharedMail ? '✅ فعال' : '✕ غیرفعال'}`,
    ''
  ]

  if (actor.allowedMailboxes.length > 0) {
    lines.push(`📬 ${b('صندوق‌های ایمیل فعال برای شما:')}`)
    actor.allowedMailboxes.forEach((mb) => {
      const tag = mb === actor.personalMailbox ? ' (شخصی)' : mb === 'info@chapenajm.com' || mb === 'sales@chapenajm.com' ? ' (مشترک)' : ''
      lines.push(`  ▸ ${code(mb)}${tag}`)
    })
  } else {
    lines.push(italic('برای فعال‌سازی ایمیل شخصی یا مشترک در تلگرام، شناسه بالا را در صفحه مدیریت ادمین‌های داشبورد (/dash/admins) ثبت کنید.'))
  }

  return {
    text: rtlDoc(lines),
    replyMarkup: actor.allowedMailboxes.length > 0
      ? {
          inline_keyboard: [
            [{ text: '📬 باز کردن ایمیل‌های من', callback_data: 'cmd:mail:0:inbox:0' }],
            [{ text: '🏠 منوی اصلی', callback_data: 'cmd:help' }]
          ]
        }
      : MAIN_MENU_KEYBOARD
  }
}
