// server/utils/botDirectory.ts
import fs from 'node:fs'
import path from 'node:path'

export type BotAccessStatus = 'pending' | 'approved' | 'blocked'

export interface BotChatPermissions {
  stats: boolean
  leads: boolean
  leadActions: boolean
  users: boolean
  mail: boolean
  notify: boolean
}

export interface BotChatRecord {
  key: string // `${platform}:${chatId}`
  platform: 'telegram' | 'bale'
  chatId: string
  type: 'private' | 'group' | 'supergroup' | 'channel' | string
  title: string
  firstName?: string
  lastName?: string
  username?: string
  access: BotAccessStatus
  permissions: BotChatPermissions
  linkedAdminId?: string
  linkedAdminEmail?: string
  linkedAdminName?: string
  messageCount: number
  commandCount: number
  callbackCount: number
  dailyStats: Record<string, number> // YYYY-MM-DD (Tehran) -> count
  firstSeenAt: string
  lastSeenAt: string
  lastText?: string
  note?: string
}

export interface BotActivityEvent {
  ts: string
  platform: 'telegram' | 'bale'
  chatId: string
  displayName: string
  username?: string
  kind: 'command' | 'message' | 'callback' | 'channel_post' | 'member'
  text: string
  allowed: boolean
}

export interface BotDirectoryDoc {
  updatedAt: string
  chats: BotChatRecord[]
  events: BotActivityEvent[]
}

const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'
const PB_SUPERUSER_TOKEN =
  process.env.PB_SUPERUSER_TOKEN ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'
const PB_DIRECTORY_SLUG = 'bot-directory'
const DIRECTORY_PATH = path.resolve(process.cwd(), '.data', 'bot_directory.json')

export const DEFAULT_CHAT_PERMISSIONS: BotChatPermissions = {
  stats: true,
  leads: true,
  leadActions: true,
  users: false,
  mail: false,
  notify: false
}

export const FULL_CHAT_PERMISSIONS: BotChatPermissions = {
  stats: true,
  leads: true,
  leadActions: true,
  users: true,
  mail: true,
  notify: true
}

export function getTehranDateKey(isoOrDate: Date | string = new Date()): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(d)
    const y = parts.find((p) => p.type === 'year')?.value || '2026'
    const m = parts.find((p) => p.type === 'month')?.value || '01'
    const day = parts.find((p) => p.type === 'day')?.value || '01'
    return `${y}-${m}-${day}`
  } catch {
    return d.toISOString().slice(0, 10)
  }
}

export function makeChatKey(platform: 'telegram' | 'bale', chatId: string | number): string {
  return `${platform}:${String(chatId).trim()}`
}

function emptyDoc(): BotDirectoryDoc {
  return { updatedAt: new Date().toISOString(), chats: [], events: [] }
}

function normalizeDoc(raw: any): BotDirectoryDoc {
  if (!raw || typeof raw !== 'object') return emptyDoc()
  const chats: BotChatRecord[] = Array.isArray(raw.chats)
    ? raw.chats
        .filter((c: any) => c && c.chatId)
        .map((c: any) => ({
          key: c.key || makeChatKey(c.platform === 'bale' ? 'bale' : 'telegram', c.chatId),
          platform: c.platform === 'bale' ? 'bale' : 'telegram',
          chatId: String(c.chatId).trim(),
          type: String(c.type || 'private'),
          title: String(c.title || c.firstName || c.username || c.chatId),
          firstName: c.firstName || undefined,
          lastName: c.lastName || undefined,
          username: c.username || undefined,
          access: (['pending', 'approved', 'blocked'].includes(c.access) ? c.access : 'pending') as BotAccessStatus,
          permissions: {
            ...DEFAULT_CHAT_PERMISSIONS,
            ...(c.permissions && typeof c.permissions === 'object' ? c.permissions : {})
          },
          linkedAdminId: c.linkedAdminId || undefined,
          linkedAdminEmail: c.linkedAdminEmail || undefined,
          linkedAdminName: c.linkedAdminName || undefined,
          messageCount: Number(c.messageCount) || 0,
          commandCount: Number(c.commandCount) || 0,
          callbackCount: Number(c.callbackCount) || 0,
          dailyStats: c.dailyStats && typeof c.dailyStats === 'object' ? c.dailyStats : {},
          firstSeenAt: c.firstSeenAt || c.lastSeenAt || new Date().toISOString(),
          lastSeenAt: c.lastSeenAt || new Date().toISOString(),
          lastText: c.lastText || undefined,
          note: c.note || undefined
        }))
    : []
  const events: BotActivityEvent[] = Array.isArray(raw.events) ? raw.events.slice(0, 120) : []
  return {
    updatedAt: raw.updatedAt || new Date().toISOString(),
    chats,
    events
  }
}

