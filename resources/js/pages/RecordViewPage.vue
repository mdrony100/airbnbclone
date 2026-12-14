<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AdminPill from '@/components/admin/AdminPill.vue'
import AppIcon from '@/components/AppIcon.vue'

interface StoredRecordPayload {
  record: Record<string, any>
  from?: string
}

const route = useRoute()
const router = useRouter()

const payload = ref<StoredRecordPayload | null>(null)
const lightboxIndex = ref<number | null>(null)

const LABEL_OVERRIDES: Record<string, string> = {
  id: 'ID',
  hostUserId: 'Host ID',
  guestUserId: 'Guest ID',
  hostId: 'Host ID',
  pricePerNight: 'Nightly rate',
  cleaningFee: 'Cleaning fee',
  reviewCount: 'Reviews',
  stateCode: 'State code',
  createdAt: 'Created',
  updatedAt: 'Updated',
  houseRules: 'House rules',
  propertyPhoto: 'Property photo',
  propertyTitle: 'Property',
  propertySlug: 'Property slug',
  reservationCode: 'Reservation code',
  paymentStatus: 'Payment status',
  refundAmount: 'Refund amount',
  minStay: 'Minimum stay',
}

function loadPayload(): void {
  const key = String(route.query.key ?? '')
  if (!key) {
    payload.value = null
    return
  }
  try {
    const raw = sessionStorage.getItem(`staynest.record.${key}`)
    payload.value = raw ? (JSON.parse(raw) as StoredRecordPayload) : null
  } catch {
    payload.value = null
  }
}

watch(() => route.query.key, loadPayload, { immediate: true })

const record = computed(() => payload.value?.record ?? null)

function isImageUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const s = value.trim()
  return /^https?:\/\//i.test(s) || s.startsWith('/storage/') || s.startsWith('data:image/')
}

const photoKeys = new Set(['photos', 'photo', 'propertyPhoto', 'avatar', 'image', 'images', 'coverPhoto'])

const galleryPhotos = computed<string[]>(() => {
  const r = record.value
  if (!r) return []
  const urls: string[] = []
  for (const key of ['photos', 'images', 'propertyPhoto', 'photo', 'coverPhoto', 'image', 'avatar']) {
    const val = r[key]
    if (Array.isArray(val)) {
      for (const item of val) {
        if (isImageUrl(item) && !urls.includes(item)) urls.push(item)
      }
    } else if (isImageUrl(val) && !urls.includes(val)) {
      urls.push(val)
    }
  }
  return urls
})

function label(key: string): string {
  if (LABEL_OVERRIDES[key]) return LABEL_OVERRIDES[key]
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const heading = computed(() => {
  const row = record.value ?? {}
  return String(row.title ?? row.name ?? row.propertyTitle ?? row.subject ?? row.code ?? row.slug ?? 'Record details')
})

const subheading = computed(() => {
  const row = record.value ?? {}
  const parts: string[] = []
  if (row.city && row.state) parts.push(`${row.city}, ${row.state}`)
  else if (row.city && row.stateCode) parts.push(`${row.city}, ${row.stateCode}`)
  if (row.id) parts.push(String(row.id))
  else if (row.code) parts.push(String(row.code))
  return parts.join(' · ')
})

const statusValue = computed(() => {
  const s = record.value?.status
  return typeof s === 'string' && s ? s : null
})

function isStringArray(val: unknown): val is string[] {
  return Array.isArray(val) && val.every((x) => typeof x === 'string')
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val)
}

function formatScalar(key: string, val: unknown): string {
  if (val === null || val === undefined || val === '') return '—'
  if (typeof val === 'boolean') return val ? 'Yes' : 'No'
  if (typeof val === 'number') {
    if (['pricePerNight', 'cleaningFee', 'nightly', 'cleaning', 'platform', 'tax', 'total', 'gross', 'net', 'refunds', 'refundAmount', 'platformFee'].includes(key)) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val)
    }
    return String(val)
  }
  return String(val)
}

const scalarFields = computed(() => {
  const r = record.value ?? {}
  return Object.entries(r)
    .filter(([key, val]) => val !== undefined && !photoKeys.has(key) && key !== 'status' && typeof val !== 'object')
    .map(([key, val]) => ({ key, label: label(key), value: formatScalar(key, val) }))
})

