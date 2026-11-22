/** Account overview: counters, the next trip, recent messages and saved stays. */

import {
  emptyState,
  initDashboard,
  messageHref,
  nextTripPanel,
  onRefresh,
  tripCard,
  tripHref,
} from './dashboard.js'
import { getConversations, getSavedIds, getSession, unreadCount, upcomingBookings } from './store.js'
import { photosFor, getListing } from './data.js'
import { listingRow } from './components.js'
import { escapeHtml, icon, relativeTime } from './utils.js'

const session = initDashboard()

if (session) {
  render()
  onRefresh(render)
}

function render() {
  const upcoming = upcomingBookings()
  const saved = getSavedIds()
  const conversations = getConversations()
  const unread = conversations.reduce((sum, c) => sum + unreadCount(c), 0)
  const nights = upcoming.reduce((sum, b) => sum + Number(b.nights || 0), 0)

  renderGreeting(upcoming.length)
  renderStats({ upcoming: upcoming.length, saved: saved.length, unread, nights })
  renderNext(upcoming[0])
  renderShortcuts()
  renderMessages(conversations)
  renderSaved(saved)
}

function renderGreeting(upcomingCount) {
  const hour = new Date().getHours()
  const part = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'
  const first = session.name.split(' ')[0]

  const greeting = document.querySelector('[data-greeting]')
  if (greeting) greeting.textContent = `Good ${part}, ${first}`

  const sub = document.querySelector('[data-subgreeting]')
  if (sub) {
    sub.textContent = upcomingCount
      ? `${upcomingCount} ${upcomingCount === 1 ? 'trip is' : 'trips are'} coming up. Everything below is demo data stored in this browser.`
      : 'No trips booked yet. Everything here is demo data stored in this browser.'
  }
}

function renderStats({ upcoming, saved, unread, nights }) {
  const host = document.querySelector('[data-stats]')
  if (!host) return
  const cards = [
    { label: 'Upcoming trips', value: String(upcoming), icon: 'luggage', href: 'trips.html' },
    { label: 'Nights booked', value: String(nights), icon: 'calendar', href: 'trips.html' },
    { label: 'Saved stays', value: String(saved), icon: 'heart', href: 'saved.html' },
    { label: 'Unread messages', value: String(unread), icon: 'message', href: 'messages.html' },
  ]
  host.innerHTML = cards
    .map(
      (card) => `<a href="${card.href}" class="group rounded-card border border-line bg-white p-4 transition hover:border-ink/20 hover:shadow-soft">
        <span class="flex items-center justify-between">
          <span class="text-muted transition group-hover:text-coral-dark">${icon(card.icon, { cls: 'h-5 w-5' })}</span>
          <span class="font-display text-2xl leading-none">${card.value}</span>
        </span>
        <span class="mt-3 block text-xs font-medium uppercase tracking-[0.1em] text-muted">${card.label}</span>
      </a>`,
    )
    .join('')
}

function renderNext(next) {
  const host = document.querySelector('[data-next]')
  if (!host) return

  if (!next) {
    host.innerHTML = emptyState({
      title: 'No trips booked yet',
      copy: 'When you book a stay it lands here with dates, the host conversation and your receipt. Fourteen demo stays are ready to explore.',
      primary: '<a href="search.html" class="btn-primary btn-sm">Find a stay</a>',
      secondary: '<button type="button" class="btn-ghost btn-sm" data-load-samples>Load sample trips</button>',
    })
    return
  }

  host.innerHTML = nextTripPanel(next)
}

