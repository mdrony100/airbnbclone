/**
 * Shared UI behaviour: header, saved drawer, session menu, toasts, dialogs,
 * scroll reveal. Loaded on every page (see the `scripts` list in each page).
 */

import { escapeHtml, el, els, icon, on } from './utils.js'
import { getSavedIds, getSession, savedListings, signOut, toggleSaved } from './store.js'
import { listingRow } from './components.js'

/* ------------------------------------------------------------------ toast */

let toastHost = null

export function toast(message, { tone = 'default', timeout = 3200 } = {}) {
  if (!toastHost) {
    toastHost = document.createElement('div')
    toastHost.className =
      'pointer-events-none fixed inset-x-4 bottom-24 z-[60] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end'
    toastHost.setAttribute('role', 'status')
    toastHost.setAttribute('aria-live', 'polite')
    document.body.appendChild(toastHost)
  }
  const node = document.createElement('div')
  node.className = 'toast max-w-sm'
  const accent = tone === 'error' ? 'text-coral-dark' : 'text-moss'
  node.innerHTML = `<span class="${accent} shrink-0">${icon(tone === 'error' ? 'alert' : 'check', { cls: 'h-5 w-5' })}</span>
    <span class="leading-snug text-ink">${escapeHtml(message)}</span>`
  toastHost.appendChild(node)
  window.setTimeout(() => {
    node.style.transition = 'opacity .25s ease, transform .25s ease'
    node.style.opacity = '0'
    node.style.transform = 'translateY(8px)'
    window.setTimeout(() => node.remove(), 260)
  }, timeout)
}

/* ---------------------------------------------------------------- dialogs */

const openStack = []

export function openDialog(dialog) {
  const dlg = typeof dialog === 'string' ? document.getElementById(dialog) : dialog
  if (!dlg || dlg.open) return dlg
  dlg.showModal()
  document.documentElement.classList.add('overflow-hidden')
  openStack.push(dlg)
  return dlg
}

export function closeDialog(dialog) {
  const dlg = typeof dialog === 'string' ? document.getElementById(dialog) : dialog
  if (!dlg || !dlg.open) return
  dlg.close()
}

function syncScrollLock() {
  const anyOpen = els('dialog').some((d) => d.open)
  document.documentElement.classList.toggle('overflow-hidden', anyOpen)
}

/** Backdrop click and Esc handling for every dialog on the page. */
export function initDialogs() {
  els('dialog').forEach((dlg) => {
    dlg.addEventListener('click', (event) => {
      if (event.target === dlg) dlg.close()
    })
    dlg.addEventListener('close', syncScrollLock)
  })
}

/* ----------------------------------------------------------------- reveal */

let observer = null

function getObserver() {
  if (observer) return observer
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in')
          observer.unobserve(entry.target)
        }
      })
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.06 },
  )
  return observer
}

export function observeReveals(root = document) {
  const nodes = els('.reveal:not(.is-in)', root)
  if (!('IntersectionObserver' in window)) {
    nodes.forEach((n) => n.classList.add('is-in'))
    return
  }
  nodes.forEach((n) => getObserver().observe(n))
}

/* ----------------------------------------------------------------- header */

function renderSessionSlot() {
  const slot = el('[data-session-slot]')
  if (!slot) return
  const session = getSession()
  if (!session) {
    slot.innerHTML = `<a href="signin.html" class="btn-ghost btn-sm hidden sm:inline-flex">Sign in</a>`
    return
  }
  slot.innerHTML = `<div class="relative">
    <button type="button" class="flex items-center gap-2 rounded-pill border border-line bg-white/80 py-1 pl-1 pr-3 text-sm font-medium transition hover:border-ink/25 hover:bg-white"
      data-session-toggle aria-expanded="false" aria-controls="session-menu">
      <span class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-moss text-xs font-semibold text-paper">${escapeHtml(session.initials)}</span>
      <span class="hidden max-w-[9rem] truncate sm:inline">${escapeHtml(session.name.split(' ')[0])}</span>
      ${icon('chevronDown', { cls: 'h-4 w-4 text-muted' })}
    </button>
    <div id="session-menu" data-session-menu hidden
      class="absolute right-0 top-[calc(100%+8px)] w-56 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-lift">
      <p class="truncate px-3 py-2 text-xs text-muted">${escapeHtml(session.email)}</p>
      <div class="my-1 h-px bg-line"></div>
      <a href="index.html#/trips" class="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm hover:bg-sand"
         data-phase2>My trips <span class="badge">Phase 2</span></a>
      <a href="index.html#/account" class="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm hover:bg-sand"
         data-phase2>Account <span class="badge">Phase 2</span></a>
      <button type="button" data-signout class="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-sand">
        ${icon('logout', { cls: 'h-4 w-4 text-muted' })}Sign out
      </button>
    </div>
  </div>`
}

