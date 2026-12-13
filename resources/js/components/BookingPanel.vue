<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import type { Property } from '@/types'
import { dateLong, money } from '@/utils/format'
import { nightsBetween } from '@/utils/dates'
import { isRangeAvailable, priceBreakdown } from '@/services/api'
import AppIcon from './AppIcon.vue'
import AvailabilityCalendar from './AvailabilityCalendar.vue'
import GuestsStepper from './GuestsStepper.vue'

const props = defineProps<{ property: Property; checkIn: string; checkOut: string; guests: number; mobile?: boolean }>()
const emit = defineEmits<{ 'update:checkIn': [v: string]; 'update:checkOut': [v: string]; 'update:guests': [v: number]; openCalendar: [] }>()
const router = useRouter()
const guestsOpen = ref(false)
const calendarOpen = ref(false)
const panelRef = ref<HTMLElement | null>(null)

const nights = computed(() => nightsBetween(props.checkIn, props.checkOut))
const isAvailable = computed(() => isRangeAvailable(props.property, props.checkIn, props.checkOut))
const breakdown = computed(() => (nights.value > 0 && isAvailable.value ? priceBreakdown(props.property, props.checkIn, props.checkOut) : null))
const canReserve = computed(() => nights.value > 0 && isAvailable.value)

function toggleCalendar(): void {
  if (props.mobile) {
    emit('openCalendar')
    return
  }
  guestsOpen.value = false
  calendarOpen.value = !calendarOpen.value
}

function toggleGuests(): void {
  calendarOpen.value = false
  guestsOpen.value = !guestsOpen.value
}

function clearDates(): void {
  emit('update:checkIn', '')
  emit('update:checkOut', '')
}

function reserve(): void {
  if (!canReserve.value) {
    toggleCalendar()
    return
  }
  router.push({
    path: `/checkout/${props.property.slug}`,
    query: { checkIn: props.checkIn, checkOut: props.checkOut, guests: String(props.guests) },
  })
}

watch(
  () => [props.checkIn, props.checkOut],
  ([a, b]) => {
    if (a && b && isRangeAvailable(props.property, a, b)) {
      calendarOpen.value = false
    }
  },
)

function handleDocumentClick(event: MouseEvent): void {
  if (!calendarOpen.value && !guestsOpen.value) return
  if (panelRef.value && !panelRef.value.contains(event.target as Node)) {
    calendarOpen.value = false
    guestsOpen.value = false
  }
}

onMounted(() => document.addEventListener('click', handleDocumentClick))
onUnmounted(() => document.removeEventListener('click', handleDocumentClick))
</script>

<template>
  <div ref="panelRef" :class="mobile ? '' : 'rounded-card border border-line bg-white p-6 shadow-lift'">
    <div v-if="!mobile" class="flex items-baseline justify-between">
      <p class="text-xl">
        <span class="font-display text-2xl font-semibold">{{ money(property.pricePerNight) }}</span>
        <span class="text-sm text-muted"> / night</span>
      </p>
      <p class="text-xs text-muted">★ {{ property.rating }} · {{ property.reviewCount }} reviews</p>
    </div>

    <div class="mt-4 overflow-hidden rounded-2xl border border-line">
      <div class="grid grid-cols-2 divide-x divide-line">
        <button type="button" class="px-4 py-3 text-left transition hover:bg-sand/50" @click="toggleCalendar">
          <span class="label">Check-in</span>
          <span class="mt-0.5 block text-sm font-medium">{{ checkIn ? dateLong(checkIn) : 'Add date' }}</span>
        </button>
        <button type="button" class="px-4 py-3 text-left transition hover:bg-sand/50" @click="toggleCalendar">
          <span class="label">Check-out</span>
          <span class="mt-0.5 block text-sm font-medium">{{ checkOut ? dateLong(checkOut) : 'Add date' }}</span>
        </button>
      </div>
      <div v-if="calendarOpen && !mobile" class="border-t border-line bg-paper/60 p-3">
        <AvailabilityCalendar
          :blocked="property.blocked"
          :check-in="checkIn"
          :check-out="checkOut"
          :months="1"
          @update:check-in="emit('update:checkIn', $event)"
          @update:check-out="emit('update:checkOut', $event)"
        />
        <div class="mt-2 flex items-center justify-between px-1">
          <button
            v-if="checkIn || checkOut"
            type="button"
            class="text-xs font-semibold text-muted underline hover:text-ink"
            @click="clearDates"
          >
            Clear dates
          </button>
          <span v-else />
          <button
            type="button"
            class="rounded-pill bg-ink px-3 py-1 text-xs font-semibold text-paper hover:opacity-90"
            @click="calendarOpen = false"
          >
            Close
          </button>
        </div>
      </div>
      <div class="relative border-t border-line">
        <button type="button" class="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-sand/50"
                :aria-expanded="guestsOpen" @click="toggleGuests">
          <span>
            <span class="label">Guests</span>
            <span class="mt-0.5 block text-sm font-medium">{{ guests }} guest{{ guests > 1 ? 's' : '' }}</span>
          </span>
          <AppIcon name="chevron-down" :size="16" class="text-muted transition" :class="guestsOpen ? 'rotate-180' : ''" />
        </button>
        <div v-if="guestsOpen" class="border-t border-line bg-paper/60 px-4 py-2">
          <GuestsStepper :model-value="guests" :max="property.guests" sublabel="This stay has a strict guest limit" @update:model-value="emit('update:guests', $event)" />
        </div>
      </div>
    </div>

    <p v-if="checkIn && checkOut && !isAvailable" class="mt-2 text-xs font-medium text-coral">
      Those dates are not available. Pick a different range.
    </p>

    <button class="mt-4 w-full btn-primary" :disabled="Boolean(checkIn && checkOut && !isAvailable)" @click="reserve">
      {{ canReserve ? 'Reserve' : 'Check availability' }}
    </button>
    <p class="mt-2 text-center text-xs text-muted">{{ canReserve ? 'You will not be charged yet · demo checkout' : 'Pick dates to see the total' }}</p>

    <div v-if="breakdown" class="mt-5 space-y-2.5 border-t border-line pt-5 text-sm">
      <div class="flex justify-between">
        <span class="text-muted">{{ money(property.pricePerNight) }} × {{ breakdown.nights }} night{{ breakdown.nights > 1 ? 's' : '' }}</span>
        <span>{{ money(breakdown.nightly) }}</span>
      </div>
      <div class="flex justify-between">
        <span class="text-muted">Cleaning fee</span>
        <span>{{ money(breakdown.cleaning) }}</span>
      </div>
      <div class="flex justify-between">
        <span class="text-muted">StayNest service fee</span>
        <span>{{ money(breakdown.platform) }}</span>
      </div>
      <div class="flex justify-between">
        <span class="text-muted">Estimated taxes</span>
        <span>{{ money(breakdown.tax) }}</span>
      </div>
      <div class="mt-3 flex justify-between border-t border-line pt-3 text-base font-semibold">
        <span>Total</span>
        <span>{{ money(breakdown.total) }}</span>
      </div>
    </div>

    <div v-else class="mt-5 rounded-2xl bg-sand/60 p-4 text-xs leading-relaxed text-muted">
      Add your dates to see the nightly subtotal, cleaning fee, service fee, taxes and final total before you commit.
    </div>

    <p v-if="!mobile" class="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted">
      <AppIcon name="shield" :size="13" /> Exact address released after booking
    </p>
  </div>
</template>
