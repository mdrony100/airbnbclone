/**
 * Search results: filtering, sorting, active-filter chips, empty state and map.
 *
 * All state lives in the query string, so a filtered view can be shared, reloaded
 * or reached with the back button. Filtering happens against the mock data in
 * data.js; a real API would receive the same parameters.
 */

import { AMENITIES, DESTINATIONS, LISTINGS, PROPERTY_TYPES, typeLabel } from './data.js'
import { listingCard } from './components.js'
import { initSearchBar } from './searchbar.js'
import { renderMap, setActiveMarker } from './map.js'
import { closeDialog, observeReveals, openDialog, toast } from './ui.js'
import {
  escapeHtml,
  formatRange,
  guestsLabel,
  isValidISO,
  money,
  nightsBetween,
  prefersReducedMotion,
  readQuery,
  todayISO,
  writeQuery,
} from './utils.js'
import { validateStay } from './store.js'

const MAX_PRICE = 800
const MIN_PRICE = 200

const DEFAULTS = {
  destination: '',
  checkin: '',
  checkout: '',
  guests: '2',
  types: '',
  max: '',
  beds: '',
  amen: '',
  sort: 'recommended',
  map: '',
}

const els = {
  results: document.querySelector('[data-results]'),
  empty: document.querySelector('[data-empty]'),
  heading: document.querySelector('[data-heading]'),
  summary: document.querySelector('[data-summary]'),
  chips: document.querySelector('[data-active-filters]'),
  suggestions: document.querySelector('[data-suggestions]'),
  sort: document.querySelector('[data-sort]'),
  desktop: document.querySelector('[data-filters-desktop]'),
  mobile: document.querySelector('[data-filters-mobile]'),
  filterCount: document.querySelector('[data-filter-count]'),
  mapPanel: document.querySelector('[data-map-panel]'),
  mapHost: document.querySelector('[data-map-host]'),
  mapToggle: document.querySelector('[data-toggle-map]'),
  mapLabel: document.querySelector('[data-map-label]'),
}

/** Normalise whatever is in the URL into a usable state object. */
function initialState() {
  const query = { ...DEFAULTS, ...readQuery() }
  const today = todayISO()
  if (!isValidISO(query.checkin) || query.checkin < today) query.checkin = ''
  if (!isValidISO(query.checkout) || (query.checkin && query.checkout <= query.checkin)) {
    query.checkout = ''
    if (!query.checkin) query.checkout = ''
  }
  const guests = Number(query.guests)
  query.guests = String(Number.isFinite(guests) && guests > 0 ? Math.min(10, Math.round(guests)) : 2)
  if (query.destination && !DESTINATIONS.some((d) => d.slug === query.destination)) query.destination = ''
  if (!['recommended', 'price-asc', 'price-desc', 'rating', 'reviews'].includes(query.sort)) query.sort = 'recommended'
  if (query.max && !(Number(query.max) >= MIN_PRICE && Number(query.max) < MAX_PRICE)) query.max = ''
  if (query.beds && !['1', '2', '3'].includes(query.beds)) query.beds = ''
  return query
}

let state = initialState()

/* ------------------------------------------------------------- filtering */

function listValue(key) {
  return state[key] ? state[key].split(',').filter(Boolean) : []
}

function activeFilterCount() {
  let count = 0
  if (state.destination) count++
  if (state.checkin && state.checkout) count++
  if (state.types) count += listValue('types').length
  if (state.max) count++
  if (state.beds) count++
  if (state.amen) count += listValue('amen').length
  return count
}

function matches(listing) {
  const guests = Number(state.guests) || 1
  const types = listValue('types')
  const amenities = listValue('amen')
  const maxPrice = Number(state.max) || 0
  const beds = Number(state.beds) || 0

  if (state.destination && listing.destination !== state.destination) return false
  if (listing.guests < guests) return false
  if (types.length && !types.includes(listing.type)) return false
  if (maxPrice && listing.price > maxPrice) return false
  if (beds && listing.bedrooms < beds) return false
  if (amenities.length && !amenities.every((a) => listing.amenities.includes(a))) return false

  if (state.checkin && state.checkout) {
    const check = validateStay(listing, {
      checkIn: state.checkin,
      checkOut: state.checkout,
      guests: listing.guests,
    })
    if (!check.ok) return false
  }
  return true
}

