<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import { useDashboardStore } from '@/stores/dashboard'
import { useToast } from '@/composables/useToast'
import type { Conversation } from '@/types/dashboard'
import { lastOf, timeAgo } from '@/utils/format'

const dash = useDashboardStore()
const toast = useToast()
const route = useRoute()
const router = useRouter()

const draft = ref('')
const sending = ref(false)
const refreshing = ref(false)
const sendError = ref('')
const search = ref('')
const filter = ref<'all' | 'unread'>('all')
const mobileChatOpen = ref(Boolean(route.params.id))
const listEl = ref<HTMLElement | null>(null)

const role = computed<'guest' | 'host'>(() => (dash.mode === 'hosting' ? 'host' : 'guest'))

const unread = (c: Conversation): number =>
  role.value === 'host'
    ? c.messages.filter((m) => m.from === 'guest' && !m.readByHost).length
    : c.messages.filter((m) => m.from !== 'guest' && !m.readByGuest).length

const allConversations = computed<Conversation[]>(() =>
  (role.value === 'host' ? dash.hostConversations : dash.guestConversations)
    .slice()
    .sort((a, b) => (lastOf(b.messages)?.at ?? '').localeCompare(lastOf(a.messages)?.at ?? '')))

const totalUnread = computed(() => allConversations.value.reduce((n, c) => n + unread(c), 0))

const conversations = computed<Conversation[]>(() => {
  const q = search.value.trim().toLowerCase()
  return allConversations.value.filter((c) => {
    if (filter.value === 'unread' && unread(c) === 0) return false
    if (!q) return true
    const peer = (role.value === 'host' ? c.guestName : c.hostName).toLowerCase()
    const title = c.propertyTitle.toLowerCase()
    const lastBody = (lastOf(c.messages)?.body ?? '').toLowerCase()
    return peer.includes(q) || title.includes(q) || lastBody.includes(q)
  })
})

const activeId = computed(() => (route.params.id as string) ?? conversations.value[0]?.id ?? '')
const active = computed(() => allConversations.value.find((c) => c.id === activeId.value) ?? null)

async function open(id: string): Promise<void> {
  mobileChatOpen.value = true
  router.push(`/dashboard/messages/${id}`)
  await dash.markConversationRead(id)
  await scrollToEnd()
}

async function scrollToEnd(): Promise<void> {
  await nextTick()
  if (listEl.value) listEl.value.scrollTop = listEl.value.scrollHeight
}

async function send(): Promise<void> {
  const body = draft.value.trim()
  if (!body || !active.value || sending.value) return
  sending.value = true
  sendError.value = ''
  try {
    await dash.sendMessage(active.value.id, body)
    draft.value = ''
    await scrollToEnd()
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Message could not be sent.'
    sendError.value = msg
    toast.push(msg, 'error')
  } finally {
    sending.value = false
  }
}

let syncing = false
async function syncNow(manual = false): Promise<void> {
  if (syncing) return
  if (!manual && document.hidden) return
  syncing = true
  if (manual) refreshing.value = true
  try {
    const prevCount = active.value?.messages.length ?? 0
    await dash.refreshConversations()
    const current = allConversations.value.find((c) => c.id === activeId.value)
    if (current && unread(current) > 0) {
      await dash.markConversationRead(activeId.value)
    }
    if ((current?.messages.length ?? 0) > prevCount) {
      await scrollToEnd()
    }
  } catch {
    // ignore transient polling errors
  } finally {
    syncing = false
    if (manual) refreshing.value = false
  }
}

function handleVisibilityOrFocus(): void {
  if (!document.hidden) syncNow(false)
}

watch(activeId, async (id) => {
  sendError.value = ''
  if (id) {
    await dash.markConversationRead(id)
  }
  await scrollToEnd()
}, { immediate: true })

watch(() => active.value?.messages.length, () => {
  scrollToEnd()
})

