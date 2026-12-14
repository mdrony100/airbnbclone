<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import AdminEmpty from '@/components/admin/AdminEmpty.vue'
import DataTable from '@/components/DataTable.vue'
import { adminApi, usd } from '@/services/adminApi'
import type { AdminPropertyRow, PropertyStatus } from '@/types/admin'
import RecordModal from '@/components/RecordModal.vue'

/** Row opened in the read-only drawer. */
const viewing = ref<any>(null)

const rows = ref<AdminPropertyRow[]>([])
const meta = ref({ total: 0, page: 1, pages: 1, perPage: 20 })
const search = ref('')
const status = ref<PropertyStatus | 'all'>('all')
const page = ref(1)
const loading = ref(true)
const error = ref('')
const notice = ref('')
const editing = ref<string | null>(null)
const draft = reactive({
  title: '', summary: '', pricePerNight: 0, cleaningFee: 0, guests: 1, bedrooms: 0, beds: 1, baths: 1,
})

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.properties({ search: search.value, status: status.value, page: page.value })
    rows.value = res.data
    meta.value = res.meta
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

let debounce: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  clearTimeout(debounce)
  debounce = setTimeout(() => {
    page.value = 1
    load()
  }, 300)
})
watch(status, () => {
  page.value = 1
  load()
})

async function setStatus(row: AdminPropertyRow, next: PropertyStatus): Promise<void> {
  error.value = ''
  notice.value = ''
  try {
    const updated = await adminApi.updateProperty(row.id, { status: next })
    const index = rows.value.findIndex((r) => r.id === row.id)
    if (index >= 0) rows.value[index] = updated
    notice.value = `${updated.title} is now ${next}.`
  } catch (e) {
    error.value = (e as Error).message
  }
}

function startEdit(row: AdminPropertyRow): void {
  editing.value = editing.value === row.id ? null : row.id
  const source = row as unknown as Record<string, number | string>
  draft.title = row.title
  draft.summary = row.summary ?? ''
  draft.pricePerNight = Number(source.pricePerNight ?? 0)
  draft.cleaningFee = Number(source.cleaningFee ?? 0)
  draft.guests = Number(source.guests ?? 1)
  draft.bedrooms = Number(source.bedrooms ?? 0)
  draft.beds = Number(source.beds ?? 1)
  draft.baths = Number(source.baths ?? 1)
}

async function saveContent(row: AdminPropertyRow): Promise<void> {
  error.value = ''
  notice.value = ''
  try {
    const updated = await adminApi.updateProperty(row.id, { ...draft })
    const index = rows.value.findIndex((r) => r.id === row.id)
    if (index >= 0) rows.value[index] = { ...rows.value[index], ...updated }
    notice.value = `${updated.title} updated. The homepage cards use this data.`
    editing.value = null
  } catch (e) {
    error.value = (e as Error).message
  }
}

async function toggleFeatured(row: AdminPropertyRow): Promise<void> {
  error.value = ''
  try {
    const updated = await adminApi.updateProperty(row.id, { featured: !row.featured })
    const index = rows.value.findIndex((r) => r.id === row.id)
    if (index >= 0) rows.value[index] = updated
    notice.value = updated.featured ? `${updated.title} featured on the homepage.` : `${updated.title} removed from featured.`
  } catch (e) {
    error.value = (e as Error).message
  }
}

async function remove(row: AdminPropertyRow): Promise<void> {
  error.value = ''
  notice.value = ''
  if (!window.confirm(`Delete “${row.title}”? This cannot be undone.`)) return
  try {
    await adminApi.deleteProperty(row.id)
    rows.value = rows.value.filter((r) => r.id !== row.id)
    meta.value.total -= 1
    notice.value = 'Property deleted.'
  } catch (e) {
    error.value = (e as Error).message
  }
}

