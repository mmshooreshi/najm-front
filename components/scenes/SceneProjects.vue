<!-- components/scenes/SceneProjects.vue -->
<template>
  <div class="flex flex-col flex-grow w-full h-full gap-12 pt-12">
    <!-- Intro for projects (this will fade in/out) -->
    <div class="projects-intro">
      <SceneHeading
        :data="sceneProjects"
        path="sceneProjects"
        :align="isRTL ? 'right' : 'left'"
      />
    </div>

    <!-- Embl cards: always visible -->
    <EmblCards
      :cards="Array.isArray(sceneProjects.cards) ? sceneProjects.cards : []"
      :stackIds="stackIds"
      @visibleStackChanged="$emit('visibleStackChanged', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import SceneHeading from '~/components/scenes/SceneHeading.vue'
import EmblCards from '@/components/cards/EmblCards.vue'
import { useLocale } from '@/composables/useLocale'

defineProps({
  stackIds: Array as PropType<number[]>
})

const { language } = useLocale()
const isRTL = computed(() => language.value === 'FA' || language.value === 'AR')

const homeUI = inject<any>('homeUI') ?? {}
const sceneProjects = computed(() => homeUI?.value?.sceneProjects ?? {})
</script>
