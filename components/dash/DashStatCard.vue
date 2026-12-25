<!-- components/dash/DashStatCard.vue -->
<template>
  <div class="relative overflow-hidden rounded-2xl bg-white border border-slate-200/80 shadow-xs p-4 sm:p-5 transition-all duration-200 hover:border-emerald-400/60 hover:shadow-md group">
    <!-- Ambient Glow Accent -->
    <div
      class="absolute -top-12 -right-12 w-28 h-28 rounded-full blur-2xl opacity-15 transition-opacity duration-300 group-hover:opacity-25 pointer-events-none"
      :class="glowColorClass"
    ></div>

    <div class="relative z-10 flex items-start justify-between">
      <div class="space-y-1">
        <p class="text-xs font-semibold text-slate-500 font-d4">{{ title }}</p>
        <div class="flex items-baseline gap-2">
          <span class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-mono">{{ value }}</span>
          <span v-if="unit" class="text-xs font-medium text-slate-500">{{ unit }}</span>
        </div>
      </div>

      <div
        class="w-10 h-10 rounded-xl flex items-center justify-center border shadow-xs transition-transform duration-200 group-hover:scale-105"
        :class="iconBgClass"
      >
        <AdminIcon :name="icon" class="w-5 h-5" :class="iconColorClass" />
      </div>
    </div>

    <!-- Subtitle / Trend & Action Footer -->
    <div v-if="subtitle || change !== undefined || actionLabel" class="relative z-10 mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
      <span class="text-slate-500 text-[11px] truncate">{{ subtitle }}</span>
      <div class="flex items-center gap-1.5 shrink-0">
        <span
          v-if="change !== undefined"
          class="font-semibold text-[11px] px-1.5 py-0.5 rounded-md font-mono"
          :class="change >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'"
        >
          {{ change >= 0 ? '+' : '' }}{{ change }}%
        </span>
        <button
          v-if="actionLabel"
          type="button"
          @click.stop="$emit('action')"
          class="px-2 py-0.5 rounded-lg bg-slate-100/90 hover:bg-slate-900 hover:text-white text-slate-600 border border-slate-200/80 text-[11px] font-bold transition cursor-pointer"
          title="مشاهده خلاصه سریع"
        >
          {{ actionLabel }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AdminIcon from '~/components/admin/AdminIcon.vue'

interface Props {
  title: string
  value: string | number
  icon: string
  unit?: string
  subtitle?: string
  change?: number
  actionLabel?: string
  variant?: 'emerald' | 'amber' | 'cyan' | 'purple' | 'rose'
}

defineEmits<{
  (e: 'action'): void
}>()

const props = withDefaults(defineProps<Props>(), {
  variant: 'emerald'
})

const glowColorClass = computed(() => {
  switch (props.variant) {
    case 'amber': return 'bg-amber-500'
    case 'cyan': return 'bg-cyan-500'
    case 'purple': return 'bg-purple-500'
    case 'rose': return 'bg-rose-500'
    default: return 'bg-emerald-500'
  }
})

const iconBgClass = computed(() => {
  switch (props.variant) {
    case 'amber': return 'bg-amber-50 border-amber-200'
    case 'cyan': return 'bg-cyan-50 border-cyan-200'
    case 'purple': return 'bg-purple-50 border-purple-200'
    case 'rose': return 'bg-rose-50 border-rose-200'
    default: return 'bg-emerald-50 border-emerald-200'
  }
})

const iconColorClass = computed(() => {
  switch (props.variant) {
    case 'amber': return 'text-amber-700'
    case 'cyan': return 'text-cyan-700'
    case 'purple': return 'text-purple-700'
    case 'rose': return 'text-rose-700'
    default: return 'text-emerald-700'
  }
})
</script>
