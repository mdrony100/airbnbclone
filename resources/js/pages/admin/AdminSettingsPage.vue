<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import { adminApi } from '@/services/adminApi'
import type { AdminSettings } from '@/types/admin'

const form = reactive<AdminSettings>({
  siteName: '', supportEmail: '', supportPhone: '', currency: 'USD',
  platformFeePercent: 12, payoutMinimum: 50, bookingAutoApprove: true,
  maintenanceMode: false, announcement: '', seoTitle: '', seoDescription: '',
  socialTwitter: '', socialInstagram: '',
  stripeEnabled: true, stripeMode: 'sandbox', stripeKey: '', stripeSecret: '', stripeWebhookSecret: '', stripeCurrency: 'usd', stripeAccountEmail: '',
  hasStripeSecret: false, hasStripeWebhookSecret: false,
  paypalEnabled: true, paypalMode: 'sandbox', paypalClientId: '', paypalClientSecret: '', paypalWebhookId: '', paypalCurrency: 'USD', paypalAccountEmail: '',
  hasPaypalClientSecret: false, hasPaypalWebhookId: false,
})
const showSecrets = reactive({
  stripeSecret: false,
  stripeWebhookSecret: false,
  paypalClientSecret: false,
  paypalWebhookId: false,
})
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const notice = ref('')

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const { settings } = await adminApi.settings()
    Object.assign(form, settings)
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

