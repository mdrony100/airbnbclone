/**
 * Checkout: editable trip details, live itemised totals, validated guest details,
 * and a demo booking that is persisted to localStorage.
 */

import { getListing, photosFor } from './data.js'
import { toast } from './ui.js'
import {
  addDays,
  escapeHtml,
  formatRange,
  guestsLabel,
  icon,
  money,
  nightsBetween,
  nightsLabel,
  rating,
  readQuery,
  todayISO,
} from './utils.js'
import { makeReference, quoteFor, saveBooking, signIn, getSession, validateStay } from './store.js'

const query = readQuery()
const listing = getListing(query.id)

const ui = {
  checkout: document.querySelector('[data-checkout]'),
  notice: document.querySelector('[data-notice]'),
  noticeCopy: document.querySelector('[data-notice-copy]'),
  back: document.querySelector('[data-back-link]'),
  tripNights: document.querySelector('[data-trip-nights]'),
  tripSummary: document.querySelector('[data-trip-summary]'),
  tripError: document.querySelector('[data-trip-error]'),
  formError: document.querySelector('[data-form-error]'),
  termsError: document.querySelector('[data-terms-error]'),
  summaryHead: document.querySelector('[data-summary-head]'),
  summaryLines: document.querySelector('[data-summary-lines]'),
  summaryTotal: document.querySelector('[data-summary-total]'),
  checkin: document.getElementById('co-checkin'),
  checkout: document.getElementById('co-checkout'),
  guests: document.getElementById('co-guests'),
  form: document.getElementById('checkout-form'),
}

const state = {
  checkIn: query.checkin || '',
  checkOut: query.checkout || '',
  guests: Number(query.guests) || 2,
}

if (!listing) {
  showNotice('That stay could not be found. It may have been removed from this demo.')
} else {
  boot()
}

function showNotice(message) {
  if (ui.notice) {
    ui.notice.hidden = false
    ui.noticeCopy.textContent = message
  }
  if (ui.checkout) ui.checkout.hidden = true
  if (ui.back) ui.back.href = 'search.html'
}

function boot() {
  document.title = `Confirm and pay · ${listing.title} — StayNest`
  if (ui.back) ui.back.href = `property.html?id=${encodeURIComponent(listing.id)}`

  // A booking needs a valid stay; send the guest back to pick dates otherwise.
  const check = validateStay(listing, state)
  if (!check.ok) {
    const reason =
      check.errors.checkIn || check.errors.checkOut || check.errors.guests || 'Choose your dates first.'
    showNotice(`${reason} Head back to the stay to choose available dates.`)
    if (ui.back) ui.back.href = `property.html?id=${encodeURIComponent(listing.id)}`
    return
  }

  if (ui.checkout) ui.checkout.hidden = false

  ui.checkin.min = todayISO()
  ui.checkin.value = state.checkIn
  ui.checkout.min = addDays(state.checkIn, 1)
  ui.checkout.value = state.checkOut
  ui.guests.innerHTML = Array.from({ length: listing.guests }, (_, i) => i + 1)
    .map((n) => `<option value="${n}" ${n === state.guests ? 'selected' : ''}>${guestsLabel(n)}</option>`)
    .join('')

  // Prefill from the demo session, if there is one.
  const session = getSession()
  if (session) {
    const [first, ...rest] = session.name.split(' ')
    document.getElementById('co-first').value = first || ''
    document.getElementById('co-last').value = rest.join(' ')
    document.getElementById('co-email').value = session.email || ''
  }

  renderSummary()

  ui.checkin.addEventListener('change', () => {
    state.checkIn = ui.checkin.value
    ui.checkout.min = state.checkIn ? addDays(state.checkIn, 1) : todayISO()
    if (!ui.checkout.value || ui.checkout.value <= state.checkIn) {
      ui.checkout.value = addDays(state.checkIn, 1)
      state.checkOut = ui.checkout.value
    }
    onTripChange()
  })
  ui.checkout.addEventListener('change', () => {
    state.checkOut = ui.checkout.value
    onTripChange()
  })
  ui.guests.addEventListener('change', () => {
    state.guests = Number(ui.guests.value)
    onTripChange()
  })

  ui.form.addEventListener('submit', submit)
}

function onTripChange() {
  const check = validateStay(listing, state)
  if (ui.tripError) {
    ui.tripError.hidden = check.ok
    ui.tripError.textContent = check.ok ? '' : check.errors.checkIn || check.errors.checkOut || check.errors.guests || ''
  }
  renderSummary()
}