function sortListings(list) {
  const out = [...list]
  switch (state.sort) {
    case 'price-asc':
      return out.sort((a, b) => a.price - b.price)
    case 'price-desc':
      return out.sort((a, b) => b.price - a.price)
    case 'rating':
      return out.sort((a, b) => b.rating - a.rating)
    case 'reviews':
      return out.sort((a, b) => b.reviewCount - a.reviewCount)
    default:
      return out.sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1
        return b.rating - a.rating
      })
  }
}

/* ---------------------------------------------------------------- render */

function renderSummary(count) {
  const destination = DESTINATIONS.find((d) => d.slug === state.destination)
  if (els.heading) {
    els.heading.textContent = destination
      ? `Stays in ${destination.name}, ${destination.state}`
      : 'All stays in the United States'
  }
  if (!els.summary) return
  const parts = []
  if (state.checkin && state.checkout) {
    const nights = nightsBetween(state.checkin, state.checkout)
    parts.push(`${formatRange(state.checkin, state.checkout)} · ${nights} ${nights === 1 ? 'night' : 'nights'}`)
  } else {
    parts.push('Flexible dates')
  }
  parts.push(guestsLabel(Number(state.guests) || 1))
  parts.push(`${count} ${count === 1 ? 'stay' : 'stays'}`)
  els.summary.textContent = parts.join(' · ')
}

function chip(label, onRemove) {
  return `<span class="chip chip-active">
    ${escapeHtml(label)}
    <button type="button" class="ml-0.5 rounded-full p-0.5 hover:bg-white/20" aria-label="Remove filter: ${escapeHtml(label)}" data-remove="${onRemove}">
      <svg viewBox="0 0 24 24" class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"></path></svg>
    </button>
  </span>`
}

function renderChips() {
  if (!els.chips) return
  const items = []
  const destination = DESTINATIONS.find((d) => d.slug === state.destination)
  if (destination) items.push(chip(`${destination.name}, ${destination.state}`, 'destination'))
  if (state.checkin && state.checkout) items.push(chip(formatRange(state.checkin, state.checkout), 'dates'))
  listValue('types').forEach((t) => items.push(chip(typeLabel(t), `type:${t}`)))
  if (state.max) items.push(chip(`Under ${money(state.max)}`, 'max'))
  if (state.beds) items.push(chip(`${state.beds}+ bedrooms`, 'beds'))
  listValue('amen').forEach((a) => {
    const meta = AMENITIES.find((x) => x.id === a)
    items.push(chip(meta ? meta.label : a, `amen:${a}`))
  })

  els.chips.innerHTML = items.length
    ? items.join('') +
      `<button type="button" class="ml-1 text-xs font-medium text-muted underline decoration-line underline-offset-4 hover:text-ink" data-clear-filters>Clear all</button>`
    : ''
  els.chips.hidden = items.length === 0

  if (els.filterCount) {
    const count = activeFilterCount()
    els.filterCount.textContent = String(count)
    els.filterCount.hidden = count === 0
  }
}

function renderResults(list) {
  if (!els.results) return
  els.results.innerHTML = list.map((l) => listingCard(l)).join('')
  els.results.hidden = list.length === 0
  if (els.empty) els.empty.hidden = list.length > 0
  observeReveals(els.results)

  if (els.suggestions) {
    els.suggestions.innerHTML = DESTINATIONS.slice(0, 6)
      .map(
        (d) =>
          `<a class="chip" href="search.html?destination=${d.slug}">${escapeHtml(d.name)}, ${escapeHtml(d.state)}</a>`,
      )
      .join('')
  }
}

function renderMapIfOpen(list) {
  if (!els.mapPanel || !els.mapHost) return
  if (!state.map) {
    els.mapPanel.hidden = true
    return
  }
  els.mapPanel.hidden = false
  renderMap(els.mapHost, list, {
    onSelect: (listing) => selectListing(listing.id),
  })
  if (els.mapToggle) els.mapToggle.setAttribute('aria-pressed', 'true')
  if (els.mapLabel) els.mapLabel.textContent = 'Hide map'
}

/* ---------------------------------------------------------------- filters */

