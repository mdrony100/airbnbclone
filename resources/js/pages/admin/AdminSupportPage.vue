<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import AdminEmpty from '@/components/admin/AdminEmpty.vue'
import { adminApi, shortDate } from '@/services/adminApi'
import type { AdminTicketRow, TicketStatus } from '@/types/admin'

const rows = ref<AdminTicketRow[]>([])
const meta = ref({ total: 0, page: 1, pages: 1, perPage: 20 })
const status = ref<TicketStatus | 'all'>('all')
const page = ref(1)
const loading = ref(true)
const loadingMore = ref(false)
const sending = ref(false)
const error = ref('')
const notice = ref('')
const selectedId = ref<string | null>(null)
const draft = ref('')

const selected = computed<AdminTicketRow | null>(
  () => rows.value.find((r) => r.id === selectedId.value) ?? rows.value[0] ?? null,
)

function selectTicket(row: AdminTicketRow): void {
  selectedId.value = row.id
  draft.value = ''
  error.value = ''
  notice.value = ''
}

async function load(append = false): Promise<void> {
  if (append) loadingMore.value = true
  else loading.value = true
  error.value = ''
  try {
    const res = await adminApi.tickets({ status: status.value, page: page.value })
    if (append) {
      const existing = new Set(rows.value.map((r) => r.id))
      rows.value.push(...res.data.filter((r) => !existing.has(r.id)))
    } else {
      rows.value = res.data
    }
    meta.value = res.meta
    if (!selectedId.value || !rows.value.some((r) => r.id === selectedId.value)) {
      selectedId.value = rows.value[0]?.id ?? null
      draft.value = ''
    }
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

function onListScroll(event: Event): void {
  const el = event.target as HTMLElement
  if (loadingMore.value || page.value >= meta.value.pages) return
  if (el.scrollTop + el.clientHeight >= el.scrollHeight - 60) {
    page.value += 1
    load(true)
  }
}

watch(status, () => {
  page.value = 1
  load()
})

async function send(next: TicketStatus): Promise<void> {
  const row = selected.value
  if (!row) return
  error.value = ''
  notice.value = ''
  if (!draft.value.trim()) {
    error.value = 'Write a reply before sending.'
    return
  }
  sending.value = true
  try {
    const updated = await adminApi.replyTicket(row.id, draft.value.trim(), next)
    const index = rows.value.findIndex((r) => r.id === row.id)
    if (index >= 0) rows.value[index] = updated
    notice.value = next === 'closed'
      ? `Reply sent and ticket closed for ${row.userName}.`
      : `Reply sent to ${row.userName}.`
    draft.value = ''
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    sending.value = false
  }
}

let syncing = false
async function syncSilent(): Promise<void> {
  if (syncing || loading.value || loadingMore.value || document.hidden) return
  syncing = true
  try {
    const res = await adminApi.tickets({ status: status.value, page: 1 })
    const incomingIds = new Set(res.data.map((r) => r.id))
    const extras = rows.value.filter((r) => !incomingIds.has(r.id))
    rows.value = [...res.data, ...extras]
    meta.value = { ...meta.value, total: res.meta.total }
  } catch {
    // ignore transient polling errors
  } finally {
    syncing = false
  }
}

function handleVisibilityOrFocus(): void {
  if (!document.hidden) syncSilent()
}

let pollTimer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  load(false)
  pollTimer = setInterval(syncSilent, 2500)
  document.addEventListener('visibilitychange', handleVisibilityOrFocus)
  window.addEventListener('focus', handleVisibilityOrFocus)
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
  document.removeEventListener('visibilitychange', handleVisibilityOrFocus)
  window.removeEventListener('focus', handleVisibilityOrFocus)
})
</script>

