<script setup lang="ts">
import { computed, ref } from 'vue'
import { useDashboardStore } from '@/stores/dashboard'
import StarRating from '@/components/StarRating.vue'
import EmptyState from '@/components/dash/EmptyState.vue'
import DataTable from '@/components/DataTable.vue'
import { useToast } from '@/composables/useToast'
import { api } from '@/services/api'
import { timeAgo } from '@/utils/format'
import RecordModal from '@/components/RecordModal.vue'


/** Row opened in the read-only details modal. */
const viewing = ref<any>(null)

const dash = useDashboardStore()
const toast = useToast()
const drafts = ref<Record<string, string>>({})
const open = ref<string | null>(null)

const reviews = computed(() => dash.hostReviews)
const average = computed(() => {
  if (!reviews.value.length) return 0
  return reviews.value.reduce((n, r) => n + r.rating, 0) / reviews.value.length
})

async function send(id: string): Promise<void> {
  const text = (drafts.value[id] ?? '').trim()
  if (text.length < 10) return toast.push('Write at least a sentence before replying.', 'error')
  await dash.replyToReview(id, text)
  drafts.value[id] = ''
  open.value = null
  toast.push('Reply published.', 'success')
}

async function toggleVisibility(review: any): Promise<void> {
  const nextStatus = review.status === 'hidden' ? 'published' : 'hidden'
  try {
    await api.setReviewStatus(review.id, nextStatus)
    review.status = nextStatus
    toast.push(nextStatus === 'hidden' ? 'Review hidden from public stay page.' : 'Review is now visible on the stay page.', 'success')
  } catch (e) {
    toast.push(e instanceof Error ? e.message : 'Could not update review visibility.', 'error')
  }
}
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="label">Feedback</p>
        <h1 class="mt-1 font-display text-3xl">Reviews</h1>
        <p class="mt-1 text-sm text-muted">What guests said about your listings. Replies are public.</p>
      </div>
      <div v-if="reviews.length" class="text-right">
        <p class="font-display text-3xl">{{ average.toFixed(1) }}</p>
        <StarRating :value="Math.round(average)" :size="14" />
        <p class="text-xs text-muted">{{ reviews.length }} {{ reviews.length === 1 ? 'review' : 'reviews' }}</p>
      </div>
    </header>

    <DataTable
      viewable
      @view="viewing = $event" :items="reviews" :per-page="6" grid-class="space-y-4" item-label="reviews">
      <template #empty>
        <EmptyState icon="star" title="No reviews yet" body="Reviews appear here after guests complete a stay at one of your properties." />
      </template>
      <template #item="{ item: r }">
        <article class="card p-5" :class="r.status === 'hidden' ? 'border-dashed border-coral/40 opacity-85' : ''">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="flex flex-wrap items-center gap-2 font-medium">
                {{ r.guestName }}
                <span v-if="r.status === 'hidden'" class="rounded-full bg-coral/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-coral-dark">Hidden</span>
              </p>
              <p class="text-xs text-muted">{{ r.propertyTitle }} · {{ timeAgo(r.at) }}</p>
            </div>
            <div class="flex items-center gap-3">
              <button
                type="button"
                class="rounded-pill border border-line bg-white px-3 py-1 text-xs font-semibold text-ink hover:bg-sand/60"
                @click="toggleVisibility(r)"
              >
                {{ r.status === 'hidden' ? 'Show' : 'Hide' }}
              </button>
              <StarRating :value="r.rating" :size="14" />
            </div>
          </div>
          <p class="mt-3 text-sm leading-relaxed text-ink/85">{{ r.text }}</p>

          <div v-if="r.hostReply" class="mt-4 rounded-2xl bg-sand/60 p-4">
            <p class="label">Your reply</p>
            <p class="mt-1 text-sm">{{ r.hostReply }}</p>
          </div>
          <div v-else class="mt-4">
            <button v-if="open !== r.id" class="text-sm font-semibold text-coral hover:underline" @click="open = r.id">Reply publicly</button>
            <div v-else class="space-y-2">
              <textarea v-model="drafts[r.id]" rows="3" class="field" placeholder="Thank the guest and mention anything future guests should know…" />
              <div class="flex gap-2">
                <button class="btn-primary" @click="send(r.id)">Publish reply</button>
                <button class="btn-ghost" @click="open = null">Cancel</button>
              </div>
            </div>
          </div>
        </article>
      </template>
    </DataTable>
  </div>
  <RecordModal :record="viewing" @close="viewing = null" />
</template>
