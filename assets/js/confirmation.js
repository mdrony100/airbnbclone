/**
 * Confirmation page. Shows the booking named in `?ref=`, otherwise the newest
 * booking in localStorage, otherwise a reference lookup form.
 */

import { getListing, photosFor } from './data.js'
import { escapeHtml, formatLong, formatRange, guestsLabel, money, nightsLabel, readQuery } from './utils.js'
import { getBookingByReference, getBookings } from './store.js'
import { toast } from './ui.js'

const ui = {
  confirmed: document.querySelector('[data-confirmed]'),
  lookup: document.querySelector('[data-lookup]'),
  lookupForm: document.querySelector('[data-lookup-form]'),
  lookupError: document.querySelector('[data-lookup-error]'),
  lookupRef: document.getElementById('lookup-ref'),
}

const reference = String(readQuery().ref || '').trim()

if (reference) {
  const booking = getBookingByReference(reference)
  if (booking) render(booking)
  else showLookup(`No booking matches ${escapeHtml(reference).toUpperCase()}. Check the reference and try again.`)
} else {
  const [latest] = getBookings()
  if (latest) render(latest)
  else showLookup()
}

function showLookup(message = '') {
  if (ui.lookup) ui.lookup.hidden = false
  if (ui.confirmed) ui.confirmed.hidden = true
  if (message && ui.lookupError) {
    ui.lookupError.textContent = message
    ui.lookupError.hidden = false
  }
  if (ui.lookupForm) {
    ui.lookupForm.addEventListener('submit', (event) => {
      event.preventDefault()
      const value = ui.lookupRef.value.trim().toUpperCase()
      if (!value) {
        ui.lookupError.textContent = 'Enter a booking reference.'
        ui.lookupError.hidden = false
        return
      }
      const booking = getBookingByReference(value)
      if (!booking) {
        ui.lookupError.textContent = `No booking matches ${value}.`
        ui.lookupError.hidden = false
        return
      }
      ui.lookupError.hidden = true
      history.replaceState({}, '', `confirmation.html?ref=${encodeURIComponent(booking.reference)}`)
      render(booking)
    })

    document.querySelector('[data-latest]')?.addEventListener('click', () => {
      const [latest] = getBookings()
      if (!latest) {
        toast('No demo bookings saved in this browser yet.', { tone: 'error' })
        return
      }
      history.replaceState({}, '', `confirmation.html?ref=${encodeURIComponent(latest.reference)}`)
      render(latest)
    })
  }
}

function render(booking) {
  if (ui.lookup) ui.lookup.hidden = true
  if (ui.confirmed) ui.confirmed.hidden = false

  const listing = getListing(booking.listingId)
  const set = (selector, value) => {
    const node = document.querySelector(selector)
    if (node) node.textContent = value
  }

  document.title = `Booking ${booking.reference} confirmed — StayNest`

  set('[data-confirm-place]', listing ? listing.city : 'your stay')
  set('[data-confirm-title]', booking.listingTitle)
  set('[data-confirm-location]', listing ? `${listing.city}, ${listing.state}` : '')
  set('[data-confirm-dates]', formatRange(booking.checkIn, booking.checkOut))
  set('[data-confirm-nights]', nightsLabel(booking.nights))
  set('[data-confirm-guests]', guestsLabel(booking.guests))
  set('[data-confirm-total]', money(booking.total))
  set('[data-confirm-ref]', booking.reference)
  set('[data-confirm-guest]', booking.guestName)
  set('[data-confirm-email]', booking.guestEmail)

  const photo = document.querySelector('[data-confirm-photo]')
  if (photo && listing) {
    photo.innerHTML = `<img src="${photosFor(listing)[0]}" alt="${escapeHtml(listing.title)}" width="1400" height="1050" class="h-full w-full object-cover">`
  }
  const link = document.querySelector('[data-confirm-link]')
  if (link && listing) link.href = `property.html?id=${encodeURIComponent(listing.id)}`

  // Straight into the host thread for this stay (created on first open).
  const message = document.querySelector('[data-confirm-messages]')
  if (message && booking.listingId) {
    message.href = `messages.html?c=${encodeURIComponent(booking.listingId)}`
  }

  // A visible, copyable summary for the demo: dates as long form in the document title area.
  const dates = document.querySelector('[data-confirm-dates]')
  if (dates) dates.setAttribute('title', `${formatLong(booking.checkIn)} to ${formatLong(booking.checkOut)}`)

  window.scrollTo({ top: 0 })
}
