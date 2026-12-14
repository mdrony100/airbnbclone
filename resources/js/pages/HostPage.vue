<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { HOST_BENEFITS } from '@/data/content'
import { api } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import type { SiteContent, SiteFaq } from '@/types'
import { photo } from '@/data/photos'
import { money } from '@/utils/format'
import PageHeader from '@/components/PageHeader.vue'
import AppIcon from '@/components/AppIcon.vue'
import FaqAccordion from '@/components/FaqAccordion.vue'

const auth = useAuthStore()

/** FAQs and the benefit cards are managed in the admin CMS. */
const faqs = ref<SiteFaq[]>([])
const site = ref<SiteContent | null>(null)

const benefits = computed(() => {
  const settings = (site.value?.settings ?? {}) as Record<string, string>
  const rows = [1, 2, 3, 4]
    .map((n) => ({ title: settings[`hostBenefit${n}Title`] ?? '', body: settings[`hostBenefit${n}Body`] ?? '' }))
    .filter((row) => row.title && row.body)
  return rows.length ? rows : HOST_BENEFITS
})

/** Where the host application actually starts, depending on the session. */
const applyTo = computed(() => {
  if (!auth.accountId) return { to: '/register', label: 'Create an account to apply' }
  if (auth.role === 'host') return { to: '/dashboard/host', label: 'Open your hosting dashboard' }
  return { to: '/dashboard/host/apply', label: 'Start your host application' }
})

onMounted(async () => {
  try {
    const content = await api.site()
    site.value = content
    faqs.value = content.faqs ?? []
  } catch {
    faqs.value = []
  }
})

const example = { nightly: 280, cleaning: 140, nights: 3 }
const gross = example.nightly * example.nights + example.cleaning
const fee = Math.round(example.nightly * example.nights * 0.09)
</script>

<template>
  <div>
    <PageHeader eyebrow="Become a host" title="Host the place you would want to stay in" lead="List a house, cabin, villa or apartment. You set the price and the rules; we handle the booking, the pricing breakdown and the guest messages." />

    <div class="shell grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:items-start">
      <img :src="photo('host-cta', 'hero')" alt="Host welcoming guests to a cabin" class="h-72 w-full rounded-card object-cover shadow-soft sm:h-96" />

      <div class="rounded-card border border-line bg-white p-6 shadow-soft sm:p-8">
        <h2 class="font-display text-2xl">See what you could earn</h2>
        <p class="mt-1.5 text-sm text-muted">A three-night booking at {{ money(example.nightly) }} a night with a {{ money(example.cleaning) }} cleaning fee.</p>
        <dl class="mt-5 space-y-2.5 text-sm">
          <div class="flex justify-between"><dt class="text-muted">Guest pays</dt><dd class="font-medium">{{ money(gross + fee) }}</dd></div>
          <div class="flex justify-between"><dt class="text-muted">Platform fee (9%)</dt><dd class="font-medium">− {{ money(fee) }}</dd></div>
          <div class="flex justify-between border-t border-line pt-2.5 text-base"><dt class="font-semibold">You earn</dt><dd class="font-semibold">{{ money(gross) }}</dd></div>
        </dl>

        <RouterLink :to="applyTo.to" class="btn-primary mt-6 w-full">{{ applyTo.label }}</RouterLink>
        <p class="mt-3 text-center text-xs text-muted">Applications are reviewed by the StayNest team, usually within a day.</p>
      </div>
    </div>

    <section class="shell mt-16 grid gap-5 sm:grid-cols-2">
      <article v-for="b in benefits" :key="b.title" class="rounded-card border border-line bg-white p-6 shadow-soft">
        <h3 class="font-display text-lg font-semibold">{{ b.title }}</h3>
        <p class="mt-2 text-sm leading-relaxed text-muted">{{ b.body }}</p>
      </article>
    </section>

    <section class="shell mt-16 grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
      <div>
        <h2 class="section-title">Host questions</h2>
        <p class="mt-3 text-sm text-muted">Everything about listing, pricing and payouts, in plain language.</p>
      </div>
      <FaqAccordion :items="faqs.slice(0, 5)" />
    </section>
  </div>
</template>
