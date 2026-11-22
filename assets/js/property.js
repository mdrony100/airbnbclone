/**
 * Property detail page: gallery, amenities, availability calendar, reviews and
 * the reserve panel (desktop sidebar + mobile bottom sheet share one state).
 */

import { PHOTO_ORDER, PRICING, amenity, getListing, photosFor, ratingBreakdown, reviewsFor, typeLabel } from './data.js'
import { avatar, saveButton } from './components.js'
import { renderMap } from './map.js'
import { openDialog, observeReveals, toast } from './ui.js'
import {
  addDays,
  amenityIcon,
  escapeHtml,
  formatLong,
  formatMonthYear,
  formatRange,
  guestsLabel,
  icon,
  money,
  nightsBetween,
  nightsLabel,
  parseISO,
  rating,
  readQuery,
  toISO,
  todayISO,
} from './utils.js'
import { isNightBlocked, quoteFor, validateStay } from './store.js'

const listing = getListing(readQuery().id)

/** Shared selection, used by the calendar and both booking forms. */
const state = { checkIn: '', checkOut: '', guests: 2 }

if (!listing) renderNotFound()

function renderNotFound() {
  const main = document.getElementById('main')
  if (!main) return
  document.title = 'Stay not found — StayNest'
  main.innerHTML = `<section class="shell flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
    <p class="eyebrow">404</p>
    <h1 class="display-2 mt-3">We could not find that stay</h1>
    <p class="lede mt-3 max-w-[44ch]">The listing may have been removed, or the link is missing its id.</p>
    <div class="mt-7 flex flex-wrap justify-center gap-3">
      <a href="search.html" class="btn-primary">Browse all stays</a>
      <a href="index.html" class="btn-ghost">Back home</a>
    </div>
  </section>`
}

/* ------------------------------------------------------------------- boot */

function boot() {
  const photos = photosFor(listing)
  const query = readQuery()
  state.checkIn = query.checkin || ''
  state.checkOut = query.checkout || ''
  state.guests = Math.min(listing.guests, Math.max(1, Number(query.guests) || 2))

  document.title = `${listing.title} — StayNest`
  const meta = document.querySelector('meta[name="description"]')
  if (meta) meta.setAttribute('content', `${listing.title} in ${listing.city}, ${listing.state}. ${listing.summary}`)

  renderHeader()
  renderGallery(photos)
  renderHost()
  renderHighlights()
  renderDescription()
  renderSleeping()
  renderAmenities()
  renderRules()
  renderLocation()
  renderReviews()

  renderCalendar()
  renderBooking()
  bindGallery()
  bindControls()

  observeReveals()
}

/* ----------------------------------------------------------------- header */

function renderHeader() {
  const title = document.querySelector('[data-title]')
  if (title) title.textContent = listing.title
  const crumb = document.querySelector('[data-breadcrumb]')
  if (crumb) crumb.textContent = `${listing.city}, ${listing.state}`

  const subline = document.querySelector('[data-subline]')
  if (subline) {
    subline.innerHTML = `
      <span class="inline-flex items-center gap-1.5 text-ink">
        ${icon('star', { cls: 'h-3.5 w-3.5 fill-coral text-coral' })}
        <strong class="font-semibold">${rating(listing.rating)}</strong>
        <a href="#reviews" class="text-muted underline decoration-line underline-offset-4 hover:text-ink">${listing.reviewCount} reviews</a>
      </span>
      <span aria-hidden="true">·</span>
      <span>${escapeHtml(typeLabel(listing.type))} in ${escapeHtml(listing.city)}, ${escapeHtml(listing.state)}</span>
      ${listing.host.superhost ? '<span aria-hidden="true">·</span><span class="text-moss">Superhost</span>' : ''}`
  }

  const saveSlot = document.querySelector('[data-save-slot]')
  if (saveSlot) saveSlot.innerHTML = saveButton(listing, { size: 'h-10 w-10', floating: false })

  const mobilePrice = document.querySelector('[data-mobile-price]')
  if (mobilePrice) mobilePrice.textContent = money(listing.price)
  const mobileRating = document.querySelector('[data-mobile-rating]')
  if (mobileRating) mobileRating.textContent = `${rating(listing.rating)} · ${listing.reviewCount} reviews`
}

/* ---------------------------------------------------------------- gallery */

