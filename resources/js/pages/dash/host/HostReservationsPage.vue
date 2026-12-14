<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useDashboardStore } from '@/stores/dashboard'
import StatusPill from '@/components/dash/StatusPill.vue'
import EmptyState from '@/components/dash/EmptyState.vue'
import DataTable, { type DataTableColumn } from '@/components/DataTable.vue'
import { money } from '@/utils/format'
import RecordModal from '@/components/RecordModal.vue'

/** Flatten a reservation into the label/value sheet shown in the modal. */
function detailOf(r: any): Record<string, unknown> {
  return {
    reference: r.code,
    status: r.status,
    guest: r.guestName,
    guests: r.guests,
    property: r.propertyTitle,
    checkIn: r.checkIn,
    checkOut: r.checkOut,
    nights: r.nights,
    total: r.total,
    paymentStatus: r.paymentStatus,
    host: r.hostName,
  }
}

const viewing = ref<Record<string, unknown> | null>(null)

const columns: DataTableColumn[] = [
  { key: 'guest', label: 'Guest and stay' },
  { key: 'dates', label: 'Dates' },
  { key: 'property', label: 'Property' },
  { key: 'total', label: 'Total' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: '', align: 'right' },
]

const dash = useDashboardStore()
const status = ref('all')
const listingId = ref('all')
const from = ref('')
const query = ref('')

const rows = computed(() => dash.hostReservations.filter((r) => {
  if (status.value !== 'all' && r.status !== status.value) return false
  if (listingId.value !== 'all' && r.listingId !== listingId.value) return false
  if (from.value && r.checkOut < from.value) return false
  if (query.value.trim()) {
    const q = query.value.trim().toLowerCase()
    const hay = `${r.guestName} ${r.code} ${r.propertyTitle}`.toLowerCase()
    if (!hay.includes(q)) return false
  }
  return true
}))

const tabs = ['all', 'upcoming', 'completed', 'canceled']
const clear = (): void => { status.value = 'all'; listingId.value = 'all'; from.value = ''; query.value = '' }
</script>

<template>
  <div class="space-y-6">
    <header>
      <p class="label">Bookings</p>
      <h1 class="mt-1 font-display text-3xl">Reservations</h1>
      <p class="mt-1 text-sm text-muted">{{ dash.hostReservations.length }} stays across your listings, including past and cancelled ones.</p>
    </header>

    <section class="card p-4">
      <div class="flex items-center gap-3 overflow-x-auto">
        <div class="flex shrink-0 gap-1.5">
          <button v-for="t in tabs" :key="t"
                  class="rounded-pill px-3 py-1.5 text-xs font-semibold capitalize transition"
                  :class="status === t ? 'bg-ink text-white' : 'border border-line text-muted hover:text-ink'"
                  @click="status = t">{{ t }}</button>
        </div>
        <div class="ml-auto flex shrink-0 items-center gap-2">
          <input v-model="query" class="field !w-52 !py-2 text-sm" placeholder="Guest or reference" aria-label="Search reservations" />
          <select v-model="listingId" class="field !w-48 !py-2 text-sm" aria-label="Filter by listing">
            <option value="all">All properties</option>
            <option v-for="l in dash.myListings" :key="l.id" :value="l.id">{{ l.title }}</option>
          </select>
          <input v-model="from" type="date" class="field !w-40 !py-2 text-sm" aria-label="Check-out on or after" />
          <button class="shrink-0 text-xs font-semibold text-muted underline-offset-2 hover:text-ink hover:underline" @click="clear">Reset</button>
        </div>
      </div>
    </section>

    <DataTable :items="rows" :columns="columns" row-key="code" :per-page="10" item-label="reservations">
      <template #empty>
        <EmptyState icon="calendar" title="No reservations match" body="Try a different status, property or date." />
      </template>
      <template #cell-guest="{ item: r }">
        <p class="font-medium text-ink">{{ r.guestName }}</p>
        <p class="text-xs text-muted">{{ r.guests }} guests · {{ r.code }}</p>
      </template>
      <template #cell-dates="{ item: r }">
        <span class="text-xs text-muted">{{ r.checkIn }} → {{ r.checkOut }}</span>
      </template>
      <template #cell-property="{ item: r }">
        <span class="text-xs text-ink">{{ r.propertyTitle }}</span>
      </template>
      <template #cell-total="{ item: r }">
        <span class="font-medium text-ink">{{ money(r.breakdown.total) }}</span>
      </template>
      <template #cell-status="{ item: r }">
        <div class="flex items-center gap-2">
          <StatusPill :status="r.status" />
          <button type="button" class="rounded-pill border border-line px-2.5 py-1 text-[11px] font-semibold text-ink transition hover:bg-sand" @click="viewing = detailOf(r)">View</button>
        </div>
      </template>
      <template #cell-actions="{ item: r }">
        <RouterLink :to="`/dashboard/host/reservations/${r.code}`" class="text-xs font-semibold text-coral hover:underline">Open</RouterLink>
      </template>
    </DataTable>
  </div>
  <RecordModal :record="viewing" @close="viewing = null" />
</template>
