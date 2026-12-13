<script setup lang="ts">
import { computed } from 'vue'
import SupportTicketsInbox from '@/components/dash/SupportTicketsInbox.vue'
import { useDashboardStore } from '@/stores/dashboard'

const dash = useDashboardStore()
const sectionLabel = computed(() => (dash.mode === 'hosting' ? 'Hosting' : 'Guest'))
</script>

<template>
  <div class="space-y-6">
    <header>
      <p class="label">{{ sectionLabel }}</p>
      <h1 class="mt-1 font-display text-3xl text-ink">Support</h1>
      <p class="mt-1 text-sm text-muted">Raise a ticket and track replies from the StayNest team.</p>
    </header>

    <SupportTicketsInbox />
  </div>
</template>