let galleryIndex = 0
let galleryPhotos = []

function renderGallery(photos) {
  galleryPhotos = photos
  const host = document.querySelector('[data-gallery]')
  if (!host) return

  host.innerHTML = photos
    .map((src, i) => {
      // First photo fills the left column; the other three stack on the right.
      const classes = i === 0 ? 'sm:row-span-3' : ''
      return `<button type="button" class="gallery-tile ${classes} aspect-[4/3] w-full shrink-0 snap-start sm:aspect-auto sm:w-auto"
        data-photo="${i}" aria-label="Open photo ${i + 1} of ${photos.length}: ${PHOTO_ORDER[i] || 'Photo'}">
        <img src="${src}" alt="${escapeHtml(listing.title)} — ${PHOTO_ORDER[i] || 'photo'}" width="1400" height="1050"
          loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async" class="h-full w-full object-cover">
        ${i === photos.length - 1 ? `<span class="absolute inset-x-3 bottom-3 hidden items-center justify-center gap-2 rounded-pill bg-paper/95 px-3 py-2 text-xs font-semibold text-ink shadow-soft sm:flex">${icon('grid', { cls: 'h-4 w-4' })} All ${photos.length} photos</span>` : ''}
      </button>`
    })
    .join('')
}

function bindGallery() {
  const host = document.querySelector('[data-gallery]')

  // Mobile counter follows the swipe position.
  const counter = document.querySelector('[data-gallery-counter]')
  host?.addEventListener('scroll', () => {
    if (!counter) return
    const width = host.clientWidth || 1
    const index = Math.min(galleryPhotos.length - 1, Math.round(host.scrollLeft / width))
    counter.textContent = `${index + 1} / ${galleryPhotos.length}`
  }, { passive: true })
  host?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-photo]')
    if (!button) return
    galleryIndex = Number(button.getAttribute('data-photo'))
    openGallery()
  })

  document.querySelector('[data-gallery-prev]')?.addEventListener('click', () => stepGallery(-1))
  document.querySelector('[data-gallery-next]')?.addEventListener('click', () => stepGallery(1))

  const dialog = document.getElementById('gallery-dialog')
  dialog?.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      stepGallery(1)
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      stepGallery(-1)
    }
  })

  const thumbs = document.querySelector('[data-gallery-thumbs]')
  if (thumbs) {
    thumbs.innerHTML = galleryPhotos
      .map(
        (src, i) => `<button type="button" data-thumb="${i}" class="h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 border-transparent opacity-70 transition hover:opacity-100"
          aria-label="Photo ${i + 1}">
          <img src="${src}" alt="" width="1400" height="1050" loading="lazy" class="h-full w-full object-cover">
        </button>`,
      )
      .join('')
    thumbs.addEventListener('click', (event) => {
      const thumb = event.target.closest('[data-thumb]')
      if (!thumb) return
      galleryIndex = Number(thumb.getAttribute('data-thumb'))
      paintGallery()
    })
  }
}

function openGallery() {
  paintGallery()
  openDialog('gallery-dialog')
}

function stepGallery(delta) {
  galleryIndex = (galleryIndex + delta + galleryPhotos.length) % galleryPhotos.length
  paintGallery()
}

function paintGallery() {
  const img = document.querySelector('[data-gallery-image]')
  if (img) {
    img.src = galleryPhotos[galleryIndex]
    img.alt = `${listing.title} — ${PHOTO_ORDER[galleryIndex] || 'photo'}`
  }
  const index = document.querySelector('[data-gallery-index]')
  if (index) index.textContent = String(galleryIndex + 1)
  const total = document.querySelector('[data-gallery-total]')
  if (total) total.textContent = String(galleryPhotos.length)
  const caption = document.querySelector('[data-gallery-caption]')
  if (caption) caption.textContent = PHOTO_ORDER[galleryIndex] || 'Photo'
  document.querySelectorAll('[data-thumb]').forEach((thumb) => {
    const active = Number(thumb.getAttribute('data-thumb')) === galleryIndex
    thumb.classList.toggle('border-coral', active)
    thumb.classList.toggle('opacity-70', !active)
    thumb.classList.toggle('opacity-100', active)
  })
}

/* ------------------------------------------------------------------- host */

