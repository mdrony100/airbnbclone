import { ref } from 'vue'
import { api } from '@/services/api'
import { AMENITIES } from '@/data/content'
import type { Amenity } from '@/types'

const cache = ref<Amenity[]>(AMENITIES)
let started = false

/**
 * The amenity catalogue lives in the database and is edited in the admin panel.
 * The bundled list is only the fallback used before the first request resolves.
 */
export function useAmenities() {
  if (!started) {
    started = true
    void api.amenities().then((rows) => {
      if (rows?.length) cache.value = rows
    })
  }

  return { amenities: cache }
}