function filterMarkup(prefix) {
  const types = listValue('types')
  const amenities = listValue('amen')
  const popular = ['wifi', 'kitchen', 'hot_tub', 'fireplace', 'pool', 'pets', 'sauna', 'ev']
  const priceValue = state.max || MAX_PRICE

  return `
  <div class="flex items-center justify-between">
    <h2 class="font-display text-lg">Filters</h2>
    <button type="button" class="text-xs font-medium text-muted underline decoration-line underline-offset-4 hover:text-ink" data-clear-filters>Clear all</button>
  </div>

  <fieldset class="mt-6 border-t border-line pt-5">
    <legend class="field-label">Price per night</legend>
    <div class="mt-2 flex items-center justify-between text-sm">
      <span class="text-muted">${money(MIN_PRICE)}</span>
      <output class="font-semibold" data-price-out for="${prefix}-price">${state.max ? `Up to ${money(state.max)}` : 'Any price'}</output>
    </div>
    <input type="range" id="${prefix}-price" min="${MIN_PRICE}" max="${MAX_PRICE}" step="10" value="${priceValue}"
      data-filter="max" class="mt-3 w-full cursor-pointer accent-coral" aria-label="Maximum nightly price">
  </fieldset>

  <fieldset class="mt-6 border-t border-line pt-5">
    <legend class="field-label">Property type</legend>
    <div class="mt-2 space-y-0.5">
      ${PROPERTY_TYPES.map(
        (t) => `<label class="check">
          <input type="checkbox" value="${t.id}" data-filter="type" ${types.includes(t.id) ? 'checked' : ''}>
          <span>${t.label}</span>
        </label>`,
      ).join('')}
    </div>
  </fieldset>

  <fieldset class="mt-6 border-t border-line pt-5">
    <legend class="field-label">Bedrooms</legend>
    <div class="mt-2 flex flex-wrap gap-2">
      ${['', '1', '2', '3']
        .map(
          (b) => `<label class="chip cursor-pointer ${state.beds === b ? 'chip-active' : ''}">
            <input type="radio" name="${prefix}-beds" value="${b}" data-filter="beds" class="sr-only" ${state.beds === b ? 'checked' : ''}>
            ${b ? `${b}+` : 'Any'}
          </label>`,
        )
        .join('')}
    </div>
  </fieldset>

  <fieldset class="mt-6 border-t border-line pt-5">
    <legend class="field-label">Amenities</legend>
    <div class="mt-2 space-y-0.5">
      ${popular
        .map((id) => {
          const meta = AMENITIES.find((a) => a.id === id)
          return `<label class="check">
            <input type="checkbox" value="${id}" data-filter="amenity" ${amenities.includes(id) ? 'checked' : ''}>
            <span>${meta ? meta.label : id}</span>
          </label>`
        })
        .join('')}
    </div>
  </fieldset>

  <p class="mt-6 border-t border-line pt-5 text-xs leading-relaxed text-muted">
    Prices shown are per night before fees and tax. Filters apply instantly to the results.
  </p>`
}

function renderFilters() {
  const html = filterMarkup('f')
  if (els.desktop) els.desktop.innerHTML = html
  if (els.mobile) els.mobile.innerHTML = filterMarkup('m')
}

/** Push state into every filter control (both panels) without rebuilding them. */
function syncFilters() {
  document.querySelectorAll('[data-filter="max"]').forEach((input) => {
    input.value = state.max || MAX_PRICE
    const out = input.parentElement.querySelector('[data-price-out]')
    if (out) out.textContent = state.max ? `Up to ${money(state.max)}` : 'Any price'
  })
  const types = listValue('types')
  document.querySelectorAll('[data-filter="type"]').forEach((input) => {
    input.checked = types.includes(input.value)
  })
  const amenities = listValue('amen')
  document.querySelectorAll('[data-filter="amenity"]').forEach((input) => {
    input.checked = amenities.includes(input.value)
  })
  document.querySelectorAll('[data-filter="beds"]').forEach((input) => {
    input.checked = input.value === state.beds
    const wrapper = input.closest('.chip')
    if (wrapper) wrapper.classList.toggle('chip-active', input.value === state.beds)
  })
  if (els.sort) els.sort.value = state.sort
}

/* ------------------------------------------------------------------ apply */

function apply({ scroll = false } = {}) {
  const list = sortListings(LISTINGS.filter(matches))
  renderSummary(list.length)
  renderChips()
  renderResults(list)
  renderMapIfOpen(list)
  syncFilters()
  writeQuery(state)
  if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' })
}

function selectListing(id) {
  setActiveMarker(els.mapHost, id)
  const card = els.results?.querySelector(`[data-card="${id}"]`)
  if (!card) return
  card.scrollIntoView({ behavior: 'smooth', block: 'center' })
  if (!prefersReducedMotion()) {
    card.animate?.(
      [
        { boxShadow: '0 0 0 0 rgba(196,71,47,0)' },
        { boxShadow: '0 0 0 4px rgba(196,71,47,.55)' },
        { boxShadow: '0 0 0 0 rgba(196,71,47,0)' },
      ],
      { duration: 1600, easing: 'ease-out' },
    )
  }
}

