/**
 * My trips: Upcoming / Past / Cancelled. The active view lives in `?view=` so a
 * reload or a shared link keeps it, and cancelling a booking re-renders in place.
 */

import { emptyState, initDashboard, onRefresh, tripCard } from './dashboard.js'
import { cancelledBookings, pastBookings, upcomingBookings } from './store.js'
import { readQuery, writeQuery } from './utils.js'

const VIEWS = [
  { key: 'upcoming', label: 'Upcoming', get: upcomingBookings },
  { key: 'past', label: 'Past', get: pastBookings },
  { key: 'cancelled', label: 'Cancelled', get: cancelledBookings },
]

const session = initDashboard()

if (session) {
  render()
  onRefresh(render)
}

function activeView() {
  const requested = readQuery().view
  return VIEWS.some((v) => v.key === requested) ? requested : 'upcoming'
}

function render() {
  const active = activeView()
  renderTabs(active)
  renderList(active)
}

function renderTabs(active) {
  const host = document.querySelector('[data-tabs]')
  if (!host) return
  host.innerHTML = VIEWS.map((view) => {
    const count = view.get().length
    const isActive = view.key === active
    return `<button type="button" role="tab" class="dash-tab" data-tab="${view.key}"
      data-active="${isActive}" aria-selected="${isActive}" aria-controls="trips-panel">
      ${view.label}
      <span class="ml-1.5 text-xs ${isActive ? 'text-paper/60' : 'text-muted'}">${count}</span>
    </button>`
  }).join('')

  host.querySelectorAll('[data-tab]').forEach((button) => {
    button.addEventListener('click', () => {
      writeQuery({ view: button.getAttribute('data-tab') })
      render()
    })
  })
}

function renderList(active) {
  const view = VIEWS.find((v) => v.key === active)
  const bookings = view.get()
  const host = document.querySelector('[data-trips]')
  const summary = document.querySelector('[data-trips-summary]')

  if (summary) {
    summary.textContent = bookings.length
      ? `${bookings.length} ${view.label.toLowerCase()} ${bookings.length === 1 ? 'trip' : 'trips'}.`
      : `No ${view.label.toLowerCase()} trips.`
  }
  if (!host) return

  if (!bookings.length) {
    const copy = {
      upcoming:
        'Book a stay and it appears here with dates, the host conversation and a downloadable receipt.',
      past: 'Finished trips collect here, with the receipt and the host thread still available.',
      cancelled: 'Cancelled bookings move here so you keep the reference and refund amount.',
    }[active]

    host.innerHTML = emptyState({
      title:
        active === 'upcoming'
          ? 'Nothing coming up'
          : active === 'past'
            ? 'No past trips yet'
            : 'No cancelled trips',
      copy,
      primary: active === 'upcoming' ? '<a href="search.html" class="btn-primary btn-sm">Find a stay</a>' : '',
      secondary:
        active === 'upcoming'
          ? '<button type="button" class="btn-ghost btn-sm" data-load-samples>Load sample trips</button>'
          : '',
    })
    return
  }

  host.innerHTML = bookings.map((booking) => tripCard(booking)).join('')
}