let pollTimer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  syncNow(false)
  pollTimer = setInterval(() => {
    syncNow(false)
  }, 2000)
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
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p class="label">{{ role === 'host' ? 'Hosting' : 'Guest' }}</p>
        <h1 class="mt-1 font-display text-3xl text-ink">Messages</h1>
        <p class="mt-1 text-sm text-muted">Threads are tied to a reservation. The same conversation is visible from both sides of a booking.</p>
      </div>
      <div class="flex items-center gap-2">
        <span class="inline-flex items-center gap-1.5 rounded-pill border border-moss/25 bg-moss/10 px-2.5 py-1 text-[11px] font-semibold text-moss">
          <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-moss" />
          Live
        </span>
        <button
          type="button"
          class="btn-ghost text-xs"
          :disabled="refreshing"
          @click="syncNow(true)"
        >
          {{ refreshing ? 'Refreshing…' : 'Refresh' }}
        </button>
      </div>
    </header>

    <div class="grid gap-4 lg:h-[600px] lg:grid-cols-[320px_1fr]">
      <aside
        class="card flex flex-col overflow-hidden"
        :class="mobileChatOpen && active ? 'hidden lg:flex' : 'flex'"
        aria-label="Conversations"
      >
        <div class="space-y-2.5 border-b border-line p-3">
          <div class="relative">
            <AppIcon name="search" :size="14" class="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              v-model="search"
              type="search"
              placeholder="Search guest, property or message"
              class="field !py-2 pl-8 text-xs"
              aria-label="Search conversations"
            />
          </div>
          <div class="flex gap-1.5">
            <button
              type="button"
              class="rounded-pill px-3 py-1 text-xs font-semibold transition"
              :class="filter === 'all' ? 'bg-ink text-white' : 'border border-line text-muted hover:text-ink'"
              @click="filter = 'all'"
            >
              All ({{ allConversations.length }})
            </button>
            <button
              type="button"
              class="rounded-pill px-3 py-1 text-xs font-semibold transition"
              :class="filter === 'unread' ? 'bg-ink text-white' : 'border border-line text-muted hover:text-ink'"
              @click="filter = 'unread'"
            >
              Unread ({{ totalUnread }})
            </button>
          </div>
        </div>

        <div class="flex-1 divide-y divide-line overflow-y-auto">
          <button
            v-for="c in conversations"
            :key="c.id"
            class="flex w-full items-start gap-3 p-3 text-left transition hover:bg-sand/50"
            :class="c.id === activeId ? 'bg-sand/70' : ''"
            @click="open(c.id)"
          >
            <img :src="c.propertyPhoto" :alt="c.propertyTitle" class="h-11 w-11 shrink-0 rounded-xl object-cover" loading="lazy" />
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-semibold text-ink">{{ role === 'host' ? c.guestName : c.hostName }}</p>
              <p class="truncate text-xs text-muted">{{ c.propertyTitle }}</p>
              <p class="mt-0.5 truncate text-xs text-ink/60">{{ lastOf(c.messages)?.body || 'No messages yet' }}</p>
            </div>
            <div class="flex shrink-0 flex-col items-end gap-1">
              <span class="text-[10px] text-muted">{{ lastOf(c.messages)?.at ? timeAgo(lastOf(c.messages)!.at) : '' }}</span>
              <span v-if="unread(c)" class="grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-[10px] font-bold text-white">{{ unread(c) }}</span>
            </div>
          </button>
          <p v-if="!conversations.length" class="p-6 text-center text-sm text-muted">
            {{ search || filter === 'unread' ? 'No conversations match your filter.' : 'No conversations yet.' }}
          </p>
        </div>
      </aside>

      <section
        v-if="active"
        class="card flex min-h-[520px] flex-col overflow-hidden lg:min-h-0"
        :class="mobileChatOpen ? 'flex' : 'hidden lg:flex'"
      >
        <header class="flex items-center justify-between gap-3 border-b border-line p-4">
          <div class="flex min-w-0 items-center gap-3">
            <button
              type="button"
              class="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line lg:hidden"
              aria-label="Back to conversations"
              @click="mobileChatOpen = false"
            >
              <AppIcon name="chevron-left" :size="15" />
            </button>
            <img :src="active.propertyPhoto" :alt="active.propertyTitle" class="h-10 w-10 rounded-xl object-cover" />
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-ink">{{ role === 'host' ? active.guestName : active.hostName }}</p>
              <p class="truncate text-xs text-muted">{{ active.propertyTitle }} · {{ active.reservationCode }}</p>
            </div>
          </div>
          <RouterLink
            :to="role === 'host' ? `/dashboard/host/reservations/${active.reservationCode}` : `/dashboard/trips/${active.reservationCode}`"
            class="shrink-0 text-xs font-semibold text-coral hover:underline"
          >View reservation</RouterLink>
        </header>

        <div ref="listEl" class="flex-1 space-y-3 overflow-y-auto bg-paper/60 p-4">
          <p v-if="!active.messages.length" class="py-10 text-center text-xs text-muted">
            No messages yet. Say hello to start the conversation.
          </p>
          <div
            v-for="m in active.messages"
            :key="m.id"
            class="max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm"
            :class="[
              m.from === 'support' ? 'mx-auto w-full max-w-none border border-dashed border-line bg-white text-center text-xs text-muted' : '',
              m.from === role ? 'ml-auto bg-ink text-white' : m.from === 'guest' ? 'bg-white text-ink shadow-soft' : 'bg-sand text-ink',
            ]"
          >
            <p v-if="m.from !== 'support'" class="mb-1 text-[11px] opacity-70">{{ m.authorName }}</p>
            <p class="whitespace-pre-line">{{ m.body }}</p>
            <p v-if="m.from !== 'support'" class="mt-1 text-[10px] opacity-60">{{ timeAgo(m.at) }}</p>
          </div>
        </div>

        <form class="border-t border-line p-3" @submit.prevent="send">
          <p v-if="sendError" class="mb-2 rounded-lg bg-coral-soft px-3 py-1.5 text-xs text-coral-dark">{{ sendError }}</p>
          <label class="sr-only" for="draft">Message</label>
          <div class="flex items-end gap-2">
            <textarea
              id="draft"
              v-model="draft"
              rows="2"
              class="field min-h-[52px] flex-1 resize-none"
              placeholder="Write a message about this stay… (Enter to send, Shift+Enter for new line)"
              @keydown.enter.exact.prevent="send"
            />
            <button class="btn-primary shrink-0" :disabled="!draft.trim() || sending">
              <AppIcon name="play" :size="15" /> <span class="hidden sm:inline">{{ sending ? 'Sending…' : 'Send' }}</span>
            </button>
          </div>
        </form>
      </section>

      <section v-else class="card hidden items-center justify-center p-10 text-sm text-muted lg:flex">
        Select a conversation to read it.
      </section>
    </div>
  </div>
</template>
