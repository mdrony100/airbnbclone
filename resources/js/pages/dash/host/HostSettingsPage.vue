<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useDashboardStore } from '@/stores/dashboard'
import { useToast } from '@/composables/useToast'
import AppIcon from '@/components/AppIcon.vue'
import { dashboardApi } from '@/services/dashboardApi'

const dash = useDashboardStore()
const toast = useToast()
const saving = ref(false)
const payoutSaving = ref(false)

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

const payoutForm = reactive({
  method: (dash.me?.hostProfile?.payout?.method === 'PayPal' ? 'PayPal' : 'Stripe') as 'Stripe' | 'PayPal',
  holder: dash.me?.hostProfile?.payout?.holder ?? dash.me?.name ?? '',
  accountEmail: dash.me?.hostProfile?.payout?.accountEmail ?? dash.me?.email ?? '',
  accountId: dash.me?.hostProfile?.payout?.accountId ?? '',
})

async function savePayoutSettings(): Promise<void> {
  if (!payoutForm.holder.trim()) {
    toast.push('Enter the account holder name.', 'error')
    return
  }
  if (payoutForm.method === 'PayPal' && !payoutForm.accountEmail.includes('@')) {
    toast.push('Enter a valid PayPal email.', 'error')
    return
  }
  if (payoutForm.method === 'Stripe' && !payoutForm.accountEmail.includes('@') && !payoutForm.accountId.trim()) {
    toast.push('Enter a Stripe email or Connect account ID.', 'error')
    return
  }
  payoutSaving.value = true
  try {
    await dash.updateHostProfile({
      payout: {
        status: dash.me?.hostProfile?.payout?.status === 'connected' ? 'connected' : 'pending',
        method: payoutForm.method,
        holder: payoutForm.holder.trim(),
        last4: '',
        schedule: dash.me?.hostProfile?.payout?.schedule || 'Paid 24 hours after check-in',
        accountEmail: payoutForm.accountEmail.trim(),
        accountId: payoutForm.method === 'Stripe' ? payoutForm.accountId.trim() : '',
      },
    })
    toast.push(`${payoutForm.method} payout settings saved.`, 'success')
  } catch (e) {
    toast.push(e instanceof Error ? e.message : 'Could not save payout settings.', 'error')
  } finally {
    payoutSaving.value = false
  }
}

const profile = reactive({
  displayName: dash.me?.hostProfile?.displayName ?? '',
  about: dash.me?.hostProfile?.about ?? '',
  contactEmail: dash.me?.hostProfile?.contactEmail ?? dash.me?.email ?? '',
  phone: dash.me?.hostProfile?.phone ?? '',
  businessName: dash.me?.hostProfile?.businessName ?? '',
  businessType: dash.me?.hostProfile?.businessType ?? 'individual',
})

const errors = computed(() => {
  const e: Record<string, string> = {}
  if (profile.displayName.trim().length < 2) e.displayName = 'Add the name guests will see.'
  if (profile.about.trim().length < 30) e.about = 'Write at least 30 characters so guests know what to expect.'
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(profile.contactEmail)) e.contactEmail = 'Enter a valid email address.'
  return e
})

const prefs = reactive({
  emailBookings: dash.me?.notifications.emailBookings ?? true,
  emailMessages: dash.me?.notifications.emailMessages ?? true,
  pushBookings: dash.me?.notifications.pushBookings ?? false,
  pushMessages: dash.me?.notifications.pushMessages ?? true,
  emailMarketing: dash.me?.notifications.emailMarketing ?? false,
})

const ticket = reactive({ subject: '', body: '' })

async function save(): Promise<void> {
  if (Object.keys(errors.value).length) return toast.push('Fix the highlighted fields first.', 'error')
  saving.value = true
  await dash.updateHostProfile({ ...profile, businessType: profile.businessType as 'individual' | 'company' })
  await dash.updateProfile({ notifications: { ...prefs } })
  saving.value = false
  toast.push('Host profile saved.', 'success')
}

async function createTicket(): Promise<void> {
  if (ticket.subject.trim().length < 4 || ticket.body.trim().length < 15) {
    return toast.push('Add a subject and a few sentences of detail.', 'error')
  }
  await dash.submitTicket(ticket.subject.trim(), ticket.body.trim())
  ticket.subject = ''
  ticket.body = ''
  toast.push('Support ticket created.', 'success')
}
</script>

