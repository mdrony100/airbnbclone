<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ status?: string | null }>()

const tone = computed(() => {
  const value = String(props.status ?? '').toLowerCase()
  if (['published', 'approved', 'paid', 'completed', 'active', 'answered'].includes(value)) return 'bg-moss/10 text-moss'
  if (['pending', 'scheduled', 'upcoming', 'open'].includes(value)) return 'bg-coral-soft text-coral-dark'
  if (['suspended', 'hidden', 'canceled', 'rejected', 'held'].includes(value)) return 'bg-ink/10 text-ink'
  return 'bg-sand text-muted'
})
</script>

<template>
  <span class="inline-flex items-center rounded-pill px-2.5 py-1 text-[11px] font-semibold capitalize" :class="tone">
    {{ (status ?? '—').replace(/_/g, ' ') }}
  </span>
</template>
