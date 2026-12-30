// server/utils/mailClient.ts
import fs from 'node:fs'
import path from 'node:path'

export interface MailboxOverride {
  password?: string
  displayName?: string
  signature?: string
}

export interface MailTemplate {
  id: string
  title: string
  subject: string
  body: string
}

export interface MailSystemConfig {
  jmapUrl: string
  webmailUrl: string
  imapHost: string
  smtpHost: string
  primaryEmail: string
  password: string
  mailboxes: string[]
  mailboxConfigs?: Record<string, MailboxOverride>
  templates?: MailTemplate[]
}

const CONFIG_PATH = path.resolve(process.cwd(), '.data', 'mail_config.json')
const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'
const PB_SUPERUSER_TOKEN =
  process.env.PB_SUPERUSER_TOKEN ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'
const PB_MAIL_SLUG = 'mail-config'

const DEFAULT_MAIL_CONFIG: MailSystemConfig = {
  jmapUrl: process.env.MAIL_JMAP_URL || 'https://mail.chapenajm.com/jmap',
  webmailUrl: process.env.MAIL_WEBMAIL_URL || 'https://webmail.chapenajm.com',
  imapHost: process.env.MAIL_IMAP_HOST || 'mail.chapenajm.com',
  smtpHost: process.env.MAIL_SMTP_HOST || 'mail.chapenajm.com',
  primaryEmail: process.env.MAIL_ADMIN_USER || 'info@chapenajm.com',
  password: process.env.MAIL_ADMIN_PASS || '',
  mailboxes: [
    'info@chapenajm.com',
    'sales@chapenajm.com',
    'noreply@chapenajm.com',
    'postmaster@chapenajm.com'
  ]
}

export function readMailConfig(): MailSystemConfig {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'))
      return {
        ...DEFAULT_MAIL_CONFIG,
        ...(raw || {}),
        mailboxes: Array.isArray(raw?.mailboxes) && raw.mailboxes.length > 0 ? raw.mailboxes : DEFAULT_MAIL_CONFIG.mailboxes
      }
    }
  } catch {}
  return { ...DEFAULT_MAIL_CONFIG }
}

function mergeMailConfigs(current: MailSystemConfig, cfg: Partial<MailSystemConfig>): MailSystemConfig {
  const mergedOverrides: Record<string, MailboxOverride> = {
    ...(current.mailboxConfigs || {})
  }
  if (cfg.mailboxConfigs && typeof cfg.mailboxConfigs === 'object') {
    for (const [mb, ov] of Object.entries(cfg.mailboxConfigs)) {
      mergedOverrides[mb] = {
        ...(mergedOverrides[mb] || {}),
        ...(ov || {}),
        password: ov?.password ? ov.password : mergedOverrides[mb]?.password
      }
    }
  }
  return {
    ...current,
    ...(cfg || {}),
    password: cfg.password !== undefined && cfg.password !== '' ? cfg.password : current.password,
    mailboxes: Array.isArray(cfg.mailboxes) && cfg.mailboxes.length > 0 ? cfg.mailboxes : current.mailboxes,
    mailboxConfigs: mergedOverrides,
    templates: Array.isArray(cfg.templates) ? cfg.templates : current.templates
  }
}

export function writeMailConfig(cfg: Partial<MailSystemConfig>, base?: MailSystemConfig): MailSystemConfig {
  const current = base || readMailConfig()
  const next = mergeMailConfigs(current, cfg)
  try {
    const dir = path.dirname(CONFIG_PATH)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2), 'utf-8')
  } catch {}
  return next
}

function buildAuthHeader(email: string, password: string): string {
  return 'Basic ' + Buffer.from(`${email}:${password}`).toString('base64')
}

// In-memory cache + inflight deduplication so concurrent requests on serverless never hit PB cold/timeout errors
let cachedMailConfig: MailSystemConfig | null = null
let mailConfigCacheExpiresAt = 0
let inflightMailConfigPromise: Promise<MailSystemConfig> | null = null
const MAIL_CONFIG_CACHE_TTL_MS = 30_000

