// composables/useDashRole.ts
import { computed } from 'vue'
import { useCookie } from '#app'
import { getRoleProfile, isRouteAllowedForRole, type DashRoleId } from '~/utils/dashRoles'

export interface DashProfileCookie {
  name: string
  role: DashRoleId
  email?: string
}

export function useDashRole() {
  const profileCookie = useCookie<DashProfileCookie | string | null>('pb_dash_profile', {
    default: () => null
  })

  const parsedProfile = computed<DashProfileCookie>(() => {
    const raw = profileCookie.value
    if (!raw) return { name: 'مدیر کل', role: 'owner' }
    if (typeof raw === 'string') {
      try {
        const obj = JSON.parse(raw)
        return {
          name: obj?.name || 'مدیر',
          role: (obj?.role as DashRoleId) || 'owner',
          email: obj?.email
        }
      } catch {
        return { name: 'مدیر کل', role: 'owner' }
      }
    }
    return {
      name: raw.name || 'مدیر',
      role: (raw.role as DashRoleId) || 'owner',
      email: raw.email
    }
  })

  const roleProfile = computed(() => getRoleProfile(parsedProfile.value.role))
  const canVisualEdit = computed(() => roleProfile.value.canVisualEdit)
  const isRouteAllowed = (path: string) => isRouteAllowedForRole(path, parsedProfile.value.role)

  return {
    userProfile: parsedProfile,
    roleProfile,
    canVisualEdit,
    isRouteAllowed
  }
}
