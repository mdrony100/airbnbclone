<script setup lang="ts" generic="T extends Record<string, any>">
import { computed, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'

export interface DataTableColumn {
  key: string
  label: string
  align?: 'left' | 'center' | 'right'
  headerClass?: string
  cellClass?: string
}

const props = withDefaults(
  defineProps<{
    items: T[]
    columns?: DataTableColumn[]
    rowKey?: string | ((item: T, index: number) => string | number)
    loading?: boolean
    loadingText?: string
    emptyMessage?: string
    perPage?: number
    serverSide?: boolean
    page?: number
    total?: number
    totalPages?: number
    gridClass?: string
    itemLabel?: string
    card?: boolean
    viewable?: boolean
  }>(),
  {
    columns: undefined,
    rowKey: 'id',
    loading: false,
    loadingText: 'Loading…',
    emptyMessage: 'No records found.',
    perPage: 10,
    serverSide: false,
    page: 1,
    total: 0,
    totalPages: 1,
    gridClass: 'space-y-3',
    itemLabel: 'items',
    card: true,
    viewable: false,
  },
)

const emit = defineEmits<{
  'page-change': [page: number]
  view: [item: T]
}>()

const localPage = ref(props.page)
const localPerPage = ref(props.perPage)

watch(
  () => props.page,
  (val) => {
    if (val >= 1) localPage.value = val
  },
)

watch(
  () => props.perPage,
  (val) => {
    if (val >= 1) localPerPage.value = val
  },
)

const activePerPage = computed(() => (props.serverSide ? props.perPage : localPerPage.value))
const perPageOptions = computed(() => {
  const base = new Set([5, 10, 20, 50, props.perPage])
  return Array.from(base).sort((a, b) => a - b)
})

const currentPage = computed(() => (props.serverSide ? props.page : localPage.value))
const totalItems = computed(() => (props.serverSide ? props.total : props.items.length))
const computedTotalPages = computed(() => {
  if (props.serverSide) return Math.max(1, props.totalPages)
  return Math.max(1, Math.ceil(props.items.length / activePerPage.value))
})

watch(
  () => [props.items.length, localPerPage.value],
  () => {
    if (!props.serverSide && localPage.value > computedTotalPages.value) {
      localPage.value = 1
    }
  },
)

const paginatedItems = computed<T[]>(() => {
  if (props.serverSide) return props.items
  const start = (localPage.value - 1) * activePerPage.value
  return props.items.slice(start, start + activePerPage.value)
})

const rangeStart = computed(() => {
  if (totalItems.value === 0) return 0
  return (currentPage.value - 1) * activePerPage.value + 1
})

const rangeEnd = computed(() => {
  if (totalItems.value === 0) return 0
  return Math.min(currentPage.value * activePerPage.value, totalItems.value)
})

const pageNumbers = computed<(number | '...')[]>(() => {
  const total = computedTotalPages.value
  const current = currentPage.value
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages: (number | '...')[] = [1]
  if (current > 3) pages.push('...')
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let i = start; i <= end; i++) pages.push(i)
  if (current < total - 2) pages.push('...')
  pages.push(total)
  return pages
})

function keyFor(item: T, index: number): string | number {
  if (typeof props.rowKey === 'function') return props.rowKey(item, index)
  return item[props.rowKey] ?? index
}

function go(next: number): void {
  if (next < 1 || next > computedTotalPages.value || next === currentPage.value) return
  if (!props.serverSide) {
    localPage.value = next
  }
  emit('page-change', next)
}
</script>

