<!-- components/atom/SearchBox.vue -->
<template>
  <div>
    <!-- Interactive Search Button Trigger -->
    <button
      type="button"
      data-track="nav-search"
      data-telemetry-label="جستجوی سریع در سایت"
      data-telemetry-cat="search"
      @click="openSearch"
      :title="searchBtnTooltip"
      :aria-label="searchPromptText"
      class="flex items-center justify-center gap-2 min-w-[40px] h-10 sm:h-11 px-2.5 sm:px-3 rounded-2xl bg-white hover:bg-najmgrey transition-all duration-200 border border-gray-200/80 shadow-2xs group cursor-pointer"
    >
      <Icon name="mdi:magnify" class="w-5 h-5 text-gray-700 group-hover:text-najmgreen transition-colors flex-shrink-0" />
      <span class="hidden xl:inline-block text-xs text-gray-600 font-medium whitespace-nowrap">
        {{ searchPromptText }}
      </span>
      <kbd class="hidden xl:inline-block px-1.5 py-0.5 bg-gray-100 border border-gray-200 rounded text-[10px] font-mono text-gray-600 group-hover:border-najmgreen/40 group-hover:text-najmgreen transition-colors">
        ⌘K
      </kbd>
    </button>

    <!-- Modern Full Spotlight / Modal Search Experience -->
    <SearchModal
      v-if="hasOpenedSearch"
      :visible="searchOpen"
      @close="closeSearch"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, defineAsyncComponent } from 'vue'
import { useLocale } from '~/composables/useLocale'

const SearchModal = defineAsyncComponent(() => import('./SearchModal.vue'))
const hasOpenedSearch = ref(false)

const emit = defineEmits<{
  (e: 'update:searchOpen', open: boolean): void
}>()

const props = defineProps<{ menuOpen?: boolean }>()
const searchOpen = ref(false)

const { language } = useLocale()

const searchPromptText = computed(() => {
  const lang = (language.value || 'FA').toUpperCase()
  if (lang === 'EN') return 'Search...'
  if (lang === 'AR') return 'بحث...'
  return 'جست‌وجو…'
})

const searchBtnTooltip = computed(() => {
  const lang = (language.value || 'FA').toUpperCase()
  if (lang === 'EN') return 'Search site (Ctrl+K / ⌘K)'
  if (lang === 'AR') return 'البحث في الموقع (Ctrl+K)'
  return 'جستجوی سریع در سایت (Ctrl+K)'
})

function openSearch() {
  hasOpenedSearch.value = true
  searchOpen.value = true
  emit('update:searchOpen', true)
}

function closeSearch() {
  searchOpen.value = false
  emit('update:searchOpen', false)
}

function handleGlobalKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    if (searchOpen.value) closeSearch()
    else openSearch()
  } else if (e.key === 'Escape' && searchOpen.value) {
    closeSearch()
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleGlobalKeydown)
  }
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleGlobalKeydown)
  }
})
</script>