<template>
  <div class="space-y-6">
    <header>
      <p class="label">Hosting</p>
      <h1 class="mt-1 font-display text-3xl">Settings</h1>
      <p class="mt-1 text-sm text-muted">Guest-facing host profile, notifications and support.</p>
    </header>

    <div class="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <section class="space-y-6">
        <div class="card p-5">
          <p class="font-display text-lg">Host profile</p>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <label class="sm:col-span-2">
              <span class="label mb-1.5 block">Public name</span>
              <input v-model="profile.displayName" class="field" :class="errors.displayName ? '!border-coral' : ''" />
              <span v-if="errors.displayName" class="mt-1 block text-xs text-coral">{{ errors.displayName }}</span>
            </label>
            <label class="sm:col-span-2">
              <span class="label mb-1.5 block">About you</span>
              <textarea v-model="profile.about" rows="4" class="field" :class="errors.about ? '!border-coral' : ''" />
              <span v-if="errors.about" class="mt-1 block text-xs text-coral">{{ errors.about }}</span>
            </label>
            <label>
              <span class="label mb-1.5 block">Contact email</span>
              <input v-model="profile.contactEmail" class="field" :class="errors.contactEmail ? '!border-coral' : ''" />
              <span v-if="errors.contactEmail" class="mt-1 block text-xs text-coral">{{ errors.contactEmail }}</span>
            </label>
            <label>
              <span class="label mb-1.5 block">Phone</span>
              <input v-model="profile.phone" class="field" placeholder="+1 555 0100" />
            </label>
            <label>
              <span class="label mb-1.5 block">Business name</span>
              <input v-model="profile.businessName" class="field" placeholder="Optional" />
            </label>
            <label>
              <span class="label mb-1.5 block">Business type</span>
              <select v-model="profile.businessType" class="field">
                <option value="individual">Individual host</option>
                <option value="company">Company</option>
              </select>
            </label>
          </div>
          <button class="btn-primary mt-5" :disabled="saving" @click="save">{{ saving ? 'Saving…' : 'Save changes' }}</button>
        </div>

        <div class="card p-5">
          <p class="font-display text-lg">Notifications</p>
          <div class="mt-3 space-y-3">
            <label v-for="p in [
              { key: 'emailBookings', label: 'Email me about new reservations' },
              { key: 'emailMessages', label: 'Email me about new messages' },
              { key: 'pushBookings', label: 'Push alerts for booking changes' },
              { key: 'pushMessages', label: 'Push alerts for messages' },
            ]" :key="p.key" class="flex items-center justify-between gap-4 text-sm">
              <span>{{ p.label }}</span>
              <input v-model="(prefs as any)[p.key]" type="checkbox" class="h-4 w-4 accent-coral" />
            </label>
          </div>
          <p class="mt-3 text-xs text-muted">Preferences save with the profile above.</p>
        </div>

        <div class="card p-5">
          <p class="font-display text-lg">Payout settings</p>
          <p class="mt-1 text-xs text-muted">Choose how you receive payouts (Stripe or PayPal).</p>
          <div class="mt-3 grid grid-cols-2 gap-2 max-w-xs">
            <button
              v-for="m in (['Stripe', 'PayPal'] as const)"
              :key="m"
              type="button"
              class="rounded-xl border px-3 py-2 text-xs font-semibold transition"
              :class="payoutForm.method === m ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink/70 hover:border-ink/25'"
              @click="payoutForm.method = m"
            >
              {{ m }}
            </button>
          </div>
          <div class="mt-3 grid gap-3 sm:grid-cols-2">
            <label class="block">
              <span class="label">Account holder name</span>
              <input v-model="payoutForm.holder" class="field mt-1" placeholder="Full name" />
            </label>
            <label class="block">
              <span class="label">{{ payoutForm.method === 'PayPal' ? 'PayPal email' : 'Stripe email' }}</span>
              <input v-model="payoutForm.accountEmail" type="email" class="field mt-1" placeholder="you@example.com" />
            </label>
            <label v-if="payoutForm.method === 'Stripe'" class="block sm:col-span-2">
              <span class="label">Stripe Connect account ID (optional)</span>
              <input v-model="payoutForm.accountId" class="field mt-1 font-mono text-xs" placeholder="acct_1234..." />
            </label>
          </div>
          <button type="button" class="btn-primary mt-4 text-xs" :disabled="payoutSaving" @click="savePayoutSettings">
            {{ payoutSaving ? 'Saving…' : 'Save payout settings' }}
          </button>
          <div class="mt-5 border-t border-line pt-4">
            <div class="flex items-center justify-between">
              <p class="label">API keys</p>
              <span class="text-[11px] text-muted">Stored encrypted, shown masked</span>
            </div>
            <div v-if="payoutForm.method === 'Stripe'" class="mt-3 space-y-3">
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

      </section>

      <aside class="space-y-4">
        <div class="card p-5">
          <p class="label">Account</p>
          <p class="mt-2 text-sm">{{ dash.me?.name }}</p>
          <p class="text-xs text-muted">{{ dash.me?.email }}</p>
          <RouterLink to="/dashboard/account" class="mt-3 inline-block text-sm font-semibold text-coral hover:underline">Open account settings</RouterLink>
        </div>
        <div class="card p-5">
          <p class="label">Host status</p>
          <p class="mt-2 text-sm font-medium capitalize">{{ dash.hostStatus }}</p>
          <p class="mt-1 text-xs text-muted">Identity verification is not available in this prototype. Statuses shown are demo values.</p>
        </div>
      </aside>
    </div>
  </div>
</template>
