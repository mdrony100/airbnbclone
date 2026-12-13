<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'
import NotificationBell from '@/components/NotificationBell.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const mobileOpen = ref(false)
const profileOpen = ref(false)
const profileMenuRef = ref<HTMLElement | null>(null)

type NavItem = { to: string; label: string; exact?: boolean }

const nav: NavItem[] = [
  { to: '/admin', label: 'Overview', exact: true },
  { to: '/admin/homepage', label: 'Homepage' },
  { to: '/admin/users', label: 'People' },
  { to: '/admin/properties', label: 'Properties' },
  { to: '/admin/bookings', label: 'Bookings' },
  { to: '/admin/payouts', label: 'Payouts' },
  { to: '/admin/reviews', label: 'Reviews' },
  { to: '/admin/support', label: 'Support' },
  { to: '/admin/settings', label: 'Settings' },
]

const current = computed(() => nav.find((item) => (item.exact ? route.path === item.to : route.path.startsWith(item.to))))

function isActive(item: NavItem): boolean {
  return item.exact ? route.path === item.to : route.path.startsWith(item.to)
}

function signOut(): void {
  profileOpen.value = false
  auth.logout()
  router.push('/login')
}

function handleDocumentClick(event: MouseEvent): void {
  if (!profileOpen.value) return
  if (profileMenuRef.value && !profileMenuRef.value.contains(event.target as Node)) {
    profileOpen.value = false
  }
}

function handleEscape(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    profileOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick)
  document.addEventListener('keydown', handleEscape)
})

onUnmounted(() => {
  document.removeEventListener('click', handleDocumentClick)
  document.removeEventListener('keydown', handleEscape)
})
</script>

<template>
  <div class="min-h-screen bg-paper lg:grid lg:h-screen lg:grid-cols-[248px_1fr] lg:overflow-hidden">
    <aside class="hidden border-r border-line bg-white lg:flex lg:h-screen lg:flex-col lg:overflow-hidden">
      <div class="flex items-center gap-2 px-5 py-5">
        <AppLogo />
        <span class="rounded-pill bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-paper">Admin</span>
      </div>
      <nav class="no-scrollbar flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Admin sections">
        <RouterLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition"
          :class="isActive(item) ? 'bg-coral-soft text-coral-dark' : 'text-muted hover:bg-sand/60 hover:text-ink'"
        >
          {{ item.label }}
        </RouterLink>
      </nav>
    </aside>

    <div class="flex min-h-screen min-w-0 flex-col lg:h-screen lg:min-h-0 lg:overflow-hidden">
      <header class="sticky top-0 z-20 flex shrink-0 items-center justify-between gap-3 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur lg:px-8">
        <div class="flex items-center gap-3">
          <button class="grid h-9 w-9 place-items-center rounded-full border border-line lg:hidden" aria-label="Open admin menu" @click="mobileOpen = true">
            <span class="text-sm">≡</span>
          </button>
          <div>
            <p class="text-[11px] uppercase tracking-[0.14em] text-muted">Admin</p>
            <p class="text-sm font-semibold text-ink">{{ current?.label ?? 'Overview' }}</p>
          </div>
        </div>
        <div class="flex items-center gap-3">
          <RouterLink to="/dashboard" class="hidden rounded-pill border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:bg-white sm:inline-flex">
            My dashboard
          </RouterLink>
          <NotificationBell scope="all" />
          <div ref="profileMenuRef" class="relative">
            <button
              type="button"
              class="grid h-9 w-9 place-items-center rounded-full bg-ink text-xs font-semibold text-paper transition hover:opacity-90"
              aria-label="Toggle admin profile menu"
              :aria-expanded="profileOpen"
              @click="profileOpen = !profileOpen"
            >
              {{ auth.user?.name?.slice(0, 1) ?? 'A' }}
            </button>

            <div
              v-if="profileOpen"
              class="absolute right-0 z-30 mt-2 w-60 rounded-2xl border border-line bg-white p-4 shadow-lift"
              role="menu"
            >
              <p class="text-sm font-semibold text-ink">{{ auth.user?.name ?? 'Administrator' }}</p>
              <p class="truncate text-xs text-muted">{{ auth.user?.email }}</p>
              <div class="my-3 border-t border-line" />
              <div class="flex flex-col gap-2">
                <RouterLink
                  to="/"
                  class="text-xs font-semibold text-muted hover:text-ink"
                  @click="profileOpen = false"
                >
                  Back to staynest.com
                </RouterLink>
                <button
                  type="button"
                  class="text-left text-xs font-semibold text-coral-dark hover:underline"
                  @click="signOut"
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main class="flex-1 px-4 py-6 lg:overflow-y-auto lg:px-8 lg:py-8">
        <RouterView />
      </main>
    </div>

    <div v-if="mobileOpen" class="fixed inset-0 z-40 lg:hidden">
      <div class="absolute inset-0 bg-ink/40" @click="mobileOpen = false" />
      <div class="absolute inset-y-0 left-0 w-72 bg-white p-4 shadow-lift">
        <div class="mb-4 flex items-center justify-between">
          <AppLogo />
          <button class="rounded-full border border-line px-2 py-1 text-xs" @click="mobileOpen = false">Close</button>
        </div>
        <nav class="space-y-1">
          <RouterLink
            v-for="item in nav"
            :key="item.to"
            :to="item.to"
            class="block rounded-xl px-3 py-2.5 text-sm font-medium"
            :class="isActive(item) ? 'bg-coral-soft text-coral-dark' : 'text-muted'"
            @click="mobileOpen = false"
          >
            {{ item.label }}
          </RouterLink>
        </nav>
        <button class="mt-4 text-xs font-semibold text-coral-dark" @click="signOut">Sign out</button>
      </div>
    </div>
  </div>
</template>