function renderSummary() {
  const quote = quoteFor(listing, state.checkIn, state.checkOut)
  const photo = photosFor(listing)[0]

  if (ui.summaryHead) {
    ui.summaryHead.innerHTML = `
      <img src="${photo}" alt="" width="1400" height="1050" class="h-16 w-20 shrink-0 rounded-xl object-cover">
      <div class="min-w-0">
        <a href="property.html?id=${encodeURIComponent(listing.id)}" class="block truncate text-sm font-semibold link-plain">${escapeHtml(listing.title)}</a>
        <p class="truncate text-xs text-muted">${escapeHtml(listing.city)}, ${escapeHtml(listing.state)}</p>
        <p class="mt-1 text-xs text-muted">${icon('star', { cls: 'inline h-3 w-3 fill-coral text-coral' })} ${rating(listing.rating)} · ${listing.reviewCount} reviews</p>
      </div>`
  }

  if (ui.tripSummary) {
    ui.tripSummary.textContent = `${formatRange(state.checkIn, state.checkOut)} · ${guestsLabel(state.guests)}`
  }
  if (ui.tripNights) ui.tripNights.textContent = nightsLabel(quote.nights)

  if (ui.summaryLines) {
    ui.summaryLines.innerHTML = `
      <div class="flex justify-between gap-3"><span class="text-muted">${money(quote.nightlyRate)} × ${nightsLabel(quote.nights)}</span><span>${money(quote.subtotal)}</span></div>
      <div class="flex justify-between gap-3"><span class="text-muted">Cleaning fee</span><span>${money(quote.cleaningFee)}</span></div>
      <div class="flex justify-between gap-3"><span class="text-muted">Service fee</span><span>${money(quote.serviceFee)}</span></div>
      <div class="flex justify-between gap-3"><span class="text-muted">Lodging tax</span><span>${money(quote.taxes)}</span></div>`
  }
  if (ui.summaryTotal) ui.summaryTotal.textContent = money(quote.total)
}

function submit(event) {
  event.preventDefault()

  const first = document.getElementById('co-first').value.trim()
  const last = document.getElementById('co-last').value.trim()
  const email = document.getElementById('co-email').value.trim()
  const notes = document.getElementById('co-notes').value.trim()
  const terms = document.getElementById('co-terms').checked

  const problems = []
  if (!first) problems.push('Enter your first name.')
  if (!last) problems.push('Enter your last name.')
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) problems.push('Enter a valid email address.')

  if (ui.formError) {
    ui.formError.hidden = problems.length === 0
    ui.formError.textContent = problems.join(' ')
  }
  if (ui.termsError) {
    ui.termsError.hidden = terms
    ui.termsError.textContent = terms ? '' : 'Please accept the demo terms to continue.'
  }

  if (problems.length) {
    document.getElementById(!first ? 'co-first' : !last ? 'co-last' : 'co-email').focus()
    toast('Check the highlighted details.', { tone: 'error' })
    return
  }
  if (!terms) {
    document.getElementById('co-terms').focus()
    return
  }

  const stayCheck = validateStay(listing, state)
  if (!stayCheck.ok) {
    onTripChange()
    toast(stayCheck.errors.checkIn || stayCheck.errors.checkOut || 'Check your dates.', { tone: 'error' })
    return
  }

  const quote = quoteFor(listing, state.checkIn, state.checkOut)
  const booking = {
    reference: makeReference(),
    listingId: listing.id,
    listingTitle: listing.title,
    checkIn: state.checkIn,
    checkOut: state.checkOut,
    nights: quote.nights,
    guests: state.guests,
    guestName: `${first} ${last}`.trim(),
    guestEmail: email,
    guestNotes: notes,
    currency: 'USD',
    nightlyRate: quote.nightlyRate,
    subtotal: quote.subtotal,
    cleaningFee: quote.cleaningFee,
    serviceFee: quote.serviceFee,
    taxes: quote.taxes,
    total: quote.total,
    status: 'confirmed',
    payment: 'demo',
    createdAt: new Date().toISOString(),
  }

  saveBooking(booking)
  // Signing in here is optional: it only keeps the header state consistent with the
  // booking the guest just made. No account is created on a server.
  if (!getSession()) signIn({ name: booking.guestName, email: booking.guestEmail })

  window.location.href = `confirmation.html?ref=${encodeURIComponent(booking.reference)}`
}
