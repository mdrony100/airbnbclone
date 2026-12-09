<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import AdminStatCard from '@/components/admin/AdminStatCard.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import AdminEmpty from '@/components/admin/AdminEmpty.vue'
import { adminApi, dayRange, shortDate, usd } from '@/services/adminApi'
import type { AdminOverview } from '@/types/admin'

const data = ref<AdminOverview | null>(null)
const loading = ref(true)
const error = ref('')
const notice = ref('')

const stats = computed(() => data.value?.stats)
const peak = computed(() => Math.max(1, ...(data.value?.monthly ?? []).map((m) => m.revenue)))

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    data.value = await adminApi.overview()
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

async function decideHost(id: string, decision: 'approved' | 'rejected'): Promise<void> {
  notice.value = ''
  try {
    await adminApi.updateUser(id, { hostStatus: decision, rejectionReason: decision === 'rejected' ? 'Documents incomplete' : undefined })
    notice.value = decision === 'approved' ? 'Host application approved.' : 'Host application rejected.'
    await load()
  } catch (e) {
    error.value = (e as Error).message
  }
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Marketplace overview" subtitle="Live totals from the Laravel API: people, listings, bookings and money.">
      <template #actions>
        <button class="rounded-pill border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-sand/60" @click="load">Refresh</button>
      </template>
    </AdminPageHeader>

    <p v-if="error" class="rounded-xl bg-coral-soft px-4 py-3 text-sm text-coral-dark">{{ error }}</p>
    <p v-if="notice" class="rounded-xl bg-moss/10 px-4 py-3 text-sm text-moss">{{ notice }}</p>

    <div v-if="loading" class="text-sm text-muted">Loading dashboard…</div>

    <template v-else-if="stats">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard label="Gross bookings" :value="usd(stats.grossRevenue)" :hint="`${stats.bookings} reservations`" />
        <AdminStatCard label="Platform fees" :value="usd(stats.platformRevenue)" hint="Commission earned" tone="moss" />
        <AdminStatCard label="People" :value="stats.users" :hint="`${stats.hosts} hosts · ${stats.suspendedUsers} suspended`" />
        <AdminStatCard label="Properties" :value="stats.properties" :hint="`${stats.publishedProperties} published`" />
        <AdminStatCard label="Upcoming stays" :value="stats.upcomingBookings" :hint="`${stats.canceledBookings} cancelled`" />
        <AdminStatCard label="Host applications" :value="stats.pendingHostApplications" hint="Awaiting review" tone="coral" />
        <AdminStatCard label="Support tickets" :value="stats.openTickets" hint="Open or answered" tone="coral" />
        <AdminStatCard label="Payouts due" :value="stats.pendingPayouts" :hint="`${stats.hiddenReviews} reviews hidden`" />
      </div>

      <section class="rounded-card border border-line bg-white p-5 shadow-soft">
        <div class="flex items-center justify-between">
          <h2 class="font-display text-xl text-ink">Booking revenue, last six months</h2>
          <span class="text-xs text-muted">Gross, excluding cancelled</span>
        </div>
        <div class="mt-6 flex h-40 items-end gap-4">
          <div v-for="point in data?.monthly ?? []" :key="point.month" class="flex flex-1 flex-col items-center gap-2">
            <div class="flex w-full flex-1 items-end">
              <div class="w-full rounded-t-lg bg-coral/80 transition-all" :style="{ height: `${Math.max(4, Math.round((point.revenue / peak) * 100))}%` }" :title="usd(point.revenue)" />
            </div>
            <p class="text-[11px] font-semibold text-muted">{{ point.month }}</p>
            <p class="text-[11px] text-muted">{{ point.bookings }} bkg</p>
          </div>
        </div>
      </section>

      <div class="grid gap-6 xl:grid-cols-2">
        <section class="rounded-card border border-line bg-white p-5 shadow-soft">
          <div class="flex items-center justify-between">
            <h2 class="font-display text-xl text-ink">Latest bookings</h2>
            <RouterLink to="/admin/bookings" class="text-xs font-semibold text-coral-dark hover:underline">View all</RouterLink>
          </div>
          <div v-if="!data?.recentBookings.length" class="mt-4"><AdminEmpty message="No bookings yet." /></div>
          <ul v-else class="mt-4 divide-y divide-line">
            <li v-for="booking in data.recentBookings" :key="booking.code" class="flex items-center justify-between gap-3 py-3">
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-ink">{{ booking.propertyTitle }}</p>
                <p class="text-xs text-muted">{{ booking.guestName }} · {{ dayRange(booking.checkIn, booking.checkOut) }}</p>
              </div>
              <div class="text-right">
                <p class="text-sm font-semibold text-ink">{{ usd(booking.breakdown.total) }}</p>
                <AdminPill :status="booking.status" />
              </div>
            </li>
          </ul>
        </section>

        <section class="rounded-card border border-line bg-white p-5 shadow-soft">
          <div class="flex items-center justify-between">
            <h2 class="font-display text-xl text-ink">Host applications</h2>
            <RouterLink to="/admin/users" class="text-xs font-semibold text-coral-dark hover:underline">Manage people</RouterLink>
          </div>
          <div v-if="!data?.pendingHosts.length" class="mt-4"><AdminEmpty message="No applications waiting for review." /></div>
          <ul v-else class="mt-4 space-y-3">
            <li v-for="host in data.pendingHosts" :key="host.id" class="rounded-xl border border-line p-3">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <p class="text-sm font-semibold text-ink">{{ host.name }}</p>
                  <p class="text-xs text-muted">{{ host.email }}</p>
                </div>
                <AdminPill :status="host.hostStatus" />
              </div>
              <div class="mt-3 flex gap-2">
                <button class="rounded-pill bg-moss px-3 py-1.5 text-xs font-semibold text-white" @click="decideHost(host.id, 'approved')">Approve</button>
                <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-ink" @click="decideHost(host.id, 'rejected')">Reject</button>
              </div>
            </li>
          </ul>
        </section>
      </div>

      <section class="rounded-card border border-line bg-white p-5 shadow-soft">
        <div class="flex items-center justify-between">
          <h2 class="font-display text-xl text-ink">Support queue</h2>
          <RouterLink to="/admin/support" class="text-xs font-semibold text-coral-dark hover:underline">Open inbox</RouterLink>
        </div>
        <div v-if="!data?.openTickets.length" class="mt-4"><AdminEmpty message="Inbox is clear." /></div>
        <ul v-else class="mt-4 divide-y divide-line">
          <li v-for="ticket in data.openTickets" :key="ticket.id" class="flex items-start justify-between gap-3 py-3">
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-ink">{{ ticket.subject }}</p>
              <p class="text-xs text-muted">{{ ticket.userName }} · {{ shortDate(ticket.at) }}</p>
            </div>
            <AdminPill :status="ticket.status" />
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>
