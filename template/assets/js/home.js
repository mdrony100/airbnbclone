/**
 * Homepage: featured stays, destination grid, search bar.
 */

import { LISTINGS, destinationsWithPhotos } from './data.js'
import { listingCard, destinationTile } from './components.js'
import { initSearchBar } from './searchbar.js'
import { observeReveals } from './ui.js'

const featured = LISTINGS.filter((l) => l.featured).slice(0, 4)
const featuredHost = document.querySelector('[data-featured]')
if (featuredHost) {
  featuredHost.innerHTML = featured.map((l) => listingCard(l)).join('')
}

const destinationHost = document.querySelector('[data-destinations]')
if (destinationHost) {
  destinationHost.innerHTML = destinationsWithPhotos()
    .map((d) => `<div class="reveal">${destinationTile(d)}</div>`)
    .join('')
}

initSearchBar()
observeReveals()
