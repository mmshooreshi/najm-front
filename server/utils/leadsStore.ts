// server/utils/leadsStore.ts
import fs from 'node:fs'
import path from 'node:path'

const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'
const PB_SUPERUSER_TOKEN =
  process.env.PB_SUPERUSER_TOKEN ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'
const LEADS_PAGE_ID = 'z2962w7ya816ei0'
const LEADS_FILE_PATH = path.resolve(process.cwd(), '.data', 'leads.json')

// In-memory fallback for serverless environments (Vercel, AWS Lambda)
let inMemoryLeads: any[] = []

function ensureStorageDir() {
  try {
    const dir = path.dirname(LEADS_FILE_PATH)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
    if (!fs.existsSync(LEADS_FILE_PATH)) {
      fs.writeFileSync(LEADS_FILE_PATH, JSON.stringify([]), 'utf-8')
    }
  } catch (err) {}
}

const STAFF_SHORT_NAMES: Record<string, string> = {
  vojdani: 'سعید وجدانی',
  berahmandpour: 'آقای برهمندپور',
  rahmanpour: 'آقای رحمان‌پور',
  piri: 'خانم پیری',
  keleidary: 'خانم کلیدری',
  'saeed-dt': 'سعید درویش‌توانگر',
  rahmani: 'آقای رحمانی',
  chahi: 'مهندس چاهی',
  hasanpour: 'خانم حسن‌پور',
  masoud: 'مسعود درویش‌توانگر'
}

export function getStaffDisplayName(id?: string | null): string {
  if (!id) return ''
  return STAFF_SHORT_NAMES[id] || id
}

export function isMockupLead(lead: any): boolean {
  if (lead?.mockupRequested) return true
  const hay = `${lead?.category || ''} ${lead?.description || ''} ${lead?.productContext || ''}`.toLowerCase()
  return hay.includes('ماکت') || hay.includes('mockup') || hay.includes('mock-up')
}

function getTehranTimeLabel(date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      timeZone: 'Asia/Tehran',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date)
  } catch {
    return ''
  }
}

/** Normalize and backfill missing lead properties */
export function normalizeLeads(leads: any[]): any[] {
  if (!Array.isArray(leads)) return []

  return leads.map(l => {
    let createdTime = l.createdTime || ''
    let createdAt = l.createdAt || ''
    let createdDate = l.created || ''

    if (l.timestamp && (!createdTime || !createdAt)) {
      try {
        const d = new Date(l.timestamp)
        if (!createdAt) createdAt = d.toISOString()
        if (!createdTime) {
          createdTime = new Intl.DateTimeFormat('fa-IR', {
            timeZone: 'Asia/Tehran',
            hour: '2-digit',
            minute: '2-digit'
          }).format(d)
        }
        if (!createdDate) {
          createdDate = new Intl.DateTimeFormat('fa-IR', {
            timeZone: 'Asia/Tehran',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          }).format(d)
        }
      } catch {}
    }

    const mockup = isMockupLead(l)
    const assignedTo = l.assignedTo || (mockup ? 'vojdani' : 'rahmanpour')
    const assignedToName = l.assignedToName || getStaffDisplayName(assignedTo)
    const handoffHistory = Array.isArray(l.handoffHistory) ? l.handoffHistory : []
    const reviewedBy = Array.isArray(l.reviewedBy) ? l.reviewedBy : []

    return {
      ...l,
      status: l.status || 'new',
      created: createdDate || 'امروز',
      createdAt,
      createdTime,
      callAttempts: typeof l.callAttempts === 'number' ? l.callAttempts : (l.status === 'contacted' ? 1 : (l.status === 'called_no_answer' ? 1 : 0)),
      callHistory: Array.isArray(l.callHistory) ? l.callHistory : [],
      notes: l.notes || '',
      smsSentCount: typeof l.smsSentCount === 'number' ? l.smsSentCount : 0,
      lastCalledAt: l.lastCalledAt || null,
      lastSmsAt: l.lastSmsAt || null,
      assignedTo,
      assignedToName,
      stage: l.stage || (mockup ? 'triage' : 'sales'),
      handoffHistory,
      reviewedBy
    }
  })
}

export function readLocalLeads(): any[] {
  try {
    ensureStorageDir()
    if (fs.existsSync(LEADS_FILE_PATH)) {
      const raw = fs.readFileSync(LEADS_FILE_PATH, 'utf-8')
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        inMemoryLeads = normalizeLeads(parsed)
        return inMemoryLeads
      }
    }
  } catch (err) {}
  return inMemoryLeads
}

