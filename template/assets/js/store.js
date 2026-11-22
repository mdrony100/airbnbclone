/**
 * StayNest local persistence and pricing (Phase 1)
 * ===============================================
 * Everything the demo needs to survive a reload lives here. This is the second
 * seam Phase 2 replaces: swap these functions for API calls and the UI is unchanged.
 *
 * localStorage keys (do not rename without updating Phase 2)
 * ---------------------------------------------------------
 *   staynest:saved:v1     string[]  listing ids the guest saved
 *   staynest:bookings:v1  Booking[] confirmed demo bookings, newest first
 *   staynest:session:v1   Session   demo signed-in guest
 *   staynest:search:v1    Query     last search, used to prefill the search bars
 *
 * Booking object
 * --------------
 * {
 *   reference: 'SN-4K7QP2',        // guest-facing reference, also the lookup key
 *   listingId: 'blue-ridge-frame', // matches LISTINGS[].id in data.js
 *   listingTitle: 'Blue Ridge Frame',
 *   checkIn: '2026-12-04',         // YYYY-MM-DD, local
 *   checkOut: '2026-12-07',
 *   nights: 3,
 *   guests: 4,
 *   guestName: 'Alex Rivera',
 *   guestEmail: 'alex@example.com',
 *   currency: 'USD',
 *   nightlyRate: 260,
 *   subtotal: 780,
 *   cleaningFee: 125,
 *   serviceFee: 86,
 *   taxes: 77,
 *   total: 1068,
 *   status: 'confirmed',
 *   payment: 'demo',               // no card data is ever collected or stored
 *   createdAt: '2026-11-22T08:31:00.000Z'
 * }
 */

import { LISTINGS, PRICING, getListing } from './data.js'
import { addDays, isValidISO, nightsBetween, todayISO } from './utils.js'

export const KEYS = {
  saved: 'staynest:saved:v1',
  bookings: 'staynest:bookings:v1',
  session: 'staynest:session:v1',
  search: 'staynest:search:v1',
}

/* --------------------------------------------------------------- storage */

function read(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed ?? fallback
  } catch (error) {
    console.warn(`[staynest] could not read ${key}`, error)
    return fallback
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (error) {
    // Private mode or a full quota: the demo still works for this page view.
    console.warn(`[staynest] could not write ${key}`, error)
    return false
  }
}

/* ----------------------------------------------------------------- saved */

export function getSavedIds() {
  const ids = read(KEYS.saved, [])
  return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []
}

export function isSaved(id) {
  return getSavedIds().includes(id)
}

/** Returns the new saved state. */
export function toggleSaved(id) {
  const ids = getSavedIds()
  const index = ids.indexOf(id)
  const next = index === -1 ? [id, ...ids] : ids.filter((x) => x !== id)
  write(KEYS.saved, next)
  window.dispatchEvent(new CustomEvent('staynest:saved', { detail: { ids: next, id } }))
  return next.includes(id)
}

export function savedListings() {
  const ids = getSavedIds()
  return ids.map((id) => getListing(id)).filter(Boolean)
}

/* -------------------------------------------------------------- bookings */

export function getBookings() {
  const list = read(KEYS.bookings, [])
  return Array.isArray(list) ? list : []
}

export function getBookingByReference(reference) {
  const ref = String(reference || '').trim().toUpperCase()
  return getBookings().find((b) => String(b.reference).toUpperCase() === ref) || null
}

export function saveBooking(booking) {
  const list = getBookings()
  const next = [booking, ...list.filter((b) => b.reference !== booking.reference)]
  write(KEYS.bookings, next)
  window.dispatchEvent(new CustomEvent('staynest:bookings', { detail: { bookings: next } }))
  return booking
}

/** Unambiguous reference: no 0/O/1/I. */
export function makeReference() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < 6; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)]
  return `SN-${out}`
}

/* --------------------------------------------------------------- session */

export function getSession() {
  const session = read(KEYS.session, null)
  return session && session.email ? session : null
}

export function signIn({ name, email }) {
  const session = {
    name: String(name || '').trim() || 'Guest',
    email: String(email || '').trim().toLowerCase(),
    initials: (String(name || 'G').trim().match(/\b\w/g) || ['G']).slice(0, 2).join('').toUpperCase(),
    signedInAt: new Date().toISOString(),
    demo: true,
  }
  write(KEYS.session, session)
  window.dispatchEvent(new CustomEvent('staynest:session', { detail: { session } }))
  return session
}