/* ----------------------------------------------------------------- events */

function bindFilterPanel(panel) {
  if (!panel) return
  panel.addEventListener('change', (event) => {
    const input = event.target.closest('[data-filter]')
    if (!input) return
    const key = input.getAttribute('data-filter')

    if (key === 'max') {
      state.max = Number(input.value) >= MAX_PRICE ? '' : input.value
    } else if (key === 'type') {
      const types = new Set(listValue('types'))
      if (input.checked) types.add(input.value)
      else types.delete(input.value)
      state.types = [...types].join(',')
    } else if (key === 'amenity') {
      const amenities = new Set(listValue('amen'))
      if (input.checked) amenities.add(input.value)
      else amenities.delete(input.value)
      state.amen = [...amenities].join(',')
    } else if (key === 'beds') {
      state.beds = input.value
    }
    apply()
  })

  panel.addEventListener('input', (event) => {
    const input = event.target.closest('[data-filter="max"]')
    if (!input) return
    const out = input.parentElement.querySelector('[data-price-out]')
    if (out) {
      out.textContent = Number(input.value) >= MAX_PRICE ? 'Any price' : `Up to ${money(input.value)}`
    }
  })
}

function bindChipRemoval() {
  document.addEventListener('click', (event) => {
    const remove = event.target.closest('[data-remove]')
    if (!remove) return
    const key = remove.getAttribute('data-remove')
    if (key === 'destination') state.destination = ''
    else if (key === 'dates') {
      state.checkin = ''
      state.checkout = ''
      const bar = document.querySelector('[data-searchbar]')
      if (bar) {
        bar.querySelector('#sb-checkin').value = ''
        bar.querySelector('#sb-checkout').value = ''
      }
    } else if (key === 'max') state.max = ''
    else if (key === 'beds') state.beds = ''
    else if (key.startsWith('type:')) {
      state.types = listValue('types').filter((t) => t !== key.slice(5)).join(',')
    } else if (key.startsWith('amen:')) {
      state.amen = listValue('amen').filter((a) => a !== key.slice(5)).join(',')
    }
    apply()
  })
}

function bindGlobalControls() {
  if (els.sort) {
    els.sort.addEventListener('change', () => {
      state.sort = els.sort.value
      apply()
    })
  }

  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-clear-filters]')) {
      const keep = { guests: state.guests, sort: state.sort, map: state.map }
      state = { ...DEFAULTS, ...keep }
      const bar = document.querySelector('[data-searchbar]')
      if (bar) {
        bar.querySelector('#sb-destination').value = ''
        bar.querySelector('#sb-checkin').value = ''
        bar.querySelector('#sb-checkout').value = ''
      }
      apply()
      toast('Filters cleared.')
      return
    }

    if (event.target.closest('[data-open-filters]')) {
      openDialog('filters-dialog')
      return
    }

    if (event.target.closest('[data-apply-filters]')) {
      closeDialog('filters-dialog')
      apply()
      return
    }

    if (event.target.closest('[data-toggle-map]')) {
      state.map = state.map ? '' : '1'
      apply()
      if (state.map) toast('Markers are clickable. Selecting one highlights its stay.')
    }
  })
}

/* Cards and markers point at each other in both directions. */
function bindCardMarkerLink() {
  if (!els.results) return
  const highlight = (event) => {
    if (!state.map) return
    const card = event.target.closest('[data-card]')
    if (card) setActiveMarker(els.mapHost, card.getAttribute('data-card'))
  }
  els.results.addEventListener('mouseover', highlight)
  els.results.addEventListener('focusin', highlight)
}

/* ------------------------------------------------------------------- boot */

renderFilters()
bindFilterPanel(els.desktop)
bindFilterPanel(els.mobile)
bindChipRemoval()
bindGlobalControls()
bindCardMarkerLink()

initSearchBar({
  syncQuery: true,
  onSubmit: (values) => {
    state.destination = values.destination
    state.checkin = values.checkin
    state.checkout = values.checkout
    state.guests = values.guests
    apply({ scroll: true })
  },
})

apply()

// Keep the map and the search bar honest when the user navigates with history.
window.addEventListener('popstate', () => {
  state = initialState()
  apply()
})
