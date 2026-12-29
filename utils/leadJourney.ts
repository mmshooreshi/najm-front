// utils/leadJourney.ts
// Normalizes every trace on a lead (creation, audit log, handoffs, calls, SMS) into one sorted event stream.
import { MAIN_STAGE_OPTIONS, type StageOptionMeta } from '~/utils/crmWorkflow'
import { formatJalali, daysFromToday, faNum } from '~/utils/jalali'

export type JourneyKind = 'created' | 'stage' | 'handoff' | 'assign' | 'track' | 'note' | 'call' | 'sms' | 'followup' | 'finance' | 'archive' | 'other'
export type JourneyFilter = 'all' | 'flow' | 'people' | 'notes' | 'contact'

export interface JourneyEvent {
  id: string
  ts: number
  kind: JourneyKind
  actor: string
  title: string
  stage?: StageOptionMeta | null
  fromStage?: StageOptionMeta | null
  people?: string[]
  note?: string
}

const stripNum = (s: string) => String(s || '').replace(/^[۰-۹0-9]+\.\s*/, '').trim()
const short = (s: string) => String(s || '').replace(/^(آقای|خانم|مهندس)\s+/, '').trim()
const byLabel = new Map(MAIN_STAGE_OPTIONS.map((o) => [stripNum(o.label), o]))
export const stageFromLabel = (label?: string) => (label ? byLabel.get(stripNum(label)) || null : null)
const toTs = (v: any) => (typeof v === 'number' ? v : Date.parse(v || '') || 0)

export function buildLeadEvents(lead: any): JourneyEvent[] {
  const out: JourneyEvent[] = []
  const created = toTs(lead.createdAt) || Number(lead.timestamp) || 0
  if (created) {
    const src = lead.source === 'in_person' ? 'مراجعه حضوری' : lead.referer ? `از ${lead.referer}` : 'فرم سایت'
    out.push({ id: 'created', ts: created, kind: 'created', actor: short(lead.createdByName) || 'مشتری', title: `ثبت درخواست — ${src}` })
  }
  for (const h of lead.handoffHistory || []) {
    const people = Array.isArray(h.toIds) && h.toIds.length ? h.toIds : String(h.toName || '').split(' و ').filter(Boolean)
    out.push({ id: h.id || `ho-${h.ts}`, ts: toTs(h.ts), kind: 'handoff', actor: h.fromName === 'سیستم' ? 'سیستم' : short(h.fromName), title: 'ارجاع داد به', people: people.map((p: string) => p), note: h.note })
  }
  for (const a of lead.auditLog || []) {
    if (a.field === 'assignedTo') continue
    const base = { id: a.id, ts: toTs(a.ts), actor: short(a.actorName), note: a.note || undefined }
    if (a.field === 'status') out.push({ ...base, kind: 'stage', title: 'مرحله را تغییر داد', stage: stageFromLabel(a.to), fromStage: stageFromLabel(a.from) })
    else if (a.field === 'track') {
      const done = a.to === 'انجام شد'
      const label = String(done ? a.from : a.to).replace(' (همزمان)', '')
      out.push({ ...base, kind: 'track', title: done ? 'مرحله همزمان را تمام کرد' : 'مرحله همزمان شروع کرد', stage: stageFromLabel(label), people: !done && a.note ? a.note.split('، ') : undefined, note: undefined })
    } else if (a.field === 'assignees') out.push({ ...base, kind: 'assign', title: 'مسئولین را تعیین کرد', people: String(a.to || '').split('، ').filter(Boolean) })
    else if (a.field === 'deliveryAssignee') out.push({ ...base, kind: 'assign', title: 'مسئول تحویل را تعیین کرد', people: [a.to].filter(Boolean) })
    else if (a.field === 'notes') out.push({ ...base, kind: 'note', title: 'یادداشت گذاشت' })
    else if (a.field === 'call') out.push({ ...base, kind: 'call', title: a.to || 'تماس بی‌پاسخ' })
    else if (a.field === 'followUpDate') out.push({ ...base, kind: 'followup', title: a.to ? `پیگیری بعدی را ${formatJalali(a.to, { weekday: true })} گذاشت` : 'تاریخ پیگیری را حذف کرد' })
    else if (a.scope === 'finance') out.push({ ...base, kind: 'finance', title: `وضعیت مالی: ${a.to}` })
    else if (a.scope === 'archive') out.push({ ...base, kind: 'archive', title: a.to || 'آرشیو' })
    else out.push({ ...base, kind: 'other', title: `${a.field}: ${a.to || '—'}` })
  }
  for (const c of lead.callHistory || []) {
    if (c?.type !== 'sms') continue
    out.push({ id: `sms-${c.timestamp}`, ts: toTs(c.timestamp), kind: 'sms', actor: 'تیم فروش', title: `پیامک «${c.template || 'پیگیری'}» ارسال شد`, note: c.preview })
  }
  return out.filter((e) => e.ts).sort((a, b) => b.ts - a.ts)
}

export const FILTER_KINDS: Record<JourneyFilter, JourneyKind[] | null> = {
  all: null,
  flow: ['created', 'stage', 'track', 'archive', 'finance'],
  people: ['handoff', 'assign'],
  notes: ['note', 'followup'],
  contact: ['call', 'sms']
}

const tehranIso = (ts: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' }).format(new Date(ts))
export const timeOf = (ts: number) => new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit' }).format(new Date(ts))

export function dayLabel(ts: number): string {
  const iso = tehranIso(ts)
  const d = daysFromToday(iso)
  if (d === 0) return 'امروز'
  if (d === -1) return 'دیروز'
  return formatJalali(iso, { weekday: true, year: d < -300 })
}

export function groupByDay(events: JourneyEvent[]): Array<{ key: string; label: string; items: JourneyEvent[] }> {
  const groups: Array<{ key: string; label: string; items: JourneyEvent[] }> = []
  for (const e of events) {
    const key = tehranIso(e.ts)
    const last = groups[groups.length - 1]
    if (last?.key === key) last.items.push(e)
    else groups.push({ key, label: dayLabel(e.ts), items: [e] })
  }
  return groups
}

export function humanDuration(ms: number): string {
  const m = Math.max(0, Math.round(ms / 60000))
  if (m < 60) return `${faNum(m || 1)} دقیقه`
  const h = Math.round(m / 60)
  if (h < 24) return `${faNum(h)} ساعت`
  return `${faNum(Math.round(h / 24))} روز`
}

/** Ordered main-stage path with time spent in each stage (oldest → newest). */
export function buildStagePath(lead: any): Array<{ stage: StageOptionMeta; from: number; ms: number; current: boolean }> {
  const created = toTs(lead.createdAt) || Number(lead.timestamp) || 0
  const changes = (lead.auditLog || [])
    .filter((a: any) => a.field === 'status')
    .map((a: any) => ({ ts: toTs(a.ts), from: stageFromLabel(a.from), to: stageFromLabel(a.to) }))
    .filter((c: any) => c.ts && c.to)
    .sort((a: any, b: any) => a.ts - b.ts)
  const firstStage = changes[0]?.from || MAIN_STAGE_OPTIONS.find((o) => o.value === (changes.length ? 'new' : lead.status)) || MAIN_STAGE_OPTIONS[0]
  const seq: Array<{ stage: StageOptionMeta; from: number }> = [{ stage: firstStage, from: created || changes[0]?.ts || Date.now() }]
  for (const c of changes) seq.push({ stage: c.to, from: c.ts })
  const now = Date.now()
  return seq.map((s, i) => ({ ...s, ms: (seq[i + 1]?.from || now) - s.from, current: i === seq.length - 1 }))
}
