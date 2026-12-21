// server/routes/api/pb/[...path].ts
import { defineEventHandler, proxyRequest, getRequestURL } from 'h3'

const PB_SERVER_URL = process.env.PB_URL || 'http://188.212.98.234:8090'

export default defineEventHandler(async (event) => {
  const url = getRequestURL(event)
  const targetPath = url.pathname.replace(/^\/api\/pb/, '') || '/'
  const targetUrl = `${PB_SERVER_URL}${targetPath}${url.search}`

  return proxyRequest(event, targetUrl)
})
