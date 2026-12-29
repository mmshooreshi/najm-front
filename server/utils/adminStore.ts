// server/utils/adminStore.ts
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import PocketBase from 'pocketbase'
import { NAJM_STAFF_DIRECTORY, type DashRoleId } from '~/utils/dashRoles'
import {
  buildDefaultPermissionsForRole,
  normalizePermissions,
  getModuleLabelByRoute,
  WEEKDAYS_FA,
  type DashPermissionsMap
} from '~/utils/adminPermissions'
import { hashPasswordLocal } from '~/server/utils/adminAuth'

const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'
const PB_SUPERUSER_TOKEN =
  process.env.PB_SUPERUSER_TOKEN ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'

const DIRECTORY_SLUG = 'admin-directory'
const ACTIVITY_SLUG = 'admin-activity'
const DATA_DIR = path.resolve(process.cwd(), '.data')
const DIRECTORY_FILE = path.join(DATA_DIR, 'admin_directory.json')
const ACTIVITY_FILE = path.join(DATA_DIR, 'admin_activity.json')

export interface AdminAccount {
  id: string
  pbUserId?: string
  name: string
  title: string
  email: string
  phone: string
  role: DashRoleId
  roleLabel?: string
  isSuperAdmin: boolean
  active: boolean
  showOnContact?: boolean
  mailboxAddress?: string
  telegramChatId?: string
  sharedMailAccess?: boolean
  allowedMailboxes?: string[]
  permissions: DashPermissionsMap
  passwordHash?: string
  createdAt: string
  updatedAt: string
  lastLoginAt?: string | null
  lastSeenAt?: string | null
  lastSection?: string | null
  loginCount: number
  notes?: string
}

export type PublicAdminAccount = Omit<AdminAccount, 'passwordHash'>

export type ActivityEventType =
  | 'login'
  | 'section_visit'
  | 'impersonate_start'
  | 'impersonate_end'
  | 'admin_created'
  | 'admin_updated'
  | 'admin_deleted'
  | 'password_changed'

export interface AdminActivityEvent {
  id: string
  type: ActivityEventType
  adminId: string
  adminName: string
  adminEmail: string
  role: DashRoleId
  section?: string
  sectionLabel?: string
  detail?: string
  actorName?: string
  actorEmail?: string
  ip?: string
  userAgent?: string
  ts: string
  weekday: number // JS day: 0=Sun..6=Sat
}

export interface AdminDirectoryDoc {
  updatedAt: string
  admins: AdminAccount[]
}

export interface AdminActivityDoc {
  updatedAt: string
  events: AdminActivityEvent[]
}

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
  } catch {}
}

function readLocalJson<T>(filePath: string): T | null {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T
    }
  } catch {}
  return null
}

function writeLocalJson(filePath: string, data: any) {
  try {
    ensureDataDir()
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8')
  } catch {}
}

async function fetchPbPageDoc<T>(slug: string): Promise<{ data: T | null; reachable: boolean }> {
  try {
    const filter = encodeURIComponent(`slug="${slug}"`)
    const res = await fetch(
      `${PB_SERVER_URL}/api/collections/pages/records?filter=${filter}&perPage=5`,
      {
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        signal: AbortSignal.timeout(2500)
      }
    )
    if (!res.ok) return { data: null, reachable: res.status < 500 }
    const json = await res.json()
    const item = json?.items?.[0]
    if (!item?.uiData) return { data: null, reachable: true }
    return { data: item.uiData as T, reachable: true }
  } catch {
    return { data: null, reachable: false }
  }
}

