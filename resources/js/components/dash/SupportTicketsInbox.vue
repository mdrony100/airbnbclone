<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import StatusPill from './StatusPill.vue'
import { useDashboardStore } from '@/stores/dashboard'
import { useToast } from '@/composables/useToast'
import { timeAgo } from '@/utils/format'
import type { SupportTicket } from '@/types/dashboard'

const dash = useDashboardStore()
const toast = useToast()

const statusFilter = ref<'all' | 'open' | 'answered' | 'closed'>('all')
const selectedId = ref<string | null>(null)
const composing = ref(false)
const subject = ref('')
const body = ref('')
const error = ref('')
const saving = ref(false)
const threadEl = ref<HTMLElement | null>(null)

let syncing = false
async function syncTickets(): Promise<void> {
  if (syncing || document.hidden) return
  syncing = true
  try {
    const prevCount = selected.value?.replies?.length ?? (selected.value?.reply ? 1 : 0)
    await dash.refresh()
    const nextCount = selected.value?.replies?.length ?? (selected.value?.reply ? 1 : 0)
    if (nextCount > prevCount) {
      await nextTick()
      if (threadEl.value) threadEl.value.scrollTop = threadEl.value.scrollHeight
    }
  } catch {
    // ignore transient polling errors
  } finally {
    syncing = false
  }
}

function handleVisibilityOrFocus(): void {
  if (!document.hidden) syncTickets()
}

let pollTimer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  syncTickets()
  pollTimer = setInterval(syncTickets, 2000)
  document.addEventListener('visibilitychange', handleVisibilityOrFocus)
  window.addEventListener('focus', handleVisibilityOrFocus)
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
  document.removeEventListener('visibilitychange', handleVisibilityOrFocus)
  window.removeEventListener('focus', handleVisibilityOrFocus)
})

const filtered = computed<SupportTicket[]>(() =>
  dash.tickets.filter((t) => statusFilter.value === 'all' || t.status === statusFilter.value),
)

const selected = computed<SupportTicket | null>(() =>
  filtered.value.find((t) => t.id === selectedId.value) ?? filtered.value[0] ?? null,
)

watch(
  filtered,
  (list) => {
    if (!composing.value && (!selectedId.value || !list.some((t) => t.id === selectedId.value))) {
      selectedId.value = list[0]?.id ?? null
    }
  },
  { immediate: true },
)

function selectTicket(t: SupportTicket): void {
  composing.value = false
  selectedId.value = t.id
  error.value = ''
}

function startNew(): void {
  composing.value = true
  subject.value = ''
  body.value = ''
  error.value = ''
}

function pillStatus(status: SupportTicket['status']): 'pending' | 'approved' | 'draft' {
  if (status === 'open') return 'pending'
  if (status === 'answered') return 'approved'
  return 'draft'
}

