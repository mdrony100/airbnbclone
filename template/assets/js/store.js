/**
 * StayNest local persistence and pricing (Phase 1)
 * ===============================================
 * Everything the demo needs to survive a reload lives here. This is the second
 * seam Phase 3 replaces: swap these functions for API calls and the UI is unchanged.
 *
 * localStorage keys (do not rename without updating the API layer)
 * ---------------------------------------------------------
 *   staynest:saved:v1     string[]  listing ids the guest saved
 *   staynest:bookings:v1  Booking[] demo bookings, newest first
 *   staynest:session:v1   Session   demo signed-in guest
 *   staynest:search:v1    Query     last search, used to prefill the search bars
 *   staynest:profile:v1   Profile   dashboard name, contact + notification prefs
 *   staynest:messages:v1  Thread[]  one mock conversation per listing
 *   staynest:support:v1   Request[] demo support requests
 *   staynest:seeded:v1    boolean   sample dashboard data has been loaded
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
import { addDays, formatLong, isValidISO, money, nightsBetween, parseISO, toISO, todayISO } from './utils.js'

export const KEYS = {
  saved: 'staynest:saved:v1',
  bookings: 'staynest:bookings:v1',
  session: 'staynest:session:v1',
  search: 'staynest:search:v1',
  profile: 'staynest:profile:v1',
  messages: 'staynest:messages:v1',
  support: 'staynest:support:v1',
  seeded: 'staynest:seeded:v1',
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

/* ==========================================================================
   Guest account data (dashboard milestone)
   Bookings, saved ids and the session above are Phase 1 records and are read
   unchanged here. Everything below is additive: a booking gains a status, a
   refund and a cancellation timestamp; conversations, profile, support requests
   and sample data are new keys.
   ========================================================================== */

const DAY_MS = 86_400_000

/** Six-character code, no 0/O/1/I. */
function makeCode(prefix, length = 6) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < length; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)]
  return `${prefix}-${out}`
}

/* ------------------------------------------------------------ trip buckets */

/**
 * Upcoming, past or cancelled. Phase 1 wrote `status: 'confirmed'`; anything
 * without a status is treated as confirmed so old records keep working.
 */
export function bucketOf(booking) {
  if (booking.status === 'cancelled') return 'cancelled'
  const lastNight = booking.checkOut || booking.checkIn || ''
  return lastNight && lastNight < todayISO() ? 'past' : 'upcoming'
}

export function bookingsByBucket(bucket) {
  return getBookings().filter((b) => bucketOf(b) === bucket)
}

/** Soonest first, so the next trip leads. */
export function upcomingBookings() {
  return bookingsByBucket('upcoming').sort((a, b) => (a.checkIn < b.checkIn ? -1 : 1))
}

export function pastBookings() {
  return bookingsByBucket('past').sort((a, b) => (a.checkIn > b.checkIn ? -1 : 1))
}

export function cancelledBookings() {
  return bookingsByBucket('cancelled').sort((a, b) => (a.checkIn > b.checkIn ? -1 : 1))
}

export function getBookingByRef(reference) {
  return getBookingByReference(reference)
}

/* --------------------------------------------------------- cancellation */

/**
 * The demo policy, in one place so the trip page, the cancel dialog and the
 * receipt all describe the same numbers.
 *   free   - within 5 days of booking: refund everything but the service fee
 *   half   - up to 7 days before check-in: 50% of that same refundable amount
 *   none   - inside 7 days: non-refundable, cancelling is still allowed
 */
export function cancellationTerms(booking, now = new Date()) {
  const total = Number(booking.total) || 0
  const serviceFee = Number(booking.serviceFee) || 0
  const refundableBase = Math.max(0, total - serviceFee)

  if (booking.status === 'cancelled') {
    return {
      tier: 'cancelled',
      eligible: false,
      refund: Number(booking.refundAmount) || 0,
      label: 'Cancelled',
      note: 'This booking was cancelled.',
    }
  }

  const created = booking.createdAt ? new Date(booking.createdAt) : now
  const freeUntil = new Date(created.getTime() + PRICING.freeCancellationDays * DAY_MS)
  const checkIn = parseISO(booking.checkIn)
  const halfUntil = checkIn ? new Date(checkIn.getTime() - 7 * DAY_MS) : null

  if (now <= freeUntil) {
    return {
      tier: 'free',
      eligible: true,
      refund: refundableBase,
      label: 'Full refund',
      note: `Free cancellation until ${formatLong(toISO(freeUntil))}: you get back everything except the ${money(serviceFee)} service fee.`,
    }
  }
  if (halfUntil && now <= halfUntil) {
    return {
      tier: 'half',
      eligible: true,
      refund: Math.round(refundableBase * 0.5),
      label: '50% refund',
      note: `The free window has closed. Cancel before ${formatLong(toISO(halfUntil))} for a 50% refund of the stay.`,
    }
  }
  return {
    tier: 'none',
    eligible: false,
    refund: 0,
    label: 'Non-refundable',
    note: 'Inside seven days of check-in the stay is non-refundable. You can still cancel to free the dates.',
  }
}

