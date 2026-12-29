<!-- Quick contact actions + overflow menu for a lead row. -->
<template>
  <div class="flex items-center gap-0.5" @click.stop>
    <a :href="`tel:${req.phone}`" class="h-7 px-2.5 rounded-lg bg-[#014439] hover:bg-[#03604f] text-white text-[11px] font-bold flex items-center gap-1 transition-colors" title="تماس">
      <AdminIcon name="phone" class="w-3.5 h-3.5" />
      <span>تماس</span>
    </a>
    <button type="button" class="act" title="ثبت تماس بی‌پاسخ + پیامک" @click="$emit('missed')">
      <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5l-2.5 1.5a11 11 0 0 0 5 5l1.5 -2.5l5 2v4a2 2 0 0 1 -2 2a16 16 0 0 1 -15 -15a2 2 0 0 1 2 -2" /><path d="M16 3l5 5M21 3l-5 5" /></svg>
    </button>
    <button type="button" class="act" title="پیامک" @click="$emit('sms')">
      <AdminIcon name="message" class="w-4 h-4" />
    </button>
    <a :href="whatsapp" target="_blank" rel="noopener" class="act" title="واتساپ">
      <AdminIcon name="whatsapp" class="w-4 h-4" />
    </a>
    <button ref="moreRef" type="button" class="act" title="بیشتر" @click="menu = !menu; confirmDel = false">
      <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg>
    </button>

    <DashPopover v-model:open="menu" :anchor="moreRef" :width="200" :max-height="220" align="end">
      <div class="p-1 text-xs">
        <button type="button" class="menu-item" @click="menu = false; $emit('archive')">
          <AdminIcon name="folder" class="w-3.5 h-3.5 text-slate-400" />
          {{ req.archived ? 'خارج کردن از آرشیو' : 'آرشیو' }}
        </button>
        <button type="button" class="menu-item" @click="copyPhone">
          <AdminIcon name="copy" class="w-3.5 h-3.5 text-slate-400" />
          کپی شماره
        </button>
        <div class="my-1 h-px bg-slate-100" />
        <button v-if="!confirmDel" type="button" class="menu-item text-rose-600 hover:!bg-rose-50" @click="confirmDel = true">
          <AdminIcon name="trash" class="w-3.5 h-3.5" />
          حذف کامل…
        </button>
        <div v-else class="p-1.5 space-y-1.5">
          <p class="text-[11px] text-slate-600">این درخواست برای همیشه حذف شود؟</p>
          <div class="flex gap-1">
            <button type="button" class="flex-1 h-7 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer" @click="menu = false; $emit('delete')">حذف</button>
            <button type="button" class="flex-1 h-7 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer" @click="confirmDel = false">انصراف</button>
          </div>
        </div>
      </div>
    </DashPopover>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'
import DashPopover from '~/components/dash/DashPopover.vue'

const props = defineProps<{ req: any; whatsapp: string }>()
defineEmits<{ (e: 'missed' | 'sms' | 'archive' | 'delete'): void }>()

const moreRef = ref<HTMLElement | null>(null)
const menu = ref(false)
const confirmDel = ref(false)

function copyPhone() {
  menu.value = false
  navigator.clipboard?.writeText(props.req.phone || '')
  window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', text: 'شماره کپی شد.' } }))
}
</script>

<style scoped>
.act {
  @apply bg-transparent border-0 w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer;
}
.menu-item {
  @apply bg-transparent border-0 w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-right text-slate-700 hover:bg-slate-100 cursor-pointer;
}
</style>
