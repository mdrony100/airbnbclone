<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'

/**
 * Read-only record modal shared by the admin tables. Every field of the selected
 * row is shown in a two-column sheet; long values (arrays, objects) get the full
 * width. Escape, the backdrop or the Close button dismiss it.
 */
const props = defineProps<{ record: Record<string, any> | null }>()
const emit = defineEmits<{ close: [] }>()

const LABEL_OVERRIDES: Record<string, string> = {
  id: 'ID',
  hostUserId: 'Host',
  guestUserId: 'Guest',
  pricePerNight: 'Nightly rate',
  cleaningFee: 'Cleaning fee',
  createdAt: 'Created',
  updatedAt: 'Updated',
}

function label(key: string): string {
  if (LABEL_OVERRIDES[key]) return LABEL_OVERRIDES[key]
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]/g, ' ')
    .trim()
}

function isBlock(value: unknown): boolean {
  return typeof value === 'object' && value !== null
}

function display(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (typeof value === 'object') return JSON.stringify(value, null, 2)
  return String(value)
}

const fields = computed(() =>
  Object.entries(props.record ?? {})
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ({ key, label: label(key), value, block: isBlock(value) })),
)

const heading = computed(() => {
  const row = props.record ?? {}
  return String(row.title ?? row.name ?? row.subject ?? row.code ?? row.slug ?? 'Record')
})

const subheading = computed(() => {
  const row = props.record ?? {}
  return String(row.id ?? row.code ?? row.slug ?? '')
})

function onKey(event: KeyboardEvent): void {
  if (event.key === 'Escape') emit('close')
}

// The page keeps scrolling until a record is actually open.
watch(
  () => props.record,
  (record) => {
    document.body.style.overflow = record ? 'hidden' : ''
  },
  { immediate: true },
)

onMounted(() => document.addEventListener('keydown', onKey))

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal" appear>
      <div v-if="record" class="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-6">
        <div class="absolute inset-0 bg-ink/45 backdrop-blur-[3px]" @click="emit('close')" />

        <div
          role="dialog"
          aria-modal="true"
          :aria-label="heading"
          class="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-lift sm:rounded-3xl"
        >
          <header class="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
            <div class="min-w-0">
              <p class="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Record</p>
              <h2 class="mt-0.5 truncate font-display text-xl text-ink">{{ heading }}</h2>
              <p v-if="subheading" class="mt-0.5 truncate text-xs text-muted">{{ subheading }}</p>
            </div>
            <button
              type="button"
              class="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-lg leading-none text-muted transition hover:border-ink/30 hover:text-ink"
              aria-label="Close"
              @click="emit('close')"
            >
              &times;
            </button>
          </header>

          <div class="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            <dl class="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <div
                v-for="field in fields"
                :key="field.key"
                :class="field.block ? 'sm:col-span-2' : ''"
              >
                <dt class="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">{{ field.label }}</dt>
                <dd v-if="field.block" class="mt-1 rounded-xl bg-paper px-3 py-2">
                  <pre class="max-h-40 overflow-auto whitespace-pre-wrap break-words text-xs leading-relaxed text-ink/80">{{ display(field.value) }}</pre>
                </dd>
                <dd v-else class="mt-1 break-words text-sm text-ink">{{ display(field.value) }}</dd>
              </div>
            </dl>
          </div>

          <footer class="flex items-center justify-between gap-3 border-t border-line bg-paper/60 px-6 py-3">
            <p class="text-[11px] text-muted">Read-only view</p>
            <button type="button" class="btn-ghost !py-2 text-xs" @click="emit('close')">Close</button>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active, .modal-leave-active { transition: opacity .18s ease; }
.modal-enter-active > div:last-child, .modal-leave-active > div:last-child { transition: transform .18s ease, opacity .18s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
.modal-enter-from > div:last-child, .modal-leave-to > div:last-child { transform: translateY(12px) scale(.98); opacity: 0; }
</style>
