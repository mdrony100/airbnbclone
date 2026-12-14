<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { addDays, monthMatrix, todayISO } from '@/utils/dates'
import { useDashboardStore } from '@/stores/dashboard'
import { useToast } from '@/composables/useToast'
import { apiFetch } from '@/services/api'
import StatusPill from '@/components/dash/StatusPill.vue'
import AppIcon from '@/components/AppIcon.vue'

interface IcalFeed {
  id: string
  propertyId: string
  name: string
  url: string
  lastSyncedAt: string | null
  lastStatus: 'pending' | 'ok' | 'error'
  lastError: string | null
  importedCount: number
}

const dash = useDashboardStore()
const route = useRoute()
const toast = useToast()

const listingId = ref<string>(String(route.query.listing ?? dash.publishedListings[0]?.id ?? dash.myListings[0]?.id ?? ''))
watch(
  () => dash.myListings,
  (list) => {
    if (!listingId.value && list.length) {
      listingId.value = dash.publishedListings[0]?.id ?? list[0].id
    }
  },
  { immediate: true },
)
const listing = computed(() => dash.listing(listingId.value))
const savingDates = ref<Set<string>>(new Set())
const cursor = computed(() => {
  const d = new Date()
  return { y: d.getFullYear(), m: d.getMonth() }
})
const offset = ref(0)
const view = computed(() => {
  const d = new Date(cursor.value.y, cursor.value.m + offset.value, 1)
  return { y: d.getFullYear(), m: d.getMonth() }
})
const label = computed(() => new Date(view.value.y, view.value.m, 1)
  .toLocaleDateString('en-US', { month: 'long', year: 'numeric' }))
const cells = computed(() => monthMatrix(view.value.y, view.value.m).flat())

/** Nights already sold: check-in counts, check-out does not, so the next guest can arrive that day. */
const bookedNights = computed(() => {
  const map = new Map<string, { code: string; guest: string }>()
  if (!listing.value) return map
  for (const r of dash.hostReservations) {
    if (r.listingId !== listing.value.id || r.status === 'canceled') continue
    let day = r.checkIn
    while (day < r.checkOut) {
      map.set(day, { code: r.code, guest: r.guestName })
      day = addDays(day, 1)
    }
  }
  return map
})

function stateOf(iso: string): 'past' | 'booked' | 'blocked' | 'free' {
  if (iso < todayISO()) return 'past'
  if (bookedNights.value.has(iso)) return 'booked'
  return listing.value?.blocked.includes(iso) ? 'blocked' : 'free'
}

let saveQueue: Promise<void> = Promise.resolve()

async function toggle(iso: string): Promise<void> {
  if (!listing.value) return
  const s = stateOf(iso)
  if (s === 'past') return toast.push('Past dates cannot be changed.', 'error')
  if (s === 'booked') return toast.push('That night belongs to a confirmed reservation.', 'error')
  const id = listing.value.id
  const next = s === 'blocked'
    ? listing.value.blocked.filter((d) => d !== iso)
    : [...listing.value.blocked, iso].sort()

  savingDates.value.add(iso)
  saveQueue = saveQueue
    .catch(() => {})
    .then(async () => {
      try {
        await dash.setBlockedDates(id, next)
        toast.push(s === 'blocked' ? 'Night reopened for bookings.' : 'Night blocked.', 'success')
      } catch (e) {
        toast.push(e instanceof Error ? e.message : 'Could not update calendar date.', 'error')
      } finally {
        savingDates.value.delete(iso)
      }
    })
  await saveQueue
}

const blockedCount = computed(() => listing.value?.blocked.length ?? 0)
const soldCount = computed(() => bookedNights.value.size)

// iCal Calendar Sync
const icalLoading = ref(false)
const icalExportUrl = ref('')
const icalFeeds = ref<IcalFeed[]>([])
const newFeedName = ref('')
const newFeedUrl = ref('')
const addingFeed = ref(false)
const syncingFeedId = ref<string | null>(null)
const importingIcs = ref(false)

