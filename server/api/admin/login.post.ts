// server/api/admin/login.post.ts
import PocketBase from 'pocketbase'
import { readBody, setCookie, createError } from 'h3'
import { getRoleProfile, type DashRoleId } from '~/utils/dashRoles'
import { registerOwnerSignal } from '~/server/utils/telemetryOwner'

export default defineEventHandler(async (event) => {
  const { email, password } = await readBody(event)
  if (!email || !password) {
    throw createError({ statusCode: 400, statusMessage: 'ایمیل و گذرواژه را وارد کنید.' })
  }

  const pbUrl = useRuntimeConfig().public.pbUrl || process.env.PB_URL || 'http://188.212.98.234:8090'
  const pb = new PocketBase(pbUrl)

  let token = ''
  let role: DashRoleId = 'owner'
  let displayName = 'مدیر کل'

  try {
    // 1) Try PocketBase v0.23+ _superusers collection
    const res = await pb.collection('_superusers').authWithPassword(email, password)
    token = res.token
  } catch (err1: any) {
    try {
      // 2) Fallback to legacy PocketBase admins API
      const res = await pb.admins.authWithPassword(email, password)
      token = res.token
    } catch (err2: any) {
      try {
        // 3) Staff account in PocketBase users collection (supports role/dashRole field)
        const res = await pb.collection('users').authWithPassword(email, password)
        const record: any = res.record || {}
        const candidateRole = record.dashRole || record.role || ''
        if (!candidateRole && !record.isStaff) {
          throw new Error('حساب کاربری مجوز دسترسی به داشبورد را ندارد.')
        }
        token = res.token
        role = (candidateRole as DashRoleId) || 'sales'
        displayName = record.name || record.username || email.split('@')[0]
      } catch (err3: any) {
        console.error('[Admin Login Failed]', {
          pbUrl,
          email,
          superusersError: err1?.message || err1,
          adminsError: err2?.message || err2,
          usersError: err3?.message || err3
        })

        const status = err1?.status || err2?.status || 401
        const msg = err1?.data?.message || err2?.data?.message || err1?.message || err2?.message || 'ایمیل یا گذرواژه اشتباه است یا به دیتابیس متصل نشد.'

        throw createError({
          statusCode: status,
          statusMessage: msg,
          data: { message: msg }
        })
      }
    }
  }

  const profile = getRoleProfile(role)

  setCookie(event, 'pb_admin', token, {
    httpOnly: false,
    secure: false,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 48
  })

  setCookie(event, 'pb_dash_profile', JSON.stringify({ name: displayName, role: profile.id, email }), {
    httpOnly: false,
    secure: false,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 48
  })

  await registerOwnerSignal(event, { label: `ادمین (${displayName})` }).catch(() => {})

  return { ok: true, role: profile.id, defaultRoute: profile.defaultRoute }
})

