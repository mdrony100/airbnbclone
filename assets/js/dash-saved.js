/**
 * Saved stays. Reads the same `staynest:saved:v1` list as the public site, so a
 * heart tapped on a search result is reflected here and vice versa.
 */

import { getSavedIds } from './store.js'
import { getListing } from './data.js'
import { listingCard } from './components.js'
import { emptyState, initDashboard, onRefresh } from './dashboard.js'
import { prefersReducedMotion } from './utils.js'

const session = initDashboard()

if (session) {
  render()
  onRefresh(render)
  // The heart handler in ui.js owns the data change; this page only reacts.
  window.addEventListener('staynest:saved', onSavedChange)
}

/** Fades the removed tile out before the grid re-flows. */
function onSavedChange(event) {
  const id = event.detail?.id
  const ids = event.detail?.ids || []
  const tile = id && !ids.includes(id) ? document.querySelector(`[data-saved-tile="${id}"]`) : null

  if (tile && !prefersReducedMotion()) {
    tile.style.opacity = '0'
    tile.style.transform = 'scale(.97)'
    window.setTimeout(render, 190)
    return
  }
  render()
}

function render() {
  const ids = getSavedIds()
  const host = document.querySelector('[data-saved-grid]')
  const sub = document.querySelector('[data-saved-sub]')
  if (!host) return

  if (sub) {
    sub.textContent = ids.length
      ? `${ids.length} ${ids.length === 1 ? 'stay' : 'stays'} saved in this browser. Removing one here updates the heart everywhere.`
      : 'Hearts you tap anywhere on StayNest land here.'
  }

  if (!ids.length) {
    host.className = 'mt-7'
    host.innerHTML = emptyState({
      title: 'No saved stays yet',
      copy: 'Tap the heart on any listing and it waits for you here, on this device, even after a reload.',
      primary: '<a href="search.html" class="btn-primary btn-sm">Browse stays</a>',
    })
    return
  }

  host.className = 'mt-7 grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3'
  host.innerHTML = ids
    .map((id) => {
      const listing = getListing(id)
      if (!listing) return ''
      return `<div class="saved-tile transition duration-300 ease-gentle" data-saved-tile="${listing.id}">
        ${listingCard(listing, { reveal: false })}
        <div class="mt-2 flex items-center justify-between gap-3 border-t border-line pt-2">
          <a href="property.html?id=${encodeURIComponent(listing.id)}" class="link text-sm">View listing</a>
          <button type="button" class="rounded-pill px-2.5 py-1 text-xs font-medium text-muted transition hover:bg-sand hover:text-coral-dark"
            data-save="${listing.id}" aria-label="Remove ${listing.title} from saved stays">Remove</button>
        </div>
      </div>`
    })
    .join('')
}
