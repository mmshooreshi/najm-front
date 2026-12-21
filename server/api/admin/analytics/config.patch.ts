// server/api/admin/analytics/config.patch.ts
import { defineEventHandler, readBody } from 'h3'
import { requireBackupAuth } from '~/server/utils/backupClient'
import { setTelemetryConfig } from '~/server/utils/telemetryConfig'

export default defineEventHandler(async (event) => {
  const ctx = requireBackupAuth(event)
  const body = await readBody(event).catch(() => ({}))
  const config = await setTelemetryConfig(
    {
      basicAnalytics: body?.basicAnalytics,
      exoticTelemetry: body?.exoticTelemetry
    },
    ctx.token
  )
  return { ok: true, config }
})