function renderHost() {
  const strip = document.querySelector('[data-host-strip]')
  if (strip) {
    strip.innerHTML = `${avatar(listing.host.initials, { cls: 'h-12 w-12 text-sm' })}
      <div>
        <p class="font-display text-lg leading-tight">Hosted by ${escapeHtml(listing.host.name.split(' ')[0])}</p>
        <p class="text-sm text-muted">${escapeHtml(typeLabel(listing.type))} · ${listing.guests} guests · ${listing.bedrooms} bedrooms · ${listing.baths} baths</p>
      </div>`
  }
  const stats = document.querySelector('[data-host-stats]')
  if (stats) {
    stats.innerHTML = `
      <span class="hidden sm:inline">${listing.reviewCount} reviews</span>
      <span class="hidden sm:inline" aria-hidden="true">·</span>
      <span>${listing.host.superhost ? 'Superhost' : 'Host since ' + listing.host.since}</span>`
  }
}

/* -------------------------------------------------------------- highlights */

function renderHighlights() {
  const host = document.querySelector('[data-highlights]')
  if (!host) return

  const signature = ['hot_tub', 'pool', 'beach', 'fireplace', 'sauna', 'deck'].find((a) =>
    listing.amenities.includes(a),
  )
  const cards = [
    {
      glyph: icon('key', { cls: 'h-5 w-5' }),
      title: 'Self check-in',
      copy: `Keypad entry from ${listing.checkIn}. The host is a message away if anything is unclear.`,
    },
    signature
      ? {
          glyph: amenityIcon(signature, { cls: 'h-5 w-5' }),
          title: amenity(signature).label,
          copy: amenity(signature).note,
        }
      : {
          glyph: icon('spark', { cls: 'h-5 w-5' }),
          title: 'Thoughtfully equipped',
          copy: 'Everything you need for a comfortable stay, checked before every arrival.',
        },
    {
      glyph: icon('calendar', { cls: 'h-5 w-5' }),
      title: 'Flexible cancellation',
      copy: `Free cancellation for ${PRICING.freeCancellationDays} days after booking. Minimum stay ${listing.minNights} nights.`,
    },
  ]

  host.innerHTML = cards
    .map(
      (card) => `<div class="reveal rounded-card border border-line bg-white p-5">
        <span class="inline-flex h-10 w-10 items-center justify-center rounded-full bg-sand text-moss">${card.glyph}</span>
        <h3 class="mt-3 text-base font-semibold">${escapeHtml(card.title)}</h3>
        <p class="mt-1.5 text-sm leading-relaxed text-muted">${escapeHtml(card.copy)}</p>
      </div>`,
    )
    .join('')
}

/* ------------------------------------------------------------- description */

function renderDescription() {
  const host = document.querySelector('[data-description]')
  if (host) {
    host.innerHTML = listing.description.map((p) => `<p>${escapeHtml(p)}</p>`).join('')
  }
  const collections = document.querySelector('[data-collections]')
  if (collections) {
    collections.innerHTML = listing.collections
      .map((c) => `<span class="badge">${escapeHtml(c)}</span>`)
      .join('')
  }
}

function renderSleeping() {
  const host = document.querySelector('[data-sleeping]')
  if (!host) return
  host.innerHTML = listing.sleeping
    .map(
      (room) => `<div class="rounded-card border border-line bg-white p-4">
        <span class="text-ink/70">${icon('crib', { cls: 'h-5 w-5' })}</span>
        <p class="mt-2 text-sm font-semibold">${escapeHtml(room.label)}</p>
        <p class="text-sm text-muted">${escapeHtml(room.detail)}</p>
      </div>`,
    )
    .join('')
}

/* --------------------------------------------------------------- amenities */

