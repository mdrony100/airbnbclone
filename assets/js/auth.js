/**
 * Demo authentication. No network calls: a valid-looking email plus a password of
 * six or more characters creates a local session in localStorage.
 */

import { readQuery } from './utils.js'
import { signIn } from './store.js'
import { toast } from './ui.js'

const form = document.querySelector('[data-auth]')
const errorBox = document.querySelector('[data-auth-error]')
const doneBox = document.querySelector('[data-auth-done]')
const mode = form?.getAttribute('data-auth')

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/

// Arriving here from a dashboard guard or a sign-out.
const signedOutNote = document.querySelector('[data-signedout]')
if (signedOutNote && readQuery().signedout) signedOutNote.hidden = false

/** Only allow redirects to a page in this template. */
function safeNext() {
  const next = readQuery().next || ''
  return /^[a-z0-9-]+\.html(\?[^\s]*)?$/i.test(next) ? next : 'index.html'
}

function fail(message, field) {
  if (errorBox) {
    errorBox.textContent = message
    errorBox.hidden = false
  }
  if (field) field.focus()
  return false
}

function clearError() {
  if (errorBox) errorBox.hidden = true
}

form?.addEventListener('submit', (event) => {
  event.preventDefault()
  clearError()

  const email = form.querySelector('input[type="email"]')
  const password = form.querySelector('input[type="password"]')
  const nameField = form.querySelector('input[name="name"]')
  const terms = form.querySelector('input[name="terms"]')

  if (!EMAIL.test((email?.value || '').trim())) {
    fail('Enter a valid email address.', email)
    return
  }

  if (mode === 'forgot') {
    const target = document.querySelector('[data-auth-email]')
    if (target) target.textContent = email.value.trim()
    form.hidden = true
    if (doneBox) doneBox.hidden = false
    toast('Demo reset requested. No email was sent.')
    return
  }

  if (!password || password.value.length < 6) {
    fail('Passwords need at least six characters. Any made-up password works here.', password)
    return
  }

  if (mode === 'signup') {
    if (!nameField || nameField.value.trim().length < 2) {
      fail('Tell us what to call you.', nameField)
      return
    }
    if (terms && !terms.checked) {
      fail('Please accept the terms to continue.', terms)
      return
    }
  }

  const name = nameField?.value.trim() || email.value.split('@')[0]
  signIn({ name, email: email.value })
  toast(mode === 'signup' ? 'Account created on this device.' : 'Signed in. Welcome back.')
  window.location.href = safeNext()
})