async function submitTicket(): Promise<void> {
  if (saving.value) return
  error.value = ''
  if (!subject.value.trim() || !body.value.trim()) {
    error.value = 'Enter both a subject and details.'
    return
  }
  saving.value = true
  try {
    await dash.submitTicket(subject.value.trim(), body.value.trim())
    toast.push('Support ticket sent.', 'success')
    subject.value = ''
    body.value = ''
    composing.value = false
    selectedId.value = dash.tickets[0]?.id ?? null
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not send ticket.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <h2 class="font-display text-lg text-ink">Support</h2>
        <span class="inline-flex items-center gap-1.5 rounded-pill border border-moss/25 bg-moss/10 px-2.5 py-0.5 text-[11px] font-semibold text-moss">
          <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-moss" />
          Live
        </span>
      </div>
      <button type="button" class="btn-primary !px-3.5 !py-1.5 text-xs" @click="startNew">
        + New ticket
      </button>
    </div>

    <div class="grid gap-4 lg:h-[420px] lg:grid-cols-[260px_1fr]">
      <!-- Left: Compact ticket list -->
      <aside class="flex flex-col overflow-hidden rounded-card border border-line bg-white shadow-soft">
        <div class="flex items-center justify-between gap-2 border-b border-line p-2.5">
          <select
            v-model="statusFilter"
            class="flex-1 rounded-xl border border-line px-2.5 py-1.5 text-xs font-medium capitalize outline-none focus:border-coral"
            aria-label="Filter tickets"
          >
            <option value="all">All tickets</option>
            <option value="open">Open</option>
            <option value="answered">Answered</option>
            <option value="closed">Closed</option>
          </select>
          <span class="shrink-0 text-[11px] text-muted">{{ filtered.length }}</span>
        </div>

        <div class="flex-1 divide-y divide-line overflow-y-auto">
          <button
            v-for="t in filtered"
            :key="t.id"
            type="button"
            class="w-full p-3 text-left transition hover:bg-sand/50"
            :class="!composing && selected?.id === t.id ? 'bg-sand/70' : ''"
            @click="selectTicket(t)"
          >
            <div class="flex items-start justify-between gap-2">
              <p class="truncate text-sm font-semibold text-ink">{{ t.subject }}</p>
              <StatusPill :status="pillStatus(t.status)" :label="t.status" class="shrink-0" />
            </div>
            <p class="mt-1 truncate text-xs text-muted">{{ timeAgo(t.at) }}</p>
          </button>
          <p v-if="!filtered.length" class="p-5 text-center text-xs text-muted">No tickets yet.</p>
        </div>
      </aside>

      <!-- Right: New ticket form or selected ticket details -->
      <section class="flex min-h-[300px] flex-col overflow-hidden rounded-card border border-line bg-white shadow-soft lg:min-h-0">
        <template v-if="composing || !selected">
          <header class="border-b border-line p-4">
            <p class="font-display text-base text-ink">New support request</p>
            <p class="text-xs text-muted">Tell us how we can help — our team will reply here.</p>
          </header>
          <form class="flex flex-1 flex-col gap-3 p-4" @submit.prevent="submitTicket">
            <div>
              <label class="label">Subject</label>
              <input v-model="subject" class="field mt-1" placeholder="What do you need help with?" />
            </div>
            <div class="flex-1">
              <label class="label">Details</label>
              <textarea
                v-model="body"
                rows="4"
                class="field mt-1 resize-none"
                placeholder="Add the reservation code or listing name if relevant."
              />
            </div>
            <p v-if="error" class="text-xs font-medium text-coral">{{ error }}</p>
            <div class="flex justify-end gap-2">
              <button v-if="selected" type="button" class="btn-ghost text-xs" @click="composing = false">
                Cancel
              </button>
              <button type="submit" class="btn-primary text-xs" :disabled="saving">
                {{ saving ? 'Sending…' : 'Send to support' }}
              </button>
            </div>
          </form>
        </template>

        <template v-else>
          <header class="flex flex-wrap items-start justify-between gap-2 border-b border-line p-4">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="font-display text-base text-ink">{{ selected.subject }}</h3>
                <StatusPill :status="pillStatus(selected.status)" :label="selected.status" />
              </div>
              <p class="mt-0.5 text-xs text-muted">{{ timeAgo(selected.at) }}</p>
            </div>
          </header>

          <div ref="threadEl" class="flex-1 space-y-3 overflow-y-auto bg-paper/50 p-4">
            <div class="ml-auto max-w-[85%] rounded-2xl bg-ink p-4 text-white shadow-soft">
              <p class="mb-1 text-[11px] font-semibold opacity-75">You</p>
              <p class="whitespace-pre-line text-sm leading-relaxed">{{ selected.body }}</p>
              <p class="mt-2 text-[10px] opacity-60">{{ timeAgo(selected.at) }}</p>
            </div>

            <template v-if="selected.replies && selected.replies.length">
              <div
                v-for="rep in selected.replies"
                :key="rep.id"
                class="max-w-[85%] rounded-2xl p-4 shadow-soft"
                :class="rep.sender === 'admin' ? 'border border-line bg-white text-ink' : 'ml-auto bg-ink text-white'"
              >
                <p class="mb-1 text-[11px] font-semibold" :class="rep.sender === 'admin' ? 'text-moss' : 'opacity-75'">
                  {{ rep.sender === 'admin' ? 'Support reply' : 'You' }}
                </p>
                <p class="whitespace-pre-line text-sm leading-relaxed">{{ rep.body }}</p>
                <p v-if="rep.at" class="mt-2 text-[10px]" :class="rep.sender === 'admin' ? 'text-muted' : 'opacity-60'">{{ timeAgo(rep.at) }}</p>
              </div>
            </template>
            <div v-else-if="selected.reply" class="max-w-[85%] rounded-2xl border border-line bg-white p-4 shadow-soft">
              <p class="mb-1 text-[11px] font-semibold text-moss">Support reply</p>
              <p class="whitespace-pre-line text-sm leading-relaxed text-ink">{{ selected.reply }}</p>
            </div>
            <p v-else class="py-4 text-center text-xs text-muted">
              Waiting for a reply from StayNest support.
            </p>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>
