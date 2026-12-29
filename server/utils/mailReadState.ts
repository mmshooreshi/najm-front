// server/utils/mailReadState.ts
import fs from 'node:fs'
import path from 'node:path'

export interface MailboxReadOverride {
  read: string[]
  unread: string[]
}

export interface MailReadStateDoc {
  updatedAt: string
  // adminKey (lowercased email or id) -> mailbox -> { read, unread }
  users: Record<string, Record<string, MailboxReadOverride>>
}

export type MailboxTier = 'personal' | 'shared' | 'system'

export const SHARED_MAILBOXES = ['info@chapenajm.com', 'sales@chapenajm.com']
export const SYSTEM_MAILBOXES = ['noreply@chapenajm.com', 'postmaster@chapenajm.com']

const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'
const PB_SUPERUSER_TOKEN =
  process.env.PB_SUPERUSER_TOKEN ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'
const PB_SLUG = 'mail-read-state'
const LOCAL_PATH = path.resolve(process.cwd(), '.data', 'mail_read_state.json')
const MAX_IDS_PER_MAILBOX = 500

export function classifyMailbox(mailbox: string): MailboxTier {
  const mb = String(mailbox || '').trim().toLowerCase()
  if (SHARED_MAILBOXES.includes(mb)) return 'shared'
  if (SYSTEM_MAILBOXES.includes(mb)) return 'system'
  return 'personal'
}

export function isSharedOrSystemMailbox(mailbox: string): boolean {
  const tier = classifyMailbox(mailbox)
  return tier === 'shared' || tier === 'system'
}

function emptyDoc(): MailReadStateDoc {
  return { updatedAt: new Date().toISOString(), users: {} }
}

function normalizeDoc(raw: any): MailReadStateDoc {
  if (!raw || typeof raw !== 'object' || !raw.users || typeof raw.users !== 'object') {
    return emptyDoc()
  }
  return {
    updatedAt: raw.updatedAt || new Date().toISOString(),
    users: raw.users
  }
}

let stateCache: { value: MailReadStateDoc; expiresAt: number } | null = null
const CACHE_TTL_MS = 10_000

function readLocal(): MailReadStateDoc {
  try {
    if (fs.existsSync(LOCAL_PATH)) {
      return normalizeDoc(JSON.parse(fs.readFileSync(LOCAL_PATH, 'utf-8')))
    }
  } catch {}
  return emptyDoc()
}

function writeLocal(doc: MailReadStateDoc) {
  try {
    const dir = path.dirname(LOCAL_PATH)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(LOCAL_PATH, JSON.stringify(doc, null, 2), 'utf-8')
  } catch {}
}

export async function readMailReadStateAsync(bypassCache = false): Promise<MailReadStateDoc> {
  if (!bypassCache && stateCache && Date.now() < stateCache.expiresAt) {
    return stateCache.value
  }
  try {
    const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      query: { filter: `slug="${PB_SLUG}"`, perPage: 5 },
      timeout: 3000
    }).catch(() => null)
    const item = res?.items?.[0]
    if (item?.uiData) {
      let data = item.uiData
      if (typeof data === 'string') {
        try { data = JSON.parse(data) } catch {}
      }
      if (data && typeof data === 'object') {
        const doc = normalizeDoc(data)
        stateCache = { value: doc, expiresAt: Date.now() + CACHE_TTL_MS }
        writeLocal(doc)
        return doc
      }
    }
  } catch {}
  const local = readLocal()
  stateCache = { value: local, expiresAt: Date.now() + 3_000 }
  return local
}

