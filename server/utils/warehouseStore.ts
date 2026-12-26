// server/utils/warehouseStore.ts
import fs from 'node:fs'
import path from 'node:path'

const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'
const PB_SUPERUSER_TOKEN =
  process.env.PB_SUPERUSER_TOKEN ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'
const WAREHOUSE_SLUG = 'warehouse-inventory'
const WAREHOUSE_FILE = path.resolve(process.cwd(), '.data', 'warehouse.json')

export type WarehouseCategory = 'board' | 'paper' | 'consumable' | 'diecut' | 'finished'

export interface WarehouseItem {
  id: string
  sku: string
  name: string
  category: WarehouseCategory
  spec: string // gsm / dimensions
  unit: string // برگ، بند، پالت، عدد، کیلو، قوطی
  quantity: number
  minStock: number
  location: string
  notes?: string
  updatedAt: string
}

export interface WarehouseMovement {
  id: string
  itemId: string
  itemName: string
  type: 'in' | 'out' | 'adjust'
  delta: number
  afterQty: number
  orderRef?: string
  note?: string
  actorName: string
  ts: string
  timeLabel: string
}

export interface WarehouseDoc {
  updatedAt: string
  items: WarehouseItem[]
  movements: WarehouseMovement[]
}

function ensureDir() {
  try {
    const dir = path.dirname(WAREHOUSE_FILE)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  } catch {}
}

function readLocal(): WarehouseDoc | null {
  try {
    if (fs.existsSync(WAREHOUSE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(WAREHOUSE_FILE, 'utf-8'))
      if (parsed && Array.isArray(parsed.items)) return parsed as WarehouseDoc
    }
  } catch {}
  return null
}

function writeLocal(doc: WarehouseDoc) {
  try {
    ensureDir()
    fs.writeFileSync(WAREHOUSE_FILE, JSON.stringify(doc, null, 2), 'utf-8')
  } catch {}
}

function formatTehranLabel(d = new Date()): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      timeZone: 'Asia/Tehran',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(d)
  } catch {
    return d.toISOString()
  }
}

export function buildEmptyWarehouse(): WarehouseDoc {
  return {
    updatedAt: new Date().toISOString(),
    items: [],
    movements: []
  }
}

export async function readWarehouseDoc(): Promise<WarehouseDoc> {
  try {
    const filter = encodeURIComponent(`slug="${WAREHOUSE_SLUG}"`)
    const res = await fetch(`${PB_SERVER_URL}/api/collections/pages/records?filter=${filter}&perPage=1`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      signal: AbortSignal.timeout(4500)
    })
    if (res.ok) {
      const json = await res.json()
      const ui = json?.items?.[0]?.uiData
      if (ui && Array.isArray(ui.items)) {
        const doc: WarehouseDoc = {
          updatedAt: ui.updatedAt || new Date().toISOString(),
          items: ui.items,
          movements: Array.isArray(ui.movements) ? ui.movements : []
        }
        writeLocal(doc)
        return doc
      }
    }
  } catch {}
  return readLocal() || buildEmptyWarehouse()
}

export async function saveWarehouseDoc(doc: WarehouseDoc): Promise<boolean> {
  doc.updatedAt = new Date().toISOString()
  doc.movements = (doc.movements || []).slice(0, 500)
  writeLocal(doc)
  try {
    const filter = encodeURIComponent(`slug="${WAREHOUSE_SLUG}"`)
    const listRes = await fetch(`${PB_SERVER_URL}/api/collections/pages/records?filter=${filter}&perPage=5`, {
      headers: { Authorization: PB_SUPERUSER_TOKEN },
      signal: AbortSignal.timeout(4500)
    })
    if (!listRes.ok) return false
    const items = (await listRes.json())?.items || []
    if (items.length > 0) {
      const r = await fetch(`${PB_SERVER_URL}/api/collections/pages/records/${items[0].id}`, {
        method: 'PATCH',
        headers: { Authorization: PB_SUPERUSER_TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: WAREHOUSE_SLUG, uiData: doc }),
        signal: AbortSignal.timeout(6000)
      })
      return r.ok
    }
    const r = await fetch(`${PB_SERVER_URL}/api/collections/pages/records`, {
      method: 'POST',
      headers: { Authorization: PB_SUPERUSER_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: WAREHOUSE_SLUG, title: 'انبار و موجودی', uiData: doc }),
      signal: AbortSignal.timeout(6000)
    })
    return r.ok
  } catch {
    return false
  }
}

export function createMovementRecord(input: {
  itemId: string
  itemName: string
  type: 'in' | 'out' | 'adjust'
  delta: number
  afterQty: number
  orderRef?: string
  note?: string
  actorName: string
}): WarehouseMovement {
  const now = new Date()
  return {
    id: `mv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    itemId: input.itemId,
    itemName: input.itemName,
    type: input.type,
    delta: input.delta,
    afterQty: input.afterQty,
    orderRef: input.orderRef?.trim() || '',
    note: input.note?.trim() || '',
    actorName: input.actorName || 'کاربر پنل',
    ts: now.toISOString(),
    timeLabel: formatTehranLabel(now)
  }
}
