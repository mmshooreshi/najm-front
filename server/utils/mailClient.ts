// server/utils/mailClient.ts
import fs from 'node:fs'
import path from 'node:path'

export interface MailboxOverride {
  password?: string
  displayName?: string
  signature?: string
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
    mailboxConfigs: mergedOverrides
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

export async function readMailConfigAsync(): Promise<MailSystemConfig> {
  const local = readMailConfig()
  try {
    const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
      query: { filter: `slug="${PB_MAIL_SLUG}"`, perPage: 1 },
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      timeout: 3500
    })
    const rec = res?.items?.[0]
    if (rec?.uiData && typeof rec.uiData === 'object') {
      const remote: MailSystemConfig = {
        ...DEFAULT_MAIL_CONFIG,
        ...rec.uiData,
        mailboxes: Array.isArray(rec.uiData.mailboxes) && rec.uiData.mailboxes.length > 0 ? rec.uiData.mailboxes : DEFAULT_MAIL_CONFIG.mailboxes,
        mailboxConfigs: rec.uiData.mailboxConfigs || {}
      }
      // Keep local lambda cache warm without losing remote fields
      try {
        const dir = path.dirname(CONFIG_PATH)
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
        fs.writeFileSync(CONFIG_PATH, JSON.stringify(remote, null, 2), 'utf-8')
      } catch {}
      return remote
    }
  } catch {}
  return local
}

export async function writeMailConfigAsync(cfg: Partial<MailSystemConfig>): Promise<MailSystemConfig> {
  // Always read authoritative PocketBase state first so partial updates (e.g. a single mailbox's displayName/password)
  // never overwrite or wipe out previously saved passwords on ephemeral serverless lambdas.
  const current = await readMailConfigAsync()
  const next = writeMailConfig(cfg, current)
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

export async function fetchInboxViaJmap(mailboxEmail?: string, limit = 25) {
  const cfg = await readMailConfigAsync()
  const user = mailboxEmail || cfg.primaryEmail
  const pass = getMailboxPassword(cfg, user)
  if (!cfg.jmapUrl || !user || !pass) {
    return {
      ok: false,
      configured: false,
      error: `گذرواژه صندوق ${user} هنوز تنظیم نشده است.`,
      messages: []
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
      return { ok: false, configured: true, error: 'اکانت JMAP یافت نشد.', messages: [] }
    }

    const queryRes: any = await $fetch(apiUrl, {
      method: 'POST',
      headers,
      timeout: 7000,
      body: {
        using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
        methodCalls: [
          ['Email/query', { accountId, sort: [{ property: 'receivedAt', isAscending: false }], limit }, 'q1'],
          [
            'Email/get',
            {
              accountId,
              '#ids': { resultOf: 'q1', name: 'Email/query', path: '/ids' },
              properties: ['id', 'subject', 'from', 'to', 'cc', 'receivedAt', 'preview', 'keywords', 'textBody', 'bodyValues'],
              fetchTextBodyValues: true
            },
            'g1'
          ]
        ]
      }
    })

    const list = queryRes?.methodResponses?.[1]?.[1]?.list || []
    const messages = list.map((m: any) => {
      const partId = m.textBody?.[0]?.partId
      const fullText = (partId && m.bodyValues?.[partId]?.value) || m.preview || ''
      return {
        id: m.id,
        subject: m.subject || '(بدون موضوع)',
        from: m.from?.[0]?.name || m.from?.[0]?.email || 'ناشناس',
        fromEmail: m.from?.[0]?.email || '',
        to: m.to?.map((t: any) => t.email).join(', ') || user,
        cc: m.cc?.map((c: any) => c.email).join(', ') || '',
        receivedAt: m.receivedAt,
        preview: m.preview || '',
        body: fullText,
        unread: !m.keywords?.['$seen']
      }
    })

    return { ok: true, configured: true, messages }
  } catch (err: any) {
    return {
      ok: false,
      configured: true,
      error: err?.message || 'خطا در اتصال به سرور Stalwart JMAP',
      messages: []
    }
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