<template>
  <div class="space-y-5">
    <AdminPageHeader title="Support inbox" subtitle="Tickets guests raise from the dashboard, answered from here." />

    <p v-if="error" class="rounded-xl bg-coral-soft px-4 py-3 text-sm text-coral-dark">{{ error }}</p>
    <p v-if="notice" class="rounded-xl bg-moss/10 px-4 py-3 text-sm text-moss">{{ notice }}</p>

    <div v-if="loading" class="rounded-card border border-line bg-white px-5 py-10 text-center text-sm text-muted shadow-soft">
      Loading tickets…
    </div>
    <AdminEmpty v-else-if="!rows.length" message="No tickets in this view." />

    <!-- 2-column split inbox -->
    <div v-else class="grid gap-4 lg:h-[600px] lg:grid-cols-[340px_1fr]">
      <!-- Left: Ticket list -->
      <aside class="flex flex-col overflow-hidden rounded-card border border-line bg-white shadow-soft">
        <div class="flex items-center justify-between gap-2 border-b border-line p-3">
          <select
            v-model="status"
            class="flex-1 rounded-xl border border-line px-3 py-2 text-xs font-medium capitalize outline-none focus:border-coral"
            aria-label="Filter tickets by status"
          >
            <option value="all">All tickets</option>
            <option value="open">Open</option>
            <option value="answered">Answered</option>
            <option value="closed">Closed</option>
          </select>
          <span class="shrink-0 text-xs text-muted">{{ meta.total }} total</span>
        </div>

        <div class="flex-1 divide-y divide-line overflow-y-auto" @scroll="onListScroll">
          <button
            v-for="row in rows"
            :key="row.id"
            type="button"
            class="w-full p-3.5 text-left transition hover:bg-sand/50"
            :class="selected?.id === row.id ? 'bg-sand/70' : ''"
            @click="selectTicket(row)"
          >
            <div class="flex items-start justify-between gap-2">
              <p class="truncate text-sm font-semibold text-ink">{{ row.subject }}</p>
              <AdminPill :status="row.status" class="shrink-0" />
            </div>
            <p class="mt-1 truncate text-xs text-muted">{{ row.userName }} · {{ shortDate(row.at) }}</p>
          </button>
          <p v-if="loadingMore" class="py-3 text-center text-xs text-muted">Loading more tickets…</p>
        </div>
      </aside>

      <!-- Right: Selected ticket details & reply -->
      <section v-if="selected" class="flex min-h-[480px] flex-col overflow-hidden rounded-card border border-line bg-white shadow-soft lg:min-h-0">
        <header class="flex flex-wrap items-start justify-between gap-3 border-b border-line p-4">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="font-display text-lg text-ink">{{ selected.subject }}</h2>
              <AdminPill :status="selected.status" />
            </div>
            <p class="mt-0.5 text-xs text-muted">
              {{ selected.userName }} ({{ selected.userEmail }}) · {{ shortDate(selected.at) }}
            </p>
          </div>
        </header>

        <div class="flex-1 space-y-3 overflow-y-auto bg-paper/50 p-4">
          <div class="max-w-[85%] rounded-2xl border border-line bg-white p-4 shadow-soft">
            <p class="mb-1 text-[11px] font-semibold text-muted">{{ selected.userName }}</p>
            <p class="whitespace-pre-line text-sm leading-relaxed text-ink">{{ selected.body }}</p>
            <p class="mt-2 text-[10px] text-muted">{{ shortDate(selected.at) }}</p>
          </div>

          <template v-if="selected.replies && selected.replies.length">
            <div
              v-for="rep in selected.replies"
              :key="rep.id"
              class="max-w-[85%] rounded-2xl p-4 shadow-soft"
              :class="rep.sender === 'admin' ? 'ml-auto bg-ink text-white' : 'border border-line bg-white text-ink'"
            >
              <p class="mb-1 text-[11px] font-semibold" :class="rep.sender === 'admin' ? 'opacity-75' : 'text-muted'">
                {{ rep.sender === 'admin' ? rep.authorName || 'Admin reply' : selected.userName }}
              </p>
              <p class="whitespace-pre-line text-sm leading-relaxed">{{ rep.body }}</p>
              <p v-if="rep.at" class="mt-2 text-[10px]" :class="rep.sender === 'admin' ? 'opacity-60' : 'text-muted'">{{ shortDate(rep.at) }}</p>
            </div>
          </template>
          <div v-else-if="selected.reply" class="ml-auto max-w-[85%] rounded-2xl bg-ink p-4 text-white shadow-soft">
            <p class="mb-1 text-[11px] font-semibold opacity-75">Admin reply</p>
            <p class="whitespace-pre-line text-sm leading-relaxed">{{ selected.reply }}</p>
          </div>
        </div>

        <form class="border-t border-line bg-white p-4 space-y-3" @submit.prevent="send('answered')">
          <textarea
            v-model="draft"
            rows="3"
            placeholder="Write the reply the guest will see…"
            class="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral"
          />
          <div class="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              class="rounded-pill border border-line px-4 py-2 text-xs font-semibold text-ink hover:bg-sand/60 disabled:opacity-50"
              :disabled="sending"
              @click="send('closed')"
            >
              Reply &amp; close
            </button>
            <button
              type="submit"
              class="rounded-pill bg-ink px-5 py-2 text-xs font-semibold text-paper hover:opacity-90 disabled:opacity-50"
              :disabled="sending"
            >
              {{ sending ? 'Sending…' : 'Send reply' }}
            </button>
          </div>
        </form>
      </section>
    </div>
  </div>
</template>
