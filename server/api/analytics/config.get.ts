// server/api/analytics/config.get.ts
import { defineEventHandler } from 'h3'
import { getTelemetryConfig } from '~/server/utils/telemetryConfig'

export default defineEventHandler(async () => {
  return await getTelemetryConfig()
})