async function savePbPageDoc(slug: string, uiData: any): Promise<boolean> {
  try {
    const filter = encodeURIComponent(`slug="${slug}"`)
    const listRes = await fetch(
      `${PB_SERVER_URL}/api/collections/pages/records?filter=${filter}&perPage=10`,
      {
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        signal: AbortSignal.timeout(5000)
      }
    )
    if (!listRes.ok) return false
    const listJson = await listRes.json()
    const items = listJson?.items || []

    if (items.length > 0) {
      const targetId = items[0].id
      const patchRes = await fetch(`${PB_SERVER_URL}/api/collections/pages/records/${targetId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: PB_SUPERUSER_TOKEN
        },
        body: JSON.stringify({ slug, uiData }),
        signal: AbortSignal.timeout(6000)
      })
      // Clean up duplicates proactively
      for (const dup of items.slice(1)) {
        await fetch(`${PB_SERVER_URL}/api/collections/pages/records/${dup.id}`, {
          method: 'DELETE',
          headers: { Authorization: PB_SUPERUSER_TOKEN },
          signal: AbortSignal.timeout(4000)
        }).catch(() => {})
      }
      return patchRes.ok
    } else {
      const createRes = await fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: PB_SUPERUSER_TOKEN
        },
        body: JSON.stringify({ slug, title: slug, uiData }),
        signal: AbortSignal.timeout(6000)
      })
      return createRes.ok
    }
  } catch {
    return false
  }
}

const STAFF_EMAIL_MAP: Record<string, { email: string; mailboxAddress: string; legacyEmails?: string[] }> = {
  masoud: {
    email: 'admin@chapenajm.com',
    mailboxAddress: 'm.tavangar@chapenajm.com',
    legacyEmails: ['info@chapenajm.com']
  },
  shooreshi: {
    email: 'shooreshi@chapenajm.com',
    mailboxAddress: 'shooreshi@chapenajm.com'
  },
  'h.safari': {
    email: 'h.safari@chapenajm.com',
    mailboxAddress: 'h.safari@chapenajm.com'
  },
  'saeed-dt': {
    email: 's.tavangar@chapenajm.com',
    mailboxAddress: 's.tavangar@chapenajm.com',
    legacyEmails: ['saeed-dt@chapenajm.com']
  },
  chahi: {
    email: 'chahi@chapenajm.com',
    mailboxAddress: 'chahi@chapenajm.com',
    legacyEmails: ['shahi@chapenajm.com']
  },
  shahi: {
    email: 'chahi@chapenajm.com',
    mailboxAddress: 'chahi@chapenajm.com',
    legacyEmails: ['shahi@chapenajm.com']
  },
  vojdani: {
    email: 's.vojdani@chapenajm.com',
    mailboxAddress: 's.vojdani@chapenajm.com',
    legacyEmails: ['vojdani@chapenajm.com']
  },
  rahmanpour: {
    email: 'rahmanpour@chapenajm.com',
    mailboxAddress: 'rahmanpour@chapenajm.com'
  },
  piri: {
    email: 'piri@chapenajm.com',
    mailboxAddress: 'piri@chapenajm.com'
  },
  keleidary: {
    email: 'keleidary@chapenajm.com',
    mailboxAddress: 'keleidary@chapenajm.com',
    legacyEmails: ['kalheidari@chapenajm.com']
  },
  kalheidari: {
    email: 'keleidary@chapenajm.com',
    mailboxAddress: 'keleidary@chapenajm.com',
    legacyEmails: ['kalheidari@chapenajm.com']
  },
  rahmani: {
    email: 'rahmani@chapenajm.com',
    mailboxAddress: 'rahmani@chapenajm.com'
  },
  berahmandpour: {
    email: 'berahmandpour@chapenajm.com',
    mailboxAddress: 'berahmandpour@chapenajm.com',
    legacyEmails: ['barahmand@chapenajm.com']
  },
  barahmand: {
    email: 'berahmandpour@chapenajm.com',
    mailboxAddress: 'berahmandpour@chapenajm.com',
    legacyEmails: ['barahmand@chapenajm.com']
  },
  hasanpour: {
    email: 'hasanpour@chapenajm.com',
    mailboxAddress: 'hasanpour@chapenajm.com'
  }
}

function buildSeedAdmins(): AdminAccount[] {
  const now = new Date().toISOString()
  return NAJM_STAFF_DIRECTORY.map((staff) => {
    const isOwner = staff.role === 'owner'
    const mapped = STAFF_EMAIL_MAP[staff.id]
    const email = mapped?.email || (isOwner ? 'admin@chapenajm.com' : `${staff.id}@chapenajm.com`)
    const mailboxAddress = mapped?.mailboxAddress || (isOwner ? 'm.tavangar@chapenajm.com' : `${staff.id}@chapenajm.com`)
    return {
      id: staff.id,
      name: staff.name,
      title: staff.title,
      email,
      phone: staff.phone,
      role: staff.role,
      isSuperAdmin: isOwner,
      active: true,
      mailboxAddress,
      permissions: buildDefaultPermissionsForRole(staff.role),
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
      lastSeenAt: null,
      lastSection: null,
      loginCount: 0,
      notes: ''
    }
  })
}

function reconcileStaffEmails(admins: AdminAccount[]): { list: AdminAccount[]; changed: boolean } {
  let changed = false
  const list = admins.map((a) => {
    const permissions = normalizePermissions(a.permissions, a.role)
    const mapped = STAFF_EMAIL_MAP[a.id]
    if (!mapped) {
      return { ...a, permissions }
    }
    const currentEmail = (a.email || '').trim().toLowerCase()
    const currentMailbox = (a.mailboxAddress || '').trim().toLowerCase()
    const legacySet = new Set((mapped.legacyEmails || []).map(e => e.toLowerCase()))

    let nextEmail = a.email
    if (!currentEmail || legacySet.has(currentEmail)) {
      nextEmail = mapped.email
      changed = true
    }

    let nextMailbox = a.mailboxAddress
    if (!currentMailbox || legacySet.has(currentMailbox)) {
      nextMailbox = mapped.mailboxAddress
      changed = true
    }

    return {
      ...a,
      email: nextEmail,
      mailboxAddress: nextMailbox,
      permissions
    }
  })
  return { list, changed }
}

export function sanitizeAdmin(admin: AdminAccount): PublicAdminAccount {
  const { passwordHash, ...rest } = admin
  return {
    ...rest,
    permissions: normalizePermissions(rest.permissions, rest.role)
  }
}

let adminDirectoryCache: { doc: AdminDirectoryDoc; expiresAt: number } | null = null
const ADMIN_DIR_CACHE_TTL_MS = 30_000

export async function readAdminDirectory(): Promise<AdminDirectoryDoc> {
  if (adminDirectoryCache && Date.now() < adminDirectoryCache.expiresAt) {
    return adminDirectoryCache.doc
  }

  const { data: remote, reachable } = await fetchPbPageDoc<AdminDirectoryDoc>(DIRECTORY_SLUG)
  if (remote && Array.isArray(remote.admins) && remote.admins.length > 0) {
    const { list, changed } = reconcileStaffEmails(remote.admins)
    const normalized: AdminDirectoryDoc = {
      updatedAt: changed ? new Date().toISOString() : (remote.updatedAt || new Date().toISOString()),
      admins: list
    }
    adminDirectoryCache = { doc: normalized, expiresAt: Date.now() + ADMIN_DIR_CACHE_TTL_MS }
    writeLocalJson(DIRECTORY_FILE, normalized)
    if (changed) {
      void savePbPageDoc(DIRECTORY_SLUG, normalized).catch(() => {})
    }
    return normalized
  }

  const local = readLocalJson<AdminDirectoryDoc>(DIRECTORY_FILE)
  if (local && Array.isArray(local.admins) && local.admins.length > 0) {
    const { list, changed } = reconcileStaffEmails(local.admins)
    const normalized: AdminDirectoryDoc = {
      updatedAt: changed ? new Date().toISOString() : (local.updatedAt || new Date().toISOString()),
      admins: list
    }
    adminDirectoryCache = { doc: normalized, expiresAt: Date.now() + (reachable ? ADMIN_DIR_CACHE_TTL_MS : 5_000) }
    if (changed) {
      writeLocalJson(DIRECTORY_FILE, normalized)
      if (reachable) void savePbPageDoc(DIRECTORY_SLUG, normalized).catch(() => {})
    }
    return normalized
  }

  const seeded: AdminDirectoryDoc = {
    updatedAt: new Date().toISOString(),
    admins: buildSeedAdmins()
  }
  adminDirectoryCache = { doc: seeded, expiresAt: Date.now() + 5_000 }
  writeLocalJson(DIRECTORY_FILE, seeded)
  if (reachable) {
    void savePbPageDoc(DIRECTORY_SLUG, seeded).catch(() => {})
  }
  return seeded
}

export async function saveAdminDirectory(doc: AdminDirectoryDoc): Promise<void> {
  doc.updatedAt = new Date().toISOString()
  adminDirectoryCache = { doc, expiresAt: Date.now() + ADMIN_DIR_CACHE_TTL_MS }
  writeLocalJson(DIRECTORY_FILE, doc)
  await savePbPageDoc(DIRECTORY_SLUG, doc)
}

export async function findAdminByEmail(email: string): Promise<AdminAccount | null> {
  const norm = email.trim().toLowerCase()
  const doc = await readAdminDirectory()
  return doc.admins.find((a) => a.email.trim().toLowerCase() === norm) || null
}

export async function findAdminById(id: string): Promise<AdminAccount | null> {
  const doc = await readAdminDirectory()
  return doc.admins.find((a) => a.id === id) || null
}

export async function readAdminActivity(): Promise<AdminActivityDoc> {
  const { data: remote } = await fetchPbPageDoc<AdminActivityDoc>(ACTIVITY_SLUG)
  if (remote && Array.isArray(remote.events)) {
    writeLocalJson(ACTIVITY_FILE, remote)
    return remote
  }
  const local = readLocalJson<AdminActivityDoc>(ACTIVITY_FILE)
  if (local && Array.isArray(local.events)) {
    return local
  }
  return { updatedAt: new Date().toISOString(), events: [] }
}

export async function logAdminActivity(input: {
  type: ActivityEventType
  adminId: string
  adminName: string
  adminEmail: string
  role: DashRoleId
  section?: string
  detail?: string
  actorName?: string
  actorEmail?: string
  ip?: string
  userAgent?: string
}): Promise<void> {
  const doc = await readAdminActivity()
  const now = new Date()
  const evt: AdminActivityEvent = {
    id: crypto.randomUUID(),
    type: input.type,
    adminId: input.adminId,
    adminName: input.adminName,
    adminEmail: input.adminEmail,
    role: input.role,
    section: input.section,
    sectionLabel: input.section ? getModuleLabelByRoute(input.section) : undefined,
    detail: input.detail,
    actorName: input.actorName,
    actorEmail: input.actorEmail,
    ip: input.ip,
    userAgent: input.userAgent?.slice(0, 180),
    ts: now.toISOString(),
    weekday: getTehranWeekday(now)
  }

  // Keep latest 1200 events to keep JSON payload lightweight
  doc.events = [evt, ...doc.events].slice(0, 1200)
  doc.updatedAt = now.toISOString()
  writeLocalJson(ACTIVITY_FILE, doc)
  await savePbPageDoc(ACTIVITY_SLUG, doc)
}

export function getTehranWeekday(date: Date): number {
  try {
    const weekdayEn = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Tehran',
      weekday: 'short'
    }).format(date)
    const map: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6
    }
    return map[weekdayEn] ?? date.getDay()
  } catch {
    return date.getDay()
  }
}

export async function upsertPocketBaseUser(input: {
  email: string
  name: string
  role: DashRoleId
  password?: string
  active?: boolean
}): Promise<{ ok: boolean; userId?: string; error?: string }> {
  try {
    const pb = new PocketBase(PB_SERVER_URL)
    pb.authStore.save(PB_SUPERUSER_TOKEN, null)

    const filter = `email="${input.email.replace(/"/g, '\\"')}"`
    const existingList = await pb.collection('users').getList(1, 1, { filter }).catch(() => null)
    const existing = existingList?.items?.[0]

    const basePayload: Record<string, any> = {
      email: input.email,
      name: input.name,
      role: input.role,
      dashRole: input.role,
      isStaff: input.active !== false
    }

    if (existing) {
      if (input.password) {
        basePayload.password = input.password
        basePayload.passwordConfirm = input.password
      }
      const updated = await pb.collection('users').update(existing.id, basePayload)
      return { ok: true, userId: updated.id }
    } else {
      const password = input.password || crypto.randomBytes(12).toString('base64url')
      const created = await pb.collection('users').create({
        ...basePayload,
        emailVisibility: true,
        verified: true,
        password,
        passwordConfirm: password
      })
      return { ok: true, userId: created.id }
    }
  } catch (err: any) {
    return {
      ok: false,
      error: err?.data?.message || err?.message || 'خطا در همگام‌سازی کاربر با پاکت‌بیس'
    }
  }
}