async function loadIcal(): Promise<void> {
  if (!listingId.value) return
  icalLoading.value = true
  try {
    const res = await apiFetch<{ exportUrl: string; feeds: IcalFeed[] }>(
      `/listings/${encodeURIComponent(listingId.value)}/ical`,
      { auth: true },
    )
    icalExportUrl.value = res.exportUrl
    icalFeeds.value = res.feeds
  } catch (e) {
    icalExportUrl.value = ''
    icalFeeds.value = []
    toast.push(e instanceof Error ? e.message : 'Could not load iCal settings.', 'error')
  } finally {
    icalLoading.value = false
  }
}

watch(listingId, () => {
  void loadIcal()
}, { immediate: true })

async function copyExportUrl(): Promise<void> {
  if (!icalExportUrl.value) return
  try {
    await navigator.clipboard.writeText(icalExportUrl.value)
    toast.push('iCal export link copied.', 'success')
  } catch {
    toast.push('Could not copy automatically — select the URL and copy.', 'error')
  }
}

async function regenerateExportUrl(): Promise<void> {
  if (!listingId.value || !window.confirm('Regenerating the link will break existing external calendar subscriptions. Continue?')) return
  try {
    const res = await apiFetch<{ exportUrl: string }>(
      `/listings/${encodeURIComponent(listingId.value)}/ical/regenerate-token`,
      { auth: true, method: 'POST' },
    )
    icalExportUrl.value = res.exportUrl
    toast.push('Export link regenerated.', 'success')
  } catch (e) {
    toast.push(e instanceof Error ? e.message : 'Could not regenerate link.', 'error')
  }
}

async function addFeed(): Promise<void> {
  if (!listingId.value || !newFeedName.value.trim() || !newFeedUrl.value.trim()) {
    return toast.push('Enter both a calendar name and .ics URL.', 'error')
  }
  addingFeed.value = true
  try {
    const feed = await apiFetch<IcalFeed>(
      `/listings/${encodeURIComponent(listingId.value)}/ical/feeds`,
      { auth: true, method: 'POST', body: JSON.stringify({ name: newFeedName.value.trim(), url: newFeedUrl.value.trim() }) },
    )
    icalFeeds.value = [feed, ...icalFeeds.value]
    newFeedName.value = ''
    newFeedUrl.value = ''
    toast.push('External calendar added.', 'success')
  } catch (e) {
    toast.push(e instanceof Error ? e.message : 'Could not add calendar feed.', 'error')
  } finally {
    addingFeed.value = false
  }
}

async function syncFeed(feed: IcalFeed): Promise<void> {
  if (!listingId.value) return
  syncingFeedId.value = feed.id
  try {
    const res = await apiFetch<{ feed: IcalFeed; imported: number; added: number }>(
      `/listings/${encodeURIComponent(listingId.value)}/ical/feeds/${encodeURIComponent(feed.id)}/sync`,
      { auth: true, method: 'POST' },
    )
    icalFeeds.value = icalFeeds.value.map((f) => (f.id === feed.id ? res.feed : f))
    await dash.load(dash.activeAccountId)
    toast.push(`Synced ${feed.name}: ${res.added} new date(s) blocked.`, 'success')
  } catch (e) {
    await loadIcal()
    toast.push(e instanceof Error ? e.message : 'Calendar sync failed.', 'error')
  } finally {
    syncingFeedId.value = null
  }
}

async function removeFeed(feed: IcalFeed): Promise<void> {
  if (!listingId.value || !window.confirm(`Remove "${feed.name}" feed?`)) return
  try {
    await apiFetch(
      `/listings/${encodeURIComponent(listingId.value)}/ical/feeds/${encodeURIComponent(feed.id)}`,
      { auth: true, method: 'DELETE' },
    )
    icalFeeds.value = icalFeeds.value.filter((f) => f.id !== feed.id)
    toast.push('Feed removed.', 'success')
  } catch (e) {
    toast.push(e instanceof Error ? e.message : 'Could not remove feed.', 'error')
  }
}

