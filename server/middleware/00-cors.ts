// server/middleware/00-cors.ts
// Enables credentialed cross-subdomain API calls from https://chapenajm.com -> https://ir.chapenajm.com/api/*
// so Iranian visitors & admins hit the domestic backend directly without traversing Vercel (fra1) -> Iran.
import { defineEventHandler, getHeader, setHeader, setResponseStatus } from 'h3'

const ALLOWED_ORIGINS = new Set([
  'https://chapenajm.com',
  'https://www.chapenajm.com',
  'https://ir.chapenajm.com'
])

export default defineEventHandler((event) => {
  const path = event.path || ''
  if (!path.startsWith('/api/')) return

  const origin = getHeader(event, 'origin')
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return

  setHeader(event, 'Access-Control-Allow-Origin', origin)
  setHeader(event, 'Access-Control-Allow-Credentials', 'true')
  setHeader(event, 'Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
  setHeader(event, 'Access-Control-Allow-Headers', 'Content-Type, Authorization, Cache-Control, Pragma, X-Requested-With')
  setHeader(event, 'Access-Control-Max-Age', '86400')
  setHeader(event, 'Vary', 'Origin')

  if (event.method === 'OPTIONS') {
    setResponseStatus(event, 204)
    return ''
  }
})
