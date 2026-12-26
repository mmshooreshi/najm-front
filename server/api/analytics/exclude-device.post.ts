// server/api/analytics/exclude-device.post.ts
import { defineEventHandler, readBody, getCookie, getHeader, createError } from 'h3'
import { addExcludedFingerprint, removeExcludedFingerprint, getExcludedFingerprints } from '../../utils/telemetryDb.ts'
import { getOwnerRegistry, saveOwnerRegistry } from '../../utils/telemetryOwner.ts'

export default defineEventHandler(async (event) => {
  const isDev = process.env.NODE_ENV !== 'production' || Boolean((process as any).dev)
  const token =
    getCookie(event, 'pb_admin') ||
    getHeader(event, 'authorization')?.replace(/^Bearer\s+/i, '')

  if (!token && !isDev) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: Admin authentication required'
    })
  }

  const body = (await readBody(event)) || {}
  const { action, fingerprint, visitor_id, ip_hash, alias, auto_exclude_ip } = body

  const reg = await getOwnerRegistry(true)

  if (typeof auto_exclude_ip === 'boolean') {
    reg.autoExcludeOwnerIp = auto_exclude_ip
  }

  if (typeof alias === 'string' && (fingerprint || visitor_id)) {
    const key = String(fingerprint || visitor_id)
    if (alias.trim()) {
      reg.aliases[key] = alias.trim()
    } else {
      delete reg.aliases[key]
    }
  } else if (typeof alias === 'string' && ip_hash && typeof ip_hash === 'string') {
    const trimmed = alias.trim()
    const prev = reg.ipMeta[ip_hash]
    if (trimmed) {
      reg.aliases[ip_hash] = trimmed
      reg.ipMeta[ip_hash] = {
        label: trimmed,
        updatedAt: new Date().toISOString(),
        auto: prev?.auto ?? false
      }
    } else {
      delete reg.aliases[ip_hash]
      if (prev) {
        reg.ipMeta[ip_hash] = { ...prev, label: undefined, updatedAt: new Date().toISOString() }
      }
    }
  }

  if (action === 'exclude') {
    if (fingerprint && typeof fingerprint === 'string') {
      addExcludedFingerprint(fingerprint)
      if (!reg.fingerprints.includes(fingerprint)) reg.fingerprints.push(fingerprint)
    }
    if (visitor_id && typeof visitor_id === 'string' && !reg.visitorIds.includes(visitor_id)) {
      reg.visitorIds.push(visitor_id)
    }
    if (ip_hash && typeof ip_hash === 'string' && !reg.ipHashes.includes(ip_hash)) {
      reg.ipHashes.push(ip_hash)
      reg.ipMeta[ip_hash] = { label: alias || 'شبکه ادمین', updatedAt: new Date().toISOString(), auto: false }
    }
  } else if (action === 'include') {
    if (fingerprint && typeof fingerprint === 'string') {
      removeExcludedFingerprint(fingerprint)
      reg.fingerprints = reg.fingerprints.filter((f) => f !== fingerprint)
    }
    if (visitor_id && typeof visitor_id === 'string') {
      reg.visitorIds = reg.visitorIds.filter((v) => v !== visitor_id)
    }
    if (ip_hash && typeof ip_hash === 'string') {
      reg.ipHashes = reg.ipHashes.filter((h) => h !== ip_hash)
      delete reg.ipMeta[ip_hash]
    }
  } else if (typeof auto_exclude_ip !== 'boolean' && typeof alias !== 'string') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request: action or valid update field is required'
    })
  }

  const updated = await saveOwnerRegistry(reg)

  return {
    success: true,
    action,
    fingerprint,
    excluded_fingerprints: Array.from(new Set([...getExcludedFingerprints(), ...updated.fingerprints])),
    owner_registry: updated
  }
})
