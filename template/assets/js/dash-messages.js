/**
 * Messages: one thread per listing, unread counts, and a demo composer whose
 * messages persist in `staynest:messages:v1`. The open thread lives in `?c=`
 * so a reload lands back in the same conversation.
 */

import { getListing, photosFor } from './data.js'
import { avatar } from './components.js'
import { emptyState, initDashboard, onRefresh } from './dashboard.js'
import {
  ensureConversation,
  getBookings,
  getConversation,
  getConversations,
  markConversationRead,
  sendMessage,
  unreadCount,
} from './store.js'
import { escapeHtml, icon, readQuery, relativeTime } from './utils.js'

const CANNED_REPLIES = [
  'Thanks for the note — I will check and come back to you within the hour.',
  'Got it. That works on my side. Anything else you want me to prepare before you arrive?',
  'Noted, and thank you for the heads up. I will leave a note for the cleaner too.',
  'Happy to help with that. I will confirm the details here once I have checked.',
]

const session = initDashboard()

if (session) {
  render()
  onRefresh(render)
}

function activeId() {
  return readQuery().c || ''
}

function render() {
  const host = document.querySelector('[data-inbox]')
  if (!host) return

  let conversations = getConversations()
  const requested = activeId()
  let active = requested ? getConversation(requested) : null

  // Opening a thread from a trip creates it, with the host's welcome note.
  if (!active && requested) {
    const booking = getBookings().find((b) => b.listingId === requested)
    if (booking) {
      active = ensureConversation(booking)
      conversations = getConversations()
    }
  }

  if (!conversations.length) {
    host.innerHTML = emptyState({
      title: 'No conversations yet',
      copy: 'Open a trip and choose “Message host” to start a thread. Sample data adds two conversations you can reply to.',
      primary: '<a href="trips.html" class="btn-primary btn-sm">Go to my trips</a>',
      secondary: '<button type="button" class="btn-ghost btn-sm" data-load-samples>Load sample data</button>',
    })
    return
  }

  // Reading a thread clears its unread badge.
  if (active) markConversationRead(active.id)
  const list = getConversations()
  const showThread = Boolean(active)

  host.innerHTML = `
    <div class="overflow-hidden rounded-card border border-line bg-white lg:grid lg:h-[min(72dvh,660px)] lg:grid-cols-[320px_minmax(0,1fr)]">
      <div class="${showThread ? 'hidden lg:block' : 'block'} border-line lg:border-r" data-conv-list>
        <div class="flex items-center justify-between border-b border-line px-4 py-3">
          <p class="text-sm font-semibold">${list.length} ${list.length === 1 ? 'conversation' : 'conversations'}</p>
          <span class="text-xs text-muted">Demo</span>
        </div>
        <ul class="max-h-[64dvh] overflow-y-auto lg:max-h-[calc(min(72dvh,660px)-3.25rem)]" data-conv-rows>
          ${list.map(conversationRow).join('')}
        </ul>
      </div>
      <div class="${showThread ? 'flex' : 'hidden lg:flex'} min-h-0 flex-col" data-thread-pane>
        ${active ? threadShell(active) : emptyThread()}
      </div>
    </div>`

  if (active) {
    bindThread(active)
    scrollThreadToEnd()
  }
}

function conversationRow(conversation) {
  const listing = getListing(conversation.listingId)
  const photo = listing ? photosFor(listing)[0] : ''
  const last = conversation.messages[conversation.messages.length - 1]
  const unread = unreadCount(conversation)
  const isActive = conversation.id === activeId()

  return `<li>
    <a href="messages.html?c=${encodeURIComponent(conversation.id)}" class="conv-row" data-conv="${conversation.id}"
      data-active="${isActive}" ${isActive ? 'aria-current="true"' : ''}>
      <span class="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-sand">
        ${photo ? `<img src="${photo}" alt="" width="1400" height="1050" loading="lazy" class="h-full w-full object-cover">` : ''}
      </span>
      <span class="min-w-0 flex-1">
        <span class="flex items-baseline justify-between gap-2">
          <span class="truncate text-sm font-semibold">${escapeHtml(conversation.hostName)}</span>
          <span class="shrink-0 text-[11px] text-muted">${relativeTime(last.at)}</span>
        </span>
        <span class="block truncate text-xs text-muted">${escapeHtml(conversation.listingTitle)}</span>
        <span class="mt-0.5 block truncate text-sm ${unread ? 'font-medium text-ink' : 'text-muted'}">${escapeHtml(last.text)}</span>
      </span>
      ${unread ? `<span class="ml-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-coral px-1.5 text-[10px] font-bold text-white">${unread}</span>` : ''}
    </a>
  </li>`
}

