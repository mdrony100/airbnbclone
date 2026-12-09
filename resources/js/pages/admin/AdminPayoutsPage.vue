<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import AdminStatCard from '@/components/admin/AdminStatCard.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import AdminEmpty from '@/components/admin/AdminEmpty.vue'
import { adminApi, shortDate, usd } from '@/services/adminApi'
import type { AdminPayoutRow, PayoutStatus } from '@/types/admin'

const rows = ref<AdminPayoutRow[]>([])
const meta = ref({ total: 0, page: 1, pages: 1, perPage: 20 })
const totals = ref({ pending: 0, paid: 0, held: 0 })
const status = ref<PayoutStatus | 'all'>('all')
const page = ref(1)
const loading = ref(true)
const error = ref('')
const notice = ref('')

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.payouts({ status: status.value, page: page.value })
    rows.value = res.data
    meta.value = res.meta
    totals.value = res.totals
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

watch(status, () => {
  page.value = 1
  load()
})

async function setStatus(row: AdminPayoutRow, next: PayoutStatus): Promise<void> {
  error.value = ''
  notice.value = ''
  try {
    const updated = await adminApi.updatePayout(row.id, { status: next })
    const index = rows.value.findIndex((r) => r.id === row.id)
    if (index >= 0) rows.value[index] = { ...rows.value[index], ...updated }
    notice.value = `Payout ${row.id} marked ${next}.`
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
    <AdminPageHeader title="Payouts" subtitle="Approve, hold or release what each host is owed." />

    <div class="grid gap-4 sm:grid-cols-3">
      <AdminStatCard label="Awaiting release" :value="usd(totals.pending)" tone="coral" />
      <AdminStatCard label="Paid out" :value="usd(totals.paid)" tone="moss" />
      <AdminStatCard label="Held for refunds" :value="usd(totals.held)" />
    </div>

    <p v-if="error" class="rounded-xl bg-coral-soft px-4 py-3 text-sm text-coral-dark">{{ error }}</p>
    <p v-if="notice" class="rounded-xl bg-moss/10 px-4 py-3 text-sm text-moss">{{ notice }}</p>

    <div class="flex flex-wrap items-center gap-3 rounded-card border border-line bg-white p-3 shadow-soft">
      <select v-model="status" class="rounded-xl border border-line px-3 py-2 text-sm capitalize outline-none focus:border-coral">
        <option value="all">All payouts</option>
        <option value="pending">Pending</option>
        <option value="scheduled">Scheduled</option>
        <option value="approved">Approved</option>
        <option value="paid">Paid</option>
        <option value="completed">Completed</option>
        <option value="held">Held</option>
        <option value="rejected">Rejected</option>
      </select>
      <span class="text-xs text-muted">{{ meta.total }} payouts</span>
    </div>

    <div v-if="loading" class="text-sm text-muted">Loading payouts…</div>
    <AdminEmpty v-else-if="!rows.length" message="No payouts in this view." />
    <div v-else class="overflow-x-auto rounded-card border border-line bg-white shadow-soft">
      <table class="w-full min-w-[900px] text-left text-sm">
        <thead class="border-b border-line bg-sand/40 text-[11px] uppercase tracking-[0.12em] text-muted">
          <tr>
            <th class="px-4 py-3">Host</th>
            <th class="px-4 py-3">Reservation</th>
            <th class="px-4 py-3">Date</th>
            <th class="px-4 py-3">Gross</th>
            <th class="px-4 py-3">Fee</th>
            <th class="px-4 py-3">Net</th>
            <th class="px-4 py-3">Status</th>
            <th class="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr v-for="row in rows" :key="row.id">
            <td class="px-4 py-3">
              <p class="font-semibold text-ink">{{ row.hostName }}</p>
              <p class="text-xs text-muted">{{ row.hostEmail }}</p>
            </td>
            <td class="px-4 py-3">
              <p class="font-mono text-xs text-muted">{{ row.reservationCode }}</p>
              <p class="text-xs text-ink">{{ row.propertyTitle }}</p>
            </td>
            <td class="px-4 py-3 text-xs text-muted">{{ shortDate(row.date) }}</td>
            <td class="px-4 py-3 text-xs">{{ usd(row.gross) }}</td>
            <td class="px-4 py-3 text-xs text-muted">-{{ usd(row.platformFee) }}</td>
            <td class="px-4 py-3 text-sm font-semibold text-ink">{{ usd(row.net) }}</td>
            <td class="px-4 py-3"><AdminPill :status="row.status" /></td>
            <td class="px-4 py-3">
              <div class="flex flex-wrap justify-end gap-2">
                <button v-if="['pending', 'scheduled'].includes(row.status)" class="rounded-pill bg-moss px-3 py-1.5 text-xs font-semibold text-white" @click="setStatus(row, 'approved')">Approve</button>
                <button v-if="['approved', 'pending', 'scheduled'].includes(row.status)" class="rounded-pill bg-ink px-3 py-1.5 text-xs font-semibold text-paper" @click="setStatus(row, 'paid')">Mark paid</button>
                <button v-if="row.status !== 'held'" class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-ink" @click="setStatus(row, 'held')">Hold</button>
                <button v-if="row.status !== 'rejected'" class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-coral-dark" @click="setStatus(row, 'rejected')">Reject</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="flex items-center justify-between text-xs text-muted">
      <span>Page {{ meta.page }} of {{ Math.max(1, meta.pages) }}</span>
      <div class="flex gap-2">
        <button class="rounded-pill border border-line px-3 py-1.5 font-semibold text-ink disabled:opacity-40" :disabled="meta.page <= 1" @click="go(meta.page - 1)">Previous</button>
        <button class="rounded-pill border border-line px-3 py-1.5 font-semibold text-ink disabled:opacity-40" :disabled="meta.page >= meta.pages" @click="go(meta.page + 1)">Next</button>
      </div>
    </div>
  </div>
</template>