/** Marks a booking cancelled and records what would have been refunded. */
export function cancelBooking(reference) {
  const list = getBookings()
  const index = list.findIndex((b) => String(b.reference).toUpperCase() === String(reference).toUpperCase())
  if (index === -1) return null

  const booking = list[index]
  const terms = cancellationTerms(booking)
  const updated = {
    ...booking,
    status: 'cancelled',
    cancelledAt: new Date().toISOString(),
    refundAmount: terms.refund,
    refundTier: terms.tier,
  }
  list[index] = updated
  write(KEYS.bookings, list)
  window.dispatchEvent(new CustomEvent('staynest:bookings', { detail: { bookings: list } }))
  return updated
}

/* ----------------------------------------------------------- messages */

export function getConversations() {
  const list = read(KEYS.messages, [])
  if (!Array.isArray(list)) return []
  return [...list].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
}

export function getConversation(id) {
  return getConversations().find((c) => c.id === id) || null
}

export function unreadCount(conversation) {
  return (conversation?.messages || []).filter((m) => m.from === 'host' && !m.read).length
}

export function unreadTotal() {
  return getConversations().reduce((sum, c) => sum + unreadCount(c), 0)
}

function writeConversation(conversation) {
  const list = getConversations().filter((c) => c.id !== conversation.id)
  write(KEYS.messages, [conversation, ...list])
  window.dispatchEvent(new CustomEvent('staynest:messages', { detail: { conversation } }))
  return conversation
}

function hostMessage(text, at, read = false) {
  return { id: `m-${Math.random().toString(36).slice(2, 9)}`, from: 'host', text, at, read }
}

export function guestMessage(text, at = new Date().toISOString()) {
  return { id: `m-${Math.random().toString(36).slice(2, 9)}`, from: 'guest', text, at, read: true }
}

/**
 * One thread per listing. Opening a trip's "Message host" creates the thread
 * with a welcome note from the mock host, so the conversation view is never
 * an empty room.
 */
export function ensureConversation(booking) {
  if (!booking) return null
  const existing = getConversation(booking.listingId)
  if (existing) return existing

  const listing = getListing(booking.listingId)
  const host = listing?.host || { id: 'host', name: 'Your host', initials: 'YH' }
  const first = String(booking.guestName || 'there').split(' ')[0]
  const start = booking.createdAt ? new Date(booking.createdAt).getTime() : Date.now()

  const conversation = {
    id: booking.listingId,
    listingId: booking.listingId,
    listingTitle: booking.listingTitle || listing?.title || 'Your stay',
    hostId: host.id,
    hostName: host.name,
    hostInitials: host.initials,
    createdAt: new Date(start + 60_000).toISOString(),
    updatedAt: new Date(start + 180_000).toISOString(),
    messages: [
      hostMessage(
        `Hi ${first}, I'm ${String(host.name).split(' ')[0]} — I look after ${booking.listingTitle || listing?.title}. Your stay is booked for ${booking.nights} nights from ${formatLong(booking.checkIn)}.`,
        new Date(start + 60_000).toISOString(),
      ),
      hostMessage(
        'Check-in details come through the day before you arrive. Parking is on the drive, and the keypad code arrives by message. Anything you want to sort out before then?',
        new Date(start + 180_000).toISOString(),
      ),
    ],
  }
  return writeConversation(conversation)
}

export function sendMessage(conversationId, text, from = 'guest') {
  const conversation = getConversation(conversationId)
  const body = String(text || '').trim()
  if (!conversation || !body) return null

  const message = from === 'host' ? hostMessage(body, new Date().toISOString()) : guestMessage(body)
  const next = {
    ...conversation,
    messages: [...conversation.messages, message],
    updatedAt: message.at,
  }
  writeConversation(next)
  return { conversation: next, message }
}

/** Marks every host message in a thread as read. */
export function markConversationRead(conversationId) {
  const conversation = getConversation(conversationId)
  if (!conversation || unreadCount(conversation) === 0) return conversation
  const next = {
    ...conversation,
    messages: conversation.messages.map((m) => ({ ...m, read: true })),
  }
  return writeConversation(next)
}

/* ------------------------------------------------------------ profile */

const DEFAULT_NOTIFICATIONS = { trips: true, messages: true, priceDrops: false, newsletter: false }
const DEFAULT_CONTACT = { email: true, sms: false, whatsapp: false }

export function getProfile() {
  const session = getSession()
  const stored = read(KEYS.profile, null) || {}
  return {
    displayName: stored.displayName || session?.name || '',
    email: stored.email || session?.email || '',
    phone: stored.phone || '',
    contact: { ...DEFAULT_CONTACT, ...(stored.contact || {}) },
    notifications: { ...DEFAULT_NOTIFICATIONS, ...(stored.notifications || {}) },
    currency: stored.currency || 'USD',
    updatedAt: stored.updatedAt || null,
  }
}