export async function updatePocketBaseUserPassword(
  email: string,
  newPassword: string,
  pbUserId?: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const pb = new PocketBase(PB_SERVER_URL)
    pb.authStore.save(PB_SUPERUSER_TOKEN, null)

    let targetId = pbUserId
    if (!targetId) {
      const filter = `email="${email.replace(/"/g, '\\"')}"`
      const list = await pb.collection('users').getList(1, 1, { filter }).catch(() => null)
      targetId = list?.items?.[0]?.id
    }

    if (targetId) {
      await pb.collection('users').update(targetId, {
        password: newPassword,
        passwordConfirm: newPassword
      })
      return { ok: true }
    }

    return { ok: false, error: 'کاربر در کالکشن users پاکت‌بیس یافت نشد؛ رمز محلی به‌روزرسانی شد.' }
  } catch (err: any) {
    return {
      ok: false,
      error: err?.data?.message || err?.message || 'خطا در تغییر رمز عبور در پاکت‌بیس'
    }
  }
}

export async function deletePocketBaseUser(email: string, pbUserId?: string): Promise<void> {
  try {
    const pb = new PocketBase(PB_SERVER_URL)
    pb.authStore.save(PB_SUPERUSER_TOKEN, null)
    let targetId = pbUserId
    if (!targetId) {
      const filter = `email="${email.replace(/"/g, '\\"')}"`
      const list = await pb.collection('users').getList(1, 1, { filter }).catch(() => null)
      targetId = list?.items?.[0]?.id
    }
    if (targetId) {
      await pb.collection('users').delete(targetId).catch(() => {})
    }
  } catch {}
}

