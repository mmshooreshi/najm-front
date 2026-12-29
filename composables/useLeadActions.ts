// composables/useLeadActions.ts
// Shared lead mutations for the list and the dedicated lead page. Keeps the cached list in sync.
import { ref } from 'vue'
import { useDashboardState } from '~/composables/useDashboardCache'
import { staffBareName } from '~/utils/crmWorkflow'

const toast = (type: 'success' | 'error' | 'info', text: string) =>
  window.dispatchEvent(new CustomEvent('toast', { detail: { type, text } }))

export function useLeadActions() {
  const cache = useDashboardState<any[]>('dash-requests-list', () => [])
  const busy = ref(false)

  function syncCache(lead: any) {
    const hit = cache.value.find((r) => r.id === lead.id)
    if (hit && hit !== lead) Object.assign(hit, lead)
  }

  async function patch(lead: any, payload: Record<string, any>, successText?: string): Promise<boolean> {
    busy.value = true
    try {
      const res: any = await $fetch(`/api/admin/requests/${lead.id}`, { method: 'PATCH', body: payload })
      if (res?.lead) Object.assign(lead, res.lead, { _draftNotes: res.lead.notes || '' })
      syncCache(lead)
      toast('success', successText || res?.message || 'پرونده به‌روزرسانی شد.')
      window.dispatchEvent(new CustomEvent('dash-badges-refresh'))
      return true
    } catch (err: any) {
      toast('error', err?.data?.statusMessage || 'خطا در به‌روزرسانی پرونده')
      return false
    } finally {
      busy.value = false
    }
  }

  function setStage(lead: any, next: string) {
    if (next === 'cancelled') {
      const reason = window.prompt('دلیل انصراف را وارد کنید:')
      if (!reason?.trim()) return
      return patch(lead, { status: 'cancelled', cancelReason: reason.trim() })
    }
    return patch(lead, { status: next })
  }

  function forward(lead: any, ids: string[], note: string) {
    if (!ids.length) return
    return patch(lead, { forwardTo: ids, handoffNote: note }, `ارجاع به ${ids.map(staffBareName).join(' و ')} ثبت شد.`)
  }

  function missedCall(lead: any) {
    const time = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit' }).format(new Date())
    const n = (Number(lead.callAttempts) || 0) + 1
    return patch(lead, { status: 'called_no_answer', callAttempts: n, lastCalledAt: `امروز ساعت ${time}` }, `عدم پاسخ ثبت شد (تلاش ${n.toLocaleString('fa-IR')}).`)
  }

  function toggleArchive(lead: any) {
    return patch(lead, { archived: !lead.archived }, lead.archived ? 'از آرشیو خارج شد.' : 'آرشیو شد.')
  }

  async function remove(lead: any): Promise<boolean> {
    try {
      await $fetch(`/api/admin/requests/${lead.id}`, { method: 'DELETE' })
      cache.value = cache.value.filter((r) => r.id !== lead.id)
      toast('success', 'پرونده حذف شد.')
      return true
    } catch {
      toast('error', 'خطا در حذف پرونده')
      return false
    }
  }

  return { busy, patch, setStage, forward, missedCall, toggleArchive, remove }
}
