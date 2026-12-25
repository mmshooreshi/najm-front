// composables/useDashRole.ts
import { computed } from 'vue'
import { useCookie } from '#app'
import { getRoleProfile, isRouteAllowedForRole, type DashRoleId } from '~/utils/dashRoles'
import {
  resolveModuleByRoute,
  type DashActionKey,
  type DashModuleId
} from '~/utils/adminPermissions'

export interface DashProfileCookie {
  id?: string
  name: string
  role: DashRoleId
  email?: string
  isSuperAdmin?: boolean
  isImpersonating?: boolean
  impersonatedBy?: { id: string; name: string; email: string } | null
  allowedRoutes?: string[]
  visualEdit?: boolean
  m?: Record<string, string[]>
}

export function useDashRole() {
  const profileCookie = useCookie<DashProfileCookie | string | null>('pb_dash_profile', {
    default: () => null
  })

  const parsedProfile = computed<DashProfileCookie>(() => {
    const raw = profileCookie.value
    if (!raw) return { name: 'مدیر کل', role: 'owner', isSuperAdmin: true }
    let obj: any = raw
    if (typeof raw === 'string') {
      try {
        obj = JSON.parse(raw)
      } catch {
        return { name: 'مدیر کل', role: 'owner', isSuperAdmin: true }
      }
    }
    const role = (obj?.role as DashRoleId) || 'owner'
    const isImpersonating = Boolean(obj?.isImpersonating)
    const isSuperAdmin = isImpersonating
      ? false
      : obj?.isSuperAdmin !== undefined
        ? Boolean(obj.isSuperAdmin)
        : role === 'owner'
    return {
      id: obj?.id || '',
      name: obj?.name || 'مدیر',
      role,
      email: obj?.email || '',
      isSuperAdmin,
      isImpersonating,
      impersonatedBy: obj?.impersonatedBy || null,
      allowedRoutes: Array.isArray(obj?.allowedRoutes) ? obj.allowedRoutes : undefined,
      visualEdit: obj?.visualEdit !== undefined ? Boolean(obj.visualEdit) : undefined,
      m: obj?.m && typeof obj.m === 'object' ? obj.m : undefined
    }
  })

  const roleProfile = computed(() => getRoleProfile(parsedProfile.value.role))
  const isSuperAdmin = computed(() => Boolean(parsedProfile.value.isSuperAdmin))
  const isImpersonating = computed(() => Boolean(parsedProfile.value.isImpersonating))
  const impersonatedBy = computed(() => parsedProfile.value.impersonatedBy || null)

  const canVisualEdit = computed(() => {
    if (isSuperAdmin.value) return true
    if (parsedProfile.value.visualEdit !== undefined) return parsedProfile.value.visualEdit
    return roleProfile.value.canVisualEdit
  })

  const isRouteAllowed = (path: string) => {
    if (path.startsWith('/dash/admins')) {
      return isSuperAdmin.value
    }
    if (isSuperAdmin.value) return true

    const allowed = parsedProfile.value.allowedRoutes
    if (allowed && allowed.length > 0) {
      return allowed.some((r) => path === r || (r !== '/dash' && path.startsWith(r)))
    }
    const compact = parsedProfile.value.m
    if (compact) {
      const mod = resolveModuleByRoute(path)
      if (mod) {
        return Array.isArray(compact[mod.id]) && compact[mod.id].includes('view')
      }
    }
    return isRouteAllowedForRole(path, parsedProfile.value.role)
  }

  const canAction = (moduleId: DashModuleId, action: DashActionKey = 'view') => {
    if (isSuperAdmin.value) return true
    const compact = parsedProfile.value.m
    if (compact) {
      const list = compact[moduleId]
      if (!Array.isArray(list)) return false
      if (action === 'view') return list.includes('view')
      return list.includes('view') && list.includes(action)
    }
    if (action === 'view') {
      const mod = resolveModuleByRoute(moduleId === 'dashboard' ? '/dash' : `/dash/${moduleId}`)
      return mod ? isRouteAllowed(mod.route) : false
    }
    return roleProfile.value.id === 'owner'
  }

  return {
    userProfile: parsedProfile,
    roleProfile,
    isSuperAdmin,
    isImpersonating,
    impersonatedBy,
    canVisualEdit,
    isRouteAllowed,
    canAction
  }
}