const listFields = computed(() => {
  const r = record.value ?? {}
  return Object.entries(r)
    .filter(([key, val]) => !photoKeys.has(key) && Array.isArray(val))
    .map(([key, val]) => ({
      key,
      label: label(key),
      items: val as unknown[],
      isTags: ['amenities', 'collections'].includes(key),
      isParagraphs: key === 'description',
    }))
})

const objectFields = computed(() => {
  const r = record.value ?? {}
  return Object.entries(r)
    .filter(([key, val]) => !photoKeys.has(key) && isPlainObject(val))
    .map(([key, val]) => ({
      key,
      label: label(key),
      entries: Object.entries(val as Record<string, unknown>).map(([k, v]) => ({
        key: k,
        label: label(k),
        value: formatScalar(k, v),
      })),
    }))
})

function goBack(): void {
  if (payload.value?.from) {
    void router.push(payload.value.from)
    return
  }
  if (window.history.length > 1) {
    router.back()
    return
  }
  void router.push(route.path.startsWith('/admin') ? '/admin' : '/dashboard')
}

function nextPhoto(): void {
  if (lightboxIndex.value === null || !galleryPhotos.value.length) return
  lightboxIndex.value = (lightboxIndex.value + 1) % galleryPhotos.value.length
}

function prevPhoto(): void {
  if (lightboxIndex.value === null || !galleryPhotos.value.length) return
  lightboxIndex.value = (lightboxIndex.value - 1 + galleryPhotos.value.length) % galleryPhotos.value.length
}

function onKey(event: KeyboardEvent): void {
  if (lightboxIndex.value === null) return
  if (event.key === 'Escape') lightboxIndex.value = null
  if (event.key === 'ArrowRight') nextPhoto()
  if (event.key === 'ArrowLeft') prevPhoto()
}

