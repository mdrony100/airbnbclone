/**
 * Profile and settings. Name and email also update the demo session so the
 * header greeting follows. Contact and notification switches are stored as one
 * profile object in `staynest:profile:v1`.
 */

import { initDashboard, onRefresh, signOutToPublic } from './dashboard.js'
import {
  getBookings,
  getConversations,
  getProfile,
  getSavedIds,
  getSession,
  saveProfile,
  updateSession,
} from './store.js'
import { relativeTime } from './utils.js'
import { toast } from './ui.js'

const CONTACT_OPTIONS = [
  { key: 'email', label: 'Email', copy: 'Booking confirmations, receipts and host replies' },
  { key: 'sms', label: 'SMS', copy: 'Check-in reminders to your phone number' },
  { key: 'whatsapp', label: 'WhatsApp', copy: 'A faster line to your host before arrival' },
]

const NOTIFICATION_OPTIONS = [
  { key: 'trips', label: 'Trip updates', copy: 'Date changes, host messages and reminders' },
  { key: 'messages', label: 'New messages', copy: 'When a host replies in a thread' },
  { key: 'priceDrops', label: 'Price drops', copy: 'When a saved stay gets cheaper' },
  { key: 'newsletter', label: 'Occasional newsletter', copy: 'New destinations, roughly monthly' },
]

const session = initDashboard()

if (session) {
  fill()
  onRefresh(fill)
  bindForm()
}

function fill() {
  const profile = getProfile()
  const name = document.getElementById('set-name')
  const email = document.getElementById('set-email')
  const phone = document.getElementById('set-phone')
  if (name) name.value = profile.displayName || session.name
  if (email) email.value = profile.email || session.email
  if (phone) phone.value = profile.phone || ''

  renderSwitches('contact', CONTACT_OPTIONS, profile.contact)
  renderSwitches('notifications', NOTIFICATION_OPTIONS, profile.notifications)
  renderMeta()
}

function renderSwitches(group, options, values) {
  const host = document.querySelector(`[data-${group}-prefs]`)
  if (!host) return
  host.innerHTML = options
    .map(
      (option) => `<label class="flex cursor-pointer items-center justify-between gap-4 py-3">
        <span class="min-w-0">
          <span class="block text-sm font-medium">${option.label}</span>
          <span class="block text-xs leading-relaxed text-muted">${option.copy}</span>
        </span>
        <span class="relative inline-flex h-6 w-11 shrink-0 items-center">
          <input type="checkbox" class="peer sr-only" data-pref="${group}.${option.key}"
            ${values?.[option.key] ? 'checked' : ''}>
          <span class="h-6 w-11 rounded-full bg-line transition peer-checked:bg-moss peer-focus-visible:ring-2 peer-focus-visible:ring-coral peer-focus-visible:ring-offset-2"></span>
          <span class="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition duration-200 peer-checked:translate-x-5"></span>
        </span>
      </label>`,
    )
    .join('')
}

function renderMeta() {
  const demo = document.querySelector('[data-demo-status]')
  if (demo) {
    demo.textContent = `${getBookings().length} bookings · ${getConversations().length} conversations · ${getSavedIds().length} saved stays in this browser.`
  }
  const meta = document.querySelector('[data-session-meta]')
  if (meta) {
    const current = getSession()
    meta.textContent = current
      ? `Signed in as ${current.email} · demo session started ${relativeTime(current.signedInAt)}. No password is stored.`
      : ''
  }
}

function bindForm() {
  const form = document.querySelector('[data-settings-form]')
  if (!form) return

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const displayName = document.getElementById('set-name').value.trim()
    const email = document.getElementById('set-email').value.trim()
    const phone = document.getElementById('set-phone').value.trim()
    const error = document.querySelector('[data-settings-error]')

    const problems = []
    if (displayName.length < 2) problems.push('Add a display name.')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) problems.push('Enter a valid email address.')

    if (error) {
      error.hidden = problems.length === 0
      error.textContent = problems.join(' ')
    }
    if (problems.length) {
      toast('Check the highlighted fields.', { tone: 'error' })
      document.getElementById(displayName.length < 2 ? 'set-name' : 'set-email').focus()
      return
    }

    const read = (group, keys) => {
      const out = {}
      keys.forEach((key) => {
        const input = form.querySelector(`[data-pref="${group}.${key}"]`)
        if (input) out[key] = input.checked
      })
      return out
    }

    saveProfile({
      displayName,
      email,
      phone,
      contact: read('contact', CONTACT_OPTIONS.map((o) => o.key)),
      notifications: read('notifications', NOTIFICATION_OPTIONS.map((o) => o.key)),
    })
    updateSession({ name: displayName, email })

    const note = document.querySelector('[data-save-note]')
    if (note) note.textContent = `Saved just now to this browser.`
    toast('Profile saved.')
    renderMeta()
  })

  form.querySelector('[data-reset]')?.addEventListener('click', (event) => {
    event.preventDefault()
    fill()
    const note = document.querySelector('[data-save-note]')
    if (note) note.textContent = 'Reverted to the last saved details.'
  })

  document.querySelector('[data-dash-signout-settings]')?.addEventListener('click', () => {
    signOutToPublic()
  })
}

/* Keep the stored values visible if another tab changes them. */
window.addEventListener('staynest:profile', () => {
  if (!document.querySelector('[data-settings-form]')?.matches(':focus-within')) fill()
})
