// server/api/admin/warehouse/index.post.ts
import { defineEventHandler, readBody, createError } from 'h3'
import { readProfileCookie } from '~/server/utils/adminAuth'
import {
  readWarehouseDoc,
  saveWarehouseDoc,
  createMovementRecord,
  type WarehouseCategory,
  type WarehouseItem
} from '~/server/utils/warehouseStore'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const name = String(body?.name || '').trim()
  if (!name) {
    throw createError({ statusCode: 400, statusMessage: 'نام کالا الزامی است.' })
  }

  const actor = readProfileCookie(event)
  const doc = await readWarehouseDoc()
  const now = new Date().toISOString()
  const qty = Number(body?.quantity) || 0

  const item: WarehouseItem = {
    id: `wh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sku: String(body?.sku || '').trim() || `NJ-${String(doc.items.length + 101)}`,
    name,
    category: (body?.category || 'board') as WarehouseCategory,
    spec: String(body?.spec || '').trim(),
    unit: String(body?.unit || 'برگ').trim(),
    quantity: Math.max(0, qty),
    minStock: Math.max(0, Number(body?.minStock) || 0),
    location: String(body?.location || '').trim(),
    notes: String(body?.notes || '').trim(),
    updatedAt: now
  }

  doc.items.unshift(item)
  if (qty > 0) {
    doc.movements.unshift(
      createMovementRecord({
        itemId: item.id,
        itemName: item.name,
        type: 'in',
        delta: qty,
        afterQty: qty,
        note: 'موجودی اولیه هنگام ثبت کالا',
        actorName: actor?.name || 'انباردار'
      })
    )
  }

  await saveWarehouseDoc(doc)
  return { ok: true, item }
})
