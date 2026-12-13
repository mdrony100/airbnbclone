<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import AdminEmpty from '@/components/admin/AdminEmpty.vue'
import DataTable from '@/components/DataTable.vue'
import FileUpload from '@/components/FileUpload.vue'
import { adminApi } from '@/services/adminApi'
import type { AdminAmenityRow, AdminDestinationRow, AdminFaqRow, AdminSettings, AdminTestimonialRow } from '@/types/admin'

type Tab = 'copy' | 'destinations' | 'faqs' | 'testimonials' | 'amenities'

const tab = ref<Tab>('copy')
const message = (err: unknown): string => (err instanceof Error ? err.message : 'Something went wrong.')
const amenities = ref<AdminAmenityRow[]>([])
const newAmenity = reactive({ label: '', group: 'features' })
const amenityBusy = ref('')

async function loadAmenities(): Promise<void> {
  try {
    amenities.value = (await adminApi.amenities()).data
  } catch (err) {
    error.value = message(err)
  }
}

async function addAmenity(): Promise<void> {
  if (!newAmenity.label.trim()) return
  amenityBusy.value = 'new'
  try {
    const row = await adminApi.createAmenity({ label: newAmenity.label.trim(), group: newAmenity.group })
    amenities.value.push(row)
    newAmenity.label = ''
    notice.value = 'Amenity added.'
  } catch (err) {
    error.value = message(err)
  } finally {
    amenityBusy.value = ''
  }
}

async function saveAmenity(row: AdminAmenityRow): Promise<void> {
  amenityBusy.value = row.id
  try {
    const saved = await adminApi.updateAmenity(row.id, { label: row.label, group: row.group, status: row.status })
    Object.assign(row, saved)
    notice.value = 'Amenity saved.'
  } catch (err) {
    error.value = message(err)
  } finally {
    amenityBusy.value = ''
  }
}

async function removeAmenity(row: AdminAmenityRow): Promise<void> {
  amenityBusy.value = row.id
  try {
    await adminApi.deleteAmenity(row.id)
    amenities.value = amenities.value.filter((a) => a.id !== row.id)
    notice.value = 'Amenity removed.'
  } catch (err) {
    error.value = message(err)
  } finally {
    amenityBusy.value = ''
  }
}
const loading = ref(true)
const saving = ref(false)
const busy = ref<string | null>(null)
const error = ref('')
const notice = ref('')

const copy = reactive<Record<string, string>>({})
const destinations = ref<AdminDestinationRow[]>([])
const faqs = ref<AdminFaqRow[]>([])
const testimonials = ref<AdminTestimonialRow[]>([])

const newDestination = reactive({ name: '', state: '', blurb: '', photo: '' })
const newFaq = reactive({ q: '', a: '' })
const newTestimonial = reactive({ name: '', location: '', text: '', rating: 5 })

const tabs: Array<{ id: Tab; label: string }> = [
  { id: 'copy', label: 'Page copy' },
  { id: 'destinations', label: 'Destinations' },
  { id: 'faqs', label: 'FAQs' },
  { id: 'testimonials', label: 'Guest stories' },
  { id: 'amenities', label: 'Amenities' },
]

const copyKeys = [
  ['heroBadge', 'Hero badge', 'input'],
  ['heroTitle', 'Hero headline', 'input'],
  ['heroSubtitle', 'Hero paragraph', 'textarea'],
  ['heroPrimaryCta', 'Hero primary button', 'input'],
  ['heroSecondaryCta', 'Hero secondary button', 'input'],
  ['heroImage', 'Hero image (optional)', 'upload'],
  ['homeFeaturedTitle', 'Featured section heading', 'input'],
  ['homeFeaturedSubtitle', 'Featured section eyebrow', 'input'],
  ['homeFeaturedLinkLabel', 'Featured link label', 'input'],
  ['homeDestinationsTitle', 'Destinations heading', 'input'],
  ['homeDestinationsSubtitle', 'Destinations eyebrow', 'input'],
  ['homeDestinationsBody', 'Destinations paragraph', 'textarea'],
  ['homeDestinationsLinkLabel', 'Destinations link label', 'input'],
  ['homeWeekendTitle', 'Weekend heading', 'input'],
  ['homeWeekendSubtitle', 'Weekend eyebrow', 'input'],
  ['homeHowTitle', 'How it works heading', 'input'],
  ['homeHowSubtitle', 'How it works eyebrow', 'input'],
  ['howStep1Title', 'Step 1 title', 'input'],
  ['howStep1Body', 'Step 1 text', 'textarea'],
  ['howStep2Title', 'Step 2 title', 'input'],
  ['howStep2Body', 'Step 2 text', 'textarea'],
  ['howStep3Title', 'Step 3 title', 'input'],
  ['howStep3Body', 'Step 3 text', 'textarea'],
  ['homeTestimonialsTitle', 'Guest stories heading', 'input'],
  ['homeTestimonialsSubtitle', 'Guest stories eyebrow', 'input'],
  ['hostCtaTitle', 'Host block heading', 'input'],
  ['hostCtaBody', 'Host block text', 'textarea'],
  ['hostCtaButton', 'Host block button', 'input'],
  ['homeFaqTitle', 'FAQ heading', 'input'],
  ['homeFaqSubtitle', 'FAQ eyebrow', 'input'],
] as const

