// server/api/admin/warehouse/move.post.ts
import { defineEventHandler, readBody, createError } from 'h3'
import { readProfileCookie } from '~/server/utils/adminAuth'
import {
  readWarehouseDoc,
  saveWarehouseDoc,
  createMovementRecord
} from '~/server/utils/warehouseStore'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const itemId = String(body?.itemId || '').trim()
  const type = body?.type === 'out' ? 'out' : body?.type === 'adjust' ? 'adjust' : 'in'
  const amount = Number(body?.amount)

  if (!itemId) throw createError({ statusCode: 400, statusMessage: 'کالا انتخاب نشده است.' })
  if (!Number.isFinite(amount) || amount < 0 || (type !== 'adjust' && amount === 0)) {
    throw createError({ statusCode: 400, statusMessage: 'مقدار نامعتبر است.' })
  }

  const actor = readProfileCookie(event)
  const doc = await readWarehouseDoc()
  const idx = doc.items.findIndex((i) => i.id === itemId)
  if (idx === -1) throw createError({ statusCode: 404, statusMessage: 'کالا یافت نشد.' })

  const item = doc.items[idx]
  const prevQty = item.quantity
  let nextQty = prevQty
  let delta = 0

  if (type === 'in') {
    nextQty = prevQty + amount
    delta = amount
  } else if (type === 'out') {
    if (amount > prevQty) {
      throw createError({ statusCode: 400, statusMessage: `موجودی کافی نیست (موجودی فعلی: ${prevQty}).` })
    }
    nextQty = prevQty - amount
    delta = -amount
  } else {
    nextQty = amount
    delta = amount - prevQty
  }

  item.quantity = nextQty
  item.updatedAt = new Date().toISOString()

  const movement = createMovementRecord({
    itemId: item.id,
    itemName: item.name,
    type,
    delta,
    afterQty: nextQty,
    orderRef: body?.orderRef,
    note: body?.note,
    actorName: actor?.name || 'انباردار'
  })

  doc.movements.unshift(movement)
  await saveWarehouseDoc(doc)
  return { ok: true, item, movement }
})
