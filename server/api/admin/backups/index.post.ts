// server/api/admin/backups/index.post.ts
import { defineEventHandler, readBody } from 'h3'
import { requireBackupAuth, pbAdminFetch } from '~/server/utils/backupClient'

export default defineEventHandler(async (event) => {
  const ctx = requireBackupAuth(event)
  const body = await readBody(event).catch(() => ({}))

  let name = typeof body?.name === 'string' ? body.name.trim() : ''
  if (name) {
    // PocketBase requires alphanumeric/underscore/dash ending in .zip
    name = name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.zip$/i, '')
    if (name) name = `${name}.zip`
  }

  await pbAdminFetch(ctx, '/api/backups', {
    method: 'POST',
    body: JSON.stringify(name ? { name } : {})
  })

  return { ok: true, name: name || 'auto' }
})
