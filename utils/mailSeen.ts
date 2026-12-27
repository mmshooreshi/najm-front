// utils/mailSeen.ts
// Shared per-user seen/unseen override helpers for Mail page & DashSidebar

export function getMailAdminKey(): string {
  if (typeof document === 'undefined') return 'default'
  try {
    const match = document.cookie.match(/(?:^|;\s*)pb_dash_profile=([^;]+)/)
    if (match?.[1]) {
      const p = JSON.parse(decodeURIComponent(match[1]))
      return String(p?.email || p?.id || p?.username || 'default').toLowerCase()
    }
  } catch {}
  return 'default'
}

export function mailSeenStorageKey(mb: string): string {
  return `najm_mail_seen_v1:${getMailAdminKey()}:${(mb || '').toLowerCase()}`
}

export function loadMailSeenOverrides(mb: string): { read: Set<string>; unread: Set<string> } {
  if (typeof localStorage === 'undefined') return { read: new Set(), unread: new Set() }
  try {
    const raw = localStorage.getItem(mailSeenStorageKey(mb))
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        read: new Set(Array.isArray(parsed?.read) ? parsed.read : []),
        unread: new Set(Array.isArray(parsed?.unread) ? parsed.unread : [])
      }
    }
  } catch {}
  return { read: new Set(), unread: new Set() }
}

export function computeEffectiveFolderUnread(
  folder: { role?: string; total?: number; unread?: number } | null | undefined,
  rawMessages: any[] | null | undefined,
  mb: string
): number {
  if (!folder || folder.role === 'drafts') return 0
  const baseUnread = Math.max(0, Number(folder.unread || 0))
  if (!Array.isArray(rawMessages) || rawMessages.length === 0) return baseUnread

  const ov = loadMailSeenOverrides(mb)
  let serverUnread = 0
  let effectiveUnread = 0
  for (const m of rawMessages) {
    const srv = Boolean(m?.unread)
    if (srv) serverUnread++
    const eff = ov.read.has(m?.id) ? false : ov.unread.has(m?.id) ? true : srv
    if (eff) effectiveUnread++
  }
  const total = Number(folder.total || 0)
  return rawMessages.length >= total
    ? effectiveUnread
    : Math.max(0, baseUnread + (effectiveUnread - serverUnread))
}