const copyGroups = computed(() => [
  { title: 'Hero', keys: copyKeys.slice(0, 6) },
  { title: 'Section headings', keys: copyKeys.slice(6, 17) },
  { title: 'How it works', keys: copyKeys.slice(17, 23) },
  { title: 'Guest stories and host block', keys: copyKeys.slice(23, 29) },
  { title: 'FAQ', keys: copyKeys.slice(29) },
])

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const [settings, dests, faqList, stories] = await Promise.all([
      adminApi.settings(),
      adminApi.destinations(),
      adminApi.faqs(),
      adminApi.testimonials(),
    ])
    const values = settings.settings as unknown as Record<string, string | number | boolean>
    Object.keys(values).forEach((key) => {
      copy[key] = String(values[key] ?? '')
    })
    destinations.value = dests.data
    faqs.value = faqList.data
    testimonials.value = stories.data
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

async function saveCopy(): Promise<void> {
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    const payload: Partial<AdminSettings> = {}
    copyKeys.forEach(([key]) => {
      ;(payload as Record<string, string>)[key] = copy[key] ?? ''
    })
    const res = await adminApi.saveSettings(payload)
    const values = res.settings as unknown as Record<string, string | number | boolean>
    Object.keys(values).forEach((key) => {
      copy[key] = String(values[key] ?? '')
    })
    notice.value = 'Homepage copy saved. Refresh the homepage to see it.'
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    saving.value = false
  }
}

/* ------------------------------ destinations ------------------------------ */

async function addDestination(): Promise<void> {
  error.value = ''
  notice.value = ''
  if (!newDestination.name.trim() || !newDestination.state.trim()) {
    error.value = 'A destination needs a city and a state.'
    return
  }
  busy.value = 'new-destination'
  try {
    const row = await adminApi.createDestination({ ...newDestination, sort: destinations.value.length })
    destinations.value.push(row)
    newDestination.name = ''
    newDestination.state = ''
    newDestination.blurb = ''
    newDestination.photo = ''
    notice.value = `${row.name} added to the homepage.`
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = null
  }
}

async function saveDestination(row: AdminDestinationRow): Promise<void> {
  error.value = ''
  notice.value = ''
  busy.value = row.slug
  try {
    const updated = await adminApi.updateDestination(row.slug, {
      name: row.name, state: row.state, blurb: row.blurb, photo: row.photo, sort: row.sort, status: row.status,
    })
    const index = destinations.value.findIndex((d) => d.slug === row.slug)
    if (index >= 0) destinations.value[index] = updated
    notice.value = `${updated.name} saved.`
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = null
  }
}

async function toggleDestination(row: AdminDestinationRow): Promise<void> {
  row.status = row.status === 'published' ? 'hidden' : 'published'
  await saveDestination(row)
}

async function removeDestination(row: AdminDestinationRow): Promise<void> {
  if (!window.confirm(`Remove ${row.name} from the homepage?`)) return
  error.value = ''
  try {
    await adminApi.deleteDestination(row.slug)
    destinations.value = destinations.value.filter((d) => d.slug !== row.slug)
    notice.value = `${row.name} removed.`
  } catch (e) {
    error.value = (e as Error).message
  }
}

/* ---------------------------------- FAQs ---------------------------------- */

async function addFaq(): Promise<void> {
  error.value = ''
  notice.value = ''
  if (!newFaq.q.trim() || !newFaq.a.trim()) {
    error.value = 'Both the question and the answer are required.'
    return
  }
  busy.value = 'new-faq'
  try {
    const row = await adminApi.createFaq({ q: newFaq.q.trim(), a: newFaq.a.trim() })
    faqs.value.push(row)
    newFaq.q = ''
    newFaq.a = ''
    notice.value = 'Question added.'
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = null
  }
}

