/**
 * Dashboard shell: demo session guard, account navigation, counters, the trip
 * card used across views, and the receipt download.
 *
 * Every account page imports this first. It redirects signed-out visitors to the
 * demo sign-in screen before any account markup is revealed.
 */

import { getListing, photosFor } from './data.js'
import {
  bucketOf,
  cancellationTerms,
  clearDemoData,
  getBookings,
  getConversations,
  getSavedIds,
  getSession,
  loadSampleData,
  signOut,
  unreadTotal,
} from './store.js'
import { avatar } from './components.js'
import {
  escapeHtml,
  formatRange,
  guestsLabel,
  icon,
  money,
  nightsLabel,
  rating,
  readQuery,
} from './utils.js'
import { toast } from './ui.js'

/* ------------------------------------------------------------------ guard */

/** Signed-out visitors go to the demo sign-in, then come back here. */
export function requireSession() {
  const session = getSession()
  if (session) return session
  const here = `${window.location.pathname.split('/').pop() || 'dashboard.html'}${window.location.search}`
  window.location.replace(`signin.html?next=${encodeURIComponent(here)}`)
  return null
}

let navigatingAway = false

export function signOutToPublic() {
  navigatingAway = true
  signOut()
  window.location.href = 'signin.html?signedout=1'
}

/* -------------------------------------------------------------- refresh bus */

const listeners = new Set()

/** Page scripts subscribe so seeding or clearing data re-renders in place. */
export function onRefresh(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function refreshDashboard() {
  listeners.forEach((fn) => {
    try {
      fn()
    } catch (error) {
      console.error('[staynest] dashboard refresh failed', error)
    }
  })
  updateCounts()
}

/* --------------------------------------------------------------- nav state */

const NAV_FOR_PAGE = {
  'dash-overview': 'overview',
  'dash-trips': 'trips',
  'dash-trip': 'trips',
  'dash-saved': 'saved',
  'dash-messages': 'messages',
  'dash-settings': 'settings',
  'dash-support': 'support',
}

function setActiveNav(key) {
  document.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.getAttribute('data-nav') === key) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  })
}

export function updateCounts() {
  const upcoming = getBookings().filter((b) => bucketOf(b) === 'upcoming').length
  const saved = getSavedIds().length
  const unread = unreadTotal()

  const setCount = (key, value, { dot = false } = {}) => {
    document.querySelectorAll(`[data-nav-count="${key}"]`).forEach((node) => {
      node.textContent = String(value)
      node.hidden = value === 0
      if (dot) node.classList.add('!hidden')
    })
  }
  setCount('trips', upcoming)
  setCount('saved', saved)
  setCount('messages', unread, { dot: true })
  document.querySelectorAll('[data-nav-dot]').forEach((node) => {
    node.hidden = unread === 0
  })
}

/* ------------------------------------------------------------- user card */

function renderUserCard(session) {
  const host = document.querySelector('[data-dash-user]')
  if (!host || !session) return
  host.innerHTML = `<div class="rounded-card border border-line bg-white p-3">
    <div class="flex items-center gap-2.5">
      ${avatar(session.initials, { cls: 'h-9 w-9 text-[11px]' })}
      <div class="min-w-0">
        <p class="truncate text-sm font-semibold">${escapeHtml(session.name)}</p>
        <p class="truncate text-xs text-muted">${escapeHtml(session.email)}</p>
      </div>
    </div>
    <div class="mt-3 flex gap-2">
      <a href="settings.html" class="btn-ghost btn-sm flex-1">Settings</a>
      <button type="button" class="btn-quiet btn-sm" data-dash-signout>Sign out</button>
    </div>
  </div>`

  host.querySelector('[data-dash-signout]')?.addEventListener('click', signOutToPublic)
}

/* ------------------------------------------------------------------- boot */

/**
 * Called by every dashboard page. Returns the session, or null when the guard
 * has already sent the visitor to sign-in.
 */
export function initDashboard() {
  const session = requireSession()
  if (!session) return null

  const shell = document.querySelector('[data-dash-shell]')
  if (shell) shell.hidden = false
  const sidebar = document.querySelector('[data-dash-sidebar]')
  if (sidebar) sidebar.hidden = false
  const tabbar = document.querySelector('[data-dash-tabbar]')
  if (tabbar) tabbar.hidden = false

  setActiveNav(NAV_FOR_PAGE[document.body.getAttribute('data-page')] || 'overview')
  renderUserCard(session)
  updateCounts()

  window.addEventListener('staynest:session', (event) => {
    if (!event.detail?.session) {
      // A sign-out from another tab, or a session cleared elsewhere.
      if (!navigatingAway) window.location.replace('signin.html?signedout=1')
      return
    }
    renderUserCard(event.detail.session)
  })
  window.addEventListener('staynest:bookings', updateCounts)
  window.addEventListener('staynest:saved', updateCounts)
  window.addEventListener('staynest:messages', updateCounts)

  bindSampleControls()
  return session
}

