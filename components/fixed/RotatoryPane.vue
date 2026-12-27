<!-- components/fixed/RotatoryPane.vue -->
<!-- components/RotatoryPane.vue -->
<template>
  <!-- <div  class="fixed w-28 h-28 z-50 bottom-28 right-4 bg-black/70 text-white p-3 rounded-lg z-[9999] text-xs bg-red"> -->
  <div class="fixed right-2 bottom-[calc(0.5rem+env(safe-area-inset-bottom,0px))] sm:right-4 sm:bottom-4 md:right-6 md:bottom-6 z-[9999] w-max h-max text-white p-0 rounded-lg text-xs transform-gpu">
    <rotatory/>
  </div>
</template>

<script setup lang="ts">
import rotatory from '~/components/rotatory.vue'


</script>
