<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useDashboardStore } from '@/stores/dashboard'
import StatCard from '@/components/dash/StatCard.vue'
import StatusPill from '@/components/dash/StatusPill.vue'
import DataTable, { type DataTableColumn } from '@/components/DataTable.vue'
import { useToast } from '@/composables/useToast'
import { money } from '@/utils/format'
import { dashboardApi } from '@/services/dashboardApi'

const payoutColumns: DataTableColumn[] = [
  { key: 'date', label: 'Date' },
  { key: 'reservation', label: 'Reservation' },
  { key: 'net', label: 'Net', align: 'right' },
]

const METHOD_OPTIONS = ['Stripe', 'PayPal'] as const
type MethodOption = (typeof METHOD_OPTIONS)[number]

const dash = useDashboardStore()

/** Live payout credentials: stored encrypted server-side, shown masked. */
const keys = reactive({
  stripePublishable: '', stripeSecret: '', stripeAccount: '', stripeWebhook: '',
  paypalClientId: '', paypalSecret: '', paypalEmail: '', paypalMode: 'sandbox',
})
const keysBusy = ref(false)
const keysNote = ref('')
const keysState = ref<{ stripe: boolean; paypal: boolean }>({ stripe: false, paypal: false })

async function loadKeys(): Promise<void> {
  try {
    const res: any = await dashboardApi.paymentCredentials()
    keys.stripePublishable = res.stripe?.publishableKey ?? ''
    keys.stripeSecret = res.stripe?.secretKey ?? ''
    keys.stripeAccount = res.stripe?.accountId ?? ''
    keys.stripeWebhook = res.stripe?.webhookSecret ?? ''
    keys.paypalClientId = res.paypal?.clientId ?? ''
    keys.paypalSecret = res.paypal?.clientSecret ?? ''
    keys.paypalEmail = res.paypal?.email ?? ''
    keys.paypalMode = res.paypal?.mode ?? 'sandbox'
    keysState.value = { stripe: Boolean(res.stripe?.hasSecret), paypal: Boolean(res.paypal?.hasSecret) }
  } catch {
    keysNote.value = 'Could not load saved credentials.'
  }
}

async function saveKeys(): Promise<void> {
  keysBusy.value = true
  keysNote.value = ''
  try {
    await dashboardApi.savePaymentCredentials({
      stripe: {
        publishableKey: keys.stripePublishable, secretKey: keys.stripeSecret,
        accountId: keys.stripeAccount, webhookSecret: keys.stripeWebhook,
      },
      paypal: { clientId: keys.paypalClientId, clientSecret: keys.paypalSecret, email: keys.paypalEmail, mode: keys.paypalMode },
    })
    await loadKeys()
    keysNote.value = 'Keys saved. Secrets are stored encrypted and shown masked.'
    toast.push('Payout keys saved.', 'success')
  } catch (e) {
    keysNote.value = e instanceof Error ? e.message : 'Could not save the keys.'
  } finally {
    keysBusy.value = false
  }
}

async function testKeys(provider: 'stripe' | 'paypal'): Promise<void> {
  keysBusy.value = true
  keysNote.value = 'Contacting ' + (provider === 'stripe' ? 'Stripe' : 'PayPal') + '…'
  try {
    const res: any = await dashboardApi.testPaymentCredentials(provider)
    keysNote.value = res.message
  } catch (e) {
    keysNote.value = e instanceof Error ? e.message : 'The provider rejected the credentials.'
  } finally {
    keysBusy.value = false
  }
}

