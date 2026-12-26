// server/api/admin/warehouse/index.get.ts
import { defineEventHandler } from 'h3'
import { readWarehouseDoc } from '~/server/utils/warehouseStore'

export default defineEventHandler(async () => {
  const doc = await readWarehouseDoc()
  return {
    ok: true,
    items: doc.items,
    movements: doc.movements,
    updatedAt: doc.updatedAt
  }
})
