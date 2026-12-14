<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useDashboardStore } from '@/stores/dashboard'
import StatCard from '@/components/dash/StatCard.vue'
import StatusPill from '@/components/dash/StatusPill.vue'
import DataTable, { type DataTableColumn } from '@/components/DataTable.vue'
import { useToast } from '@/composables/useToast'
import { money } from '@/utils/format'

const payoutColumns: DataTableColumn[] = [
  { key: 'date', label: 'Date' },
  { key: 'reservation', label: 'Reservation' },
  { key: 'net', label: 'Net', align: 'right' },
]

const METHOD_OPTIONS = ['Stripe', 'PayPal'] as const
type MethodOption = (typeof METHOD_OPTIONS)[number]

const dash = useDashboardStore()

/** Live payout credentials: stored encrypted server-side, shown masked. */

const toast = useToast()
const saving = ref(false)
const editing = ref(false)
const formError = ref('')

const e = computed(() => dash.earnings)
const payout = computed(() => dash.me?.hostProfile?.payout)
const payoutStatus = computed(() => payout.value?.status ?? 'not_started')

const form = reactive({
  method: 'Stripe' as MethodOption,
  holder: '',
  accountEmail: '',
  accountId: '',
  last4: '',
})

function syncForm(): void {
  const p = payout.value
  if (!p) return
  if (p.method === 'PayPal' || p.method?.toLowerCase().includes('paypal')) {
    form.method = 'PayPal'
  } else {
    form.method = 'Stripe'
  }
  form.holder = p.holder || dash.me?.name || ''
  form.accountEmail = p.accountEmail || dash.me?.email || ''
  form.accountId = p.accountId || ''
  form.last4 = p.last4 || ''
}

watch(payout, syncForm, { immediate: true })

const showForm = computed(() => payoutStatus.value === 'not_started' || editing.value)

const payoutSummary = computed(() => {
  const p = payout.value
  if (!p) return ''
  if (p.method === 'PayPal') return p.accountEmail || 'PayPal email saved'
  return p.accountId || p.accountEmail || 'Stripe account saved'
})

async function savePayout(): Promise<void> {
  formError.value = ''
  if (!form.holder.trim()) {
    formError.value = 'Enter the account holder name.'
    return
  }
  if (form.method === 'PayPal' && !form.accountEmail.includes('@')) {
    formError.value = 'Enter a valid PayPal email address.'
    return
  }
  if (form.method === 'Stripe' && !form.accountEmail.includes('@') && !form.accountId.trim()) {
    formError.value = 'Enter your Stripe email or Connect account ID.'
    return
  }

  saving.value = true
  try {
    await dash.updateHostProfile({
      payout: {
        status: payoutStatus.value === 'connected' ? 'connected' : 'pending',
        method: form.method,
        holder: form.holder.trim(),
        last4: '',
        schedule: payout.value?.schedule || 'Paid 24 hours after check-in',
        accountEmail: form.accountEmail.trim(),
        accountId: form.method === 'Stripe' ? form.accountId.trim() : '',
      },
    })
    editing.value = false
    toast.push(`${form.method} payout details saved.`, 'success')
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Could not save payout details.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <header>
      <p class="label">Money</p>
      <h1 class="mt-1 font-display text-3xl">Earnings and payouts</h1>
      <p class="mt-1 text-sm text-muted">Live earnings summary and payout methods for Stripe and PayPal.</p>
    </header>

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Gross bookings" :value="money(e.gross)" hint="Confirmed and completed stays" />
      <StatCard label="Platform fees" :value="money(e.fees)" hint="Deducted from your payouts" />
      <StatCard label="Refunds issued" :value="money(e.refunds)" hint="Cancelled reservations" />
      <StatCard label="Net earnings" :value="money(e.net)" hint="Estimated, before taxes" emphasis />
    </div>

    <div class="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <section class="space-y-3">
        <div class="flex items-center justify-between px-1">
          <p class="font-display text-lg">Payout history</p>
          <span class="text-xs text-muted">{{ dash.myPayouts.length }} entries</span>
        </div>
        <DataTable
          :items="dash.myPayouts"
          :columns="payoutColumns"
          :per-page="8"
          empty-message="No payouts yet."
          item-label="payouts"
        >
          <template #cell-date="{ item: p }">
            <span class="text-muted">{{ p.date }}</span>
          </template>
          <template #cell-reservation="{ item: p }">
            <p class="font-medium text-ink">{{ p.reservationCode }}</p>
            <p class="text-xs text-muted">{{ p.method }}</p>
          </template>
          <template #cell-net="{ item: p }">
            <p class="font-semibold text-ink">{{ money(p.net) }}</p>
            <StatusPill :status="p.status" class="mt-1" />
          </template>
        </DataTable>
      </section>

      <aside class="space-y-4">
        <div class="card p-5">
          <p class="label">Breakdown</p>
          <dl class="mt-3 space-y-2 text-sm">
            <div class="flex justify-between"><dt class="text-muted">Collected</dt><dd>{{ money(e.collected) }}</dd></div>
            <div class="flex justify-between"><dt class="text-muted">Scheduled</dt><dd>{{ money(e.scheduled) }}</dd></div>
            <div class="flex justify-between"><dt class="text-muted">Paid out</dt><dd>{{ money(e.paidOut) }}</dd></div>
          </dl>
        </div>
      </aside>
    </div>
  </div>
</template>