<template>
  <div class="space-y-4">
    <slot name="toolbar" />

    <div v-if="loading" class="rounded-card border border-line bg-white px-5 py-8 text-center text-sm text-muted shadow-soft">
      {{ loadingText }}
    </div>

    <template v-else-if="!paginatedItems.length">
      <slot name="empty">
        <div class="rounded-card border border-line bg-white px-5 py-10 text-center text-sm text-muted shadow-soft">
          {{ emptyMessage }}
        </div>
      </slot>
    </template>

    <template v-else>
      <!-- Table mode -->
      <div v-if="columns && columns.length" :class="card ? 'overflow-x-auto rounded-card border border-line bg-white shadow-soft' : 'overflow-x-auto'">
        <table class="min-w-full divide-y divide-line text-left text-sm">
          <thead class="bg-paper text-xs uppercase tracking-wider text-muted">
            <tr>
              <th
                v-for="col in columns"
                :key="col.key"
                class="px-4 py-3"
                :class="[
                  col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left',
                  col.headerClass,
                ]"
              >
                {{ col.label }}
              </th>
              <th v-if="viewable" class="px-4 py-3 text-right">View</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <template v-for="(item, index) in paginatedItems" :key="keyFor(item, index)">
              <slot name="row" :item="item" :index="index">
                <tr class="align-top">
                  <td
                    v-for="col in columns"
                    :key="col.key"
                    class="px-4 py-3"
                    :class="[
                      col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left',
                      col.cellClass,
                    ]"
                  >
                    <slot :name="`cell-${col.key}`" :item="item" :index="index">
                      {{ item[col.key] }}
                    </slot>
                  </td>
                  <td v-if="viewable" class="px-4 py-3 text-right">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1 rounded-pill border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-ink/30"
                      @click="emit('view', item)"
                    >
                      View
                    </button>
                  </td>
                </tr>
              </slot>
            </template>
          </tbody>
        </table>
      </div>

      <!-- List / Grid mode -->
      <div v-else :class="gridClass">
        <template v-for="(item, index) in paginatedItems" :key="keyFor(item, index)">
          <slot name="item" :item="item" :index="index" />
          <div v-if="viewable" class="flex justify-end">
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-pill border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-ink/30"
              @click="emit('view', item)"
            >
              View
            </button>
          </div>
        </template>
      </div>

      <!-- Pagination footer -->
      <div
        v-if="totalItems > 0"
        class="flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-3 text-xs text-muted"
      >
        <div class="flex flex-wrap items-center gap-3">
          <span>
            Showing {{ rangeStart }}–{{ rangeEnd }} of {{ totalItems }} {{ itemLabel }}
          </span>
          <label v-if="!serverSide" class="inline-flex items-center gap-1.5">
            <span>Per page</span>
            <select
              v-model.number="localPerPage"
              class="rounded-lg border border-line bg-white px-2 py-1 text-xs font-medium text-ink outline-none focus:border-coral"
              aria-label="Items per page"
            >
              <option v-for="opt in perPageOptions" :key="opt" :value="opt">{{ opt }}</option>
            </select>
          </label>
        </div>
        <nav class="flex flex-wrap items-center gap-1.5" aria-label="Pagination">
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-pill border border-line bg-white px-3 py-1.5 font-semibold text-ink transition hover:border-ink/30 disabled:opacity-40"
            :disabled="currentPage <= 1"
            @click="go(currentPage - 1)"
          >
            <AppIcon name="chevron-left" :size="14" />
            Previous
          </button>

          <template v-for="(p, idx) in pageNumbers" :key="`${p}-${idx}`">
            <span v-if="p === '...'" class="px-1.5 text-muted">…</span>
            <button
              v-else
              type="button"
              class="grid h-8 min-w-8 place-items-center rounded-pill border px-2.5 text-xs font-semibold transition"
              :class="p === currentPage ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink/30'"
              :aria-current="p === currentPage ? 'page' : undefined"
              @click="go(p)"
            >
              {{ p }}
            </button>
          </template>

          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-pill border border-line bg-white px-3 py-1.5 font-semibold text-ink transition hover:border-ink/30 disabled:opacity-40"
            :disabled="currentPage >= computedTotalPages"
            @click="go(currentPage + 1)"
          >
            Next
            <AppIcon name="chevron-right" :size="14" />
          </button>
        </nav>
      </div>
    </template>
  </div>
</template>