function emptyThread() {
  return `<div class="flex flex-1 items-center justify-center p-10 text-center">
    <div>
      <span class="inline-flex h-12 w-12 items-center justify-center rounded-full bg-sand text-moss">${icon('message', { cls: 'h-6 w-6' })}</span>
      <p class="mt-4 font-display text-xl">Pick a conversation</p>
      <p class="mx-auto mt-1 max-w-[30ch] text-sm text-muted">Choose a thread on the left to read it and reply.</p>
    </div>
  </div>`
}

function threadShell(conversation) {
  const listing = getListing(conversation.listingId)
  const booking = getBookings().find((b) => b.listingId === conversation.listingId)
  const photo = listing ? photosFor(listing)[0] : ''

  return `
    <div class="flex items-center gap-3 border-b border-line px-4 py-3">
      <button type="button" class="icon-btn h-9 w-9 lg:hidden" data-back-to-list aria-label="Back to conversations">
        ${icon('arrowLeft', { cls: 'h-4 w-4' })}
      </button>
      ${avatar(conversation.hostInitials, { cls: 'h-10 w-10 text-xs' })}
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-semibold">${escapeHtml(conversation.hostName)}</p>
        <p class="truncate text-xs text-muted">${escapeHtml(conversation.listingTitle)}</p>
      </div>
      <div class="flex shrink-0 items-center gap-1">
        ${booking ? `<a href="trip.html?ref=${encodeURIComponent(booking.reference)}" class="btn-quiet btn-sm hidden sm:inline-flex">View trip</a>` : ''}
        ${listing ? `<a href="property.html?id=${encodeURIComponent(listing.id)}" class="icon-btn h-9 w-9" aria-label="Open the listing">${icon('arrowRight', { cls: 'h-4 w-4' })}</a>` : ''}
      </div>
    </div>

    <div class="min-h-0 flex-1 space-y-3 overflow-y-auto bg-paper/60 px-4 py-5" data-thread-scroll aria-live="polite" aria-relevant="additions">
      ${conversation.messages.map(bubble).join('')}
    </div>

    <form class="border-t border-line px-3 py-3" data-composer novalidate>
      <label class="sr-only" for="composer-input">Message ${escapeHtml(conversation.hostName)}</label>
      <div class="flex items-end gap-2">
        <textarea id="composer-input" name="message" rows="1" required
          class="field min-h-[44px] flex-1 resize-none py-2.5" placeholder="Write a message…"
          data-composer-input></textarea>
        <button type="submit" class="btn-primary h-11 shrink-0 px-4" data-send aria-label="Send message">
          ${icon('send', { cls: 'h-4 w-4' })}
          <span class="hidden sm:inline">Send</span>
        </button>
      </div>
      <p class="mt-2 text-[11px] text-muted">Demo thread. Replies are simulated after a moment and saved in this browser.</p>
    </form>`
}

function bubble(message) {
  const mine = message.from === 'guest'
  return `<div class="flex ${mine ? 'justify-end' : 'justify-start'}">
    <div class="bubble ${mine ? 'bubble-guest' : 'bubble-host'}">
      ${escapeHtml(message.text)}
      <span class="bubble-time">${relativeTime(message.at)}${message.from === 'host' ? ' · host' : ''}</span>
    </div>
  </div>`
}

function bindThread(conversation) {
  document.querySelector('[data-back-to-list]')?.addEventListener('click', () => {
    window.history.replaceState({}, '', 'messages.html')
    render()
  })

  const form = document.querySelector('[data-composer]')
  const input = document.querySelector('[data-composer-input]')
  if (!form || !input) return

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const text = input.value.trim()
    if (!text) {
      input.focus()
      return
    }
    const result = sendMessage(conversation.id, text)
    if (!result) return
    input.value = ''
    repaintThread(conversation.id)
    scheduleReply(conversation.id)
  })

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      form.requestSubmit()
    }
  })
}

function repaintThread(conversationId) {
  const conversation = getConversation(conversationId)
  const pane = document.querySelector('[data-thread-pane]')
  if (!conversation || !pane) return
  pane.innerHTML = threadShell(conversation)
  bindThread(conversation)
  const rows = document.querySelector('[data-conv-rows]')
  if (rows) rows.innerHTML = getConversations().map(conversationRow).join('')
  scrollThreadToEnd()
  document.querySelector('[data-composer-input]')?.focus()
}

let replyTimer = null

/** One simulated host reply so the thread feels alive. */
function scheduleReply(conversationId) {
  window.clearTimeout(replyTimer)
  replyTimer = window.setTimeout(() => {
    if (activeId() !== conversationId) return
    const conversation = getConversation(conversationId)
    if (!conversation) return
    const reply = CANNED_REPLIES[conversation.messages.length % CANNED_REPLIES.length]
    const result = sendMessage(conversationId, reply, 'host')
    if (!result) return
    markConversationRead(conversationId)
    repaintThread(conversationId)
  }, 1100)
}

function scrollThreadToEnd() {
  const scroller = document.querySelector('[data-thread-scroll]')
  if (scroller) scroller.scrollTop = scroller.scrollHeight
}