function renderShortcuts() {
  const host = document.querySelector('[data-shortcuts]')
  if (!host) return
  const items = [
    { href: 'trips.html', label: 'My trips', copy: 'Upcoming, past and cancelled stays', icon: 'luggage' },
    { href: 'messages.html', label: 'Messages', copy: 'Talk to your hosts', icon: 'message' },
    { href: 'saved.html', label: 'Saved stays', copy: 'Your shortlist', icon: 'heart' },
    { href: 'settings.html', label: 'Settings', copy: 'Name, contact and alerts', icon: 'user' },
    { href: 'confirmation.html', label: 'Find a booking', copy: 'Look up a reference', icon: 'receipt' },
    { href: 'support.html', label: 'Help and support', copy: 'FAQs and a request form', icon: 'lifebuoy' },
  ]
  host.innerHTML = items
    .map(
      (item) => `<a href="${item.href}" class="group flex items-start gap-3 rounded-card border border-line bg-white p-4 transition hover:border-ink/20 hover:shadow-soft">
        <span class="mt-0.5 text-muted transition group-hover:text-coral-dark">${icon(item.icon, { cls: 'h-[18px] w-[18px]' })}</span>
        <span class="min-w-0">
          <span class="block text-sm font-semibold">${item.label}</span>
          <span class="block text-xs leading-relaxed text-muted">${item.copy}</span>
        </span>
      </a>`,
    )
    .join('')
}

function renderMessages(conversations) {
  const host = document.querySelector('[data-messages]')
  if (!host) return

  if (!conversations.length) {
    host.innerHTML = `<div class="rounded-card border border-dashed border-line bg-white/60 p-6 text-center">
      <p class="text-sm font-medium">No conversations yet</p>
      <p class="mx-auto mt-1 max-w-[44ch] text-sm text-muted">Open a trip and choose “Message host” to start a thread. Replies are simulated in this demo.</p>
      <a href="trips.html" class="btn-ghost btn-sm mt-4">Go to my trips</a>
    </div>`
    return
  }

  host.innerHTML = `<ul class="divide-y divide-line overflow-hidden rounded-card border border-line bg-white">
    ${conversations
      .slice(0, 3)
      .map((conversation) => {
        const listing = getListing(conversation.listingId)
        const last = conversation.messages[conversation.messages.length - 1]
        const unread = unreadCount(conversation)
        const photo = listing ? photosFor(listing)[0] : ''
        return `<li>
          <a href="${messageHref(conversation.id)}" class="flex items-center gap-3 px-4 py-3.5 transition hover:bg-sand/60">
            <span class="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-sand">
              ${photo ? `<img src="${photo}" alt="" width="1400" height="1050" loading="lazy" class="h-full w-full object-cover">` : ''}
            </span>
            <span class="min-w-0 flex-1">
              <span class="flex items-center justify-between gap-2">
                <span class="truncate text-sm font-semibold">${escapeHtml(conversation.hostName)}</span>
                <span class="shrink-0 text-[11px] text-muted">${relativeTime(last.at)}</span>
              </span>
              <span class="block truncate text-xs text-muted">${escapeHtml(conversation.listingTitle)}</span>
              <span class="mt-0.5 block truncate text-sm ${unread ? 'font-medium text-ink' : 'text-muted'}">${escapeHtml(last.text)}</span>
            </span>
            ${unread ? `<span class="ml-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-coral px-1.5 text-[10px] font-bold text-white">${unread}</span>` : ''}
          </a>
        </li>`
      })
      .join('')}
  </ul>`
}

function renderSaved(ids) {
  const host = document.querySelector('[data-saved]')
  if (!host) return

  if (!ids.length) {
    host.innerHTML = `<div class="rounded-card border border-dashed border-line bg-white/60 p-6 text-center">
      <p class="text-sm font-medium">Nothing saved yet</p>
      <p class="mx-auto mt-1 max-w-[44ch] text-sm text-muted">Tap the heart on any stay and it waits for you here, even after a reload.</p>
      <a href="search.html" class="btn-ghost btn-sm mt-4">Browse stays</a>
    </div>`
    return
  }

  const listings = ids.map((id) => getListing(id)).filter(Boolean).slice(0, 3)
  host.innerHTML = `<ul class="divide-y divide-line overflow-hidden rounded-card border border-line bg-white px-4">
    ${listings.map((listing) => listingRow(listing, { removeLabel: 'Remove' })).join('')}
  </ul>
  <p class="mt-3 text-xs text-muted">${ids.length} saved · <a href="saved.html" class="link">manage all</a></p>`
}