/** Any page can drop a [data-load-samples] or [data-clear-demo] button in. */
function bindSampleControls() {
  document.addEventListener('click', (event) => {
    const load = event.target.closest('[data-load-samples]')
    if (load) {
      event.preventDefault()
      const result = loadSampleData()
      if (result.added) {
        toast(`${result.added} sample trips and ${result.conversations} conversations loaded.`)
        refreshDashboard()
      } else {
        toast('Sample data is already loaded.')
      }
      return
    }

    const clear = event.target.closest('[data-clear-demo]')
    if (clear) {
      event.preventDefault()
      clearDemoData()
      toast('Demo bookings, messages and saved stays cleared. You are still signed in.')
      refreshDashboard()
    }
  })
}

/* ------------------------------------------------------------ trip pieces */

export function statusOf(booking) {
  const bucket = bucketOf(booking)
  const map = {
    upcoming: { label: 'Upcoming', cls: 'status-upcoming' },
    past: { label: 'Completed', cls: 'status-past' },
    cancelled: { label: 'Cancelled', cls: 'status-cancelled' },
  }
  return { bucket, ...map[bucket] }
}

export function tripHref(booking) {
  return `trip.html?ref=${encodeURIComponent(booking.reference)}`
}

export function messageHref(listingId) {
  return `messages.html?c=${encodeURIComponent(listingId)}`
}

export function tripMeta(booking) {
  return `${formatRange(booking.checkIn, booking.checkOut)} · ${nightsLabel(booking.nights)} · ${guestsLabel(booking.guests)}`
}

/** Card used on Overview and My trips. */
export function tripCard(booking) {
  const listing = getListing(booking.listingId)
  const photo = listing ? photosFor(listing)[0] : ''
  const status = statusOf(booking)
  const location = listing ? `${listing.city}, ${listing.state}` : 'United States'

  return `<article class="trip-card reveal" data-trip="${escapeHtml(booking.reference)}">
    <a href="${tripHref(booking)}" class="block h-24 w-full shrink-0 overflow-hidden rounded-xl bg-sand sm:h-20 sm:w-28"
      tabindex="-1" aria-hidden="true">
      ${photo ? `<img src="${photo}" alt="" width="1400" height="1050" loading="lazy" class="h-full w-full object-cover">` : ''}
    </a>
    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-2">
        <span class="status-pill ${status.cls}">${status.label}</span>
        <span class="text-xs text-muted">${escapeHtml(booking.reference)}</span>
      </div>
      <h3 class="stay-title mt-1.5 truncate">
        <a href="${tripHref(booking)}" class="link-plain">${escapeHtml(booking.listingTitle)}</a>
      </h3>
      <p class="mt-0.5 truncate text-sm text-muted">${escapeHtml(location)}</p>
      <p class="mt-1 text-sm text-muted">${escapeHtml(tripMeta(booking))}</p>
    </div>
    <div class="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-center">
      <p class="text-right">
        <span class="block text-base font-semibold">${money(booking.total)}</span>
        <span class="block text-xs text-muted">total</span>
      </p>
      <a href="${tripHref(booking)}" class="btn-ghost btn-sm">View trip</a>
    </div>
  </article>`
}