function renderAmenities() {
  const host = document.querySelector('[data-amenities]')
  if (host) {
    host.innerHTML = listing.amenities
      .slice(0, 8)
      .map(
        (id) => `<div class="flex items-center gap-3 text-sm">
          <span class="text-ink/60">${amenityIcon(id, { cls: 'h-5 w-5' })}</span>
          <span>${escapeHtml(amenity(id).label)}</span>
        </div>`,
      )
      .join('')
  }

  const all = document.querySelector('[data-amenities-all]')
  if (!all) return
  const groups = {}
  listing.amenities.forEach((id) => {
    const meta = amenity(id)
    groups[meta.group] = groups[meta.group] || []
    groups[meta.group].push(meta)
  })
  all.innerHTML = Object.entries(groups)
    .map(
      ([group, items]) => `<div class="mb-6 last:mb-0">
        <h3 class="field-label">${escapeHtml(group)}</h3>
        <ul class="mt-3 space-y-3">
          ${items
            .map(
              (item) => `<li class="flex items-start gap-3 text-sm">
                <span class="mt-0.5 text-ink/60">${amenityIcon(item.id, { cls: 'h-5 w-5' })}</span>
                <span><span class="block font-medium">${escapeHtml(item.label)}</span>
                <span class="block text-muted">${escapeHtml(item.note)}</span></span>
              </li>`,
            )
            .join('')}
        </ul>
      </div>`,
    )
    .join('')
}

function renderRules() {
  const checkin = document.querySelector('[data-checkin-rules]')
  if (checkin) {
    checkin.innerHTML = [
      `Check-in after ${listing.checkIn}`,
      `Check-out before ${listing.checkOut}`,
      `Minimum stay ${nightsLabel(listing.minNights)}`,
      `Free cancellation for ${PRICING.freeCancellationDays} days after booking`,
    ]
      .map((line) => `<li>${escapeHtml(line)}</li>`)
      .join('')
  }
  const rules = document.querySelector('[data-rules]')
  if (rules) {
    rules.innerHTML = listing.rules.map((line) => `<li>${escapeHtml(line)}</li>`).join('')
  }
}

/* ---------------------------------------------------------------- location */

function renderLocation() {
  const blurb = document.querySelector('[data-location-blurb]')
  if (blurb) {
    blurb.textContent = `${listing.city}, ${listing.state}. The exact address and arrival notes are shared once a booking is confirmed.`
  }
  const host = document.querySelector('[data-location-map]')
  if (host) renderMap(host, [listing], { activeId: listing.id })

  const nearby = document.querySelector('[data-nearby]')
  if (nearby) {
    const byType = {
      cabin: ['Trailheads within a 10 minute drive', 'Nearest grocery 20 minutes by car', 'Patchy cell service, strong wifi'],
      beachhouse: ['Beach access on foot from the house', 'Tide tables left in the kitchen', 'Outdoor rinse station by the door'],
      villa: ['Private outdoor space with no neighbours in view', 'Sunset-facing terrace', 'Local market 12 minutes away'],
      house: ['Quiet residential street', 'Parking for two cars', 'Town centre within 15 minutes'],
      apartment: ['Steps from coffee, food and transit', 'Street noise at the front of the building', 'Paid parking nearby'],
    }
    nearby.innerHTML = (byType[listing.type] || byType.house)
      .map((line) => `<li>${escapeHtml(line)}</li>`)
      .join('')
  }
}

/* ----------------------------------------------------------------- reviews */

function renderReviews() {
  const title = document.querySelector('[data-reviews-title]')
  if (title) title.textContent = `Guest reviews (${listing.reviewCount})`
  const ratingHost = document.querySelector('[data-reviews-rating]')
  if (ratingHost) {
    ratingHost.innerHTML = `${icon('star', { cls: 'inline h-3.5 w-3.5 fill-coral text-coral' })} <strong class="text-ink">${rating(listing.rating)}</strong> average`
  }

  const breakdown = document.querySelector('[data-rating-breakdown]')
  if (breakdown) {
    breakdown.innerHTML = ratingBreakdown(listing)
      .map(
        (row) => `<div class="flex items-center gap-3 text-sm">
          <span class="w-28 shrink-0 text-muted">${escapeHtml(row.label)}</span>
          <span class="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
            <span class="block h-full rounded-full bg-ink" style="width:${(row.value / 5) * 100}%"></span>
          </span>
          <span class="w-8 text-right font-medium">${row.value.toFixed(1)}</span>
        </div>`,
      )
      .join('')
  }

  const host = document.querySelector('[data-reviews]')
  if (host) {
    host.innerHTML = reviewsFor(listing)
      .map(
        (review) => `<article class="reveal">
          <div class="flex items-center gap-3">
            ${avatar(review.initials, { cls: 'h-10 w-10 text-xs' })}
            <div>
              <p class="text-sm font-semibold">${escapeHtml(review.guest)}</p>
              <p class="text-xs text-muted">${escapeHtml(review.date)}</p>
            </div>
          </div>
          <div class="mt-2.5 flex items-center gap-1 text-coral">
            ${Array.from({ length: review.rating }, () => icon('star', { cls: 'h-3.5 w-3.5 fill-coral' })).join('')}
          </div>
          <p class="mt-2 text-sm leading-relaxed text-muted">${escapeHtml(review.text)}</p>
        </article>`,
      )
      .join('')
  }
}