async function save(): Promise<void> {
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    const { settings } = await adminApi.saveSettings({ ...form })
    Object.assign(form, settings)
    notice.value = 'Settings saved.'
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Site settings" subtitle="Marketplace defaults the API reads: fees, support contacts, SEO and announcements.">
      <template #actions>
        <button class="rounded-pill bg-ink px-5 py-2 text-sm font-semibold text-paper disabled:opacity-50" :disabled="saving || loading" @click="save">
          {{ saving ? 'Saving…' : 'Save changes' }}
        </button>
      </template>
    </AdminPageHeader>

    <p v-if="error" class="rounded-xl bg-coral-soft px-4 py-3 text-sm text-coral-dark">{{ error }}</p>
    <p v-if="notice" class="rounded-xl bg-moss/10 px-4 py-3 text-sm text-moss">{{ notice }}</p>
    <p v-if="loading" class="text-sm text-muted">Loading settings…</p>

    <form v-else class="grid gap-6 lg:grid-cols-2" @submit.prevent="save">
      <section class="rounded-card border border-line bg-white p-5 shadow-soft">
        <h2 class="font-display text-lg text-ink">Brand and support</h2>
        <div class="mt-4 space-y-3">
          <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Site name
            <input v-model="form.siteName" class="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal normal-case text-ink outline-none focus:border-coral" />
          </label>
          <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Support email
            <input v-model="form.supportEmail" type="email" class="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal normal-case text-ink outline-none focus:border-coral" />
          </label>
          <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Support phone
            <input v-model="form.supportPhone" class="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal normal-case text-ink outline-none focus:border-coral" />
          </label>
          <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Homepage announcement
            <textarea v-model="form.announcement" rows="2" class="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal normal-case text-ink outline-none focus:border-coral" />
          </label>
        </div>
      </section>

      <section class="rounded-card border border-line bg-white p-5 shadow-soft">
        <h2 class="font-display text-lg text-ink">Money</h2>
        <div class="mt-4 space-y-3">
          <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Platform fee (%)
            <input v-model.number="form.platformFeePercent" type="number" min="0" max="50" step="0.5" class="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal text-ink outline-none focus:border-coral" />
          </label>
          <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Minimum payout
            <input v-model.number="form.payoutMinimum" type="number" min="0" step="5" class="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal text-ink outline-none focus:border-coral" />
          </label>
          <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Currency
            <select v-model="form.currency" class="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal text-ink outline-none focus:border-coral">
              <option v-for="code in ['USD', 'EUR', 'GBP', 'BDT', 'CAD']" :key="code" :value="code">{{ code }}</option>
            </select>
          </label>
          <label class="flex items-center gap-2 text-sm text-ink">
            <input v-model="form.bookingAutoApprove" type="checkbox" class="h-4 w-4 rounded border-line" />
            Confirm bookings automatically
          </label>
          <label class="flex items-center gap-2 text-sm text-ink">
            <input v-model="form.maintenanceMode" type="checkbox" class="h-4 w-4 rounded border-line" />
            Maintenance mode
          </label>
        </div>
      </section>

      <section class="rounded-card border border-line bg-white p-5 shadow-soft lg:col-span-2">
        <h2 class="font-display text-lg text-ink">Payment &amp; payout gateways (Stripe &amp; PayPal)</h2>
        <p class="mt-1 text-xs text-muted">Secrets are stored encrypted in the database and never sent back in plain text. Leave a secret field blank to keep the existing key.</p>
        <div class="mt-4 grid gap-4 md:grid-cols-2">
          <!-- Stripe -->
          <div class="space-y-3 rounded-2xl border border-line bg-paper/40 p-4">
            <div class="flex items-center justify-between">
              <span class="text-sm font-semibold text-ink">Stripe</span>
              <label class="inline-flex items-center gap-2 text-xs font-medium text-ink">
                <input v-model="form.stripeEnabled" type="checkbox" class="h-4 w-4 accent-coral" />
                Enabled
              </label>
            </div>
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Mode
                <select v-model="form.stripeMode" class="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-coral">
                  <option value="sandbox">Sandbox (Test)</option>
                  <option value="live">Live</option>
                </select>
              </label>
              <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Currency
                <input v-model="form.stripeCurrency" placeholder="usd" class="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm font-normal uppercase text-ink outline-none focus:border-coral" />
              </label>
            </div>
            <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Publishable key
              <input v-model="form.stripeKey" placeholder="pk_test_... / pk_live_..." class="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 font-mono text-xs font-normal normal-case text-ink outline-none focus:border-coral" />
            </label>
            <label class="block text-xs font-semibold uppercase tracking-wide text-muted">
              <span class="flex items-center justify-between">
                <span>Secret key</span>
                <span v-if="form.hasStripeSecret" class="text-[10px] font-semibold normal-case text-moss">Saved</span>
              </span>
              <div class="relative mt-1">
                <input v-model="form.stripeSecret" :type="showSecrets.stripeSecret ? 'text' : 'password'" :placeholder="form.hasStripeSecret ? '•••••••• (leave blank to keep)' : 'sk_test_... / sk_live_...'" class="w-full rounded-xl border border-line bg-white px-3 py-2 pr-14 font-mono text-xs font-normal normal-case text-ink outline-none focus:border-coral" />
                <button type="button" class="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold uppercase text-muted hover:text-ink" @click="showSecrets.stripeSecret = !showSecrets.stripeSecret">{{ showSecrets.stripeSecret ? 'Hide' : 'Show' }}</button>
              </div>
            </label>
            <label class="block text-xs font-semibold uppercase tracking-wide text-muted">
              <span class="flex items-center justify-between">
                <span>Webhook secret</span>
                <span v-if="form.hasStripeWebhookSecret" class="text-[10px] font-semibold normal-case text-moss">Saved</span>
              </span>
              <div class="relative mt-1">
                <input v-model="form.stripeWebhookSecret" :type="showSecrets.stripeWebhookSecret ? 'text' : 'password'" :placeholder="form.hasStripeWebhookSecret ? '•••••••• (leave blank to keep)' : 'whsec_...'" class="w-full rounded-xl border border-line bg-white px-3 py-2 pr-14 font-mono text-xs font-normal normal-case text-ink outline-none focus:border-coral" />
                <button type="button" class="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold uppercase text-muted hover:text-ink" @click="showSecrets.stripeWebhookSecret = !showSecrets.stripeWebhookSecret">{{ showSecrets.stripeWebhookSecret ? 'Hide' : 'Show' }}</button>
              </div>
            </label>
            <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Account email (optional)
              <input v-model="form.stripeAccountEmail" type="email" placeholder="stripe@staynest.com" class="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm font-normal normal-case text-ink outline-none focus:border-coral" />
            </label>
          </div>

          <!-- PayPal -->
          <div class="space-y-3 rounded-2xl border border-line bg-paper/40 p-4">
            <div class="flex items-center justify-between">
              <span class="text-sm font-semibold text-ink">PayPal</span>
              <label class="inline-flex items-center gap-2 text-xs font-medium text-ink">
                <input v-model="form.paypalEnabled" type="checkbox" class="h-4 w-4 accent-coral" />
                Enabled
              </label>
            </div>
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Mode
                <select v-model="form.paypalMode" class="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-coral">
                  <option value="sandbox">Sandbox (Test)</option>
                  <option value="live">Live</option>
                </select>
              </label>
              <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Currency
                <input v-model="form.paypalCurrency" placeholder="USD" class="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm font-normal uppercase text-ink outline-none focus:border-coral" />
              </label>
            </div>
            <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Client ID
              <input v-model="form.paypalClientId" placeholder="PayPal REST Client ID" class="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 font-mono text-xs font-normal normal-case text-ink outline-none focus:border-coral" />
            </label>
            <label class="block text-xs font-semibold uppercase tracking-wide text-muted">
              <span class="flex items-center justify-between">
                <span>Client secret</span>
                <span v-if="form.hasPaypalClientSecret" class="text-[10px] font-semibold normal-case text-moss">Saved</span>
              </span>
              <div class="relative mt-1">
                <input v-model="form.paypalClientSecret" :type="showSecrets.paypalClientSecret ? 'text' : 'password'" :placeholder="form.hasPaypalClientSecret ? '•••••••• (leave blank to keep)' : 'PayPal Client Secret'" class="w-full rounded-xl border border-line bg-white px-3 py-2 pr-14 font-mono text-xs font-normal normal-case text-ink outline-none focus:border-coral" />
                <button type="button" class="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold uppercase text-muted hover:text-ink" @click="showSecrets.paypalClientSecret = !showSecrets.paypalClientSecret">{{ showSecrets.paypalClientSecret ? 'Hide' : 'Show' }}</button>
              </div>
            </label>
            <label class="block text-xs font-semibold uppercase tracking-wide text-muted">
              <span class="flex items-center justify-between">
                <span>Webhook ID</span>
                <span v-if="form.hasPaypalWebhookId" class="text-[10px] font-semibold normal-case text-moss">Saved</span>
              </span>
              <div class="relative mt-1">
                <input v-model="form.paypalWebhookId" :type="showSecrets.paypalWebhookId ? 'text' : 'password'" :placeholder="form.hasPaypalWebhookId ? '•••••••• (leave blank to keep)' : 'PayPal Webhook ID'" class="w-full rounded-xl border border-line bg-white px-3 py-2 pr-14 font-mono text-xs font-normal normal-case text-ink outline-none focus:border-coral" />
                <button type="button" class="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold uppercase text-muted hover:text-ink" @click="showSecrets.paypalWebhookId = !showSecrets.paypalWebhookId">{{ showSecrets.paypalWebhookId ? 'Hide' : 'Show' }}</button>
              </div>
            </label>
            <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Business email (optional)
              <input v-model="form.paypalAccountEmail" type="email" placeholder="paypal@staynest.com" class="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm font-normal normal-case text-ink outline-none focus:border-coral" />
            </label>
          </div>
        </div>
      </section>

      <section class="rounded-card border border-line bg-white p-5 shadow-soft lg:col-span-2">
        <h2 class="font-display text-lg text-ink">Search and social</h2>
        <div class="mt-4 grid gap-3 lg:grid-cols-2">
          <label class="block text-xs font-semibold uppercase tracking-wide text-muted">SEO title
            <input v-model="form.seoTitle" class="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal normal-case text-ink outline-none focus:border-coral" />
          </label>
          <label class="block text-xs font-semibold uppercase tracking-wide text-muted">SEO description
            <input v-model="form.seoDescription" class="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal normal-case text-ink outline-none focus:border-coral" />
          </label>
          <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Twitter / X handle
            <input v-model="form.socialTwitter" placeholder="@staynest" class="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal normal-case text-ink outline-none focus:border-coral" />
          </label>
          <label class="block text-xs font-semibold uppercase tracking-wide text-muted">Instagram handle
            <input v-model="form.socialInstagram" placeholder="@staynest" class="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal normal-case text-ink outline-none focus:border-coral" />
          </label>
        </div>
        <div class="mt-5">
          <button type="submit" class="rounded-pill bg-ink px-5 py-2 text-sm font-semibold text-paper disabled:opacity-50" :disabled="saving">
            {{ saving ? 'Saving…' : 'Save changes' }}
          </button>
        </div>
      </section>
    </form>
  </div>
</template>
