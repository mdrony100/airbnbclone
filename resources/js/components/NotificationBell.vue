<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import { dashboardApi } from '@/services/dashboardApi'
import type { AppNotification } from '@/types/dashboard'

/**
 * The bell shared by the admin, host and guest headers. It owns its data, so a
 * new notification reaches the badge within the poll interval and the count
 * clears the moment the list is opened.
 */
const props = defineProps<{ scope?: 'all' | 'guest' | 'host' }>()

const items = ref<AppNotification[]>([])
const open = ref(false)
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
      const saved = before.find((row) => row.id === n.id)
      return saved ? { ...n, read: saved.read } : n
    })
  }
}

function toggle(): void {
  open.value = !open.value
  if (open.value) void markRead(visible.value.filter((n) => !n.read).map((n) => n.id))
}

function dismiss(id: string): void {
  void markRead([id])
  open.value = false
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
      class="relative grid h-9 w-9 place-items-center rounded-full border border-line bg-white"
      aria-label="Notifications"
      @click="toggle"
    >
      <AppIcon name="bell" :size="16" />
      <span
        v-if="unread"
        class="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-coral px-1 text-[10px] font-bold text-white"
      >{{ unread }}</span>
    </button>
    <div v-if="open" class="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
      <p class="border-b border-line px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted">Notifications</p>
      <ul class="max-h-80 divide-y divide-line overflow-y-auto">
        <li v-for="n in visible" :key="n.id">
          <RouterLink :to="n.href ?? '/dashboard'" class="block px-4 py-3 hover:bg-sand/60" @click="dismiss(n.id)">
            <p class="text-sm font-semibold text-ink">{{ n.title }}</p>
            <p class="mt-0.5 text-xs text-muted">{{ n.body }}</p>
          </RouterLink>
        </li>
        <li v-if="!visible.length" class="px-4 py-6 text-center text-xs text-muted">Nothing new.</li>
      </ul>
    </div>
  </div>
</template>
