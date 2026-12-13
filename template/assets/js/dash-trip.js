/**
 * One trip: dates, guests, itemised price, reference, host thread, receipt and
 * cancellation. Everything is read fresh from storage on every render, so the
 * status change after a cancellation shows immediately.
 */

import { getListing, photosFor, typeLabel } from './data.js'
import { avatar } from './components.js'
import {
  currentParam,
  downloadReceipt,
  emptyState,
  initDashboard,
  messageHref,
  onRefresh,
  statusOf,
  tripMeta,
} from './dashboard.js'
import { cancelBooking, cancellationTerms, getBookingByReference } from './store.js'
import { closeDialog, openDialog, toast } from './ui.js'
import {
  escapeHtml,
  formatLong,
  formatRange,
  guestsLabel,
  icon,
  money,
  nightsLabel,
  rating,
} from './utils.js'

const session = initDashboard()

if (session) {
  if (!currentParam('ref')) {
    window.location.replace('trips.html')
  } else {
    render()
    onRefresh(render)
    bindCancel()
  }
}

function currentBooking() {
  return getBookingByReference(currentParam('ref'))
}

function render() {
  const booking = currentBooking()
  const root = document.querySelector('[data-trip-root]')
  if (!root) return

  if (!booking) {
    document.title = 'Trip not found — StayNest'
    root.innerHTML = emptyState({
      title: 'We could not find that trip',
      copy: 'The reference may be mistyped, or the booking was cleared from this browser. You can look a reference up again from the confirmation screen.',
      primary: '<a href="trips.html" class="btn-primary btn-sm">Back to my trips</a>',
      secondary: '<a href="confirmation.html" class="btn-ghost btn-sm">Find a booking</a>',
    })
    return
  }

  const listing = getListing(booking.listingId)
  const photo = listing ? photosFor(listing)[0] : ''
  const status = statusOf(booking)
  const terms = cancellationTerms(booking)
  const isUpcoming = status.bucket === 'upcoming'
  const isPast = status.bucket === 'past'
  const isCancelled = status.bucket === 'cancelled'

  document.title = `${booking.listingTitle} · ${booking.reference} — StayNest`

  root.innerHTML = `
    <header>
      <div class="flex flex-wrap items-center gap-2">
        <span class="status-pill ${status.cls}">${status.label}</span>
        <span class="text-xs uppercase tracking-wide text-muted">Reference ${escapeHtml(booking.reference)}</span>
      </div>
      <h1 class="display-2 mt-2">${escapeHtml(booking.listingTitle)}</h1>
      <p class="mt-1.5 text-sm text-muted">
        ${listing ? `${escapeHtml(listing.city)}, ${escapeHtml(listing.state)} · ${escapeHtml(typeLabel(listing.type))}` : 'United States'}
        · ${escapeHtml(formatRange(booking.checkIn, booking.checkOut))}
      </p>
    </header>

    ${
      isCancelled
        ? `<div class="mt-5 flex items-start gap-3 rounded-card border border-coral/30 bg-coral-soft p-4 text-sm">
            <span class="mt-0.5 text-coral-dark">${icon('info', { cls: 'h-5 w-5' })}</span>
            <div>
              <p class="font-semibold text-ink">Cancelled ${booking.cancelledAt ? formatLong(booking.cancelledAt.slice(0, 10)) : ''}</p>
              <p class="mt-1 text-ink/70">${money(booking.refundAmount || 0)} would have been refunded under the demo policy. No money moved.</p>
            </div>
          </div>`
        : ''
    }

    <div class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <div class="space-y-4">
        <div class="card overflow-hidden">
          <div class="relative h-44 bg-sand sm:h-56">
            ${photo ? `<img src="${photo}" alt="" width="1400" height="1050" class="h-full w-full object-cover">` : ''}
          </div>
          <div class="p-5">
            <h2 class="display-3">Your stay</h2>
            <dl class="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt class="field-label">Check-in</dt>
                <dd class="mt-0.5 font-medium">${formatLong(booking.checkIn)}</dd>
                <dd class="text-xs text-muted">from ${escapeHtml(listing?.checkIn || '4:00 PM')}</dd>
              </div>
              <div>
                <dt class="field-label">Check-out</dt>
                <dd class="mt-0.5 font-medium">${formatLong(booking.checkOut)}</dd>
                <dd class="text-xs text-muted">by ${escapeHtml(listing?.checkOut || '11:00 AM')}</dd>
              </div>
              <div>
                <dt class="field-label">Nights</dt>
                <dd class="mt-0.5 font-medium">${nightsLabel(booking.nights)}</dd>
              </div>
              <div>
                <dt class="field-label">Guests</dt>
                <dd class="mt-0.5 font-medium">${guestsLabel(booking.guests)}</dd>
              </div>
              <div class="sm:col-span-2">
                <dt class="field-label">Booked by</dt>
                <dd class="mt-0.5 font-medium">${escapeHtml(booking.guestName)}</dd>
                <dd class="text-xs text-muted">${escapeHtml(booking.guestEmail)}</dd>
              </div>
              ${
                booking.guestNotes
                  ? `<div class="sm:col-span-2"><dt class="field-label">Note to host</dt><dd class="mt-0.5 text-muted">${escapeHtml(booking.guestNotes)}</dd></div>`
                  : ''
              }
            </dl>
          </div>
        </div>

        <div class="card p-5">
          <h2 class="display-3">Price details</h2>
          <div class="mt-4 space-y-2.5 text-sm">
            <div class="flex justify-between gap-3"><span class="text-muted">${money(booking.nightlyRate)} × ${nightsLabel(booking.nights)}</span><span>${money(booking.subtotal)}</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted">Cleaning fee</span><span>${money(booking.cleaningFee)}</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted">Service fee</span><span>${money(booking.serviceFee)}</span></div>
            <div class="flex justify-between gap-3"><span class="text-muted">Lodging tax</span><span>${money(booking.taxes)}</span></div>
            <div class="flex justify-between gap-3 border-t border-line pt-3 text-base font-semibold"><span>Total</span><span>${money(booking.total)}</span></div>
            ${
              isCancelled
                ? `<div class="flex justify-between gap-3 text-coral-dark"><span>Refunded (demo)</span><span>−${money(booking.refundAmount || 0)}</span></div>`
                : ''
            }
          </div>
          <p class="mt-3 text-xs text-muted">Paid with the demo checkout. No card was charged and no payment record exists.</p>
        </div>

        ${
          listing
            ? `<div class="card p-5">
                <h2 class="display-3">Your host</h2>
                <div class="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div class="flex items-center gap-3">
                    ${avatar(listing.host.initials, { cls: 'h-12 w-12 text-sm' })}
                    <div>
                      <p class="text-sm font-semibold">${escapeHtml(listing.host.name)}</p>
                      <p class="text-xs text-muted">${listing.host.superhost ? 'Superhost · ' : ''}${rating(listing.rating)} from ${listing.reviewCount} reviews</p>
                    </div>
                  </div>
                  <div class="flex flex-wrap gap-2">
                    <a href="${messageHref(booking.listingId)}" class="btn-ghost btn-sm">${icon('message', { cls: 'h-4 w-4' })} Message host</a>
                    <a href="host.html?host=${encodeURIComponent(listing.host.id)}" class="btn-quiet btn-sm">Host profile</a>
                  </div>
                </div>
              </div>`
            : ''
        }

        <div class="card p-5">
          <h2 class="display-3">Cancellation policy</h2>
          <p class="mt-3 text-sm text-muted">${escapeHtml(terms.note)}</p>
          ${
            isUpcoming
              ? `<p class="mt-3 rounded-xl bg-sand/70 px-3 py-2 text-sm">
                  <strong class="font-semibold">If you cancel now:</strong> ${escapeHtml(terms.label.toLowerCase())}${terms.refund ? ` · ${money(terms.refund)} back` : ' · no refund'}
                </p>`
              : ''
          }
        </div>
      </div>

      <aside class="space-y-4 lg:sticky lg:top-24" aria-label="Trip actions">
        <div class="card p-5">
          <p class="field-label">Trip summary</p>
          <p class="mt-2 font-display text-xl">${escapeHtml(formatRange(booking.checkIn, booking.checkOut))}</p>
          <p class="mt-1 text-sm text-muted">${escapeHtml(tripMeta(booking))}</p>
          <p class="mt-4 flex items-baseline justify-between gap-2 border-t border-line pt-4 text-sm">
            <span class="text-muted">Total</span>
            <span class="text-base font-semibold">${money(booking.total)}</span>
          </p>

          <div class="mt-5 space-y-2">
            <button type="button" class="btn-primary btn-block" data-receipt>${icon('download', { cls: 'h-4 w-4' })} Download receipt</button>
            <a href="${messageHref(booking.listingId)}" class="btn-ghost btn-block">Message host</a>
            ${
              listing
                ? `<a href="property.html?id=${encodeURIComponent(listing.id)}" class="btn-quiet btn-block">${isPast ? 'Book again' : 'View the listing'}</a>`
                : ''
            }
          </div>

          ${
            isUpcoming
              ? `<div class="mt-4 border-t border-line pt-4">
                  <button type="button" class="btn w-full rounded-pill px-4 py-2.5 text-sm font-medium text-coral-dark transition hover:bg-coral-soft" data-cancel>
                    Cancel booking
                  </button>
                </div>`
              : ''
          }
        </div>

        <div class="rounded-card border border-line bg-sand/40 p-4 text-xs leading-relaxed text-muted">
          <p class="font-semibold text-ink">About this record</p>
          <p class="mt-1">Stored in this browser as a demo booking. Phase 3 moves it to the Laravel API with the same fields.</p>
          <a href="confirmation.html?ref=${encodeURIComponent(booking.reference)}" class="link mt-2 inline-block">Open the confirmation page</a>
        </div>
      </aside>
    </div>`

  root.querySelector('[data-receipt]')?.addEventListener('click', () => downloadReceipt(booking))

  const cancelButton = root.querySelector('[data-cancel]')
  if (cancelButton) {
    cancelButton.addEventListener('click', () => {
      const dialog = document.getElementById('cancel-dialog')
      if (!dialog) return
      const fresh = currentBooking()
      const freshTerms = cancellationTerms(fresh)
      document.querySelector('[data-cancel-intro]').textContent =
        `${fresh.listingTitle}, ${formatRange(fresh.checkIn, fresh.checkOut)}. This cannot be undone in the demo, but you can always book the stay again.`
      document.querySelector('[data-cancel-terms]').innerHTML = `
        <p class="text-sm font-semibold">${escapeHtml(freshTerms.label)}</p>
        <p class="mt-1 text-sm text-muted">${escapeHtml(freshTerms.note)}</p>
        <p class="mt-3 flex items-baseline justify-between gap-2 border-t border-line pt-3 text-sm">
          <span class="text-muted">Refund under the demo policy</span>
          <span class="font-semibold">${money(freshTerms.refund)}</span>
        </p>`
      openDialog(dialog)
    })
  }
}

function bindCancel() {
  const dialog = document.getElementById('cancel-dialog')
  dialog?.querySelector('[data-confirm-cancel]')?.addEventListener('click', () => {
    const booking = currentBooking()
    if (!booking) return
    const updated = cancelBooking(booking.reference)
    closeDialog(dialog)
    if (updated) {
      toast('Booking cancelled. It now sits in the Cancelled view.')
      // The URL keeps the same reference; the page now shows the cancelled state.
      render()
    }
  })
}