let dirCache: { value: BotDirectoryDoc; expiresAt: number } | null = null
const DIR_CACHE_TTL_MS = 10_000

function readLocalDirectory(): BotDirectoryDoc {
  try {
    if (fs.existsSync(DIRECTORY_PATH)) {
      return normalizeDoc(JSON.parse(fs.readFileSync(DIRECTORY_PATH, 'utf-8')))
    }
  } catch {}
  return emptyDoc()
}

function writeLocalDirectory(doc: BotDirectoryDoc) {
  try {
    const dir = path.dirname(DIRECTORY_PATH)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(DIRECTORY_PATH, JSON.stringify(doc, null, 2), 'utf-8')
  } catch {}
}

export async function readBotDirectoryAsync(bypassCache = false): Promise<BotDirectoryDoc> {
  if (!bypassCache && dirCache && Date.now() < dirCache.expiresAt) {
    return dirCache.value
  }
  try {
    const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      query: { filter: `slug="${PB_DIRECTORY_SLUG}"`, perPage: 5 },
      timeout: 3500
    }).catch(() => null)
    const item = res?.items?.[0]
    if (item?.uiData) {
      let data = item.uiData
      if (typeof data === 'string') {
        try { data = JSON.parse(data) } catch {}
      }
      if (data && typeof data === 'object') {
        const doc = normalizeDoc(data)
        dirCache = { value: doc, expiresAt: Date.now() + DIR_CACHE_TTL_MS }
        writeLocalDirectory(doc)
        return doc
      }
    }
  } catch {}
  const local = readLocalDirectory()
  dirCache = { value: local, expiresAt: Date.now() + 3_000 }
  return local
}

export async function saveBotDirectoryAsync(doc: BotDirectoryDoc): Promise<BotDirectoryDoc> {
  const next: BotDirectoryDoc = {
    updatedAt: new Date().toISOString(),
    chats: doc.chats.slice(0, 300),
    events: doc.events.slice(0, 120)
  }
  writeLocalDirectory(next)
  dirCache = { value: next, expiresAt: Date.now() + DIR_CACHE_TTL_MS }

  try {
    const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      query: { filter: `slug="${PB_DIRECTORY_SLUG}"`, perPage: 5 },
      timeout: 4500
    }).catch(() => null)
    const items = Array.isArray(res?.items) ? res.items : []
    const existing = items[0]
    if (existing?.id) {
      await $fetch(`${PB_SERVER_URL}/api/collections/pages/records/${existing.id}`, {
        method: 'PATCH',
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        body: { uiData: next, title: 'Bot Directory & Stats' },
        timeout: 4500
      })
      for (const dup of items.slice(1)) {
        if (dup?.id) {
          await $fetch(`${PB_SERVER_URL}/api/collections/pages/records/${dup.id}`, {
            method: 'DELETE',
            headers: { Authorization: PB_SUPERUSER_TOKEN },
            timeout: 2500
          }).catch(() => {})
        }
      }
    } else {
      await $fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
        method: 'POST',
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        body: { slug: PB_DIRECTORY_SLUG, title: 'Bot Directory & Stats', uiData: next },
        timeout: 4500
      })
    }
  } catch (err) {
    console.error('[BotDirectory] Failed to sync to PocketBase:', err)
  }

  return next
}

export interface IncomingBotInteraction {
  platform: 'telegram' | 'bale'
  chat: {
    id: string | number
    type?: string
    title?: string
    first_name?: string
    last_name?: string
    username?: string
  }
  from?: {
    id?: string | number
    first_name?: string
    last_name?: string
    username?: string
  }
  kind: BotActivityEvent['kind']
  text?: string
  autoApprove?: boolean
  allowed: boolean
}

