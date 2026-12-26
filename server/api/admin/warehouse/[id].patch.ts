// server/api/admin/warehouse/[id].patch.ts
import { defineEventHandler, getRouterParam, readBody, createError } from 'h3'
import { readWarehouseDoc, saveWarehouseDoc } from '~/server/utils/warehouseStore'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'شناسه کالا نامعتبر است.' })

  const body = await readBody(event)
  const doc = await readWarehouseDoc()
  const idx = doc.items.findIndex((i) => i.id === id)
  if (idx === -1) throw createError({ statusCode: 404, statusMessage: 'کالا یافت نشد.' })

  const cur = doc.items[idx]
  doc.items[idx] = {
    ...cur,
    sku: body?.sku !== undefined ? String(body.sku).trim() || cur.sku : cur.sku,
    name: body?.name !== undefined ? String(body.name).trim() || cur.name : cur.name,
    category: body?.category || cur.category,
    spec: body?.spec !== undefined ? String(body.spec).trim() : cur.spec,
    unit: body?.unit !== undefined ? String(body.unit).trim() || cur.unit : cur.unit,
    minStock: body?.minStock !== undefined ? Math.max(0, Number(body.minStock) || 0) : cur.minStock,
    location: body?.location !== undefined ? String(body.location).trim() : cur.location,
    notes: body?.notes !== undefined ? String(body.notes).trim() : cur.notes,
    updatedAt: new Date().toISOString()
  }

  await saveWarehouseDoc(doc)
  return { ok: true, item: doc.items[idx] }
})