function initSessionMenu() {
  const toggle = el('[data-session-toggle]')
  const menu = el('[data-session-menu]')
  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const open = menu.hidden
      menu.hidden = !open
      toggle.setAttribute('aria-expanded', String(open))
    })
    document.addEventListener('click', (event) => {
      if (menu.hidden) return
      if (!menu.contains(event.target) && !toggle.contains(event.target)) {
        menu.hidden = true
        toggle.setAttribute('aria-expanded', 'false')
      }
    })
  }
  on(el('[data-signout]'), 'click', () => {
    signOut()
    toast('Signed out. Your saved stays are still here.')
    renderSessionSlot()
    initSessionMenu()
  })
}

function renderSavedCount() {
  const count = getSavedIds().length
  els('[data-saved-count]').forEach((node) => {
    node.textContent = String(count)
    node.hidden = count === 0
  })
}

function renderSavedDrawer() {
  const list = el('[data-saved-list]')
  const empty = el('[data-saved-empty]')
  const count = el('[data-saved-drawer-count]')
  if (!list) return
  const saved = savedListings()
  if (count) count.textContent = String(saved.length)
  list.innerHTML = saved.map((l) => listingRow(l, { removeLabel: 'Unsave' })).join('')
  if (empty) empty.hidden = saved.length > 0
  list.hidden = saved.length === 0
}

function initSaved() {
  renderSavedCount()
  renderSavedDrawer()

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-save]')
    if (!trigger) return
    event.preventDefault()
    const id = trigger.getAttribute('data-save')
    const nowSaved = toggleSaved(id)
    // Keep every copy of this heart on the page in sync.
    els(`[data-save="${id}"]`).forEach((node) => {
      node.setAttribute('aria-pressed', String(nowSaved))
      const label = node.getAttribute('aria-label') || ''
      node.setAttribute(
        'aria-label',
        nowSaved ? label.replace(/^Save /, 'Remove ') : label.replace(/^Remove /, 'Save '),
      )
      const svg = node.querySelector('svg')
      if (svg) svg.setAttribute('fill', nowSaved ? 'currentColor' : 'none')
    })
    toast(nowSaved ? 'Saved to your stays.' : 'Removed from saved stays.')
    renderSavedCount()
    renderSavedDrawer()
  })

  on(el('[data-open-saved]'), 'click', () => {
    renderSavedDrawer()
    openDialog('saved-dialog')
  })
}

function initMobileMenu() {
  on(el('[data-open-menu]'), 'click', () => openDialog('menu-dialog'))
}

function initHeader() {
  renderSessionSlot()
  initSessionMenu()
  initSaved()
  initMobileMenu()

  const page = document.body.getAttribute('data-page')
  els('[data-nav]').forEach((link) => {
    if (link.getAttribute('data-nav') === page) link.setAttribute('aria-current', 'page')
  })

  // Phase 2 placeholders: explain instead of dead-ending.
  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-phase2]')
    if (!link) return
    event.preventDefault()
    toast('My trips and account screens arrive in Phase 2. This booking is saved locally for them.')
  })
}

/* ------------------------------------------------------------------- boot */

export function initUI() {
  initDialogs()
  initHeader()
  observeReveals()
  const year = el('[data-year]')
  if (year) year.textContent = String(new Date().getFullYear())
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initUI)
} else {
  initUI()
}