onMounted(() => document.addEventListener('keydown', onKey))
onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-pill border border-line bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:border-ink/30"
        @click="goBack"
      >
        <AppIcon name="chevron-left" :size="14" />
        Back
      </button>
      <a
        v-if="record?.slug && (record?.propertySlug || record?.photos)"
        :href="`/stays/${encodeURIComponent(String(record.propertySlug || record.slug))}`"
        target="_blank"
        rel="noopener"
        class="inline-flex items-center gap-2 rounded-pill bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
      >
        Open public page
      </a>
    </div>

    <div v-if="!record" class="rounded-card border border-line bg-white p-10 text-center shadow-soft">
      <h1 class="font-display text-2xl text-ink">Record not found</h1>
      <p class="mt-2 text-sm text-muted">This preview link has expired. Go back to the list and click View again.</p>
      <button type="button" class="btn-primary mt-5" @click="goBack">Return</button>
    </div>

    <template v-else>
      <header class="rounded-card border border-line bg-white p-6 shadow-soft">
        <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Details view</p>
        <div class="mt-1 flex flex-wrap items-center gap-3">
          <h1 class="font-display text-3xl text-ink">{{ heading }}</h1>
          <AdminPill v-if="statusValue" :status="statusValue" />
          <span v-if="record.featured" class="rounded-pill bg-coral-soft px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-coral-dark">Featured</span>
        </div>
        <p v-if="subheading" class="mt-1 text-sm text-muted">{{ subheading }}</p>
      </header>

      <!-- Full Photos Preview Gallery -->
      <section v-if="galleryPhotos.length" class="rounded-card border border-line bg-white p-6 shadow-soft">
        <div class="flex items-center justify-between gap-2">
          <h2 class="font-display text-xl text-ink">Photos ({{ galleryPhotos.length }})</h2>
          <span class="text-xs text-muted">Click any photo to view full size</span>
        </div>
        <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <button
            v-for="(src, idx) in galleryPhotos"
            :key="`${src}-${idx}`"
            type="button"
            class="group relative overflow-hidden rounded-2xl border border-line bg-sand text-left focus:outline-none focus:ring-2 focus:ring-coral"
            @click="lightboxIndex = idx"
          >
            <img
              :src="src"
              :alt="`${heading} photo ${idx + 1}`"
              class="h-60 w-full object-cover transition duration-300 group-hover:scale-105"
            />
            <span class="absolute bottom-2.5 right-2.5 rounded-pill bg-ink/70 px-2.5 py-1 text-[11px] font-semibold text-white">
              {{ idx + 1 }} / {{ galleryPhotos.length }}
            </span>
          </button>
        </div>
      </section>

      <!-- Scalar details -->
      <section v-if="scalarFields.length" class="rounded-card border border-line bg-white p-6 shadow-soft">
        <h2 class="font-display text-xl text-ink">Information</h2>
        <dl class="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="field in scalarFields" :key="field.key" class="min-w-0">
            <dt class="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{{ field.label }}</dt>
            <dd class="mt-1 break-words text-sm font-medium text-ink">{{ field.value }}</dd>
          </div>
        </dl>
      </section>

      <!-- Formatted List / Array fields (House rules, Amenities, Description, etc.) -->
      <section v-for="field in listFields" :key="field.key" class="rounded-card border border-line bg-white p-6 shadow-soft">
        <h2 class="font-display text-xl text-ink">{{ field.label }}</h2>
        <p v-if="!field.items.length" class="mt-2 text-sm text-muted">None listed.</p>

        <div v-else-if="field.isTags && isStringArray(field.items)" class="mt-4 flex flex-wrap gap-2">
          <span
            v-for="tag in field.items"
            :key="tag"
            class="rounded-pill border border-line bg-paper px-3 py-1.5 text-xs font-medium capitalize text-ink"
          >
            {{ tag.replace(/[-_]/g, ' ') }}
          </span>
        </div>

        <div v-else-if="field.isParagraphs && isStringArray(field.items)" class="mt-3 space-y-3 text-sm leading-relaxed text-ink/85">
          <p v-for="(para, i) in field.items" :key="i">{{ para }}</p>
        </div>

        <ul v-else-if="isStringArray(field.items)" class="mt-4 grid gap-2.5 sm:grid-cols-2">
          <li v-for="(entry, i) in field.items" :key="i" class="flex items-start gap-2 rounded-xl bg-paper px-3.5 py-2.5 text-sm text-ink">
            <AppIcon name="check" :size="15" class="mt-0.5 shrink-0 text-moss" />
            <span>{{ entry }}</span>
          </li>
        </ul>

        <ul v-else class="mt-4 space-y-2 text-sm text-ink">
          <li v-for="(entry, i) in field.items" :key="i" class="rounded-xl bg-paper px-3.5 py-2.5">
            {{ typeof entry === 'object' ? JSON.stringify(entry) : String(entry) }}
          </li>
        </ul>
      </section>

      <!-- Nested object cards (Host, Breakdown, etc.) -->
      <section v-for="field in objectFields" :key="field.key" class="rounded-card border border-line bg-white p-6 shadow-soft">
        <h2 class="font-display text-xl text-ink">{{ field.label }}</h2>
        <dl class="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="entry in field.entries" :key="entry.key" class="min-w-0">
            <dt class="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{{ entry.label }}</dt>
            <dd class="mt-1 break-words text-sm font-medium text-ink">{{ entry.value }}</dd>
          </div>
        </dl>
      </section>
    </template>

    <!-- Full-screen photo lightbox -->
    <Teleport to="body">
      <div
        v-if="lightboxIndex !== null && galleryPhotos[lightboxIndex]"
        class="fixed inset-0 z-[80] flex items-center justify-center bg-ink/90 p-4 backdrop-blur-sm"
        @click.self="lightboxIndex = null"
      >
        <button
          type="button"
          class="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-white/15 text-xl text-white hover:bg-white/25"
          aria-label="Close preview"
          @click="lightboxIndex = null"
        >
          &times;
        </button>
        <button
          v-if="galleryPhotos.length > 1"
          type="button"
          class="absolute left-4 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
          aria-label="Previous photo"
          @click="prevPhoto"
        >
          <AppIcon name="chevron-left" :size="20" />
        </button>
        <img
          :src="galleryPhotos[lightboxIndex]"
          :alt="`${heading} full preview ${lightboxIndex + 1}`"
          class="max-h-[88vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
        />
        <button
          v-if="galleryPhotos.length > 1"
          type="button"
          class="absolute right-4 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
          aria-label="Next photo"
          @click="nextPhoto"
        >
          <AppIcon name="chevron-right" :size="20" />
        </button>
        <p class="absolute bottom-5 rounded-pill bg-white/15 px-3 py-1 text-xs font-semibold text-white">
          {{ lightboxIndex + 1 }} / {{ galleryPhotos.length }}
        </p>
      </div>
    </Teleport>
  </div>
</template>