/** Compact row used in the overview "up next" slot. */
export function nextTripPanel(booking) {
  const listing = getListing(booking.listingId)
  const photo = listing ? photosFor(listing)[0] : ''
  const days = Math.max(
    0,
    Math.round((new Date(`${booking.checkIn}T00:00:00`) - new Date()) / 86_400_000),
  )
  const countdown = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`

  return `<article class="card overflow-hidden">
    <div class="relative h-40 bg-sand sm:h-48">
      ${photo ? `<img src="${photo}" alt="" width="1400" height="1050" class="h-full w-full object-cover">` : ''}
      <span class="absolute left-4 top-4 rounded-pill bg-paper/95 px-3 py-1 text-xs font-semibold text-ink shadow-soft">${countdown}</span>
    </div>
    <div class="p-5">
      <div class="flex flex-wrap items-center gap-2">
        <span class="status-pill status-upcoming">Upcoming</span>
        <span class="text-xs text-muted">${escapeHtml(booking.reference)}</span>
      </div>
      <h3 class="display-3 mt-2">${escapeHtml(booking.listingTitle)}</h3>
      <p class="mt-1 text-sm text-muted">${listing ? `${escapeHtml(listing.city)}, ${escapeHtml(listing.state)}` : ''}</p>
      <dl class="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt class="field-label">Dates</dt>
          <dd class="mt-0.5">${formatRange(booking.checkIn, booking.checkOut)}</dd>
        </div>
        <div>
          <dt class="field-label">Guests</dt>
          <dd class="mt-0.5">${guestsLabel(booking.guests)}</dd>
        </div>
      </dl>
      <div class="mt-5 flex flex-wrap gap-2">
        <a href="${tripHref(booking)}" class="btn-primary btn-sm">Trip details</a>
        <a href="${messageHref(booking.listingId)}" class="btn-ghost btn-sm">Message host</a>
      </div>
    </div>
  </article>`
}

/* ---------------------------------------------------------------- receipts */

function receiptHtml(booking) {
  const listing = getListing(booking.listingId)
  const status = statusOf(booking)
  const rows = [
    ['Nightly rate', `${money(booking.nightlyRate)} × ${nightsLabel(booking.nights)}`, money(booking.subtotal)],
    ['Cleaning fee', '', money(booking.cleaningFee)],
    ['Service fee', '', money(booking.serviceFee)],
    ['Lodging tax', '', money(booking.taxes)],
  ]

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>StayNest receipt ${escapeHtml(booking.reference)}</title>
<style>
  body{font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,sans-serif;color:#221E1A;background:#FBF8F4;margin:0;padding:40px}
  .sheet{max-width:640px;margin:0 auto;background:#fff;border:1px solid #E7DFD4;border-radius:16px;padding:32px}
  h1{font-size:22px;margin:0 0 4px} .muted{color:#6E655C} .brand{font-weight:700;letter-spacing:.02em}
  .row{display:flex;justify-content:space-between;gap:16px;padding:8px 0;border-bottom:1px solid #F1E7DA}
  .total{font-weight:700;font-size:17px;border-bottom:0;padding-top:14px}
  .pill{display:inline-block;background:#F1E7DA;border-radius:999px;padding:3px 10px;font-size:11px;text-transform:uppercase;letter-spacing:.08em}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:20px 0}
  .label{font-size:11px;text-transform:uppercase;letter-spacing:.1em;color:#6E655C}
  footer{margin-top:24px;font-size:12px;color:#6E655C}
  @media print{body{background:#fff;padding:0}.sheet{border:0}}
</style></head>
<body><div class="sheet">
  <p class="brand">StayNest</p>
  <h1>Demo booking receipt</h1>
  <p class="muted">Reference ${escapeHtml(booking.reference)} · <span class="pill">${status.label}</span></p>

  <div class="grid">
    <div><p class="label">Stay</p><p>${escapeHtml(booking.listingTitle)}<br><span class="muted">${listing ? `${escapeHtml(listing.city)}, ${escapeHtml(listing.state)}` : ''}</span></p></div>
    <div><p class="label">Guest</p><p>${escapeHtml(booking.guestName)}<br><span class="muted">${escapeHtml(booking.guestEmail)}</span></p></div>
    <div><p class="label">Dates</p><p>${formatRange(booking.checkIn, booking.checkOut)}<br><span class="muted">${nightsLabel(booking.nights)}</span></p></div>
    <div><p class="label">Guests</p><p>${guestsLabel(booking.guests)}</p></div>
  </div>

  <div>
    ${rows.map(([label, detail, amount]) => `<div class="row"><span>${label}${detail ? ` <span class="muted">${detail}</span>` : ''}</span><span>${amount}</span></div>`).join('')}
    <div class="row total"><span>Total paid (demo)</span><span>${money(booking.total)}</span></div>
  </div>

  <footer>
    <p>Issued ${new Date().toLocaleDateString('en-US', { dateStyle: 'long' })}. No payment was taken: this receipt belongs to a demonstration booking and has no accounting value.</p>
    <p>Booked ${booking.createdAt ? new Date(booking.createdAt).toLocaleString('en-US') : 'in this demo'} · USD</p>
  </footer>
</div></body></html>`
}

/** Generates the receipt client-side and hands it to the browser as a file. */
export function downloadReceipt(booking) {
  const blob = new Blob([receiptHtml(booking)], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `StayNest-receipt-${booking.reference}.html`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 5000)
  toast('Demo receipt downloaded.')
}

/* ------------------------------------------------------------------ misc */

export function emptyState({ title, copy, primary, secondary }) {
  return `<div class="rounded-card border border-dashed border-line bg-white/60 p-8 text-center sm:p-12">
    <span class="inline-flex h-12 w-12 items-center justify-center rounded-full bg-sand text-moss">${icon('luggage', { cls: 'h-6 w-6' })}</span>
    <h3 class="display-3 mt-4">${escapeHtml(title)}</h3>
    <p class="mx-auto mt-2 max-w-[46ch] text-sm leading-relaxed text-muted">${escapeHtml(copy)}</p>
    <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
      ${primary || ''}
      ${secondary || ''}
    </div>
  </div>`
}

/** Reads `?c=` for messages and `?ref=` for trips. */
export function currentParam(key) {
  return readQuery()[key] || ''
}

export function conversationCount() {
  return getConversations().length
}

export function hostLine(listing) {
  if (!listing) return ''
  return `${rating(listing.rating)} · ${listing.reviewCount} reviews`
}
