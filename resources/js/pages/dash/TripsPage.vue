<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import StatusPill from '@/components/dash/StatusPill.vue'
import EmptyState from '@/components/dash/EmptyState.vue'
import DataTable, { type DataTableColumn } from '@/components/DataTable.vue'
import { useAuthStore } from '@/stores/auth'
import { useDashboardStore } from '@/stores/dashboard'
import { dateShort, money } from '@/utils/format'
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
  { key: 'property', label: 'Property' },
  { key: 'dates', label: 'Dates' },
  { key: 'host', label: 'Host' },
  { key: 'total', label: 'Total', align: 'right' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: '', align: 'right' },
]

const auth = useAuthStore()
const dash = useDashboardStore()
const route = useRoute()
const router = useRouter()

onMounted(() => {
  if (auth.accountId && dash.accounts.length) {
    dash.refresh().catch(() => {})
  }
})

type Tab = 'upcoming' | 'completed' | 'canceled'
const tab = ref<Tab>((route.query.tab as Tab) ?? 'upcoming')

const tabs = computed(() => ([
  { key: 'upcoming' as Tab, label: 'Upcoming', count: dash.upcomingTrips.length },
  { key: 'completed' as Tab, label: 'Completed', count: dash.completedTrips.length },
  { key: 'canceled' as Tab, label: 'Canceled', count: dash.canceledTrips.length },
]))

const list = computed(() => {
  if (tab.value === 'completed') return dash.completedTrips
  if (tab.value === 'canceled') return dash.canceledTrips
  return dash.upcomingTrips
})

function select(next: Tab): void {
  tab.value = next
  router.replace({ query: { ...route.query, tab: next } })
}
</script>

<template>
  <div class="space-y-6">
    <header>
      <p class="label">Guest</p>
      <h1 class="mt-1 font-display text-3xl text-ink">My trips</h1>
      <p class="mt-1 text-sm text-muted">Reservations are simulated, including payments and receipts.</p>
    </header>

    <div class="flex flex-wrap gap-2" role="tablist" aria-label="Trip status">
      <button
        v-for="t in tabs"
        :key="t.key"
        role="tab"
        :aria-selected="tab === t.key"
        class="rounded-full border px-4 py-2 text-sm font-semibold transition"
        :class="tab === t.key ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink/70 hover:border-ink/25'"
        @click="select(t.key)"
      >
        {{ t.label }} <span class="ml-1 opacity-70">{{ t.count }}</span>
      </button>
    </div>

    <DataTable :items="list" :columns="columns" row-key="code" :per-page="10" item-label="trips">
      <template #empty>
        <EmptyState
          :title="tab === 'upcoming' ? 'No upcoming trips' : tab === 'completed' ? 'No completed stays yet' : 'Nothing cancelled'"
          body="Search the catalogue and book a demo stay to see it appear here."
          icon="ticket"
          action="Find a stay"
          @action="router.push('/search')"
        />
      </template>
      <template #cell-property="{ item: r }">
        <div class="flex items-center gap-3">
          <img :src="r.propertyPhoto" :alt="r.propertyTitle" class="h-12 w-16 shrink-0 rounded-lg object-cover" loading="lazy" />
          <div class="min-w-0">
            <p class="font-semibold text-ink">{{ r.propertyTitle }}</p>
            <p class="font-mono text-[11px] text-muted">{{ r.reference }}</p>
          </div>
        </div>
      </template>
      <template #cell-dates="{ item: r }">
        <p class="text-xs text-ink">{{ dateShort(r.checkIn) }} – {{ dateShort(r.checkOut) }}</p>
        <p class="text-[11px] text-muted">{{ r.guests }} guest{{ r.guests > 1 ? 's' : '' }}</p>
      </template>
      <template #cell-host="{ item: r }">
        <span class="text-xs text-muted">{{ r.hostName }}</span>
      </template>
      <template #cell-total="{ item: r }">
        <span class="font-semibold text-ink">{{ money(r.breakdown.total) }}</span>
      </template>
      <template #cell-status="{ item: r }">
        <div class="flex items-center gap-2">
          <StatusPill :status="r.status" />
          <button type="button" class="rounded-pill border border-line px-2.5 py-1 text-[11px] font-semibold text-ink transition hover:bg-sand" @click="viewing = detailOf(r)">View</button>
        </div>
      </template>
      <template #cell-actions="{ item: r }">
        <RouterLink :to="`/dashboard/trips/${r.code}`" class="text-xs font-semibold text-coral hover:underline">
          View
        </RouterLink>
      </template>
    </DataTable>
  </div>
  <RecordModal :record="viewing" @close="viewing = null" />
</template>
