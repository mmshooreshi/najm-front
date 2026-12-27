<!-- components/BackgroundGradient.vue -->
<template>
  <div class="background-gradient-layer absolute -z-1 inset-x-0 top-0 h-[420px] pointer-events-none" aria-hidden="true" />
</template>

<script setup>
</script>

<style scoped>
.background-gradient-layer {
  background: linear-gradient(180deg, #E7F0F2 0%, #F8FAFC 360px, #F8FAFC 100%);
}
</style>