export function signOut() {
  try {
    window.localStorage.removeItem(KEYS.session)
  } catch (error) {
    console.warn('[staynest] could not clear session', error)
  }
  window.dispatchEvent(new CustomEvent('staynest:session', { detail: { session: null } }))
}

/* ---------------------------------------------------------------- search */

export function getLastSearch() {
  return read(KEYS.search, null) || {}
}

export function saveLastSearch(query) {
  write(KEYS.search, query)
}

/* ------------------------------------------------------------- pricing */

/**
 * Itemised quote for a stay. Every screen that shows money uses this, so the
 * listing page, checkout and confirmation can never disagree.
 */
export function quoteFor(listing, checkIn, checkOut) {
  const nights = Math.max(0, nightsBetween(checkIn, checkOut))
  const nightlyRate = listing ? listing.price : 0
  const subtotal = nightlyRate * nights
  const cleaningFee = nights > 0 && listing ? listing.cleaningFee : 0
  const serviceFee = Math.round(subtotal * PRICING.serviceFeeRate)
  const taxes = Math.round((subtotal + cleaningFee) * PRICING.taxRate)
  return {
    nights,
    nightlyRate,
    subtotal,
    cleaningFee,
    serviceFee,
    taxes,
    total: subtotal + cleaningFee + serviceFee + taxes,
  }
}

/* --------------------------------------------------------- availability */

/** Blocked ranges as absolute ISO dates, relative to today, per listing. */
export function blockedRanges(listing) {
  const today = todayISO()
  return (listing.blocked || []).map(([from, to]) => ({
    start: addDays(today, from),
    end: addDays(today, to),
  }))
}

/** True when a single night (the check-in date of that night) is unavailable. */
export function isNightBlocked(listing, iso) {
  return blockedRanges(listing).some(({ start, end }) => iso >= start && iso < end)
}

export function nextAvailableDate(listing, fromISO = todayISO()) {
  let cursor = fromISO
  for (let i = 0; i < 120; i++) {
    if (!isNightBlocked(listing, cursor)) return cursor
    cursor = addDays(cursor, 1)
  }
  return fromISO
}

/**
 * Validates a stay. Returns { ok, errors: { checkIn?, checkOut?, guests? }, nights }.
 * Messages are written for guests, not developers.
 */
export function validateStay(listing, { checkIn, checkOut, guests } = {}) {
  const errors = {}
  const minNights = listing?.minNights || PRICING.minNights

  if (!isValidISO(checkIn)) {
    errors.checkIn = 'Choose a check-in date.'
  } else if (checkIn < todayISO()) {
    errors.checkIn = 'Check-in cannot be in the past.'
  } else if (listing && isNightBlocked(listing, checkIn)) {
    errors.checkIn = 'Those dates are already booked. Try the next open week.'
  }

  if (!isValidISO(checkOut)) {
    errors.checkOut = 'Choose a check-out date.'
  } else if (isValidISO(checkIn)) {
    const nights = nightsBetween(checkIn, checkOut)
    if (nights <= 0) {
      errors.checkOut = 'Check-out must be after check-in.'
    } else if (nights < minNights) {
      errors.checkOut = `Minimum stay is ${minNights} nights.`
    } else if (listing) {
      for (let i = 0; i < nights; i++) {
        if (isNightBlocked(listing, addDays(checkIn, i))) {
          errors.checkOut = 'Your stay overlaps a reserved night. Adjust the dates.'
          break
        }
      }
    }
  }

  const guestCount = Number(guests)
  if (!guestCount || guestCount < 1) {
    errors.guests = 'Add at least one guest.'
  } else if (listing && guestCount > listing.guests) {
    errors.guests = `${listing.title} sleeps ${listing.guests}.`
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    nights: isValidISO(checkIn) && isValidISO(checkOut) ? Math.max(0, nightsBetween(checkIn, checkOut)) : 0,
  }
}

/* ------------------------------------------------------------ aggregate */

export function allListings() {
  return LISTINGS
}