export function writeLocalLeads(leads: any[]) {
  inMemoryLeads = normalizeLeads(leads)
  try {
    ensureStorageDir()
    fs.writeFileSync(LEADS_FILE_PATH, JSON.stringify(inMemoryLeads, null, 2), 'utf-8')
  } catch (err) {}
}

/** Fetch all leads from remote PocketBase with local fallback */
export async function getAllLeads(): Promise<any[]> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res: any = await $fetch(`${PB_SERVER_URL}/api/collections/pages/records/${LEADS_PAGE_ID}`, {
        headers: { Authorization: PB_SUPERUSER_TOKEN },
        timeout: 10000
      })

      if (res && res.uiData) {
        let parsed: any = res.uiData
        if (typeof parsed === 'string') {
          try {
            parsed = JSON.parse(parsed)
          } catch {
            parsed = []
          }
        }
        if (Array.isArray(parsed)) {
          inMemoryLeads = normalizeLeads(parsed)
          writeLocalLeads(inMemoryLeads)
          return inMemoryLeads
        }
      }
      break
    } catch (err) {
      if (attempt === 1) console.error('[leadsStore] PB fetch failed:', (err as any)?.message || err)
    }
  }

  return normalizeLeads(readLocalLeads())
}

/** Save full leads array to remote PocketBase */
async function syncLeadsToPB(leads: any[]): Promise<boolean> {
  try {
    await $fetch(`${PB_SERVER_URL}/api/collections/pages/records/${LEADS_PAGE_ID}`, {
      method: 'PATCH',
      headers: {
        Authorization: PB_SUPERUSER_TOKEN,
        'Content-Type': 'application/json'
      },
      body: {
        uiData: leads
      },
      timeout: 10000
    })
    return true
  } catch (err) {
    return false
  }
}

export async function createLead(lead: any): Promise<any> {
  let leads = await getAllLeads()
  if (!Array.isArray(leads)) leads = []

  const now = new Date()
  const ts = Date.now()
  const iranDateStr = new Intl.DateTimeFormat('fa-IR', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(now)
  const iranTimeStr = new Intl.DateTimeFormat('fa-IR', {
    timeZone: 'Asia/Tehran',
    hour: '2-digit',
    minute: '2-digit'
  }).format(now)

  const mockup = isMockupLead(lead)
  const initialAssignee = lead.assignedTo || (mockup ? 'vojdani' : 'rahmanpour')
  const initialAssigneeName = getStaffDisplayName(initialAssignee)
  const timeLabel = getTehranTimeLabel(now)
  const initialHistory = mockup
    ? [
        {
          id: `ho-${ts}`,
          fromId: 'system',
          fromName: 'سیستم',
          toId: initialAssignee,
          toName: initialAssigneeName,
          note: 'درخواست ماکت — ارجاع اولیه به سعید وجدانی برای بررسی نیاز مشتری پیش از ارسال به واحد ماکت',
          ts: now.toISOString(),
          timeLabel
        }
      ]
    : []

  const newLead = {
    id: `req-${ts}-${Math.random().toString(36).slice(2, 6)}`,
    ...lead,
    status: lead.status || 'new',
    created: iranDateStr,
    createdAt: now.toISOString(),
    createdTime: iranTimeStr,
    timestamp: ts,
    callAttempts: 0,
    callHistory: [],
    notes: lead.notes || '',
    smsSentCount: 0,
    lastCalledAt: null,
    lastSmsAt: null,
    assignedTo: initialAssignee,
    assignedToName: initialAssigneeName,
    stage: lead.stage || (mockup ? 'triage' : 'sales'),
    handoffHistory: initialHistory,
    reviewedBy: []
  }

  // Prepend to top
  leads.unshift(newLead)
  writeLocalLeads(leads)

  // Save to PocketBase
  await syncLeadsToPB(leads)

  return newLead
}

export async function updateLead(id: string, patch: any): Promise<boolean> {
  const leads = await getAllLeads()
  const idx = leads.findIndex(l => l.id === id)
  if (idx !== -1) {
    leads[idx] = {
      ...leads[idx],
      ...patch,
      updatedAt: new Date().toISOString()
    }
    writeLocalLeads(leads)
    await syncLeadsToPB(leads)
    return true
  }
  return false
}

export const updateLeadStatus = updateLead

export async function removeLead(id: string): Promise<boolean> {
  const leads = await getAllLeads()
  const updated = leads.filter(l => l.id !== id)
  writeLocalLeads(updated)
  await syncLeadsToPB(updated)
  return true
}

