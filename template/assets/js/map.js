/**
 * Mock map. Draws a simplified US outline and places a clickable price marker for
 * every result, positioned from the listing's latitude and longitude.
 *
 * The container is locked to the map's aspect ratio, so percentage positioning of
 * the HTML markers lines up exactly with the SVG underneath at every width.
 */

import { MAP_VIEWBOX, US_STATES, projectToMap } from './usmap.js'
import { escapeHtml, money } from './utils.js'

const STATE_PATHS = US_STATES.map(
  ([code, d]) => `<path d="${d}" fill="#F7F2E9" stroke="#DFD6C9" stroke-width="1.1" data-state="${code}"></path>`,
).join('')

/** Map SVG, sized to the container. */
export function mapSvg() {
  return `<svg viewBox="${MAP_VIEWBOX}" preserveAspectRatio="none" class="absolute inset-0 h-full w-full" role="img"
    aria-label="Illustrative map of the United States showing stay locations">
    <g>${STATE_PATHS}</g>
  </svg>`
}

/**
 * Renders markers for `listings` into `host`.
 * `onSelect(listing)` fires on click or keyboard activation.
 */
export function renderMap(host, listings, { activeId = null, onSelect = null } = {}) {
  if (!host) return
  const markers = listings
    .map((listing) => {
      const { x, y } = projectToMap(listing.lat, listing.lng)
      const active = listing.id === activeId
      return `<button type="button"
        class="map-marker ${active ? '' : ''}"
        style="left:${(x / 10).toFixed(2)}%;top:${(y / 5.427).toFixed(2)}%"
        data-marker="${escapeHtml(listing.id)}"
        data-active="${active}"
        aria-label="${escapeHtml(listing.title)}, ${money(listing.price)} per night">
        ${money(listing.price)}
      </button>`
    })
    .join('')

  host.innerHTML = `${mapSvg()}<div class="absolute inset-0">${markers}</div>`

  if (onSelect) {
    host.querySelectorAll('[data-marker]').forEach((marker) => {
      marker.addEventListener('click', () => {
        const listing = listings.find((l) => l.id === marker.getAttribute('data-marker'))
        if (listing) onSelect(listing)
      })
    })
  }
}

/** Highlights one marker without re-rendering the whole map. */
export function setActiveMarker(host, id) {
  if (!host) return
  host.querySelectorAll('[data-marker]').forEach((marker) => {
    marker.setAttribute('data-active', String(marker.getAttribute('data-marker') === id))
  })
}
