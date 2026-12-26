// server/api/admin/warehouse/[id].delete.ts
import { defineEventHandler, getRouterParam, createError } from 'h3'
import { readWarehouseDoc, saveWarehouseDoc } from '~/server/utils/warehouseStore'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'شناسه کالا نامعتبر است.' })

  const doc = await readWarehouseDoc()
  const before = doc.items.length
  doc.items = doc.items.filter((i) => i.id !== id)
  if (doc.items.length === before) {
    throw createError({ statusCode: 404, statusMessage: 'کالا یافت نشد.' })
  }

  await saveWarehouseDoc(doc)
  return { ok: true }
})