async function saveFaq(row: AdminFaqRow): Promise<void> {
  error.value = ''
  busy.value = row.id
  try {
    const updated = await adminApi.updateFaq(row.id, { q: row.q, a: row.a, status: row.status, sort: row.sort })
    const index = faqs.value.findIndex((f) => f.id === row.id)
    if (index >= 0) faqs.value[index] = updated
    notice.value = 'Question saved.'
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = null
  }
}

async function toggleFaq(row: AdminFaqRow): Promise<void> {
  row.status = row.status === 'published' ? 'hidden' : 'published'
  await saveFaq(row)
}

async function removeFaq(row: AdminFaqRow): Promise<void> {
  if (!window.confirm('Delete this question?')) return
  error.value = ''
  try {
    await adminApi.deleteFaq(row.id)
    faqs.value = faqs.value.filter((f) => f.id !== row.id)
    notice.value = 'Question deleted.'
  } catch (e) {
    error.value = (e as Error).message
  }
}

/* ------------------------------- testimonials ----------------------------- */

async function addTestimonial(): Promise<void> {
  error.value = ''
  notice.value = ''
  if (!newTestimonial.name.trim() || !newTestimonial.text.trim()) {
    error.value = 'A guest name and a quote are required.'
    return
  }
  busy.value = 'new-story'
  try {
    const row = await adminApi.createTestimonial({ ...newTestimonial })
    testimonials.value.push(row)
    newTestimonial.name = ''
    newTestimonial.location = ''
    newTestimonial.text = ''
    newTestimonial.rating = 5
    notice.value = 'Guest story added.'
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = null
  }
}

async function saveTestimonial(row: AdminTestimonialRow): Promise<void> {
  error.value = ''
  busy.value = row.id
  try {
    const updated = await adminApi.updateTestimonial(row.id, {
      name: row.name, location: row.location, text: row.text, rating: Number(row.rating), status: row.status, sort: row.sort,
    })
    const index = testimonials.value.findIndex((t) => t.id === row.id)
    if (index >= 0) testimonials.value[index] = updated
    notice.value = 'Guest story saved.'
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = null
  }
}

async function toggleTestimonial(row: AdminTestimonialRow): Promise<void> {
  row.status = row.status === 'published' ? 'hidden' : 'published'
  await saveTestimonial(row)
}

async function removeTestimonial(row: AdminTestimonialRow): Promise<void> {
  if (!window.confirm(`Delete the story from ${row.name}?`)) return
  error.value = ''
  try {
    await adminApi.deleteTestimonial(row.id)
    testimonials.value = testimonials.value.filter((t) => t.id !== row.id)
    notice.value = 'Guest story deleted.'
  } catch (e) {
    error.value = (e as Error).message
  }
}