export async function readMailConfigAsync(force = false): Promise<MailSystemConfig> {
  if (!force && cachedMailConfig && Date.now() < mailConfigCacheExpiresAt) {
    return cachedMailConfig
  }
  if (!force && inflightMailConfigPromise) {
    return inflightMailConfigPromise
  }

  inflightMailConfigPromise = (async () => {
    const timeouts = [5000, 4000]
    for (let attempt = 0; attempt < timeouts.length; attempt++) {
      try {
        const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
          query: { filter: `slug="${PB_MAIL_SLUG}"`, perPage: 1 },
          headers: { Authorization: PB_SUPERUSER_TOKEN },
          timeout: timeouts[attempt]
        })
        const rec = res?.items?.[0]
        if (rec?.uiData && typeof rec.uiData === 'object') {
          const remote: MailSystemConfig = {
            ...DEFAULT_MAIL_CONFIG,
            ...rec.uiData,
            mailboxes: Array.isArray(rec.uiData.mailboxes) && rec.uiData.mailboxes.length > 0 ? rec.uiData.mailboxes : DEFAULT_MAIL_CONFIG.mailboxes,
            mailboxConfigs: rec.uiData.mailboxConfigs || {}
          }
          cachedMailConfig = remote
          mailConfigCacheExpiresAt = Date.now() + MAIL_CONFIG_CACHE_TTL_MS
          // Keep local lambda cache warm without losing remote fields
          try {
            const dir = path.dirname(CONFIG_PATH)
            if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
            fs.writeFileSync(CONFIG_PATH, JSON.stringify(remote, null, 2), 'utf-8')
          } catch {}
          return remote
        }
        break
      } catch {
        // Retry once on transient PocketBase timeout
      }
    }
    if (cachedMailConfig) return cachedMailConfig
    return readMailConfig()
  })().finally(() => {
    inflightMailConfigPromise = null
  })

  return inflightMailConfigPromise
}

export async function writeMailConfigAsync(cfg: Partial<MailSystemConfig>): Promise<MailSystemConfig> {
  // Always read authoritative PocketBase state first so partial updates (e.g. a single mailbox's displayName/password)
  // never overwrite or wipe out previously saved passwords on ephemeral serverless lambdas.
  const current = await readMailConfigAsync(true)
  const next = writeMailConfig(cfg, current)
  cachedMailConfig = next
  mailConfigCacheExpiresAt = Date.now() + MAIL_CONFIG_CACHE_TTL_MS
  try {
    const existing: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
      query: { filter: `slug="${PB_MAIL_SLUG}"`, perPage: 1 },
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      timeout: 3500
    }).catch(() => null)
    const recId = existing?.items?.[0]?.id
    if (recId) {
      await $fetch(`${PB_SERVER_URL}/api/collections/pages/records/${recId}`, {
        method: 'PATCH',
        headers: { Authorization: PB_SUPERUSER_TOKEN, 'Content-Type': 'application/json' },
        body: { uiData: next },
        timeout: 4000
      })
    } else {
      await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
        method: 'POST',
        headers: { Authorization: PB_SUPERUSER_TOKEN, 'Content-Type': 'application/json' },
        body: { slug: PB_MAIL_SLUG, title: PB_MAIL_SLUG, layoutType: 'custom', uiData: next },
        timeout: 4000
      })
    }
  } catch {}
  return next
}

function getMailboxPassword(cfg: MailSystemConfig, email: string): string {
  return cfg.mailboxConfigs?.[email]?.password || cfg.password || ''
}

export type MailFolderRole = 'inbox' | 'sent' | 'drafts' | 'archive' | 'junk' | 'trash'