export async function recordBotInteraction(input: IncomingBotInteraction): Promise<BotChatRecord> {
  const chatId = String(input.chat?.id ?? '').trim()
  const platform = input.platform
  const key = makeChatKey(platform, chatId)
  const nowIso = new Date().toISOString()
  const dayKey = getTehranDateKey(nowIso)

  const doc = await readBotDirectoryAsync(true)
  let record = doc.chats.find((c) => c.key === key)

  const derivedTitle =
    input.chat?.title ||
    [input.chat?.first_name, input.chat?.last_name].filter(Boolean).join(' ') ||
    [input.from?.first_name, input.from?.last_name].filter(Boolean).join(' ') ||
    input.chat?.username ||
    input.from?.username ||
    chatId

  const previewText = String(input.text || '').replace(/\s+/g, ' ').trim().slice(0, 120)

  if (!record) {
    record = {
      key,
      platform,
      chatId,
      type: String(input.chat?.type || 'private'),
      title: derivedTitle,
      firstName: input.chat?.first_name || input.from?.first_name || undefined,
      lastName: input.chat?.last_name || input.from?.last_name || undefined,
      username: input.chat?.username || input.from?.username || undefined,
      access: input.autoApprove ? 'approved' : 'pending',
      permissions: input.autoApprove ? { ...FULL_CHAT_PERMISSIONS } : { ...DEFAULT_CHAT_PERMISSIONS },
      messageCount: 1,
      commandCount: input.kind === 'command' ? 1 : 0,
      callbackCount: input.kind === 'callback' ? 1 : 0,
      dailyStats: { [dayKey]: 1 },
      firstSeenAt: nowIso,
      lastSeenAt: nowIso,
      lastText: previewText || undefined
    }
    doc.chats.unshift(record)
  } else {
    if (derivedTitle) record.title = derivedTitle
    if (input.chat?.type) record.type = String(input.chat.type)
    if (input.chat?.first_name || input.from?.first_name) {
      record.firstName = input.chat?.first_name || input.from?.first_name
    }
    if (input.chat?.last_name || input.from?.last_name) {
      record.lastName = input.chat?.last_name || input.from?.last_name
    }
    if (input.chat?.username || input.from?.username) {
      record.username = input.chat?.username || input.from?.username
    }
    if (input.autoApprove && record.access === 'pending') {
      record.access = 'approved'
      record.permissions = { ...FULL_CHAT_PERMISSIONS }
    }
    record.messageCount = (record.messageCount || 0) + 1
    if (input.kind === 'command') record.commandCount = (record.commandCount || 0) + 1
    if (input.kind === 'callback') record.callbackCount = (record.callbackCount || 0) + 1
    if (!record.dailyStats) record.dailyStats = {}
    record.dailyStats[dayKey] = (record.dailyStats[dayKey] || 0) + 1
    // Keep only last 35 days in dailyStats to keep payload compact
    const sortedDays = Object.keys(record.dailyStats).sort()
    if (sortedDays.length > 35) {
      for (const oldKey of sortedDays.slice(0, sortedDays.length - 35)) {
        delete record.dailyStats[oldKey]
      }
    }
    record.lastSeenAt = nowIso
    if (previewText) record.lastText = previewText
  }

  doc.events.unshift({
    ts: nowIso,
    platform,
    chatId,
    displayName: record.title,
    username: record.username,
    kind: input.kind,
    text: previewText || input.kind,
    allowed: input.allowed
  })
  if (doc.events.length > 120) {
    doc.events = doc.events.slice(0, 120)
  }

  await saveBotDirectoryAsync(doc)
  return record
}

export function extractChatFromUpdate(body: any): {
  chat: IncomingBotInteraction['chat'] | null
  from: IncomingBotInteraction['from'] | undefined
  kind: BotActivityEvent['kind']
  text: string
} {
  if (body?.message?.chat?.id !== undefined) {
    const t = String(body.message.text || '').trim()
    return {
      chat: body.message.chat,
      from: body.message.from,
      kind: t.startsWith('/') ? 'command' : 'message',
      text: t || (body.message.photo ? '[تصویر]' : body.message.document ? '[فایل]' : '[پیام]')
    }
  }
  if (body?.edited_message?.chat?.id !== undefined) {
    const t = String(body.edited_message.text || '').trim()
    return {
      chat: body.edited_message.chat,
      from: body.edited_message.from,
      kind: 'message',
      text: t || '[ویرایش پیام]'
    }
  }
  if (body?.callback_query?.message?.chat?.id !== undefined) {
    return {
      chat: body.callback_query.message.chat,
      from: body.callback_query.from,
      kind: 'callback',
      text: String(body.callback_query.data || '[دکمه]')
    }
  }
  if (body?.channel_post?.chat?.id !== undefined) {
    const t = String(body.channel_post.text || body.channel_post.caption || '').trim()
    return {
      chat: body.channel_post.chat,
      from: undefined,
      kind: 'channel_post',
      text: t || '[پست کانال]'
    }
  }
  if (body?.my_chat_member?.chat?.id !== undefined) {
    const st = body.my_chat_member?.new_chat_member?.status || ''
    return {
      chat: body.my_chat_member.chat,
      from: body.my_chat_member.from,
      kind: 'member',
      text: `وضعیت عضویت: ${st}`
    }
  }
  return { chat: null, from: undefined, kind: 'message', text: '' }
}
