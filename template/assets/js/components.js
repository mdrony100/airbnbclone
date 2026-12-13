/**
 * Shared HTML fragments. Pure string builders, no side effects, so the same
 * markup is used by the home page, search results, saved drawer and host page.
 */

import { escapeHtml, icon, money, rating } from './utils.js'
import { isSaved } from './store.js'
import { amenity, photosFor, typeLabel } from './data.js'

export function saveButton(listing, { size = 'h-9 w-9', floating = true } = {}) {
  const saved = isSaved(listing.id)
  const cls = floating ? `heart ${size}` : `icon-btn ${size}`
  return `<button type="button" class="${cls}" data-save="${escapeHtml(listing.id)}"
    aria-pressed="${saved}" aria-label="${saved ? 'Remove' : 'Save'} ${escapeHtml(listing.title)}">
    ${icon('heart', { cls: 'h-[18px] w-[18px]', filled: saved })}
  </button>`
}

export function ratingRow(listing, { compact = false } = {}) {
  return `<span class="inline-flex items-center gap-1 text-sm text-ink">
    ${icon('star', { cls: 'h-3.5 w-3.5 fill-coral text-coral' })}
    <span class="font-semibold">${rating(listing.rating)}</span>
    ${compact ? '' : `<span class="text-muted">(${listing.reviewCount})</span>`}
  </span>`
}

/** Search-result / saved / host listing card. */
export function listingCard(listing, { reveal = true } = {}) {
  const href = `property.html?id=${encodeURIComponent(listing.id)}`
  const photo = photosFor(listing)[0]
  return `<article class="stay-card group ${reveal ? 'reveal' : ''}" data-card="${escapeHtml(listing.id)}">
    <div class="stay-media">
      <a href="${href}" class="block h-full w-full" tabindex="-1" aria-hidden="true">
        <img src="${photo}" alt="" width="1400" height="1050" loading="lazy" decoding="async">
      </a>
      ${saveButton(listing)}
    </div>
    <div class="flex items-start justify-between gap-3 pt-3.5">
      <div class="min-w-0">
        <h3 class="stay-title">
          <a href="${href}" class="link-plain">${escapeHtml(listing.title)}</a>
        </h3>
        <p class="mt-1 text-sm text-muted">${escapeHtml(listing.city)}, ${escapeHtml(listing.state)}</p>
        <p class="mt-0.5 text-sm text-muted">${typeLabel(listing.type)} · sleeps ${listing.guests} · ${listing.bedrooms} bd · ${listing.baths} ba</p>
      </div>
      ${ratingRow(listing)}
    </div>
    <p class="mt-2.5 text-sm">
      <span class="font-semibold">${money(listing.price)}</span>
      <span class="text-muted">night</span>
    </p>
  </article>`
}

/** Compact horizontal card used in the saved drawer and checkout summary. */
export function listingRow(listing, { removeLabel = 'Remove' } = {}) {
  const photo = photosFor(listing)[0]
  return `<li class="flex items-center gap-3 py-3" data-saved-row="${escapeHtml(listing.id)}">
    <a href="property.html?id=${encodeURIComponent(listing.id)}" class="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-sand">
      <img src="${photo}" alt="" width="1400" height="1050" loading="lazy" class="h-full w-full object-cover">
    </a>
    <div class="min-w-0 flex-1">
      <a href="property.html?id=${encodeURIComponent(listing.id)}" class="block truncate text-sm font-semibold link-plain">${escapeHtml(listing.title)}</a>
      <p class="truncate text-xs text-muted">${escapeHtml(listing.city)}, ${escapeHtml(listing.state)}</p>
      <p class="mt-0.5 text-xs text-muted">${money(listing.price)} night</p>
    </div>
    <button type="button" class="rounded-pill px-2.5 py-1 text-xs font-medium text-muted transition hover:bg-sand hover:text-ink"
      data-save="${escapeHtml(listing.id)}">${escapeHtml(removeLabel)}</button>
  </li>`
}

function amenityLabel(id) {
  return amenity(id).label
}

export function avatar(initials, { cls = 'h-11 w-11 text-sm' } = {}) {
  return `<span class="inline-flex ${cls} shrink-0 items-center justify-center rounded-full bg-moss font-semibold text-paper" aria-hidden="true">${escapeHtml(initials)}</span>`
}

/** Image tile with a caption overlay, used for the destination grid. */
export function destinationTile(dest, { tall = false } = {}) {
  return `<a href="search.html?destination=${encodeURIComponent(dest.slug)}"
    class="group relative block overflow-hidden rounded-card bg-sand ${tall ? 'aspect-[3/4]' : 'aspect-[4/3]'}">
    <img src="${dest.photo}" alt="" width="1400" height="1050" loading="lazy" decoding="async"
      class="h-full w-full object-cover transition duration-700 ease-gentle group-hover:scale-105">
    <span class="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent"></span>
    <span class="absolute inset-x-0 bottom-0 p-4 text-paper">
      <span class="block font-display text-xl leading-tight">${escapeHtml(dest.name)}</span>
      <span class="mt-0.5 flex items-center justify-between gap-2 text-xs text-paper/80">
        <span>${escapeHtml(dest.state)}</span>
        <span>${dest.count} ${dest.count === 1 ? 'stay' : 'stays'}</span>
      </span>
    </span>
  </a>`
}