/* ---------------------------------------------------------------- calendar */

function renderCalendar() {
  const host = document.querySelector('[data-calendar]')
  if (!host) return

  const start = parseISO(todayISO())
  const months = [0, 1].map((offset) => new Date(start.getFullYear(), start.getMonth() + offset, 1))
  host.innerHTML = months.map(monthHtml).join('')

  host.querySelectorAll('[data-day]').forEach((button) => {
    button.addEventListener('click', () => pickDate(button.getAttribute('data-day')))
  })
}

function monthHtml(monthDate) {
  const year = monthDate.getFullYear()
  const month = monthDate.getMonth()
  const first = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const lead = first.getDay()
  const today = todayISO()

  const cells = []
  for (let i = 0; i < lead; i++) cells.push('<span></span>')
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = toISO(new Date(year, month, day))
    const blocked = isNightBlocked(listing, iso) || iso < today
    const isEdge = iso === state.checkIn || iso === state.checkOut
    const inRange = state.checkIn && state.checkOut && iso > state.checkIn && iso < state.checkOut
    cells.push(`<button type="button" class="cal-day ${blocked ? '' : 'hover:bg-sand'}"
      data-day="${iso}" data-blocked="${blocked}" data-edge="${isEdge}" data-in-range="${inRange}"
      ${blocked ? 'disabled' : ''} aria-label="${formatLong(iso)}${blocked ? ' (unavailable)' : ''}"
      ${isEdge ? 'aria-current="date"' : ''}>${day}</button>`)
  }

  return `<div>
    <p class="text-center font-display text-lg">${formatMonthYear(monthDate)}</p>
    <div class="cal-grid mt-3">
      ${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => `<span class="cal-dow">${d}</span>`).join('')}
      ${cells.join('')}
    </div>
  </div>`
}

function pickDate(iso) {
  if (!state.checkIn || (state.checkIn && state.checkOut)) {
    state.checkIn = iso
    state.checkOut = ''
  } else if (iso > state.checkIn) {
    state.checkOut = iso
  } else {
    state.checkIn = iso
    state.checkOut = ''
  }
  renderCalendar()
  renderBooking()
  const note = document.querySelector('[data-availability-note]')
  if (note) {
    note.textContent =
      state.checkIn && state.checkOut
        ? `${formatRange(state.checkIn, state.checkOut)} · ${nightsLabel(nightsBetween(state.checkIn, state.checkOut))}`
        : 'Now pick your check-out date.'
  }
}

/* ---------------------------------------------------------------- booking */

