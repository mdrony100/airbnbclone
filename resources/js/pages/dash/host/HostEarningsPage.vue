<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useDashboardStore } from '@/stores/dashboard'
import StatCard from '@/components/dash/StatCard.vue'
import StatusPill from '@/components/dash/StatusPill.vue'
import DataTable, { type DataTableColumn } from '@/components/DataTable.vue'
import { useToast } from '@/composables/useToast'
import { money } from '@/utils/format'
import { dashboardApi } from '@/services/dashboardApi'
import RecordModal from '@/components/RecordModal.vue'

const paymentColumns: DataTableColumn[] = [
  { key: 'reservation', label: 'Reservation' },
  { key: 'guest', label: 'Guest' },
  { key: 'dates', label: 'Dates' },
  { key: 'gross', label: 'Guest paid', align: 'right' },
  { key: 'platformFee', label: 'Fee', align: 'right' },
  { key: 'net', label: 'Net to you', align: 'right' },
  { key: 'paid', label: 'Paid', align: 'right' },
]


/** Row opened in the read-only details modal. */
const viewing = ref<any>(null)

const payments = ref<Array<Record<string, any>>>([])


const METHOD_OPTIONS = ['Stripe', 'PayPal'] as const
type MethodOption = (typeof METHOD_OPTIONS)[number]

const dash = useDashboardStore()

/** Live payout credentials: stored encrypted server-side, shown masked. */

const toast = useToast()
const saving = ref(false)
const editing = ref(false)
const formError = ref('')

async function loadPayments(): Promise<void> {
  try {
    const res = await dashboardApi.hostPaymentHistory()
    payments.value = res?.data ?? []
    totals.value = res?.totals ?? { gross: 0, fees: 0, refunds: 0, net: 0, count: 0 }
  } catch {
    payments.value = []
  }
}

onMounted(loadPayments)

const totals = ref({ gross: 0, fees: 0, refunds: 0, net: 0, count: 0 })

/** Cards and the table share one source: the host payment history rows. */
const e = computed(() => totals.value)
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

    <div>
      <section class="space-y-3">
        <div class="flex items-center justify-between px-1">
          <p class="font-display text-lg">Payout history</p>
          <span class="text-xs text-muted">{{ payments.length }} payments</span>
        </div>
        <DataTable
      viewable
      @view="viewing = $event"
          :items="payments"
          :columns="paymentColumns"
          :per-page="8"
          empty-message="No guest payments yet."
          item-label="payments"
        >
          <template #cell-reservation="{ item: p }">
            <p class="font-medium text-ink">{{ p.code }}</p>
            <p class="text-xs text-muted">{{ p.propertyTitle }}</p>
          </template>
          <template #cell-dates="{ item: p }">
            <span class="text-muted">{{ p.checkIn }} → {{ p.checkOut }}</span>
            <p class="text-xs text-muted">{{ p.nights }} nights</p>
          </template>
          <template #cell-gross="{ item: p }">{{ money(p.gross) }}</template>
          <template #cell-platformFee="{ item: p }"><span class="text-muted">-{{ money(p.platformFee) }}</span></template>
          <template #cell-net="{ item: p }">
            <p class="font-semibold text-ink">{{ money(p.net) }}</p>
            <StatusPill :status="p.paymentStatus === 'paid' ? 'paid' : 'pending'" :label="p.paymentStatus" class="mt-1" />
          </template>
          <template #cell-paid="{ item: p }">
            <span class="text-muted">{{ p.paidAt || '—' }}</span>
            <p class="text-xs text-muted">{{ p.method }}</p>
          </template>
        </DataTable>
      </section>

    </div>
  </div>
  <RecordModal :record="viewing" @close="viewing = null" />
</template>
