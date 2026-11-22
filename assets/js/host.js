/**
 * Public host profile: one host from `?host=`, their listings, their guest reviews
 * and a strip of the other hosts in the marketplace.
 */

import { allHosts, getHost, listingsForHost, reviewsFor } from './data.js'
import { avatar, listingCard } from './components.js'
import { escapeHtml, icon, rating, readQuery } from './utils.js'
import { observeReveals } from './ui.js'

const hosts = allHosts()
const requested = readQuery().host
const host = getHost(requested) || hosts[0]
const listings = listingsForHost(host.id)
const avgRating = listings.reduce((sum, l) => sum + l.rating, 0) / (listings.length || 1)
const totalReviews = listings.reduce((sum, l) => sum + l.reviewCount, 0)

document.title = `${host.name} — StayNest host`

/* --------------------------------------------------------------------- hero */

const hero = document.querySelector('[data-host-hero]')
if (hero) {
  hero.innerHTML = `
    <div class="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-5">
        ${avatar(host.initials, { cls: 'h-20 w-20 text-xl' })}
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="display-2">${escapeHtml(host.name)}</h1>
            ${host.superhost ? '<span class="badge bg-moss text-paper">Superhost</span>' : ''}
          </div>
          <p class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span class="inline-flex items-center gap-1.5">${icon('pin', { cls: 'h-4 w-4' })}${escapeHtml(host.livesIn)}</span>
            <span aria-hidden="true">·</span>
            <span>Hosting since ${host.since}</span>
            <span aria-hidden="true">·</span>
            <span class="inline-flex items-center gap-1.5">${icon('star', { cls: 'h-3.5 w-3.5 fill-coral text-coral' })}${rating(avgRating)} average from ${totalReviews} reviews</span>
          </p>
        </div>
      </div>
      <div class="flex flex-wrap gap-3">
        <a href="search.html" class="btn-ghost btn-sm">Browse stays</a>
        <a href="help.html#hosting" class="btn-ink btn-sm">Hosting with StayNest</a>
      </div>
    </div>
    <p class="mt-6 max-w-[62ch] leading-relaxed text-muted">${escapeHtml(host.bio)}</p>`
}

/* ------------------------------------------------------------------ listings */

const listHost = document.querySelector('[data-host-listings]')
if (listHost) {
  listHost.innerHTML = listings.length
    ? listings.map((l) => listingCard(l)).join('')
    : `<p class="text-sm text-muted">No listings are published right now.</p>`
}

const first = document.querySelector('[data-host-first]')
if (first) first.textContent = host.name.split(' ')[0]

const facts = document.querySelector('[data-host-facts]')
if (facts) {
  const rows = [
    ['Listings', String(listings.length)],
    ['Response rate', `${host.responseRate}%`],
    ['Responds', host.responseTime],
    ['Languages', host.languages],
    ['Based in', host.livesIn],
  ]
  facts.innerHTML = rows
    .map(
      ([label, value]) => `<div class="flex justify-between gap-4">
        <dt class="text-muted">${escapeHtml(label)}</dt>
        <dd class="text-right font-medium">${escapeHtml(value)}</dd>
      </div>`,
    )
    .join('')
}

/* ------------------------------------------------------------------- reviews */

const reviewHost = document.querySelector('[data-host-reviews]')
if (reviewHost) {
  const reviews = listings.flatMap((l) =>
    reviewsFor(l)
      .slice(0, 2)
      .map((r) => ({ ...r, listingTitle: l.title, listingId: l.id })),
  )
  reviewHost.innerHTML = reviews
    .slice(0, 6)
    .map(
      (review) => `<article class="reveal rounded-card border border-line bg-paper p-5">
        <div class="flex items-center gap-3">
          ${avatar(review.initials, { cls: 'h-10 w-10 text-xs' })}
          <div>
            <p class="text-sm font-semibold">${escapeHtml(review.guest)}</p>
            <p class="text-xs text-muted">${escapeHtml(review.date)}</p>
          </div>
        </div>
        <div class="mt-3 flex items-center gap-1 text-coral">
          ${Array.from({ length: review.rating }, () => icon('star', { cls: 'h-3.5 w-3.5 fill-coral' })).join('')}
        </div>
        <p class="mt-2 text-sm leading-relaxed text-muted">${escapeHtml(review.text)}</p>
        <p class="mt-3 text-xs text-muted">Stayed at <a href="property.html?id=${encodeURIComponent(review.listingId)}" class="link">${escapeHtml(review.listingTitle)}</a></p>
      </article>`,
    )
    .join('')
}
const reviewCount = document.querySelector('[data-host-review-count]')
if (reviewCount) reviewCount.textContent = `${totalReviews} reviews across ${listings.length} stays`

/* --------------------------------------------------------------- other hosts */

const others = document.querySelector('[data-other-hosts]')
if (others) {
  others.innerHTML = hosts
    .filter((h) => h.id !== host.id)
    .map(
      (h) => `<a href="host.html?host=${encodeURIComponent(h.id)}" class="reveal flex items-center gap-3 rounded-card border border-line bg-white p-4 transition hover:border-ink/25 hover:shadow-soft">
        ${avatar(h.initials, { cls: 'h-11 w-11 text-xs' })}
        <span class="min-w-0">
          <span class="block truncate text-sm font-semibold">${escapeHtml(h.name)}</span>
          <span class="block truncate text-xs text-muted">${listingsForHost(h.id).length} stays · ${escapeHtml(h.livesIn)}</span>
        </span>
      </a>`,
    )
    .join('')
}

observeReveals()