onMounted(() => {
  void load()
  void loadAmenities()
})
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Homepage" subtitle="Every word and card on the public homepage, served by the API.">
      <template #actions>
        <button v-if="tab === 'copy'" class="rounded-pill bg-ink px-5 py-2 text-sm font-semibold text-paper disabled:opacity-50" :disabled="saving || loading" @click="saveCopy">
          {{ saving ? 'Saving…' : 'Save page copy' }}
        </button>
      </template>
    </AdminPageHeader>

    <p v-if="error" class="rounded-xl bg-coral-soft px-4 py-3 text-sm text-coral-dark">{{ error }}</p>
    <p v-if="notice" class="rounded-xl bg-moss/10 px-4 py-3 text-sm text-moss">{{ notice }}</p>

    <div class="flex flex-wrap gap-2">
      <button
        v-for="item in tabs"
        :key="item.id"
        class="rounded-pill px-4 py-2 text-sm font-semibold transition"
        :class="tab === item.id ? 'bg-ink text-paper' : 'border border-line bg-white text-muted hover:text-ink'"
        @click="tab = item.id"
      >
        {{ item.label }}
      </button>
    </div>

    <div v-if="loading" class="text-sm text-muted">Loading homepage content…</div>

    <!-- copy -->
    <template v-else-if="tab === 'copy'">
      <section v-for="group in copyGroups" :key="group.title" class="rounded-card border border-line bg-white p-5 shadow-soft">
        <h2 class="font-display text-lg text-ink">{{ group.title }}</h2>
        <div class="mt-4 grid gap-4 lg:grid-cols-2">
          <label v-for="item in group.keys" :key="item[0]" class="block text-xs font-semibold uppercase tracking-wide text-muted">
            {{ item[1] }}
            <FileUpload
              v-if="item[2] === 'upload'"
              v-model="copy[item[0]]"
              folder="homepage"
              label="Upload hero image"
              compact
              class="mt-1"
            />
            <textarea v-else-if="item[2] === 'textarea'" v-model="copy[item[0]]" rows="2" class="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal normal-case text-ink outline-none focus:border-coral" />
            <input v-else v-model="copy[item[0]]" class="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal normal-case text-ink outline-none focus:border-coral" />
          </label>
        </div>
      </section>
      <div class="flex justify-end">
        <button class="rounded-pill bg-ink px-5 py-2 text-sm font-semibold text-paper disabled:opacity-50" :disabled="saving" @click="saveCopy">
          {{ saving ? 'Saving…' : 'Save page copy' }}
        </button>
      </div>
    </template>

    <!-- destinations -->
    <template v-else-if="tab === 'destinations'">
      <section class="rounded-card border border-line bg-white p-5 shadow-soft">
        <h2 class="font-display text-lg text-ink">Add a destination</h2>
        <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input v-model="newDestination.name" placeholder="City (e.g. Sedona)" class="rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral" />
          <input v-model="newDestination.state" placeholder="State (e.g. Arizona)" class="rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral" />
          <input v-model="newDestination.blurb" placeholder="One-line blurb" class="rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral" />
          <FileUpload v-model="newDestination.photo" folder="destinations" label="Upload photo" compact />
        </div>
        <button class="mt-3 rounded-pill bg-ink px-4 py-2 text-xs font-semibold text-paper disabled:opacity-50" :disabled="busy === 'new-destination'" @click="addDestination">Add destination</button>
      </section>

      <DataTable :items="destinations" row-key="slug" :per-page="8" item-label="destinations">
        <template #empty>
          <AdminEmpty message="No destinations yet." />
        </template>
        <template #item="{ item: row }">
          <article class="rounded-card border border-line bg-white p-4 shadow-soft">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-3">
                <img v-if="row.photo" :src="row.photo" :alt="row.name" class="h-12 w-16 rounded-lg object-cover" />
                <div>
                  <p class="font-semibold text-ink">{{ row.name }}, {{ row.state }}</p>
                  <p class="text-xs text-muted">{{ row.stayCount }} stays · sort {{ row.sort }}</p>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <AdminPill :status="row.status" />
                <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-ink" @click="toggleDestination(row)">{{ row.status === 'published' ? 'Hide' : 'Publish' }}</button>
                <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-50" :disabled="busy === row.slug" @click="saveDestination(row)">Save</button>
                <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-coral-dark" @click="removeDestination(row)">Delete</button>
              </div>
            </div>
            <div class="mt-3 grid items-center gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.4fr_auto_84px]">
              <input v-model="row.name" class="rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-coral" />
              <input v-model="row.state" class="rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-coral" />
              <input v-model="row.blurb" class="rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-coral" />
              <FileUpload v-model="row.photo" folder="destinations" label="Upload photo" compact />
              <input v-model.number="row.sort" type="number" min="0" class="rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-coral" />
            </div>
          </article>
        </template>
      </DataTable>
    </template>

    <!-- faqs -->
    <template v-else-if="tab === 'faqs'">
      <section class="rounded-card border border-line bg-white p-5 shadow-soft">
        <h2 class="font-display text-lg text-ink">Add a question</h2>
        <input v-model="newFaq.q" placeholder="Question" class="mt-3 w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral" />
        <textarea v-model="newFaq.a" rows="2" placeholder="Answer" class="mt-2 w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral" />
        <button class="mt-3 rounded-pill bg-ink px-4 py-2 text-xs font-semibold text-paper disabled:opacity-50" :disabled="busy === 'new-faq'" @click="addFaq">Add question</button>
      </section>

      <DataTable :items="faqs" :per-page="8" item-label="questions">
        <template #empty>
          <AdminEmpty message="No questions yet." />
        </template>
        <template #item="{ item: row }">
          <article class="rounded-card border border-line bg-white p-4 shadow-soft">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <AdminPill :status="row.status" />
              <div class="flex gap-2">
                <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-50" :disabled="busy === row.id" @click="saveFaq(row)">Save</button>
                <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-ink" @click="toggleFaq(row)">{{ row.status === 'published' ? 'Hide' : 'Publish' }}</button>
                <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-coral-dark" @click="removeFaq(row)">Delete</button>
              </div>
            </div>
            <input v-model="row.q" class="mt-3 w-full rounded-lg border border-line px-2 py-1.5 text-sm font-semibold outline-none focus:border-coral" />
            <textarea v-model="row.a" rows="2" class="mt-2 w-full rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-coral" />
          </article>
        </template>
      </DataTable>
    </template>

    <!-- testimonials -->
    <template v-else>
      <section class="rounded-card border border-line bg-white p-5 shadow-soft">
        <h2 class="font-display text-lg text-ink">Add a guest story</h2>
        <div class="mt-3 grid gap-2 sm:grid-cols-3">
          <input v-model="newTestimonial.name" placeholder="Guest name" class="rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral" />
          <input v-model="newTestimonial.location" placeholder="Location (City, ST)" class="rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral" />
          <select v-model.number="newTestimonial.rating" class="rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral">
            <option v-for="n in 5" :key="n" :value="n">{{ n }} stars</option>
          </select>
        </div>
        <textarea v-model="newTestimonial.text" rows="2" placeholder="Quote" class="mt-2 w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral" />
        <button class="mt-3 rounded-pill bg-ink px-4 py-2 text-xs font-semibold text-paper disabled:opacity-50" :disabled="busy === 'new-story'" @click="addTestimonial">Add story</button>
      </section>

      <DataTable :items="testimonials" :per-page="8" item-label="stories">
        <template #empty>
          <AdminEmpty message="No guest stories yet." />
        </template>
        <template #item="{ item: row }">
          <article class="rounded-card border border-line bg-white p-4 shadow-soft">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <AdminPill :status="row.status" />
              <div class="flex gap-2">
                <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-50" :disabled="busy === row.id" @click="saveTestimonial(row)">Save</button>
                <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-ink" @click="toggleTestimonial(row)">{{ row.status === 'published' ? 'Hide' : 'Publish' }}</button>
                <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-coral-dark" @click="removeTestimonial(row)">Delete</button>
              </div>
            </div>
            <div class="mt-3 grid gap-2 sm:grid-cols-4">
              <input v-model="row.name" class="rounded-lg border border-line px-2 py-1.5 text-sm font-semibold outline-none focus:border-coral" />
              <input v-model="row.location" class="rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-coral" />
              <select v-model.number="row.rating" class="rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-coral">
                <option v-for="n in 5" :key="n" :value="n">{{ n }} stars</option>
              </select>
              <input v-model.number="row.sort" type="number" min="0" class="rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-coral" />
            </div>
            <textarea v-model="row.text" rows="2" class="mt-2 w-full rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-coral" />
          </article>
        </template>
      </DataTable>
    </template>
    <template v-if="tab === 'amenities'">
      <section class="rounded-card border border-line bg-white p-5 shadow-soft">
        <h2 class="font-display text-lg text-ink">Add an amenity</h2>
        <p class="mt-1 text-sm text-muted">Hosts pick from this list when they describe a stay, and the search filters use it too.</p>
        <div class="mt-3 flex flex-wrap gap-2">
          <input v-model="newAmenity.label" placeholder="Label, e.g. Sauna" class="min-w-[220px] flex-1 rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral" />
          <select v-model="newAmenity.group" class="rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral">
            <option value="essentials">Essentials</option>
            <option value="features">Features</option>
            <option value="safety">Safety</option>
          </select>
          <button class="rounded-pill bg-ink px-4 py-2 text-xs font-semibold text-paper disabled:opacity-50" :disabled="amenityBusy === 'new'" @click="addAmenity">Add amenity</button>
        </div>
      </section>

      <section class="mt-4 rounded-card border border-line bg-white p-5 shadow-soft">
        <h2 class="font-display text-lg text-ink">Catalogue</h2>
        <div class="mt-3 space-y-2">
          <article v-for="row in amenities" :key="row.id" class="flex flex-wrap items-center gap-2 rounded-xl border border-line px-3 py-2">
            <input v-model="row.label" class="min-w-[180px] flex-1 rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-coral" />
            <select v-model="row.group" class="rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-coral">
              <option value="essentials">Essentials</option>
              <option value="features">Features</option>
              <option value="safety">Safety</option>
            </select>
            <AdminPill :status="row.status" />
            <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-muted hover:text-ink disabled:opacity-50" :disabled="amenityBusy === row.id" @click="row.status = row.status === 'published' ? 'hidden' : 'published'; saveAmenity(row)">
              {{ row.status === 'published' ? 'Hide' : 'Publish' }}
            </button>
            <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-muted hover:text-ink disabled:opacity-50" :disabled="amenityBusy === row.id" @click="saveAmenity(row)">Save</button>
            <button class="rounded-pill border border-coral/40 px-3 py-1.5 text-xs font-semibold text-coral hover:bg-coral/10 disabled:opacity-50" :disabled="amenityBusy === row.id" @click="removeAmenity(row)">Delete</button>
          </article>
          <AdminEmpty v-if="!amenities.length" message="No amenities yet." />
        </div>
      </section>
    </template>
  </div>
</template>
