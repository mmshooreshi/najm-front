<!-- components/ScrollWrapperW-webp.vue -->
<template>
  <section
    ref="sectionEl"
    class="relative w-full pt-16 pb-16 md:pt-24 md:pb-24 bg-najmback"
  >
    <SceneCardsIntroUsed />

    <div class="mx-auto max-w-6xl px-4 md:px-6 lg:px-8 mt-4 md:mt-8">
      <SceneProjects
        :stackIds="stackIds"
        @visibleStackChanged="syncStackIds"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, inject, computed, watch } from "vue"
import SceneCardsIntroUsed from "@/components/scenes/SceneCardsIntroUsed.vue"
import SceneProjects from "@/components/scenes/SceneProjects.vue"

interface Card {
  id: number
  loop: string
  text: string
}

interface CardState extends Card {
  bgColor: string
}

const sectionEl = ref<HTMLElement | null>(null)

// homeUI is assumed to be a ref injected higher in the tree
const homeUI = inject<any>("homeUI", ref({}))

const rawCards = computed<Card[]>(() => homeUI.value?.sceneProjects?.cards ?? [])

/* -------------------------------------------------------------------------- */
/* Card data – simple color assignment                                        */
/* -------------------------------------------------------------------------- */

const colorPalette = [
  "#8FBC8F",
  "#E7A7A7",
  "#A4A4D3",
  "#C3C3B4",
  "#D6D6D6",
  "#D6D9D1",
  "#C5C6F1",
  "#88A8B6",
]

const cardStates = computed<CardState[]>(() =>
  rawCards.value.map((card, index) => ({
    ...card,
    bgColor: colorPalette[index % colorPalette.length],
  }))
)

/**
 * stackIds is still passed down so EmblCards / SceneProjects can
 * keep their existing API, but we no longer animate or "stack" here.
 */
const stackIds = ref<number[]>([])

watch(
  rawCards,
  cards => {
    stackIds.value = cards.map(c => c.id)
  },
  { immediate: true }
)

function syncStackIds(newIds: number[]) {
  if (!Array.isArray(newIds) || !newIds.length) return
  stackIds.value = newIds
}
</script>

<style scoped>
.card-preview {
  transition:
    transform 180ms ease,
    box-shadow 180ms ease;
}

.card-preview:hover {
  transform: translateY(-4px);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.35);
}
</style>
