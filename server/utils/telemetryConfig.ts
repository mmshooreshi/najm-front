// server/utils/telemetryConfig.ts
import { DEFAULT_PB_URL, DEFAULT_PB_TOKEN } from '~/server/utils/backupClient'

export interface TelemetryConfig {
  basicAnalytics: boolean
  exoticTelemetry: boolean
}

const DEFAULT_CONFIG: TelemetryConfig = {
  basicAnalytics: true,
  exoticTelemetry: false
}

let cachedConfig: { value: TelemetryConfig; expiresAt: number } | null = null
const CACHE_TTL_MS = 30_000

function getPbCredentials() {
  const pbUrl = (useRuntimeConfig().public?.pbUrl || process.env.PB_URL || DEFAULT_PB_URL).replace(/\/+$/, '')
  const token = process.env.PB_SUPERUSER_TOKEN || DEFAULT_PB_TOKEN
  return { pbUrl, token }
}

export async function getTelemetryConfig(): Promise<TelemetryConfig> {
  const now = Date.now()
  if (cachedConfig && now < cachedConfig.expiresAt) {
    return cachedConfig.value
  }

  const { pbUrl, token } = getPbCredentials()
  try {
    const res: any = await $fetch(`${pbUrl}/api/collections/settings/records`, {
      headers: { Authorization: token },
      query: { perPage: 1 },
      timeout: 2500
    }).catch(() => null)

    const item = res?.items?.[0]
    const saved = item?.social_links?.telemetry_config
    const value: TelemetryConfig = {
      basicAnalytics: saved?.basicAnalytics !== false,
      exoticTelemetry: Boolean(saved?.exoticTelemetry)
    }
    cachedConfig = { value, expiresAt: now + CACHE_TTL_MS }
    return value
  } catch {
    return DEFAULT_CONFIG
  }
}

export async function setTelemetryConfig(next: Partial<TelemetryConfig>, adminToken: string): Promise<TelemetryConfig> {
  const { pbUrl } = getPbCredentials()
  const res: any = await $fetch(`${pbUrl}/api/collections/settings/records`, {
    headers: { Authorization: adminToken },
    query: { perPage: 1 },
    timeout: 4000
  })

  const item = res?.items?.[0]
  const currentSocial = item?.social_links && typeof item.social_links === 'object' ? item.social_links : {}
  const prevCfg = currentSocial.telemetry_config || DEFAULT_CONFIG

  const merged: TelemetryConfig = {
    basicAnalytics: next.basicAnalytics !== undefined ? Boolean(next.basicAnalytics) : prevCfg.basicAnalytics !== false,
    exoticTelemetry: next.exoticTelemetry !== undefined ? Boolean(next.exoticTelemetry) : Boolean(prevCfg.exoticTelemetry)
  }

  const updatedSocial = {
    ...currentSocial,
    telemetry_config: merged
  }

  if (item?.id) {
    await $fetch(`${pbUrl}/api/collections/settings/records/${encodeURIComponent(item.id)}`, {
      method: 'PATCH',
      headers: { Authorization: adminToken, 'Content-Type': 'application/json' },
      body: { social_links: updatedSocial }
    })
  } else {
    await $fetch(`${pbUrl}/api/collections/settings/records`, {
      method: 'POST',
      headers: { Authorization: adminToken, 'Content-Type': 'application/json' },
      body: { site_title: 'مجتمع چاپ و بسته‌بندی نجم', social_links: updatedSocial }
    })
  }

  cachedConfig = { value: merged, expiresAt: Date.now() + CACHE_TTL_MS }
  return merged
}
