<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import AdminStatCard from '@/components/admin/AdminStatCard.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import AdminEmpty from '@/components/admin/AdminEmpty.vue'
import DataTable, { type DataTableColumn } from '@/components/DataTable.vue'
import { adminApi, dayRange, usd } from '@/services/adminApi'
import type { AdminBookingRow } from '@/types/admin'
import RecordModal from '@/components/RecordModal.vue'

/** Row opened in the read-only drawer. */
const viewing = ref<any>(null)

const rows = ref<AdminBookingRow[]>([])
const meta = ref({ total: 0, page: 1, pages: 1, perPage: 20 })
const totals = ref({ bookings: 0, gross: 0, fees: 0, canceled: 0 })
const search = ref('')
const status = ref('all')
const page = ref(1)
const loading = ref(true)
const error = ref('')
const notice = ref('')
const canceling = ref<string | null>(null)
const reason = ref('')

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.bookings({ search: search.value, status: status.value, page: page.value })
    rows.value = res.data
    meta.value = res.meta
    totals.value = res.totals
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

function startCancel(row: AdminBookingRow): void {
  canceling.value = canceling.value === row.code ? null : row.code
  reason.value = ''
}

async function confirmCancel(row: AdminBookingRow): Promise<void> {
  error.value = ''
  notice.value = ''
  try {
    const updated = await adminApi.cancelBooking(row.code, reason.value.trim())
    const index = rows.value.findIndex((r) => r.code === row.code)
    if (index >= 0) rows.value[index] = { ...rows.value[index], status: updated.status, refundAmount: updated.refund }
    notice.value = `${row.code} cancelled. Refund ${usd(updated.refund)} issued.`
    canceling.value = null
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

const columns: DataTableColumn[] = [
  { key: 'code', label: 'Code' },
  { key: 'property', label: 'Property' },
  { key: 'people', label: 'Guest & Host' },
  { key: 'dates', label: 'Dates' },
  { key: 'total', label: 'Total', align: 'right' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Actions', align: 'right' },
]

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Bookings" subtitle="Every reservation with guest, host, payout split and cancellation control." />

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <AdminStatCard label="Reservations" :value="totals.bookings" />
      <AdminStatCard label="Gross" :value="usd(totals.gross)" tone="moss" />
      <AdminStatCard label="Platform fees" :value="usd(totals.fees)" />
      <AdminStatCard label="Cancelled" :value="totals.canceled" tone="coral" />
    </div>

    <p v-if="error" class="rounded-xl bg-coral-soft px-4 py-3 text-sm text-coral-dark">{{ error }}</p>
    <p v-if="notice" class="rounded-xl bg-moss/10 px-4 py-3 text-sm text-moss">{{ notice }}</p>

    <DataTable
      @view="viewing = $event"
      :items="rows"
      :columns="columns"
      row-key="code"
      :loading="loading"
      loading-text="Loading bookings…"
      :server-side="true"
      :page="meta.page"
      :total="meta.total"
      :total-pages="meta.pages"
      :per-page="meta.perPage"
      item-label="bookings"
      @page-change="go"
    >
      <template #toolbar>
        <div class="flex flex-wrap items-center gap-3 rounded-card border border-line bg-white p-3 shadow-soft">
          <input v-model="search" type="search" placeholder="Search code, guest or email" class="min-w-[220px] flex-1 rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral" />
          <select v-model="status" class="rounded-xl border border-line px-3 py-2 text-sm capitalize outline-none focus:border-coral">
            <option value="all">All bookings</option>
            <option value="upcoming">Upcoming</option>
            <option value="completed">Completed</option>
            <option value="canceled">Cancelled</option>
          </select>
        </div>
      </template>

      <template #empty>
        <AdminEmpty message="No bookings match these filters." />
      </template>

      <template #cell-code="{ item: row }">
        <p class="font-mono text-xs text-ink">{{ row.code }}</p>
        <p class="text-[11px] uppercase tracking-wide text-muted">{{ row.paymentStatus }}</p>
      </template>
      <template #cell-property="{ item: row }">
        <p class="font-semibold text-ink">{{ row.propertyTitle }}</p>
        <p class="text-xs text-muted">{{ row.city }}, {{ row.state }}</p>
      </template>
      <template #cell-people="{ item: row }">
        <p class="text-xs font-medium text-ink">{{ row.guestName }}</p>
        <p class="text-xs text-muted">{{ row.guestEmail }}</p>
        <p class="text-[11px] text-muted">Host: {{ row.hostName }}</p>
      </template>
      <template #cell-dates="{ item: row }">
        <p class="text-xs text-ink">{{ dayRange(row.checkIn, row.checkOut) }}</p>
        <p class="text-[11px] text-muted">{{ row.guests }} guests · {{ row.breakdown.nights }} nights</p>
      </template>
      <template #cell-total="{ item: row }">
        <p class="font-semibold text-ink">{{ usd(row.breakdown.total) }}</p>
        <p class="text-[11px] text-muted">fee {{ usd(row.breakdown.platform) }}</p>
        <p v-if="row.refundAmount" class="text-[11px] text-coral-dark">refunded {{ usd(row.refundAmount) }}</p>
      </template>
      <template #cell-status="{ item: row }">
        <AdminPill :status="row.status" />
      </template>
      <template #cell-actions="{ item: row }">
        <div class="flex flex-col items-end gap-2">
          <div class="flex items-center justify-end gap-2">
            <button type="button" class="rounded-pill border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-sand/60" @click="viewing = row">
              View
            </button>
            <button v-if="row.status !== 'canceled'" class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-coral-dark hover:bg-coral-soft" @click="startCancel(row)">
              {{ canceling === row.code ? 'Close' : 'Cancel' }}
            </button>
          </div>
          <div v-if="canceling === row.code && row.status !== 'canceled'" class="flex flex-wrap justify-end gap-2">
            <input v-model="reason" type="text" placeholder="Reason shown to guest and host" class="w-48 rounded-xl border border-line px-3 py-1.5 text-xs outline-none focus:border-coral" />
            <button class="rounded-pill bg-ink px-3 py-1.5 text-xs font-semibold text-paper" @click="confirmCancel(row)">Confirm</button>
          </div>
        </div>
      </template>
    </DataTable>
  </div>
  <RecordModal :record="viewing" @close="viewing = null" />
</template>
