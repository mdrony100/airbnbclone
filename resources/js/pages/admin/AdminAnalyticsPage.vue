<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import AdminStatCard from '@/components/admin/AdminStatCard.vue'
import AdminEmpty from '@/components/admin/AdminEmpty.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import DataTable from '@/components/DataTable.vue'
import { adminApi, usd } from '@/services/adminApi'
import { getToken } from '@/services/api'
import type { AdminAnalytics, AnalyticsRange } from '@/types/admin'

const range = ref<AnalyticsRange>('12m')
const data = ref<AdminAnalytics | null>(null)
const loading = ref(true)
const exporting = ref(false)
const error = ref('')

const ranges: { value: AnalyticsRange; label: string }[] = [
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: '12m', label: 'Last 12 months' },
  { value: 'all', label: 'All time' },
]

const peakRevenue = computed(() => Math.max(1, ...(data.value?.monthly ?? []).map((m) => m.revenue)))

const topPropertyColumns = [
  { key: 'title', label: 'Property' },
  { key: 'bookings', label: 'Bookings', align: 'right' as const },
  { key: 'nights', label: 'Nights', align: 'right' as const },
  { key: 'revenue', label: 'Gross revenue', align: 'right' as const },
  { key: 'platformFee', label: 'Platform fee', align: 'right' as const },
]

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    data.value = await adminApi.analytics(range.value)
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

async function exportCsv(): Promise<void> {
  exporting.value = true
  error.value = ''
  try {
    const token = getToken()
    const res = await fetch(`/api/admin/analytics/export?range=${encodeURIComponent(range.value)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) throw new Error('Could not export CSV report.')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `staynest-analytics-${range.value}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    exporting.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Analytics & reports" subtitle="Track revenue, booking trends, cancellations, payment providers, and top listings.">
      <template #actions>
        <select v-model="range" class="field w-auto" aria-label="Date range" @change="load">
          <option v-for="opt in ranges" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
        </select>
        <button
          :disabled="exporting"
          class="rounded-pill bg-ink px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
          @click="exportCsv"
        >
          {{ exporting ? 'Exporting…' : 'Export CSV' }}
        </button>
      </template>
    </AdminPageHeader>

    <p v-if="error" class="rounded-xl bg-coral-soft px-4 py-3 text-sm text-coral-dark">{{ error }}</p>

    <div v-if="loading" class="text-sm text-muted">Loading analytics…</div>

    <template v-else-if="data">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard label="Gross revenue" :value="usd(data.summary.grossRevenue)" :hint="`${data.summary.confirmedBookings} active bookings`" />
        <AdminStatCard label="Platform fees" :value="usd(data.summary.platformRevenue)" hint="Commission earned" tone="moss" />
        <AdminStatCard label="Average booking" :value="usd(data.summary.averageBookingValue)" :hint="`${data.summary.totalNights} total nights`" />
        <AdminStatCard label="Cancellation rate" :value="`${data.summary.cancellationRate}%`" :hint="`${data.summary.canceledBookings} cancelled`" tone="coral" />
        <AdminStatCard label="Total bookings" :value="data.summary.bookings" hint="In selected period" />
        <AdminStatCard label="New users" :value="data.summary.newUsers" hint="Joined in period" />
        <AdminStatCard label="Published stays" :value="data.summary.activeProperties" hint="Live on marketplace" tone="moss" />
      </div>

      <section class="rounded-card border border-line bg-white p-5 shadow-soft">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-display text-xl text-ink">Revenue trend</h2>
          <span class="text-xs text-muted">Gross bookings excluding cancelled</span>
        </div>
        <div v-if="!data.monthly.length" class="mt-4"><AdminEmpty message="No monthly data for this range." /></div>
        <div v-else class="mt-6 flex h-44 items-end gap-2 sm:gap-3">
          <div v-for="point in data.monthly" :key="point.month" class="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <p class="hidden text-[10px] font-medium text-muted sm:block">{{ point.revenue > 0 ? usd(point.revenue) : '' }}</p>
            <div class="flex w-full flex-1 items-end">
              <div
                class="w-full rounded-t-lg bg-coral/85 transition-all"
                :style="{ height: `${Math.max(4, Math.round((point.revenue / peakRevenue) * 100))}%` }"
                :title="`${point.month}: ${usd(point.revenue)} (${point.bookings} bookings)`"
              />
            </div>
            <p class="truncate text-[10px] font-semibold text-muted">{{ point.month }}</p>
            <p class="text-[10px] text-muted">{{ point.bookings }} bkg</p>
          </div>
        </div>
      </section>

      <div class="grid gap-6 xl:grid-cols-2">
        <section class="rounded-card border border-line bg-white p-5 shadow-soft">
          <h2 class="font-display text-xl text-ink">Bookings by status</h2>
          <div v-if="!data.statusBreakdown.length" class="mt-4"><AdminEmpty message="No bookings in this period." /></div>
          <ul v-else class="mt-4 divide-y divide-line">
            <li v-for="row in data.statusBreakdown" :key="row.status" class="flex items-center justify-between py-3">
              <div class="flex items-center gap-2">
                <AdminPill :status="row.status" />
                <span class="text-sm text-muted">{{ row.count }} bookings</span>
              </div>
              <span class="text-sm font-semibold text-ink">{{ usd(row.revenue) }}</span>
            </li>
          </ul>
        </section>

        <section class="rounded-card border border-line bg-white p-5 shadow-soft">
          <h2 class="font-display text-xl text-ink">Revenue by payment method</h2>
          <div v-if="!data.paymentBreakdown.length" class="mt-4"><AdminEmpty message="No completed payments in this period." /></div>
          <ul v-else class="mt-4 divide-y divide-line">
            <li v-for="row in data.paymentBreakdown" :key="row.provider" class="flex items-center justify-between py-3">
              <div>
                <p class="text-sm font-semibold capitalize text-ink">{{ row.provider }}</p>
                <p class="text-xs text-muted">{{ row.count }} bookings</p>
              </div>
              <span class="text-sm font-semibold text-ink">{{ usd(row.revenue) }}</span>
            </li>
          </ul>
        </section>
      </div>

      <section class="space-y-3">
        <h2 class="font-display text-xl text-ink">Top properties</h2>
        <AdminEmpty v-if="!data.topProperties.length" message="No property revenue data in this period." />
        <DataTable
          v-else
          :items="data.topProperties"
          :columns="topPropertyColumns"
          row-key="id"
          item-label="properties"
          :per-page="10"
        >
          <template #cell-title="{ item }">
            <p class="font-semibold text-ink">{{ item.title }}</p>
            <p class="text-xs text-muted">{{ item.city }}, {{ item.state }}</p>
          </template>
          <template #cell-revenue="{ item }">
            <span class="font-semibold text-ink">{{ usd(item.revenue) }}</span>
          </template>
          <template #cell-platformFee="{ item }">
            <span class="text-moss">{{ usd(item.platformFee) }}</span>
          </template>
        </DataTable>
      </section>
    </template>
  </div>
</template>
