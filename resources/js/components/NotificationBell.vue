<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import { dashboardApi } from '@/services/dashboardApi'
import { timeAgo } from '@/utils/format'
import type { AppNotification } from '@/types/dashboard'

/**
 * Bell shared by the admin, host and guest headers. It owns its data: new items
 * arrive on the poll, and opening the list clears the badge immediately.
 */
const props = defineProps<{ scope?: 'all' | 'guest' | 'host' }>()

const items = ref<AppNotification[]>([])
const open = ref(false)
const seenUnread = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

const visible = computed(() => {
  if (props.scope === 'guest') return items.value.filter((n) => !(n.href ?? '').startsWith('/dashboard/host'))
  if (props.scope === 'host') return items.value.filter((n) => (n.href ?? '').startsWith('/dashboard/host'))
  return items.value
})

const unread = computed(() => visible.value.filter((n) => !n.read).length)

async function sync(): Promise<void> {
  try {
    items.value = await dashboardApi.notifications()
  } catch {
    /* keep the last list when the network blips */
  }
}

async function markRead(ids: string[]): Promise<void> {
  if (!ids.length) return
  const before = ids.map((id) => ({ id, read: items.value.find((n) => n.id === id)?.read ?? false }))
  items.value = items.value.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n))
  try {
    await dashboardApi.markNotificationsRead(ids)
  } catch {
    items.value = items.value.map((n) => {
      const row = before.find((b) => b.id === n.id)
      return row ? { ...n, read: row.read } : n
    })
  }
}

function toggle(): void {
  open.value = !open.value
  if (!open.value) return
  const pending = visible.value.filter((n) => !n.read)
  // Keep the "N new" label for this visit even though the badge clears at once.
  seenUnread.value = pending.length
  void markRead(pending.map((n) => n.id))
}

function dismiss(): void {
  open.value = false
}

function openItem(id: string): void {
  open.value = false
  void markRead([id])
}

onMounted(() => {
  void sync()
  timer = setInterval(() => void sync(), 15000)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <div class="relative">
    <button
      type="button"
      class="relative grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-ink transition hover:border-ink/25"
      :aria-expanded="open"
      aria-label="Notifications"
      @click="toggle"
    >
      <AppIcon name="bell" :size="16" />
      <span
        v-if="unread"
        class="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-coral px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white"
      >{{ unread > 9 ? '9+' : unread }}</span>
    </button>

    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 -translate-y-1"
      leave-active-class="transition duration-100 ease-in"
      leave-to-class="opacity-0 -translate-y-1"
    >
      <div
        v-if="open"
        class="absolute right-0 z-50 mt-2 w-[340px] overflow-hidden rounded-2xl border border-line bg-white shadow-lift sm:w-[360px]"
      >
        <header class="flex items-center justify-between gap-2 border-b border-line bg-paper/60 px-4 py-3">
          <div class="flex items-center gap-2">
            <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Notifications</p>
            <span v-if="seenUnread" class="rounded-pill bg-coral px-1.5 py-0.5 text-[10px] font-bold text-white">{{ seenUnread }} new</span>
          </div>
          <button type="button" class="text-[11px] font-semibold text-muted transition hover:text-ink" @click="dismiss">
            Close
          </button>
        </header>

        <ul v-if="visible.length" class="max-h-[360px] divide-y divide-line/70 overflow-y-auto">
          <li v-for="n in visible" :key="n.id">
            <RouterLink
              :to="n.href ?? '/dashboard'"
              class="flex gap-3 px-4 py-3 transition hover:bg-sand/50"
              :class="n.read ? 'bg-white' : 'bg-coral-soft/25'"
              @click="openItem(n.id)"
            >
              <span
                class="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                :class="n.read ? 'bg-line' : 'bg-coral'"
              />
              <span class="min-w-0 flex-1">
                <span class="flex items-baseline justify-between gap-2">
                  <span class="truncate text-sm font-semibold text-ink">{{ n.title }}</span>
                  <span class="shrink-0 text-[10px] text-muted">{{ n.at ? timeAgo(n.at) : '' }}</span>
                </span>
                <span class="mt-0.5 block text-xs leading-relaxed text-muted">{{ n.body }}</span>
                <span class="mt-1 inline-block rounded-pill bg-sand px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink/60">{{ n.kind }}</span>
              </span>
            </RouterLink>
          </li>
        </ul>

        <div v-else class="px-4 py-10 text-center">
          <span class="mx-auto grid h-10 w-10 place-items-center rounded-full bg-sand text-ink/50">
            <AppIcon name="bell" :size="18" />
          </span>
          <p class="mt-3 text-sm font-semibold text-ink">You are all caught up</p>
          <p class="mt-1 text-xs text-muted">New bookings and messages land here.</p>
        </div>
      </div>
    </Transition>
  </div>
</template>
