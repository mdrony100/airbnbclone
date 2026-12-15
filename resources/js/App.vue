<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import ToastHost from '@/components/ToastHost.vue'
import PublicChatbot from '@/components/PublicChatbot.vue'
import { useReveal } from '@/composables/useReveal'
import { useWishlistStore } from '@/stores/wishlist'
import { getToken } from '@/services/api'

const route = useRoute()

/** The admin panel brings its own header and sidebar, so the public chrome is hidden there. */
const bare = computed(() => {
  if (route.matched.length > 0) {
    return route.matched.some((record) => record.meta.bare === true)
  }
  const pathname = typeof window !== 'undefined' ? window.location.pathname : ''
  return pathname === '/admin' || pathname.startsWith('/admin/')
})

onMounted(() => {
  // Signed-in visitors get the wishlist stored on their account.
  if (getToken()) void useWishlistStore().refresh()
})

useReveal()
</script>

<template>
  <a href="#main" class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-pill focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
    Skip to content
  </a>
  <SiteHeader v-if="!bare" />
  <main id="main" :class="bare ? '' : 'min-h-[60vh]'">
    <RouterView v-slot="{ Component }">
      <Transition name="page" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </main>
  <SiteFooter v-if="!bare" />
  <PublicChatbot v-if="!bare" />
  <ToastHost />
</template>

<style>
.page-enter-active, .page-leave-active { transition: opacity .28s ease, transform .28s ease; }
.page-enter-from { opacity: 0; transform: translateY(8px); }
.page-leave-to { opacity: 0; transform: translateY(-4px); }
</style>