export async function saveMailReadStateAsync(doc: MailReadStateDoc): Promise<MailReadStateDoc> {
  const next: MailReadStateDoc = {
    updatedAt: new Date().toISOString(),
    users: doc.users || {}
  }
  writeLocal(next)
  stateCache = { value: next, expiresAt: Date.now() + CACHE_TTL_MS }

  try {
    const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      query: { filter: `slug="${PB_SLUG}"`, perPage: 5 },
      timeout: 4000
    }).catch(() => null)
    const items = Array.isArray(res?.items) ? res.items : []
    const existing = items[0]
    if (existing?.id) {
      await $fetch(`${PB_SERVER_URL}/api/collections/pages/records/${existing.id}`, {
        method: 'PATCH',
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        body: { uiData: next, title: 'Mail Per-User Read State' },
        timeout: 4000
      })
    } else {
      await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
        method: 'POST',
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        body: { slug: PB_SLUG, title: 'Mail Per-User Read State', uiData: next },
        timeout: 4000
      })
    }
  } catch (err) {
    console.error('[MailReadState] PocketBase sync failed:', err)
  }

  return next
}

export async function getUserMailboxOverrides(
  adminKey: string,
  mailbox: string
): Promise<MailboxReadOverride> {
  const aKey = String(adminKey || '').trim().toLowerCase()
  const mKey = String(mailbox || '').trim().toLowerCase()
  if (!aKey || !mKey) return { read: [], unread: [] }
  const doc = await readMailReadStateAsync()
  const ov = doc.users?.[aKey]?.[mKey]
  return {
    read: Array.isArray(ov?.read) ? ov.read : [],
    unread: Array.isArray(ov?.unread) ? ov.unread : []
  }
}

export async function setUserMailboxReadOverride(
  adminKey: string,
  mailbox: string,
  messageId: string,
  isRead: boolean
): Promise<MailboxReadOverride> {
  const aKey = String(adminKey || '').trim().toLowerCase()
  const mKey = String(mailbox || '').trim().toLowerCase()
  const msgId = String(messageId || '').trim()
  if (!aKey || !mKey || !msgId) return { read: [], unread: [] }

  const doc = await readMailReadStateAsync(true)
  if (!doc.users[aKey]) doc.users[aKey] = {}
  const current = doc.users[aKey][mKey] || { read: [], unread: [] }

  const readSet = new Set(Array.isArray(current.read) ? current.read : [])
  const unreadSet = new Set(Array.isArray(current.unread) ? current.unread : [])

  if (isRead) {
    readSet.add(msgId)
    unreadSet.delete(msgId)
  } else {
    unreadSet.add(msgId)
    readSet.delete(msgId)
  }

  const next: MailboxReadOverride = {
    read: Array.from(readSet).slice(-MAX_IDS_PER_MAILBOX),
    unread: Array.from(unreadSet).slice(-MAX_IDS_PER_MAILBOX)
  }
  doc.users[aKey][mKey] = next
  await saveMailReadStateAsync(doc)
  return next
}

export function applyOverridesToInboxResult<T extends { folders?: any[]; messages?: any[] }>(
  result: T,
  overrides: MailboxReadOverride,
  folderRole: string
): T {
  if (!result || folderRole === 'drafts') return result
  const readSet = new Set(overrides.read || [])
  const unreadSet = new Set(overrides.unread || [])
  if (readSet.size === 0 && unreadSet.size === 0) return result

  const messages = Array.isArray(result.messages) ? result.messages : []
  let serverUnread = 0
  let effectiveUnread = 0
  const nextMessages = messages.map((m) => {
    const srv = Boolean(m?.unread)
    if (srv) serverUnread++
    const eff = readSet.has(m?.id) ? false : unreadSet.has(m?.id) ? true : srv
    if (eff) effectiveUnread++
    return eff === srv ? m : { ...m, unread: eff }
  })

  const nextFolders = Array.isArray(result.folders)
    ? result.folders.map((f) => {
        if (f?.role !== folderRole) return f
        const total = Number(f.total || 0)
        const baseUnread = Math.max(0, Number(f.unread || 0))
        const nextUnread =
          messages.length >= total
            ? effectiveUnread
            : Math.max(0, baseUnread + (effectiveUnread - serverUnread))
        return { ...f, unread: nextUnread }
      })
    : result.folders

  return {
    ...result,
    messages: nextMessages,
    folders: nextFolders
  }
}