function go(next: number): void {
  if (next < 1 || next > meta.value.pages) return
  page.value = next
  load()
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Properties" subtitle="Publish, pause or suspend listings and pick what the homepage features.">
      <template #actions>
        <span class="rounded-pill border border-line bg-white px-3 py-1.5 text-xs font-semibold text-muted">{{ meta.total }} listings</span>
      </template>
    </AdminPageHeader>

    <p v-if="error" class="rounded-xl bg-coral-soft px-4 py-3 text-sm text-coral-dark">{{ error }}</p>
    <p v-if="notice" class="rounded-xl bg-moss/10 px-4 py-3 text-sm text-moss">{{ notice }}</p>

    <DataTable
      :items="rows"
      :loading="loading"
      loading-text="Loading properties…"
      :server-side="true"
      :page="meta.page"
      :total="meta.total"
      :total-pages="meta.pages"
      :per-page="meta.perPage"
      item-label="listings"
      @page-change="go"
    >
      <template #toolbar>
        <div class="flex flex-wrap items-center gap-3 rounded-card border border-line bg-white p-3 shadow-soft">
          <input v-model="search" type="search" placeholder="Search title, city or state" class="min-w-[220px] flex-1 rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral" />
          <select v-model="status" class="rounded-xl border border-line px-3 py-2 text-sm capitalize outline-none focus:border-coral">
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="paused">Paused</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </template>

      <template #empty>
        <AdminEmpty message="No properties match these filters." />
      </template>

      <template #item="{ item: row }">
        <article class="flex flex-col gap-4 rounded-card border border-line bg-white p-4 shadow-soft sm:flex-row sm:items-center">
          <img v-if="row.photos[0]" :src="row.photos[0]" :alt="row.title" class="h-20 w-28 flex-none rounded-xl object-cover" />
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="font-semibold text-ink">{{ row.title }}</h2>
              <AdminPill :status="row.status" />
              <span v-if="row.featured" class="rounded-pill bg-coral-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-coral-dark">Featured</span>
              <button
                type="button"
                class="rounded-pill border border-line bg-white px-2.5 py-0.5 text-[11px] font-semibold text-ink transition hover:border-ink/30"
                @click="viewing = row"
              >
                View
              </button>
            </div>
            <p class="mt-1 text-xs text-muted">{{ row.city }}, {{ row.stateCode }} · {{ row.type }} · host {{ row.hostName }}</p>
            <p class="mt-1 text-xs text-muted">{{ usd(row.pricePerNight) }} / night · {{ row.bookings }} bookings · {{ row.reviewCount }} reviews · {{ row.rating.toFixed(2) }}★</p>
          </div>
          <div class="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
            <select :value="row.status" class="rounded-lg border border-line px-2 py-1.5 text-xs capitalize" @change="setStatus(row, ($event.target as HTMLSelectElement).value as PropertyStatus)">
              <option value="published">published</option>
              <option value="draft">draft</option>
              <option value="paused">paused</option>
              <option value="suspended">suspended</option>
            </select>
            <div class="flex flex-wrap gap-2">
              <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:bg-sand/60" @click="startEdit(row)">
                {{ editing === row.id ? 'Close editor' : 'Edit content' }}
              </button>
              <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:bg-sand/60" @click="toggleFeatured(row)">
                {{ row.featured ? 'Unfeature' : 'Feature' }}
              </button>
              <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-coral-dark hover:bg-coral-soft" @click="remove(row)">Delete</button>
            </div>
          </div>

          <div v-if="editing === row.id" class="mt-4 rounded-xl border border-line bg-sand/30 p-3">
            <div class="grid gap-2 sm:grid-cols-2">
              <label class="block text-[11px] font-semibold uppercase tracking-wide text-muted">Title
                <input v-model="draft.title" class="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm font-normal normal-case text-ink outline-none focus:border-coral" />
              </label>
              <label class="block text-[11px] font-semibold uppercase tracking-wide text-muted">Summary
                <input v-model="draft.summary" class="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm font-normal normal-case text-ink outline-none focus:border-coral" />
              </label>
            </div>
            <div class="mt-2 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <label class="block text-[11px] font-semibold uppercase tracking-wide text-muted">Nightly $
                <input v-model.number="draft.pricePerNight" type="number" min="1" class="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm font-normal text-ink outline-none focus:border-coral" />
              </label>
              <label class="block text-[11px] font-semibold uppercase tracking-wide text-muted">Cleaning $
                <input v-model.number="draft.cleaningFee" type="number" min="0" class="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm font-normal text-ink outline-none focus:border-coral" />
              </label>
              <label class="block text-[11px] font-semibold uppercase tracking-wide text-muted">Sleeps
                <input v-model.number="draft.guests" type="number" min="1" class="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm font-normal text-ink outline-none focus:border-coral" />
              </label>
              <label class="block text-[11px] font-semibold uppercase tracking-wide text-muted">Bedrooms
                <input v-model.number="draft.bedrooms" type="number" min="0" class="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm font-normal text-ink outline-none focus:border-coral" />
              </label>
              <label class="block text-[11px] font-semibold uppercase tracking-wide text-muted">Beds
                <input v-model.number="draft.beds" type="number" min="1" class="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm font-normal text-ink outline-none focus:border-coral" />
              </label>
              <label class="block text-[11px] font-semibold uppercase tracking-wide text-muted">Baths
                <input v-model.number="draft.baths" type="number" min="0" step="0.5" class="mt-1 w-full rounded-lg border border-line px-2 py-1.5 text-sm font-normal text-ink outline-none focus:border-coral" />
              </label>
            </div>
            <button class="mt-3 rounded-pill bg-ink px-4 py-2 text-xs font-semibold text-paper" @click="saveContent(row)">Save listing</button>
          </div>
        </article>
      </template>
    </DataTable>
  </div>
  <RecordModal :record="viewing" @close="viewing = null" />
</template>