onMounted(loadKeys)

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
          <div class="flex items-center justify-between gap-2">
            <p class="label">Payout account</p>
            <StatusPill
              :status="payoutStatus === 'connected' ? 'approved' : payoutStatus === 'pending' ? 'pending' : 'draft'"
              :label="payoutStatus === 'connected' ? 'Connected' : payoutStatus === 'pending' ? 'Pending' : 'Not set up'"
            />
          </div>

          <div v-if="!showForm && payout" class="mt-3 space-y-2 text-sm">
            <p class="font-semibold text-ink">{{ payout.method }}</p>
            <p class="text-xs text-muted">{{ payout.holder }}</p>
            <p class="text-xs text-ink/80">{{ payoutSummary }}</p>
            <p class="text-[11px] text-muted">{{ payout.schedule }}</p>
            <button type="button" class="btn-ghost mt-3 w-full justify-center text-xs" @click="syncForm(); editing = true">
              Change payout method
            </button>
          </div>

          <form v-else class="mt-4 space-y-3" @submit.prevent="savePayout">
            <div>
              <span class="label mb-1.5 block">Method</span>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="m in METHOD_OPTIONS"
                  :key="m"
                  type="button"
                  class="rounded-xl border px-2 py-2 text-xs font-semibold transition"
                  :class="form.method === m ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink/70 hover:border-ink/25'"
                  @click="form.method = m"
                >
                  {{ m }}
                </button>
              </div>
            </div>

            <label class="block">
              <span class="label mb-1 block">Account holder name</span>
              <input v-model="form.holder" type="text" class="field" placeholder="Full name" />
            </label>

            <label v-if="form.method === 'PayPal'" class="block">
              <span class="label mb-1 block">PayPal email</span>
              <input v-model="form.accountEmail" type="email" class="field" placeholder="you@paypal-email.com" />
            </label>

            <template v-else>
              <label class="block">
                <span class="label mb-1 block">Stripe email</span>
                <input v-model="form.accountEmail" type="email" class="field" placeholder="you@example.com" />
              </label>
              <label class="block">
                <span class="label mb-1 block">Stripe Connect account ID (optional)</span>
                <input v-model="form.accountId" type="text" class="field font-mono text-xs" placeholder="acct_1234..." />
              </label>
            </template>

            <p v-if="formError" class="text-xs font-medium text-coral">{{ formError }}</p>

            <div class="flex gap-2">
              <button v-if="payoutStatus !== 'not_started'" type="button" class="btn-ghost flex-1 justify-center text-xs" @click="editing = false">
                Cancel
              </button>
              <button type="submit" class="btn-primary flex-1 justify-center text-xs" :disabled="saving">
                {{ saving ? 'Saving…' : 'Save payout method' }}
              </button>
            </div>
          </form>

          <div class="mt-5 border-t border-line pt-4">
            <div class="flex items-center justify-between">
              <p class="label">API keys</p>
              <span class="text-[11px] text-muted">Stored encrypted, shown masked</span>
            </div>
            <div v-if="form.method === 'Stripe'" class="mt-3 space-y-3">
              <div>
                <label class="label" for="pk">Publishable key</label>
                <input id="pk" v-model="keys.stripePublishable" class="field mt-1 font-mono text-xs" placeholder="pk_live_…" />
              </div>
              <div>
                <label class="label" for="sk">Secret key</label>
                <input id="sk" v-model="keys.stripeSecret" type="password" class="field mt-1 font-mono text-xs" placeholder="sk_live_…" autocomplete="off" />
              </div>
              <div>
                <label class="label" for="whsec">Webhook signing secret</label>
                <input id="whsec" v-model="keys.stripeWebhook" type="password" class="field mt-1 font-mono text-xs" placeholder="whsec_…" autocomplete="off" />
              </div>
              <button type="button" class="btn-ghost !py-1.5 text-xs" :disabled="keysBusy" @click="testKeys('stripe')">Test Stripe key</button>
            </div>
            <div v-else class="mt-3 space-y-3">
              <div>
                <label class="label" for="ppid">Client ID</label>
                <input id="ppid" v-model="keys.paypalClientId" class="field mt-1 font-mono text-xs" placeholder="AX…" />
              </div>
              <div>
                <label class="label" for="ppsecret">Client secret</label>
                <input id="ppsecret" v-model="keys.paypalSecret" type="password" class="field mt-1 font-mono text-xs" autocomplete="off" />
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <div>
                  <label class="label" for="ppemail">PayPal email</label>
                  <input id="ppemail" v-model="keys.paypalEmail" class="field mt-1" placeholder="payouts@example.com" />
                </div>
                <div>
                  <label class="label" for="ppmode">Environment</label>
                  <select id="ppmode" v-model="keys.paypalMode" class="field mt-1">
                    <option value="sandbox">Sandbox</option>
                    <option value="live">Live</option>
                  </select>
                </div>
              </div>
              <button type="button" class="btn-ghost !py-1.5 text-xs" :disabled="keysBusy" @click="testKeys('paypal')">Test PayPal credentials</button>
            </div>
            <p v-if="keysNote" class="mt-3 rounded-lg bg-sand px-3 py-2 text-xs text-ink">{{ keysNote }}</p>
            <button type="button" class="btn-primary mt-3 w-full !py-2 text-xs" :disabled="keysBusy" @click="saveKeys">
              {{ keysBusy ? 'Working…' : 'Save API keys' }}
            </button>
          </div>
        </div>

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
