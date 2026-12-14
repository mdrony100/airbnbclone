<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import AdminStatCard from '@/components/admin/AdminStatCard.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import AdminEmpty from '@/components/admin/AdminEmpty.vue'
import DataTable from '@/components/DataTable.vue'
import { adminApi, shortDate } from '@/services/adminApi'
import type { AdminReviewRow, ReviewStatus } from '@/types/admin'
import AdminRecordModal from '@/components/admin/AdminRecordModal.vue'

/** Row opened in the read-only drawer. */
const viewing = ref<any>(null)

const rows = ref<AdminReviewRow[]>([])
const meta = ref({ total: 0, page: 1, pages: 1, perPage: 20 })
const totals = ref({ published: 0, hidden: 0, average: 0 })
const status = ref<ReviewStatus | 'all'>('all')
const rating = ref(0)
const page = ref(1)
const loading = ref(true)
const error = ref('')
const notice = ref('')

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.reviews({ status: status.value, rating: rating.value || undefined, page: page.value })
    rows.value = res.data
    meta.value = res.meta
    totals.value = res.totals
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

watch([status, rating], () => {
  page.value = 1
  load()
})

async function moderate(row: AdminReviewRow, next: ReviewStatus): Promise<void> {
  error.value = ''
  notice.value = ''
  try {
    const updated = await adminApi.moderateReview(row.id, next)
    const index = rows.value.findIndex((r) => r.id === row.id)
    if (index >= 0) rows.value[index] = { ...rows.value[index], status: updated.status }
    notice.value = next === 'hidden' ? 'Review hidden from the public listing.' : 'Review published again.'
    await load()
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
    <AdminPageHeader title="Reviews" subtitle="Moderate guest reviews before they influence a listing's rating." />

    <div class="grid gap-4 sm:grid-cols-3">
      <AdminStatCard label="Published" :value="totals.published" tone="moss" />
      <AdminStatCard label="Hidden" :value="totals.hidden" tone="coral" />
      <AdminStatCard label="Average rating" :value="totals.average.toFixed(2)" />
    </div>

    <p v-if="error" class="rounded-xl bg-coral-soft px-4 py-3 text-sm text-coral-dark">{{ error }}</p>
    <p v-if="notice" class="rounded-xl bg-moss/10 px-4 py-3 text-sm text-moss">{{ notice }}</p>

    <DataTable
      @view="viewing = $event"
      :items="rows"
      :loading="loading"
      loading-text="Loading reviews…"
      :server-side="true"
      :page="meta.page"
      :total="meta.total"
      :total-pages="meta.pages"
      :per-page="meta.perPage"
      item-label="reviews"
      @page-change="go"
    >
      <template #toolbar>
        <div class="flex flex-wrap items-center gap-3 rounded-card border border-line bg-white p-3 shadow-soft">
          <select v-model="status" class="rounded-xl border border-line px-3 py-2 text-sm capitalize outline-none focus:border-coral">
            <option value="all">All reviews</option>
            <option value="published">Published</option>
            <option value="hidden">Hidden</option>
          </select>
          <select v-model.number="rating" class="rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral">
            <option :value="0">Any rating</option>
            <option v-for="n in 5" :key="n" :value="n">{{ n }} stars</option>
          </select>
          <span class="text-xs text-muted">{{ meta.total }} reviews</span>
        </div>
      </template>

      <template #empty>
        <AdminEmpty message="No reviews match these filters." />
      </template>

      <template #item="{ item: row }">
        <article class="rounded-card border border-line bg-white p-4 shadow-soft">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-sm font-semibold text-ink">{{ row.guestName }}</span>
                <span class="text-xs text-coral-dark">{{ '★'.repeat(row.rating) }}</span>
                <AdminPill :status="row.status" />
                <button
                  type="button"
                  class="rounded-pill border border-line px-2.5 py-1 text-[11px] font-semibold text-ink transition hover:bg-sand"
                  @click="viewing = row"
                >
                  View
                </button>
              </div>
              <p class="mt-1 text-xs text-muted">{{ row.propertyTitle }} · host {{ row.hostName }} · {{ shortDate(row.at) }}</p>
              <p class="mt-2 max-w-3xl text-sm text-ink">{{ row.text }}</p>
              <p v-if="row.hostReply" class="mt-2 max-w-3xl rounded-xl bg-sand/50 px-3 py-2 text-xs text-muted">Host replied: {{ row.hostReply }}</p>
            </div>
            <button
              class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold"
              :class="row.status === 'hidden' ? 'bg-ink text-paper' : 'text-coral-dark hover:bg-coral-soft'"
              @click="moderate(row, row.status === 'hidden' ? 'published' : 'hidden')"
            >
              {{ row.status === 'hidden' ? 'Publish' : 'Hide' }}
            </button>
          </div>
        </article>
      </template>
    </DataTable>
  </div>
  <AdminRecordModal :record="viewing" @close="viewing = null" />
</template>