export function saveProfile(patch) {
  const next = {
    ...getProfile(),
    ...patch,
    contact: { ...getProfile().contact, ...(patch.contact || {}) },
    notifications: { ...getProfile().notifications, ...(patch.notifications || {}) },
    updatedAt: new Date().toISOString(),
  }
  write(KEYS.profile, next)
  window.dispatchEvent(new CustomEvent('staynest:profile', { detail: { profile: next } }))
  return next
}

/** Keeps the header name/initials in step with the profile name. */
export function updateSession(patch) {
  const session = getSession()
  if (!session) return null
  const name = patch.name ?? session.name
  const email = patch.email ?? session.email
  const next = {
    ...session,
    name,
    email: String(email).toLowerCase(),
    initials: (String(name || 'G').trim().match(/\b\w/g) || ['G']).slice(0, 2).join('').toUpperCase(),
  }
  write(KEYS.session, next)
  window.dispatchEvent(new CustomEvent('staynest:session', { detail: { session: next } }))
  return next
}

/* ------------------------------------------------------------ support */

export function getSupportRequests() {
  const list = read(KEYS.support, [])
  return Array.isArray(list) ? list : []
}

export function addSupportRequest({ topic, subject, message, email }) {
  const request = {
    reference: makeCode('SUP'),
    topic: String(topic || 'Booking'),
    subject: String(subject || '').trim(),
    message: String(message || '').trim(),
    email: String(email || '').trim(),
    status: 'received',
    createdAt: new Date().toISOString(),
  }
  write(KEYS.support, [request, ...getSupportRequests()])
  return request
}

/* ------------------------------------------------------- sample data */

function sampleBooking(listingId, { startOffset, nights, guests, status = 'confirmed', createdOffset }) {
  const listing = getListing(listingId)
  if (!listing) return null
  const checkIn = addDays(todayISO(), startOffset)
  const checkOut = addDays(checkIn, nights)
  const quote = quoteFor(listing, checkIn, checkOut)
  const session = getSession()
  return {
    reference: makeCode('SN'),
    listingId,
    listingTitle: listing.title,
    checkIn,
    checkOut,
    nights: quote.nights,
    guests,
    guestName: session?.name || 'Demo guest',
    guestEmail: session?.email || 'guest@example.com',
    guestNotes: '',
    currency: 'USD',
    nightlyRate: quote.nightlyRate,
    subtotal: quote.subtotal,
    cleaningFee: quote.cleaningFee,
    serviceFee: quote.serviceFee,
    taxes: quote.taxes,
    total: quote.total,
    status,
    payment: 'demo',
    source: 'sample',
    createdAt: new Date(Date.now() + createdOffset * DAY_MS).toISOString(),
    ...(status === 'cancelled'
      ? { cancelledAt: new Date(Date.now() - 2 * DAY_MS).toISOString(), refundAmount: quote.total - quote.serviceFee, refundTier: 'free' }
      : {}),
  }
}

export function hasSampleData() {
  return getBookings().some((b) => b.source === 'sample')
}

/**
 * Populates the dashboard so reviewers can see upcoming, past and cancelled
 * trips plus live conversations without booking four stays by hand.
 * Idempotent: loading twice adds nothing.
 */
export function loadSampleData() {
  if (hasSampleData()) return { added: 0, conversations: 0 }

  const samples = [
    sampleBooking('joshua-tree-desert-villa', { startOffset: 18, nights: 3, guests: 2, createdOffset: -6 }),
    sampleBooking('sands-end-beach-house', { startOffset: -96, nights: 4, guests: 2, createdOffset: -120 }),
    sampleBooking('hudson-valley-farmhouse', { startOffset: -38, nights: 3, guests: 4, createdOffset: -60 }),
    sampleBooking('forsyth-flat', { startOffset: -12, nights: 2, guests: 2, createdOffset: -30, status: 'cancelled' }),
  ].filter(Boolean)

  const bookings = getBookings()
  write(KEYS.bookings, [...samples, ...bookings])

  // Two live threads: one read, one with unread host replies.
  let conversations = 0
  const joshua = samples[0]
  const beach = samples[1]
  if (joshua) {
    const conv = ensureConversation(joshua)
    if (conv) {
      const reply = sendMessage(conv.id, 'Thanks! Is the hot tub heated in December?', 'guest')
      if (reply) conversations++
    }
  }
  if (beach) {
    ensureConversation(beach)
    conversations++
  }

  write(KEYS.seeded, true)
  window.dispatchEvent(new CustomEvent('staynest:bookings', { detail: { bookings: getBookings() } }))
  return { added: samples.length, conversations }
}

/** Clears account data but keeps the guest signed in. */
export function clearDemoData() {
  ;[KEYS.bookings, KEYS.messages, KEYS.support, KEYS.saved, KEYS.seeded].forEach((key) => {
    try {
      window.localStorage.removeItem(key)
    } catch (error) {
      console.warn(`[staynest] could not clear ${key}`, error)
    }
  })
  window.dispatchEvent(new CustomEvent('staynest:bookings', { detail: { bookings: [] } }))
  window.dispatchEvent(new CustomEvent('staynest:saved', { detail: { ids: [] } }))
  window.dispatchEvent(new CustomEvent('staynest:messages', { detail: { conversation: null } }))
}
