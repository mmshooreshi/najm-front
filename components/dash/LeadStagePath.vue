<!-- Horizontal path of main stages the lead went through, with time spent in each. -->
<template>
  <div class="overflow-x-auto -mx-1 px-1 pb-1">
    <ol class="flex items-stretch gap-1 min-w-max">
      <template v-for="(s, i) in path" :key="i">
        <li
          class="px-2.5 py-1.5 rounded-lg border text-[11px] leading-5"
          :class="s.current ? s.stage.pillClass : 'bg-white border-slate-200 text-slate-600'"
          :title="`از ${timeLabel(s.from)}`"
        >
          <div class="flex items-center gap-1.5 font-bold" :class="s.current ? '' : 'text-slate-800'">
            <span class="w-1.5 h-1.5 rounded-full" :class="s.stage.dot" />
            {{ s.stage.shortLabel }}
          </div>
          <div class="text-[10px] tabular-nums opacity-70">{{ s.current ? `${humanDuration(s.ms)} در این مرحله` : humanDuration(s.ms) }}</div>
        </li>
        <li v-if="i < path.length - 1" class="flex items-center text-slate-300 text-xs" aria-hidden="true">←</li>
      </template>
      <template v-for="t in lead.tracks || []" :key="t.id">
        <li class="flex items-center text-violet-300 text-xs" aria-hidden="true">+</li>
        <li class="px-2.5 py-1.5 rounded-lg border border-dashed border-violet-300 bg-violet-50/60 text-[11px] leading-5 text-violet-900">
          <div class="font-bold">{{ MAIN_STAGE_MAP[t.stage]?.shortLabel }}</div>
          <div class="text-[10px] opacity-70">همزمان · {{ t.startedAt ? humanDuration(Date.now() - Date.parse(t.startedAt)) : '' }}</div>
        </li>
      </template>
    </ol>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { MAIN_STAGE_MAP } from '~/utils/crmWorkflow'
import { buildStagePath, humanDuration, dayLabel, timeOf } from '~/utils/leadJourney'

const props = defineProps<{ lead: any }>()
const path = computed(() => buildStagePath(props.lead))
const timeLabel = (ts: number) => `${dayLabel(ts)} ${timeOf(ts)}`
</script>