function bookingFormHtml(prefix) {
  const quote = quoteFor(listing, state.checkIn, state.checkOut)
  const maxGuests = listing.guests
  return `
  <div class="flex items-baseline justify-between gap-3">
    <p class="text-2xl font-semibold">${money(listing.price)} <span class="text-sm font-normal text-muted">night</span></p>
    <p class="text-sm text-muted">${icon('star', { cls: 'inline h-3.5 w-3.5 fill-coral text-coral' })} ${rating(listing.rating)} · ${listing.reviewCount}</p>
  </div>

  <div class="mt-4 overflow-hidden rounded-2xl border border-line">
    <div class="grid grid-cols-2 divide-x divide-line border-b border-line">
      <label class="block px-3 py-2.5">
        <span class="field-label">Check in</span>
        <input type="date" data-bk="checkin" id="${prefix}-checkin" value="${state.checkIn}" min="${todayISO()}"
          class="mt-1 w-full bg-transparent text-sm text-ink focus:outline-none">
      </label>
      <label class="block px-3 py-2.5">
        <span class="field-label">Check out</span>
        <input type="date" data-bk="checkout" id="${prefix}-checkout" value="${state.checkOut}"
          min="${state.checkIn ? addDays(state.checkIn, 1) : addDays(todayISO(), 1)}"
          class="mt-1 w-full bg-transparent text-sm text-ink focus:outline-none">
      </label>
    </div>
    <label class="block px-3 py-2.5">
      <span class="field-label">Guests</span>
      <select data-bk="guests" id="${prefix}-guests" class="mt-1 w-full cursor-pointer bg-transparent text-sm text-ink focus:outline-none">
        ${Array.from({ length: maxGuests }, (_, i) => i + 1)
          .map((n) => `<option value="${n}" ${n === state.guests ? 'selected' : ''}>${guestsLabel(n)}</option>`)
          .join('')}
      </select>
    </label>
  </div>

  <p data-bk-error class="field-error" hidden></p>

  <button type="button" class="btn-primary btn-block mt-4" data-reserve>Reserve</button>
  <p class="mt-3 text-center text-xs text-muted">You will not be charged. This demo takes no payment.</p>

  <div data-bk-quote class="mt-5 border-t border-line pt-4 text-sm">
    ${
      quote.nights > 0
        ? `<div class="space-y-2.5">
            <div class="flex justify-between gap-3"><span class="text-muted">${money(quote.nightlyRate)} × ${nightsLabel(quote.nights)}</span><span>${money(quote.subtotal)}</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted">Cleaning fee</span><span>${money(quote.cleaningFee)}</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted">Service fee</span><span>${money(quote.serviceFee)}</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted">Lodging tax</span><span>${money(quote.taxes)}</span></div>
            <div class="flex justify-between gap-3 border-t border-line pt-3 text-base font-semibold"><span>Total</span><span>${money(quote.total)}</span></div>
          </div>`
        : `<p class="text-muted">Add your dates to see the total, including cleaning and taxes.</p>`
    }
  </div>`
}

function renderBooking() {
  const desktop = document.querySelector('[data-booking-desktop]')
  const mobile = document.querySelector('[data-booking-mobile]')
  if (desktop) desktop.innerHTML = bookingFormHtml('d')
  if (mobile) mobile.innerHTML = bookingFormHtml('m')

  ;[desktop, mobile].forEach((host) => {
    if (!host) return
    host.querySelectorAll('[data-bk]').forEach((input) => {
      input.addEventListener('change', () => {
        const key = input.getAttribute('data-bk')
        if (key === 'checkin') state.checkIn = input.value
        if (key === 'checkout') state.checkOut = input.value
        if (key === 'guests') state.guests = Number(input.value)
        if (state.checkIn && state.checkOut && state.checkOut <= state.checkIn) state.checkOut = ''
        renderCalendar()
        renderBooking()
      })
    })
    host.querySelector('[data-reserve]')?.addEventListener('click', reserve)
  })
}

function reserve() {
  const check = validateStay(listing, {
    checkIn: state.checkIn,
    checkOut: state.checkOut,
    guests: state.guests,
  })

  if (!check.ok) {
    const message = check.errors.checkIn || check.errors.checkOut || check.errors.guests || 'Check your dates.'
    document.querySelectorAll('[data-bk-error]').forEach((node) => {
      node.textContent = message
      node.hidden = false
    })
    const dialog = document.getElementById('booking-dialog')
    if (dialog?.open) {
      // Keep the message visible in the sheet.
      document.querySelector('#booking-dialog [data-bk="checkin"]')?.focus()
    }
    toast(message, { tone: 'error' })
    return
  }

  const params = new URLSearchParams({
    id: listing.id,
    checkin: state.checkIn,
    checkout: state.checkOut,
    guests: String(state.guests),
  })
  window.location.href = `checkout.html?${params.toString()}`
}

/* ---------------------------------------------------------------- controls */

function bindControls() {
  document.querySelector('[data-open-amenities]')?.addEventListener('click', () => openDialog('amenities-dialog'))
  document.querySelector('[data-open-booking]')?.addEventListener('click', () => openDialog('booking-dialog'))

  document.querySelector('[data-share]')?.addEventListener('click', async () => {
    const url = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title: listing.title, url })
        return
      }
      await navigator.clipboard.writeText(url)
      toast('Link copied to your clipboard.')
    } catch (error) {
      toast('Copy the address bar to share this stay.', { tone: 'error' })
    }
  })
}

/* Boot last: every `let` above must be initialised before the page renders. */
if (listing) boot()
