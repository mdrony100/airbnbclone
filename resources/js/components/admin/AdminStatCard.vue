<script setup lang="ts">
defineProps<{ label: string; value: string | number; hint?: string; tone?: 'coral' | 'moss' | 'sand' }>()
</script>

<template>
  <div class="rounded-card border border-line bg-white p-5 shadow-soft">
    <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{{ label }}</p>
    <p class="mt-2 font-display text-3xl text-ink">{{ value }}</p>
    <p v-if="hint" class="mt-1 text-xs" :class="tone === 'coral' ? 'text-coral-dark' : tone === 'moss' ? 'text-moss' : 'text-muted'">
      {{ hint }}
    </p>
  </div>
</template>
