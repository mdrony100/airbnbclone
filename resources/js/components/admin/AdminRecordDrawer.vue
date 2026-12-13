<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'

/** Read-only slide-over that shows every field of one admin record. */
const props = defineProps<{ record: Record<string, any> | null; title?: string }>()
const emit = defineEmits<{ close: [] }>()

const label = (key: string): string =>
  key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]/g, ' ')
    .replace(/^./, (c) => c.toUpperCase())
    .trim()

function format(value: unknown): string {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (Array.isArray(value)) return value.length ? value.map((v) => format(v)).join(', ') : '-'
  if (typeof value === 'object' && value) return JSON.stringify(value)
  return String(value)
}

const rows = computed(() => {
  const record = props.record ?? {}
  return Object.entries(record)
    .filter(([, value]) => value !== null && value !== undefined && value !== '')
    .map(([key, value]) => ({ key, label: label(key), value: format(value) }))
})

function onKey(event: KeyboardEvent): void {
  if (event.key === 'Escape') emit('close')
}

onMounted(() => document.addEventListener('keydown', onKey))
onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <Teleport to="body">
    <div v-if="record" class="fixed inset-0 z-50 flex justify-end bg-ink/30" @click.self="emit('close')">
      <aside class="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white shadow-lift">
        <header class="sticky top-0 flex items-center justify-between gap-3 border-b border-line bg-white px-5 py-4">
          <div>
            <p class="text-[11px] uppercase tracking-[0.14em] text-muted">Record</p>
            <h2 class="font-display text-lg text-ink">{{ title || record.title || record.name || record.subject || record.id }}</h2>
          </div>
          <button type="button" class="grid h-9 w-9 place-items-center rounded-full border border-line text-ink" aria-label="Close" @click="emit('close')">
            <span class="text-lg leading-none">&times;</span>
          </button>
        </header>
        <dl class="divide-y divide-line">
          <div v-for="row in rows" :key="row.key" class="grid grid-cols-[140px_1fr] gap-3 px-5 py-3 text-sm">
            <dt class="text-xs uppercase tracking-wide text-muted">{{ row.label }}</dt>
            <dd class="break-words text-ink">{{ row.value }}</dd>
          </div>
        </dl>
      </aside>
    </div>
  </Teleport>
</template>
