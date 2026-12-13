import { ref, watch } from 'vue'
import { api } from '@/services/api'
import { useWishlistStore } from '@/stores/wishlist'
import type { Property } from '@/types'

/**
 * Resolves the saved slugs through the API so the wishlist and the dashboard
 * overview always show the live listing, not the bundled demo catalogue.
 */
export function useSavedStays(limit?: number) {
  const wishes = useWishlistStore()
  const stays = ref<Property[]>([])
  const loading = ref(false)

  async function load(): Promise<void> {
    loading.value = true
    try {
      const rows = await api.bySlugs(wishes.slugs)
      stays.value = limit ? rows.slice(0, limit) : rows
    } finally {
      loading.value = false
    }
  }

  watch(() => wishes.slugs, load, { immediate: true, deep: true })

  return { stays, loading, reload: load }
}