async function onIcsFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file || !listingId.value) return
  importingIcs.value = true
  try {
    const ics = await file.text()
    const res = await apiFetch<{ imported: number; added: number }>(
      `/listings/${encodeURIComponent(listingId.value)}/ical/import`,
      { auth: true, method: 'POST', body: JSON.stringify({ ics }) },
    )
    await dash.load(dash.activeAccountId)
    toast.push(`Imported ${res.imported} date(s) (${res.added} newly blocked).`, 'success')
  } catch (e) {
    toast.push(e instanceof Error ? e.message : 'Could not import .ics file.', 'error')
  } finally {
    importingIcs.value = false
    input.value = ''
  }
}
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="label">Availability</p>
        <h1 class="mt-1 font-display text-3xl">Calendar</h1>
        <p class="mt-1 text-sm text-muted">Block nights you don't want to rent. Check-out days stay open, so the next guest can arrive.</p>
      </div>
      <select v-model="listingId" class="field max-w-xs" aria-label="Choose a listing">
        <option v-for="l in dash.myListings" :key="l.id" :value="l.id">{{ l.title }}</option>
      </select>
    </header>

    <div v-if="!dash.myListings.length" class="card p-8 text-center text-sm text-muted">
      Add a property first, then manage its calendar here.
    </div>

    <div v-else class="grid gap-6 lg:grid-cols-[1fr_300px]">
      <section class="card p-5">
        <div class="flex items-center justify-between">
          <button class="grid h-9 w-9 place-items-center rounded-full border border-line hover:border-ink/30" aria-label="Previous month" @click="offset--">
            <AppIcon name="chevron-left" :size="16" />
          </button>
          <p class="font-display text-lg">{{ label }}</p>
          <button class="grid h-9 w-9 place-items-center rounded-full border border-line hover:border-ink/30" aria-label="Next month" @click="offset++">
            <AppIcon name="chevron-right" :size="16" />
          </button>
        </div>

        <div class="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase text-muted">
          <span v-for="d in ['S','M','T','W','T','F','S']" :key="d">{{ d }}</span>
        </div>
        <div class="mt-1 grid grid-cols-7 gap-1">
          <template v-for="(iso, i) in cells" :key="i">
            <span v-if="!iso" />
            <button v-else type="button"
                    class="relative grid aspect-square place-items-center rounded-xl text-xs font-medium transition"
                    :class="[
                      stateOf(iso) === 'free' ? 'bg-sand/60 text-ink hover:bg-sand' : '',
                      stateOf(iso) === 'booked' ? 'bg-ink text-white' : '',
                      stateOf(iso) === 'blocked' ? 'bg-coral/15 text-coral-dark line-through' : '',
                      stateOf(iso) === 'past' ? 'text-muted/40' : '',
                    ]"
                    :data-day="iso"
                    :aria-label="`${iso} ${stateOf(iso)}`"
                    @click="toggle(iso)">
              {{ Number(iso.slice(8, 10)) }}
            </button>
          </template>
        </div>

        <div class="mt-4 flex flex-wrap gap-4 text-xs text-muted">
          <span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-ink" /> Reserved · {{ soldCount }} nights</span>
          <span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-coral/60" /> Blocked · {{ blockedCount }}</span>
          <span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-sand" /> Open</span>
        </div>
      </section>

      <aside class="space-y-4">
        <div class="card p-5">
          <p class="label">This listing</p>
          <p class="mt-1 font-display text-lg leading-snug">{{ listing?.title }}</p>
          <p class="mt-1 text-sm text-muted">{{ listing?.city }}, {{ listing?.state }}</p>
          <div class="mt-3"><StatusPill :status="listing?.status ?? 'draft'" /></div>
          <p class="mt-3 text-xs text-muted">Changes save as you click and appear instantly on the public listing calendar.</p>
        </div>
        <div class="card p-5">
          <p class="label">Upcoming here</p>
          <ul class="mt-2 space-y-3 text-sm">
            <li v-for="r in dash.hostReservations.filter((x) => x.listingId === listingId && x.status === 'upcoming').slice(0, 4)" :key="r.code">
              <p class="font-medium">{{ r.guestName }}</p>
              <p class="text-xs text-muted">{{ r.checkIn }} → {{ r.checkOut }} · {{ r.code }}</p>
            </li>
            <li v-if="!dash.hostReservations.some((x) => x.listingId === listingId && x.status === 'upcoming')" class="text-sm text-muted">
              No upcoming stays yet.
            </li>
          </ul>
        </div>
      </aside>
    </div>

    <section v-if="dash.myListings.length" class="card p-5 space-y-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p class="label">Calendar sync (iCal)</p>
          <h2 class="mt-1 font-display text-xl">Connect Airbnb, Vrbo, or Google Calendar</h2>
          <p class="mt-1 text-sm text-muted">Export your StayNest bookings as an .ics feed or import external calendars to block unavailable dates automatically.</p>
        </div>
        <label class="cursor-pointer rounded-pill border border-line bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-sand/60">
          {{ importingIcs ? 'Importing…' : 'Import .ics file' }}
          <input type="file" accept=".ics,text/calendar" class="hidden" :disabled="importingIcs" @change="onIcsFileChange" />
        </label>
      </div>

      <div class="rounded-xl border border-line bg-paper p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-muted">Export link (.ics)</p>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <input
            :value="icalLoading ? 'Loading…' : icalExportUrl"
            type="text"
            readonly
            class="field min-w-[240px] flex-1 font-mono text-xs"
            aria-label="iCal export URL"
          />
          <button type="button" class="rounded-pill bg-ink px-4 py-2 text-xs font-semibold text-white hover:opacity-90" :disabled="!icalExportUrl" @click="copyExportUrl">
            Copy link
          </button>
          <button type="button" class="rounded-pill border border-line bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-sand/60" :disabled="!icalExportUrl" @click="regenerateExportUrl">
            Regenerate
          </button>
        </div>
      </div>

      <form class="grid gap-3 sm:grid-cols-[1fr_2fr_auto]" @submit.prevent="addFeed">
        <input v-model="newFeedName" type="text" class="field" placeholder="Calendar name (e.g. Airbnb)" maxlength="120" required />
        <input v-model="newFeedUrl" type="url" class="field" placeholder="https://example.com/calendar.ics" maxlength="500" required />
        <button type="submit" :disabled="addingFeed" class="rounded-pill bg-coral px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">
          {{ addingFeed ? 'Adding…' : 'Add calendar' }}
        </button>
      </form>

      <div v-if="icalFeeds.length" class="divide-y divide-line rounded-xl border border-line">
        <div v-for="feed in icalFeeds" :key="feed.id" class="flex flex-wrap items-center justify-between gap-3 p-3">
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <p class="truncate text-sm font-semibold text-ink">{{ feed.name }}</p>
              <span
                class="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase"
                :class="feed.lastStatus === 'ok' ? 'bg-moss/15 text-moss' : feed.lastStatus === 'error' ? 'bg-coral-soft text-coral-dark' : 'bg-sand text-muted'"
              >
                {{ feed.lastStatus }}
              </span>
            </div>
            <p class="truncate text-xs text-muted">{{ feed.url }}</p>
            <p class="mt-0.5 text-[11px] text-muted">
              <template v-if="feed.lastSyncedAt">Last synced {{ new Date(feed.lastSyncedAt).toLocaleString() }} · {{ feed.importedCount }} date(s)</template>
              <template v-else>Not synced yet</template>
              <span v-if="feed.lastError" class="ml-2 text-coral-dark">· {{ feed.lastError }}</span>
            </p>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              :disabled="syncingFeedId === feed.id"
              class="rounded-pill border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-sand/60 disabled:opacity-60"
              @click="syncFeed(feed)"
            >
              {{ syncingFeedId === feed.id ? 'Syncing…' : 'Sync now' }}
            </button>
            <button
              type="button"
              class="rounded-pill border border-coral/30 px-3 py-1.5 text-xs font-semibold text-coral-dark hover:bg-coral-soft"
              @click="removeFeed(feed)"
            >
              Remove
            </button>
          </div>
        </div>
      </div>
      <p v-else class="text-xs text-muted">No external calendars connected yet.</p>
    </section>
  </div>
</template>