export async function buildWeeklyActivitySummary(days = 7) {
  const [dir, activity] = await Promise.all([readAdminDirectory(), readAdminActivity()])
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000
  const recent = activity.events.filter((e) => new Date(e.ts).getTime() >= cutoff)

  // Overall weekday totals
  const weekdayTotals = WEEKDAYS_FA.map((wd) => ({
    dayKey: wd.key,
    label: wd.label,
    short: wd.short,
    logins: 0,
    sectionVisits: 0
  }))
  const wdMap = new Map(weekdayTotals.map((w) => [w.dayKey, w]))

  // Per-admin breakdown
  const perAdminMap = new Map<
    string,
    {
      adminId: string
      adminName: string
      adminEmail: string
      role: DashRoleId
      logins: number
      sectionVisits: number
      weekdays: Record<number, { logins: number; visits: number }>
      sections: Record<string, { label: string; count: number }>
      lastEventAt: string | null
    }
  >()

  for (const adm of dir.admins) {
    perAdminMap.set(adm.id, {
      adminId: adm.id,
      adminName: adm.name,
      adminEmail: adm.email,
      role: adm.role,
      logins: 0,
      sectionVisits: 0,
      weekdays: {
        0: { logins: 0, visits: 0 },
        1: { logins: 0, visits: 0 },
        2: { logins: 0, visits: 0 },
        3: { logins: 0, visits: 0 },
        4: { logins: 0, visits: 0 },
        5: { logins: 0, visits: 0 },
        6: { logins: 0, visits: 0 }
      },
      sections: {},
      lastEventAt: adm.lastSeenAt || adm.lastLoginAt || null
    })
  }

  for (const evt of recent) {
    if (evt.type !== 'login' && evt.type !== 'section_visit') continue
    const wdBucket = wdMap.get(evt.weekday)
    if (wdBucket) {
      if (evt.type === 'login') wdBucket.logins++
      if (evt.type === 'section_visit') wdBucket.sectionVisits++
    }

    let adminBucket = perAdminMap.get(evt.adminId)
    if (!adminBucket) {
      adminBucket = {
        adminId: evt.adminId,
        adminName: evt.adminName,
        adminEmail: evt.adminEmail,
        role: evt.role,
        logins: 0,
        sectionVisits: 0,
        weekdays: {
          0: { logins: 0, visits: 0 },
          1: { logins: 0, visits: 0 },
          2: { logins: 0, visits: 0 },
          3: { logins: 0, visits: 0 },
          4: { logins: 0, visits: 0 },
          5: { logins: 0, visits: 0 },
          6: { logins: 0, visits: 0 }
        },
        sections: {},
        lastEventAt: evt.ts
      }
      perAdminMap.set(evt.adminId, adminBucket)
    }

    const dayEntry = adminBucket.weekdays[evt.weekday]
    if (evt.type === 'login') {
      adminBucket.logins++
      if (dayEntry) dayEntry.logins++
    }
    if (evt.type === 'section_visit') {
      adminBucket.sectionVisits++
      if (dayEntry) dayEntry.visits++
      const secKey = evt.section || '/dash'
      const secLabel = evt.sectionLabel || getModuleLabelByRoute(secKey)
      if (!adminBucket.sections[secKey]) {
        adminBucket.sections[secKey] = { label: secLabel, count: 0 }
      }
      adminBucket.sections[secKey].count++
    }
    if (!adminBucket.lastEventAt || evt.ts > adminBucket.lastEventAt) {
      adminBucket.lastEventAt = evt.ts
    }
  }

  const perAdmin = Array.from(perAdminMap.values())
    .map((item) => ({
      ...item,
      topSections: Object.entries(item.sections)
        .map(([route, info]) => ({ route, label: info.label, count: info.count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6)
    }))
    .sort((a, b) => b.logins + b.sectionVisits - (a.logins + a.sectionVisits))

  const sectionTotalsMap = new Map<string, { route: string; label: string; count: number }>()
  for (const evt of recent) {
    if (evt.type !== 'section_visit') continue
    const route = evt.section || '/dash'
    const label = evt.sectionLabel || getModuleLabelByRoute(route)
    const cur = sectionTotalsMap.get(route) || { route, label, count: 0 }
    cur.count++
    sectionTotalsMap.set(route, cur)
  }

  return {
    days,
    totalLogins: weekdayTotals.reduce((acc, d) => acc + d.logins, 0),
    totalVisits: weekdayTotals.reduce((acc, d) => acc + d.sectionVisits, 0),
    activeAdminsCount: perAdmin.filter((p) => p.logins > 0 || p.sectionVisits > 0).length,
    weekdayTotals,
    topSections: Array.from(sectionTotalsMap.values()).sort((a, b) => b.count - a.count).slice(0, 10),
    perAdmin,
    recentEvents: activity.events.slice(0, 80)
  }
}

export function createPasswordHash(password: string): string {
  return hashPasswordLocal(password)
}

const DEFAULT_HIDDEN_FROM_CONTACT = new Set(['shooreshi', 'h.safari'])

export function isAdminVisibleOnContact(admin: Pick<AdminAccount, 'id' | 'active' | 'showOnContact'>): boolean {
  if (admin.active === false) return false
  if (typeof admin.showOnContact === 'boolean') return admin.showOnContact
  return !DEFAULT_HIDDEN_FROM_CONTACT.has(admin.id)
}

function toDialablePhone(display: string, intl = false): string {
  const digits = String(display || '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\D/g, '')
  if (digits.length >= 10) {
    if (intl) return digits.startsWith('0') ? `+98${digits.slice(1)}` : `+${digits}`
    return digits
  }
  return intl ? '+982166797911' : '02166797911'
}

/**
 * Single Source of Truth: sync active/visible admins from /dash/admins
 * directly to the public Contact Page departmentDirectory (FA + email/phone in EN/AR).
 */
export async function syncAdminsToContactPage(admins: AdminAccount[]): Promise<boolean> {
  try {
    const contactFile = path.join(DATA_DIR, 'content', 'contact.json')
    const remote = await fetchPbPageDoc<Record<string, any>>('contact')
    const current = remote || readLocalJson<Record<string, any>>(contactFile) || {}
    const schemaFallback = readLocalJson<Record<string, any>>(join(process.cwd(), 'schemas', 'contact-ui.json')) || {}

    const prevEn: any[] =
      Array.isArray(current?.EN?.departmentDirectory) && current.EN.departmentDirectory.length > 0
        ? current.EN.departmentDirectory
        : (Array.isArray(schemaFallback?.EN?.departmentDirectory) ? schemaFallback.EN.departmentDirectory : [])
    const prevAr: any[] =
      Array.isArray(current?.AR?.departmentDirectory) && current.AR.departmentDirectory.length > 0
        ? current.AR.departmentDirectory
        : (Array.isArray(schemaFallback?.AR?.departmentDirectory) ? schemaFallback.AR.departmentDirectory : [])

    const findMatch = (list: any[], email: string, name: string) =>
      list.find((x) => (x.email || '').toLowerCase() === email.toLowerCase()) ||
      list.find((x) => x.name === name)

    const visible = admins.filter((a) => isAdminVisibleOnContact(a))

    const faList = visible.map((a) => {
      const email = (a.mailboxAddress || a.email || '').trim().toLowerCase()
      const display = (a.phone || '').trim() || 'تلفن ثابت'
      const name = a.name.startsWith('آقای ') || a.name.startsWith('خانم ') || a.name.startsWith('مهندس ')
        ? (a.name.startsWith('مهندس ') ? `آقای ${a.name}` : a.name)
        : `آقای ${a.name}`
      return {
        name,
        role: a.title || '',
        tel: toDialablePhone(display, false),
        display,
        email
      }
    })

    const enList = visible.map((a) => {
      const email = (a.mailboxAddress || a.email || '').trim().toLowerCase()
      const displayFa = (a.phone || '').trim() || 'تلفن ثابت'
      const prev = findMatch(prevEn, email, a.name)
      const isLandline = !displayFa || displayFa.includes('تلفن') || displayFa.includes('ثابت')
      return {
        name: prev?.name || a.name,
        role: prev?.role || a.title || '',
        tel: toDialablePhone(displayFa, true),
        display: isLandline ? 'Landline' : (prev?.display && prev.display !== 'Landline' ? prev.display : toDialablePhone(displayFa, false)),
        email
      }
    })

    const arList = visible.map((a) => {
      const email = (a.mailboxAddress || a.email || '').trim().toLowerCase()
      const displayFa = (a.phone || '').trim() || 'تلفن ثابت'
      const prev = findMatch(prevAr, email, a.name)
      const isLandline = !displayFa || displayFa.includes('تلفن') || displayFa.includes('ثابت')
      return {
        name: prev?.name || a.name,
        role: prev?.role || a.title || '',
        tel: toDialablePhone(displayFa, true),
        display: isLandline ? 'هاتف ثابت' : (prev?.display && prev.display !== 'هاتف ثابت' ? prev.display : displayFa),
        email
      }
    })

    const nextDoc = {
      ...current,
      FA: { ...(current.FA || {}), departmentDirectory: faList },
      EN: { ...(current.EN || {}), departmentDirectory: enList },
      AR: { ...(current.AR || {}), departmentDirectory: arList }
    }

    writeLocalJson(contactFile, nextDoc)
    return await savePbPageDoc('contact', nextDoc)
  } catch {
    return false
  }
}