export async function fetchInboxViaJmap(mailboxEmail?: string, limit = 100, folder: MailFolderRole = 'inbox') {
  const cfg = await readMailConfigAsync()
  const user = mailboxEmail || cfg.primaryEmail
  const pass = getMailboxPassword(cfg, user)
  if (!cfg.jmapUrl || !user || !pass) {
    return {
      ok: false,
      configured: false,
      error: `گذرواژه صندوق ${user} هنوز تنظیم نشده است.`,
      messages: [],
      folders: [],
      contacts: []
    }
  }

  const headers = {
    Authorization: buildAuthHeader(user, pass),
    'Content-Type': 'application/json'
  }

  try {
    const sessionUrl = cfg.jmapUrl.replace(/\/+$/, '') + '/session'
    const session: any = await $fetch(sessionUrl, { headers, timeout: 6000 })
    const accountId = session?.primaryAccounts?.['urn:ietf:params:jmap:mail']
    const apiUrl = session?.apiUrl || cfg.jmapUrl
    if (!accountId) {
      return { ok: false, configured: true, error: 'اکانت JMAP یافت نشد.', messages: [], folders: [], contacts: [] }
    }

    // 1. Discover real JMAP folders + counts
    const mbRes: any = await $fetch(apiUrl, {
      method: 'POST',
      headers,
      timeout: 6000,
      body: {
        using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
        methodCalls: [
          ['Mailbox/get', { accountId, properties: ['id', 'name', 'role', 'totalEmails', 'unreadEmails'] }, 'mb1']
        ]
      }
    })
    const rawMailboxes: any[] = mbRes?.methodResponses?.[0]?.[1]?.list || []
    const findByRole = (role: string) => rawMailboxes.find((m) => m.role === role)
    const folders = (['inbox', 'sent', 'drafts', 'archive', 'junk', 'trash'] as MailFolderRole[]).map((role) => {
      const m = findByRole(role)
      return {
        role,
        id: m?.id || '',
        total: Number(m?.totalEmails || 0),
        unread: Number(m?.unreadEmails || 0)
      }
    })

    const targetMb = findByRole(folder) || findByRole('inbox') || rawMailboxes[0]
    const inboxMb = findByRole('inbox')

    const calls: any[] = [
      [
        'Email/query',
        {
          accountId,
          filter: targetMb?.id ? { inMailbox: targetMb.id } : undefined,
          sort: [{ property: 'receivedAt', isAscending: false }],
          limit
        },
        'q1'
      ],
      [
        'Email/get',
        {
          accountId,
          '#ids': { resultOf: 'q1', name: 'Email/query', path: '/ids' },
          properties: ['id', 'threadId', 'subject', 'from', 'to', 'cc', 'bcc', 'receivedAt', 'preview', 'keywords', 'mailboxIds', 'textBody', 'htmlBody', 'bodyValues', 'hasAttachment', 'attachments'],
          fetchTextBodyValues: true,
          fetchHTMLBodyValues: true
        },
        'g1'
      ]
    ]

    // When viewing Sent folder, also scan Inbox for recent MAILER-DAEMON bounces
    if (folder === 'sent' && inboxMb?.id) {
      calls.push([
        'Email/query',
        {
          accountId,
          filter: { inMailbox: inboxMb.id, from: 'MAILER-DAEMON' },
          sort: [{ property: 'receivedAt', isAscending: false }],
          limit: 20
        },
        'bq1'
      ])
      calls.push([
        'Email/get',
        {
          accountId,
          '#ids': { resultOf: 'bq1', name: 'Email/query', path: '/ids' },
          properties: ['id', 'receivedAt', 'preview', 'textBody', 'bodyValues'],
          fetchTextBodyValues: true
        },
        'bg1'
      ])
    }

    const queryRes: any = await $fetch(apiUrl, {
      method: 'POST',
      headers,
      timeout: 8000,
      body: {
        using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
        methodCalls: calls
      }
    })

    const list: any[] = queryRes?.methodResponses?.[1]?.[1]?.list || []
    const bounceList: any[] = folder === 'sent' ? (queryRes?.methodResponses?.[3]?.[1]?.list || []) : []
    const bounces = bounceList.map((b: any) => {
      const pid = b.textBody?.[0]?.partId
      const text = (pid && b.bodyValues?.[pid]?.value) || b.preview || ''
      return {
        ts: new Date(b.receivedAt || 0).getTime(),
        text: String(text)
      }
    })

    const contactMap = new Map<string, string>()
    const addContact = (email?: string, name?: string) => {
      const e = String(email || '').trim().toLowerCase()
      if (!e || !e.includes('@') || e.includes('mailer-daemon')) return
      if (!contactMap.has(e)) contactMap.set(e, String(name || '').trim())
    }

    const messages = list.map((m: any) => {
      const partId = m.textBody?.[0]?.partId
      const htmlPartId = m.htmlBody?.[0]?.partId
      const fullText = (partId && m.bodyValues?.[partId]?.value) || m.preview || ''
      const fullHtml = (htmlPartId && m.bodyValues?.[htmlPartId]?.value) || ''
      const fromEmail = m.from?.[0]?.email || ''
      const fromName = m.from?.[0]?.name || fromEmail || 'ناشناس'
      const toList: any[] = Array.isArray(m.to) ? m.to : []
      const ccList: any[] = Array.isArray(m.cc) ? m.cc : []
      const bccList: any[] = Array.isArray(m.bcc) ? m.bcc : []

      addContact(fromEmail, m.from?.[0]?.name)
      for (const t of toList) addContact(t.email, t.name)
      for (const c of ccList) addContact(c.email, c.name)

      let deliveryStatus: 'delivered' | 'bounced' | 'draft' | 'received' = folder === 'drafts' ? 'draft' : folder === 'sent' ? 'delivered' : 'received'
      let bounceReason = ''
      if (folder === 'sent' && toList.length > 0 && bounces.length > 0) {
        const sentTs = new Date(m.receivedAt || 0).getTime()
        const recipients = toList.map((t) => String(t.email || '').toLowerCase()).filter(Boolean)
        const matchedBounce = bounces.find(
          (b) =>
            b.ts >= sentTs - 10_000 &&
            b.ts <= sentTs + 15 * 60_000 &&
            recipients.some((rcpt) => b.text.toLowerCase().includes(rcpt))
        )
        if (matchedBounce) {
          deliveryStatus = 'bounced'
          bounceReason = matchedBounce.text.slice(0, 260)
        }
      }

      const isBounceNotice = fromEmail.toLowerCase().includes('mailer-daemon')
      const kw = m.keywords || {}
      const labels = Object.keys(kw)
        .filter((k) => k.startsWith('najm:') && kw[k])
        .map((k) => k.slice(5))

      const rawAttachments: any[] = Array.isArray(m.attachments) ? m.attachments : []
      const attachments = rawAttachments
        .filter((a: any) => a && a.blobId)
        .map((a: any) => ({
          blobId: String(a.blobId),
          name: String(a.name || a.partId || 'attachment'),
          type: String(a.type || 'application/octet-stream'),
          size: Number(a.size || 0),
          disposition: String(a.disposition || 'attachment')
        }))

      return {
        id: m.id,
        threadId: String(m.threadId || m.id),
        subject: m.subject || '(بدون موضوع)',
        from: fromName,
        fromEmail,
        to: toList.map((t: any) => t.email).filter(Boolean).join(', ') || (folder === 'drafts' ? '' : user),
        cc: ccList.map((c: any) => c.email).filter(Boolean).join(', '),
        bcc: bccList.map((c: any) => c.email).filter(Boolean).join(', '),
        receivedAt: m.receivedAt,
        preview: m.preview || '',
        body: fullText,
        htmlBody: fullHtml,
        unread: !kw['$seen'],
        flagged: Boolean(kw['$flagged']),
        labels,
        hasAttachment: Boolean(m.hasAttachment || attachments.length > 0),
        attachments,
        isDraft: folder === 'drafts' || Boolean(kw['$draft']),
        isBounceNotice,
        deliveryStatus,
        bounceReason
      }
    })

    const contacts = Array.from(contactMap.entries()).map(([email, name]) => ({ email, name }))
    return { ok: true, configured: true, folder, folders, messages, contacts }
  } catch (err: any) {
    return {
      ok: false,
      configured: true,
      error: err?.message || 'خطا در اتصال به سرور Stalwart JMAP',
      messages: [],
      folders: [],
      contacts: []
    }
  }
}

