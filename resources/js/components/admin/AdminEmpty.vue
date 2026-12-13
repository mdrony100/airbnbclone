<script setup lang="ts">
defineProps<{ message: string }>()
</script>

<template>
  <div class="rounded-card border border-dashed border-line bg-white/60 px-6 py-12 text-center">
    <p class="text-sm text-muted">{{ message }}</p>
  </div>
</template>
