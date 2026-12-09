<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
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
const error = ref('')
const notice = ref('')
const openId = ref<string | null>(null)
const draft = ref('')

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.tickets({ status: status.value, page: page.value })
    rows.value = res.data
    meta.value = res.meta
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

watch(status, () => {
  page.value = 1
  load()
})

function open(row: AdminTicketRow): void {
  openId.value = openId.value === row.id ? null : row.id
  draft.value = row.reply ?? ''
}

async function send(row: AdminTicketRow, next: TicketStatus): Promise<void> {
  error.value = ''
  notice.value = ''
  if (!draft.value.trim()) {
    error.value = 'Write a reply before sending.'
    return
  }
  try {
    const updated = await adminApi.replyTicket(row.id, draft.value.trim(), next)
    const index = rows.value.findIndex((r) => r.id === row.id)
    if (index >= 0) rows.value[index] = updated
    notice.value = `Reply sent to ${row.userName}.`
    openId.value = null
    draft.value = ''
  } catch (e) {
    error.value = (e as Error).message
  }
}

function go(next: number): void {
  if (next < 1 || next > meta.value.pages) return
  page.value = next
  load()
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Support inbox" subtitle="Tickets guests raise from the dashboard, answered from here." />

    <p v-if="error" class="rounded-xl bg-coral-soft px-4 py-3 text-sm text-coral-dark">{{ error }}</p>
    <p v-if="notice" class="rounded-xl bg-moss/10 px-4 py-3 text-sm text-moss">{{ notice }}</p>

    <div class="flex flex-wrap items-center gap-3 rounded-card border border-line bg-white p-3 shadow-soft">
      <select v-model="status" class="rounded-xl border border-line px-3 py-2 text-sm capitalize outline-none focus:border-coral">
        <option value="all">All tickets</option>
        <option value="open">Open</option>
        <option value="answered">Answered</option>
        <option value="closed">Closed</option>
      </select>
      <span class="text-xs text-muted">{{ meta.total }} tickets</span>
    </div>

    <div v-if="loading" class="text-sm text-muted">Loading tickets…</div>
    <AdminEmpty v-else-if="!rows.length" message="No tickets in this view." />
    <div v-else class="space-y-3">
      <article v-for="row in rows" :key="row.id" class="rounded-card border border-line bg-white p-4 shadow-soft">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="font-semibold text-ink">{{ row.subject }}</h2>
              <AdminPill :status="row.status" />
            </div>
            <p class="mt-1 text-xs text-muted">{{ row.userName }} ({{ row.userEmail }}) · {{ shortDate(row.at) }}</p>
            <p class="mt-2 max-w-3xl text-sm text-ink">{{ row.body }}</p>
            <p v-if="row.reply" class="mt-2 max-w-3xl rounded-xl bg-moss/10 px-3 py-2 text-xs text-moss">Reply: {{ row.reply }}</p>
          </div>
          <button class="rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:bg-sand/60" @click="open(row)">
            {{ openId === row.id ? 'Close' : row.reply ? 'Reply again' : 'Reply' }}
          </button>
        </div>

        <div v-if="openId === row.id" class="mt-3 space-y-2">
          <textarea v-model="draft" rows="3" placeholder="Write the reply the guest will see" class="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-coral" />
          <div class="flex flex-wrap gap-2">
            <button class="rounded-pill bg-ink px-4 py-2 text-xs font-semibold text-paper" @click="send(row, 'answered')">Send reply</button>
            <button class="rounded-pill border border-line px-4 py-2 text-xs font-semibold text-ink" @click="send(row, 'closed')">Reply and close</button>
          </div>
        </div>
      </article>
    </div>

    <div class="flex items-center justify-between text-xs text-muted">
      <span>Page {{ meta.page }} of {{ Math.max(1, meta.pages) }}</span>
      <div class="flex gap-2">
        <button class="rounded-pill border border-line px-3 py-1.5 font-semibold text-ink disabled:opacity-40" :disabled="meta.page <= 1" @click="go(meta.page - 1)">Previous</button>
        <button class="rounded-pill border border-line px-3 py-1.5 font-semibold text-ink disabled:opacity-40" :disabled="meta.page >= meta.pages" @click="go(meta.page + 1)">Next</button>
      </div>
    </div>
  </div>
</template>