export async function downloadAttachmentViaJmap(input: {
  mailboxEmail: string
  blobId: string
  name?: string
  type?: string
}): Promise<{ ok: boolean; data?: ArrayBuffer; contentType?: string; filename?: string; error?: string }> {
  const cfg = await readMailConfigAsync()
  const user = input.mailboxEmail || cfg.primaryEmail
  const pass = getMailboxPassword(cfg, user)
  if (!cfg.jmapUrl || !user || !pass) {
    return { ok: false, error: 'گذرواژه صندوق تنظیم نشده است.' }
  }
  const headers = { Authorization: buildAuthHeader(user, pass) }
  try {
    const sessionUrl = cfg.jmapUrl.replace(/\/+$/, '') + '/session'
    const session: any = await $fetch(sessionUrl, { headers, timeout: 6000 })
    const accountId = session?.primaryAccounts?.['urn:ietf:params:jmap:mail']
    const template: string | undefined = session?.downloadUrl
    if (!accountId || !template) {
      return { ok: false, error: 'آدرس دانلود JMAP یافت نشد.' }
    }
    const safeName = (input.name || 'attachment').replace(/[\r\n"\\\/]/g, '_')
    const mimeType = input.type || 'application/octet-stream'
    const downloadUrl = template
      .replace('{accountId}', encodeURIComponent(accountId))
      .replace('{blobId}', encodeURIComponent(input.blobId))
      .replace('{type}', encodeURIComponent(mimeType))
      .replace('{name}', encodeURIComponent(safeName))

    const res = await fetch(downloadUrl, {
      headers,
      signal: AbortSignal.timeout(20_000)
    })
    if (!res.ok) {
      return { ok: false, error: `خطا در دانلود پیوست (${res.status})` }
    }
    const data = await res.arrayBuffer()
    return {
      ok: true,
      data,
      contentType: res.headers.get('content-type') || mimeType,
      filename: safeName
    }
  } catch (err: any) {
    return { ok: false, error: err?.message || 'خطا در ارتباط با سرور ایمیل' }
  }
}

export async function saveDraftViaJmap(input: {
  fromEmail: string
  draftId?: string
  to?: string
  cc?: string
  bcc?: string
  subject?: string
  body?: string
}) {
  const cfg = await readMailConfigAsync()
  const user = input.fromEmail || cfg.primaryEmail
  const pass = getMailboxPassword(cfg, user)
  if (!cfg.jmapUrl || !user || !pass) {
    return { ok: false, error: `گذرواژه صندوق ${user} تنظیم نشده است.` }
  }
  const headers = {
    Authorization: buildAuthHeader(user, pass),
    'Content-Type': 'application/json'
  }
  try {
    const session: any = await $fetch(cfg.jmapUrl.replace(/\/+$/, '') + '/session', { headers, timeout: 6000 })
    const accountId = session?.primaryAccounts?.['urn:ietf:params:jmap:mail']
    const apiUrl = session?.apiUrl || cfg.jmapUrl
    if (!accountId) return { ok: false, error: 'اکانت JMAP یافت نشد.' }

    const mbRes: any = await $fetch(apiUrl, {
      method: 'POST',
      headers,
      timeout: 6000,
      body: {
        using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
        methodCalls: [['Mailbox/get', { accountId, properties: ['id', 'role'] }, 'mb1']]
      }
    })
    const draftsMb = (mbRes?.methodResponses?.[0]?.[1]?.list || []).find((m: any) => m.role === 'drafts')?.id
    if (!draftsMb) return { ok: false, error: 'پوشه پیش‌نویس در سرور یافت نشد.' }

    const parseAddr = (raw?: string) =>
      (raw || '')
        .split(',')
        .map((s) => s.trim())
        .filter((e) => e.includes('@'))
        .map((email) => ({ email }))

    const senderName = cfg.mailboxConfigs?.[user]?.displayName || undefined
    const methodCalls: any[] = []
    if (input.draftId) {
      methodCalls.push(['Email/set', { accountId, destroy: [input.draftId] }, 'd0'])
    }
    methodCalls.push([
      'Email/set',
      {
        accountId,
        create: {
          draft1: {
            mailboxIds: { [draftsMb]: true },
            keywords: { $draft: true, $seen: true },
            from: [{ email: user, ...(senderName ? { name: senderName } : {}) }],
            to: parseAddr(input.to),
            ...(parseAddr(input.cc).length ? { cc: parseAddr(input.cc) } : {}),
            ...(parseAddr(input.bcc).length ? { bcc: parseAddr(input.bcc) } : {}),
            subject: input.subject || '',
            bodyValues: { body1: { value: input.body || '', charset: 'utf-8' } },
            textBody: [{ partId: 'body1', type: 'text/plain' }]
          }
        }
      },
      'e1'
    ])

    const res: any = await $fetch(apiUrl, {
      method: 'POST',
      headers,
      timeout: 8000,
      body: { using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'], methodCalls }
    })
    const lastResp = res?.methodResponses?.find((r: any) => r[2] === 'e1')?.[1]
    const createdId = lastResp?.created?.draft1?.id
    return { ok: Boolean(createdId), draftId: createdId || '' }
  } catch (err: any) {
    return { ok: false, error: err?.message || 'ذخیره پیش‌نویس ناموفق بود.' }
  }
}

interface CachedJmapSession {
  accountId: string
  apiUrl: string
  roles: Record<string, string>
  expiresAt: number
}

const jmapSessionCache = new Map<string, CachedJmapSession>()
const JMAP_SESSION_TTL_MS = 5 * 60 * 1000

async function getJmapSession(
  jmapUrl: string,
  user: string,
  headers: Record<string, string>,
  forceRefresh = false
): Promise<{ accountId: string; apiUrl: string; roles: Record<string, string> } | null> {
  const key = `${jmapUrl}|${user}`
  if (!forceRefresh) {
    const cached = jmapSessionCache.get(key)
    if (cached && cached.expiresAt > Date.now()) {
      return { accountId: cached.accountId, apiUrl: cached.apiUrl, roles: cached.roles }
    }
  }
  const session: any = await $fetch(jmapUrl.replace(/\/+$/, '') + '/session', { headers, timeout: 4500 })
  const accountId = session?.primaryAccounts?.['urn:ietf:params:jmap:mail']
  const apiUrl = session?.apiUrl || jmapUrl
  if (!accountId) return null
  const entry: CachedJmapSession = { accountId, apiUrl, roles: {}, expiresAt: Date.now() + JMAP_SESSION_TTL_MS }
  jmapSessionCache.set(key, entry)
  return { accountId: entry.accountId, apiUrl: entry.apiUrl, roles: entry.roles }
}

function cacheJmapMailboxes(jmapUrl: string, user: string, mailboxes: any[]) {
  const key = `${jmapUrl}|${user}`
  const entry = jmapSessionCache.get(key)
  if (!entry) return
  const roles: Record<string, string> = {}
  for (const m of mailboxes) {
    if (m?.role && m?.id) roles[m.role] = m.id
  }
  entry.roles = roles
  entry.expiresAt = Date.now() + JMAP_SESSION_TTL_MS
}

export async function updateEmailActionViaJmap(
  mailboxEmail: string,
  emailId: string,
  action: 'read' | 'unread' | 'flag' | 'unflag' | 'label_add' | 'label_remove' | 'archive' | 'trash' | 'delete' | 'restore' | 'spam' | 'empty_trash',
  label?: string
) {
  const cfg = await readMailConfigAsync()
  const user = mailboxEmail || cfg.primaryEmail
  const pass = getMailboxPassword(cfg, user)
  if (!cfg.jmapUrl || !user || !pass) {
    return { ok: false, error: `گذرواژه صندوق ${user} تنظیم نشده است.` }
  }
  const headers = {
    Authorization: buildAuthHeader(user, pass),
    'Content-Type': 'application/json'
  }
  const cacheKey = `${cfg.jmapUrl}|${user}`
  try {
    const sess = await getJmapSession(cfg.jmapUrl, user, headers)
    if (!sess) return { ok: false, error: 'اکانت JMAP یافت نشد.' }
    const { accountId, apiUrl, roles } = sess

    if (action === 'empty_trash') {
      const folderRole = emailId === 'junk' ? 'junk' : 'trash'
      let targetMbId = roles[folderRole]
      if (!targetMbId) {
        const mbRes: any = await $fetch(apiUrl, {
          method: 'POST',
          headers,
          timeout: 4500,
          body: {
            using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
            methodCalls: [['Mailbox/get', { accountId, properties: ['id', 'role'] }, 'mb0']]
          }
        })
        const list = mbRes?.methodResponses?.[0]?.[1]?.list || []
        cacheJmapMailboxes(cfg.jmapUrl, user, list)
        targetMbId = list.find((m: any) => m.role === folderRole)?.id
      }
      if (!targetMbId) return { ok: true, destroyed: 0 }

      // Single batched JMAP call: query IDs and destroy via result reference
      const batchRes: any = await $fetch(apiUrl, {
        method: 'POST',
        headers,
        timeout: 6500,
        body: {
          using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
          methodCalls: [
            ['Email/query', { accountId, filter: { inMailbox: targetMbId }, limit: 500 }, 'eq0'],
            ['Email/set', { accountId, '#destroy': { resultOf: 'eq0', name: 'Email/query', path: '/ids' } }, 'delAll']
          ]
        }
      })
      const dResp = batchRes?.methodResponses?.find((r: any) => r?.[2] === 'delAll')?.[1]
      const destroyedCount = (dResp?.destroyed || []).length
      return { ok: true, destroyed: destroyedCount }
    }

    if (action === 'delete') {
      const delRes: any = await $fetch(apiUrl, {
        method: 'POST',
        headers,
        timeout: 5500,
        body: {
          using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
          methodCalls: [['Email/set', { accountId, destroy: [emailId] }, 'del1']]
        }
      })
      const setResp = delRes?.methodResponses?.[0]?.[1]
      if (setResp?.notDestroyed && setResp.notDestroyed[emailId]) {
        const reason = setResp.notDestroyed[emailId]?.description || setResp.notDestroyed[emailId]?.type || 'unknown'
        return { ok: false, error: `حذف دائم ایمیل توسط سرور رد شد: ${reason}` }
      }
      if (!setResp?.destroyed?.includes?.(emailId)) {
        return { ok: false, error: 'پاسخ معتبری از سرور ایمیل برای حذف دائم دریافت نشد.' }
      }
      return { ok: true }
    }

    if (action === 'read' || action === 'unread' || action === 'flag' || action === 'unflag' || action === 'label_add' || action === 'label_remove') {
      const updatePatch: Record<string, any> = {}
      if (action === 'read') updatePatch['keywords/$seen'] = true
      else if (action === 'unread') updatePatch['keywords/$seen'] = null
      else if (action === 'flag') updatePatch['keywords/$flagged'] = true
      else if (action === 'unflag') updatePatch['keywords/$flagged'] = null
      else if (action === 'label_add' && label) updatePatch[`keywords/najm:${label}`] = true
      else if (action === 'label_remove' && label) updatePatch[`keywords/najm:${label}`] = null

      const updRes: any = await $fetch(apiUrl, {
        method: 'POST',
        headers,
        timeout: 5500,
        body: {
          using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
          methodCalls: [
            [
              'Email/set',
              {
                accountId,
                update: {
                  [emailId]: updatePatch
                }
              },
              'u1'
            ]
          ]
        }
      })
      const setResp = updRes?.methodResponses?.[0]?.[1]
      if (setResp?.notUpdated?.[emailId]) {
        const reason = setResp.notUpdated[emailId]?.description || setResp.notUpdated[emailId]?.type || 'unknown'
        return { ok: false, error: `به‌روزرسانی ایمیل توسط سرور رد شد: ${reason}` }
      }
      return { ok: true, updated: Boolean(setResp?.updated && Object.prototype.hasOwnProperty.call(setResp.updated, emailId)) }
    }

    let restoreRole = 'inbox'
    if (action === 'restore') {
      try {
        const metaRes: any = await $fetch(apiUrl, {
          method: 'POST',
          headers,
          timeout: 4500,
          body: {
            using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
            methodCalls: [['Email/get', { accountId, ids: [emailId], properties: ['keywords', 'from'] }, 'eg1']]
          }
        })
        const info = metaRes?.methodResponses?.[0]?.[1]?.list?.[0]
        const kws = info?.keywords || {}
        const fromAddr = String(info?.from?.[0]?.email || '').trim().toLowerCase()
        if (kws['$draft']) restoreRole = 'drafts'
        else if (kws['$sent'] || (fromAddr && fromAddr === user.toLowerCase())) restoreRole = 'sent'
      } catch {}
    }
    const roleMap: Record<string, string> = { archive: 'archive', trash: 'trash', spam: 'junk', restore: restoreRole }
    const targetRole = roleMap[action]
    let targetId = roles[targetRole]

    if (!targetId) {
      const mbRes: any = await $fetch(apiUrl, {
        method: 'POST',
        headers,
        timeout: 4500,
        body: {
          using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
          methodCalls: [['Mailbox/get', { accountId, properties: ['id', 'role'] }, 'mb1']]
        }
      })
      const mbs: any[] = mbRes?.methodResponses?.[0]?.[1]?.list || []
      cacheJmapMailboxes(cfg.jmapUrl, user, mbs)
      targetId = mbs.find((m) => m.role === targetRole)?.id
    }

    // Auto-create Archive / Trash / Junk mailbox if it doesn't exist yet on this account
    if (!targetId && (action === 'archive' || action === 'trash' || action === 'spam')) {
      const createSpec: Record<string, { name: string; role: string }> = {
        archive: { name: 'Archive', role: 'archive' },
        trash: { name: 'Trash', role: 'trash' },
        spam: { name: 'Junk', role: 'junk' }
      }
      const spec = createSpec[action]
      const cr: any = await $fetch(apiUrl, {
        method: 'POST',
        headers,
        timeout: 4500,
        body: {
          using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
          methodCalls: [['Mailbox/set', { accountId, create: { mb: spec } }, 'mc1']]
        }
      })
      targetId = cr?.methodResponses?.[0]?.[1]?.created?.mb?.id
      if (targetId) {
        const entry = jmapSessionCache.get(cacheKey)
        if (entry) entry.roles[targetRole] = targetId
      }
    }
    if (!targetId) return { ok: false, error: 'پوشه مقصد یافت نشد.' }

    const mvRes: any = await $fetch(apiUrl, {
      method: 'POST',
      headers,
      timeout: 5500,
      body: {
        using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
        methodCalls: [
          [
            'Email/set',
            {
              accountId,
              update: {
                [emailId]: { mailboxIds: { [targetId]: true } }
              }
            },
            'mv1'
          ]
        ]
      }
    })
    const mvResp = mvRes?.methodResponses?.[0]?.[1]
    if (mvResp?.notUpdated && mvResp.notUpdated[emailId]) {
      const reason = mvResp.notUpdated[emailId]?.description || mvResp.notUpdated[emailId]?.type || 'unknown'
      return { ok: false, error: `انتقال ایمیل توسط سرور رد شد: ${reason}` }
    }
    return { ok: true }
  } catch (err: any) {
    // Clear cache on transport error so next retry gets fresh session/roles
    jmapSessionCache.delete(cacheKey)
    return { ok: false, error: err?.message || 'اجرای عملیات روی ایمیل ناموفق بود.' }
  }
}

export async function sendEmailViaJmap(
  to: string,
  subject: string,
  textBody: string,
  fromEmail?: string,
  opts?: { cc?: string; bcc?: string; htmlBody?: string }
) {
  const cfg = await readMailConfigAsync()
  const user = fromEmail || cfg.primaryEmail
  const pass = getMailboxPassword(cfg, user)
  if (!cfg.jmapUrl || !user || !pass) {
    return { ok: false, error: `گذرواژه صندوق ${user} تنظیم نشده است.` }
  }

  const headers = {
    Authorization: buildAuthHeader(user, pass),
    'Content-Type': 'application/json'
  }

  try {
    const sessionUrl = cfg.jmapUrl.replace(/\/+$/, '') + '/session'
    const session: any = await $fetch(sessionUrl, { headers, timeout: 6000 })
    const accountId = session?.primaryAccounts?.['urn:ietf:params:jmap:mail']
    const apiUrl = session?.apiUrl || cfg.jmapUrl
    if (!accountId) return { ok: false, error: 'اکانت JMAP یافت نشد.' }

    const res: any = await $fetch(apiUrl, {
      method: 'POST',
      headers,
      timeout: 8000,
      body: {
        using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail', 'urn:ietf:params:jmap:submission'],
        methodCalls: [
          ['Mailbox/get', { accountId, properties: ['id', 'role'] }, 'mb1'],
          ['Identity/get', { accountId }, 'id1']
        ]
      }
    })

    const mailboxes = res?.methodResponses?.[0]?.[1]?.list || []
    const draftsMb = mailboxes.find((m: any) => m.role === 'drafts')?.id || mailboxes[0]?.id
    const sentMb = mailboxes.find((m: any) => m.role === 'sent')?.id
    const identityId = res?.methodResponses?.[1]?.[1]?.list?.[0]?.id

    if (!draftsMb || !identityId) {
      return { ok: false, error: 'صندوق ارسال یا هویت فرستنده در JMAP یافت نشد.' }
    }

    const parseAddr = (raw?: string) =>
      (raw || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((email) => ({ email }))

    const ccList = parseAddr(opts?.cc)
    const bccList = parseAddr(opts?.bcc)
    const senderName = cfg.mailboxConfigs?.[user]?.displayName || undefined

    const mailboxIds: Record<string, boolean> = { [draftsMb]: true }
    const sendRes: any = await $fetch(apiUrl, {
      method: 'POST',
      headers,
      timeout: 8000,
      body: {
        using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail', 'urn:ietf:params:jmap:submission'],
        methodCalls: [
          [
            'Email/set',
            {
              accountId,
              create: {
                draft1: {
                  mailboxIds,
                  from: [{ email: user, ...(senderName ? { name: senderName } : {}) }],
                  to: parseAddr(to),
                  ...(ccList.length ? { cc: ccList } : {}),
                  ...(bccList.length ? { bcc: bccList } : {}),
                  subject,
                  bodyValues: {
                    body1: { value: textBody, charset: 'utf-8' },
                    ...(opts?.htmlBody ? { html1: { value: opts.htmlBody, charset: 'utf-8' } } : {})
                  },
                  textBody: [{ partId: 'body1', type: 'text/plain' }],
                  ...(opts?.htmlBody ? { htmlBody: [{ partId: 'html1', type: 'text/html' }] } : {})
                }
              }
            },
            'e1'
          ],
          [
            'EmailSubmission/set',
            {
              accountId,
              create: {
                sub1: {
                  identityId,
                  emailId: '#draft1'
                }
              },
              onSuccessUpdateEmail: sentMb
                ? { '#sub1': { [`mailboxIds/${draftsMb}`]: null, [`mailboxIds/${sentMb}`]: true } }
                : undefined
            },
            's1'
          ]
        ]
      }
    })

    const created = sendRes?.methodResponses?.[1]?.[1]?.created?.sub1
    return { ok: Boolean(created), data: sendRes }
  } catch (err: any) {
    return { ok: false, error: err?.message || 'ارسال ایمیل ناموفق بود.' }
  }
}

export async function createStalwartMailbox(
  email: string,
  password: string,
  displayName?: string
): Promise<{ ok: boolean; alreadyExists?: boolean; error?: string }> {
  const localPart = email.split('@')[0]?.trim().toLowerCase()
  if (!localPart || !password) {
    return { ok: false, error: 'نام کاربری یا گذرواژه ایمیل نامعتبر است.' }
  }
  const cfg = await readMailConfigAsync()
  const jmapUrl = cfg.jmapUrl || 'https://mail.chapenajm.com/jmap'
  const adminUser = process.env.STALWART_ADMIN_USER || 'admin@chapenajm.com'
  const adminPass = process.env.STALWART_ADMIN_PASS || '3vt8YPMBNtHtEpFk'
  const authHeader = 'Basic ' + Buffer.from(`${adminUser}:${adminPass}`).toString('base64')

  try {
    const queryRes = await $fetch<any>(jmapUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader
      },
      body: {
        using: ['urn:ietf:params:jmap:core'],
        methodCalls: [['x:Account/query', { filter: { name: localPart }, limit: 1 }, 'q0']]
      },
      timeout: 8000
    })

    const existingIds: string[] = queryRes?.methodResponses?.[0]?.[1]?.ids || []
    if (existingIds.length > 0) {
      return { ok: true, alreadyExists: true }
    }

    const createRes = await $fetch<any>(jmapUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader
      },
      body: {
        using: ['urn:ietf:params:jmap:core'],
        methodCalls: [
          [
            'x:Account/set',
            {
              create: {
                m1: {
                  '@type': 'User',
                  name: localPart,
                  domainId: 'b',
                  description: displayName || localPart,
                  locale: 'fa-IR',
                  timeZone: 'Asia/Tehran',
                  roles: { '@type': 'User' },
                  permissions: { '@type': 'Inherit' },
                  encryptionAtRest: { '@type': 'Disabled' },
                  credentials: {
                    '0': { '@type': 'Password', secret: password }
                  }
                }
              }
            },
            'c0'
          ]
        ]
      },
      timeout: 8000
    })

    const created = createRes?.methodResponses?.[0]?.[1]?.created?.m1
    if (created?.id) {
      return { ok: true }
    }
    const errObj = createRes?.methodResponses?.[0]?.[1]?.notCreated?.m1
    return { ok: false, error: errObj?.description || 'خطا در ساخت صندوق روی سرور ایمیل' }
  } catch (err: any) {
    return { ok: false, error: err?.message || 'خطا در ارتباط با سرور ایمیل' }
  }
}
