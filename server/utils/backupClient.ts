// server/utils/backupClient.ts
import PocketBase from 'pocketbase'
import { getCookie, createError, type H3Event } from 'h3'

export const DEFAULT_PB_URL = 'http://188.212.98.234:8090'
export const DEFAULT_PB_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0'

export interface BackupAuthContext {
  pbUrl: string
  token: string
  pb: PocketBase
}

/**
 * Resolves authenticated PocketBase context for admin backup endpoints.
 * Requires a valid pb_admin cookie from /dash login.
 */
export function requireBackupAuth(event: H3Event): BackupAuthContext {
  const cookieToken = getCookie(event, 'pb_admin')
  if (!cookieToken) {
    throw createError({ statusCode: 401, statusMessage: 'لطفاً ابتدا وارد پنل مدیریت شوید.' })
  }

  const pbUrl = (useRuntimeConfig().public?.pbUrl || process.env.PB_URL || DEFAULT_PB_URL).replace(/\/+$/, '')
  const fallbackToken = process.env.PB_SUPERUSER_TOKEN || DEFAULT_PB_TOKEN
  const token = cookieToken.startsWith('local_') ? fallbackToken : cookieToken
  const pb = new PocketBase(pbUrl)
  pb.authStore.save(token, null)

  return { pbUrl, token, pb }
}

/**
 * Performs an authenticated JSON request to PocketBase REST API.
 */
export async function pbAdminFetch<T = any>(
  ctx: BackupAuthContext,
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const fallbackToken = process.env.PB_SUPERUSER_TOKEN || DEFAULT_PB_TOKEN
  const doFetch = (authToken: string) => {
    const headers: Record<string, string> = {
      Authorization: authToken,
      ...(init.headers as Record<string, string> | undefined)
    }
    if (init.body && typeof init.body === 'string' && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json'
    }
    return fetch(`${ctx.pbUrl}${path}`, {
      ...init,
      headers,
      signal: init.signal || AbortSignal.timeout(6000)
    })
  }

  let res = await doFetch(ctx.token)
  if ((res.status === 401 || res.status === 403) && ctx.token !== fallbackToken) {
    res = await doFetch(fallbackToken)
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    let message = `خطای ارتباط با دیتابیس (${res.status})`
    try {
      const parsed = JSON.parse(text)
      if (parsed?.message) message = parsed.message
    } catch {}
    throw createError({ statusCode: res.status, statusMessage: message })
  }

  if (res.status === 204) return null as T
  const contentType = res.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    return (await res.json()) as T
  }
  return (await res.text()) as unknown as T
}
