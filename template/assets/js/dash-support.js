/**
 * Help and support: guest FAQs (static) plus a demo request form that stores the
 * message in `staynest:support:v1` and shows a confirmation reference.
 */

import { initDashboard, onRefresh } from './dashboard.js'
import { addSupportRequest, getProfile, getSupportRequests } from './store.js'
import { escapeHtml, relativeTime } from './utils.js'
import { toast } from './ui.js'

const session = initDashboard()

if (session) {
  prefill()
  renderRequests()
  bindForm()
  onRefresh(renderRequests)
}

function prefill() {
  const email = document.getElementById('sup-email')
  if (email && !email.value) email.value = getProfile().email || session.email
}

function bindForm() {
  const form = document.querySelector('[data-support-form]')
  const done = document.querySelector('[data-support-done]')
  if (!form || !done) return

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const topic = document.getElementById('sup-topic').value
    const subject = document.getElementById('sup-subject').value.trim()
    const message = document.getElementById('sup-message').value.trim()
    const email = document.getElementById('sup-email').value.trim()
    const error = document.querySelector('[data-support-error]')

    const problems = []
    if (subject.length < 3) problems.push('Add a short subject.')
    if (message.length < 10) problems.push('Tell us a little more (10 characters or more).')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) problems.push('Enter a valid reply-to email.')

    if (error) {
      error.hidden = problems.length === 0
      error.textContent = problems.join(' ')
    }
    if (problems.length) {
      toast('Check the highlighted fields.', { tone: 'error' })
      document.getElementById(subject.length < 3 ? 'sup-subject' : message.length < 10 ? 'sup-message' : 'sup-email').focus()
      return
    }

    const request = addSupportRequest({ topic, subject, message, email })
    const ref = done.querySelector('[data-support-ref]')
    if (ref) ref.textContent = request.reference
    form.hidden = true
    done.hidden = false
    done.querySelector('[data-support-again]')?.focus()
    toast('Support request saved.')
    renderRequests()
  })

  done.querySelector('[data-support-again]')?.addEventListener('click', () => {
    form.reset()
    prefill()
    form.hidden = false
    done.hidden = true
    document.getElementById('sup-subject')?.focus()
  })
}

function renderRequests() {
  const host = document.querySelector('[data-requests]')
  if (!host) return
  const requests = getSupportRequests()

  if (!requests.length) {
    host.innerHTML = `<p class="rounded-card border border-dashed border-line bg-white/60 p-5 text-sm text-muted">
      No requests yet. Anything you send from this page is listed here with its reference.
    </p>`
    return
  }

  host.innerHTML = `<ul class="space-y-3">
    ${requests
      .map(
        (request) => `<li class="rounded-card border border-line bg-white p-4">
          <div class="flex flex-wrap items-center gap-2">
            <span class="badge">${escapeHtml(request.topic)}</span>
            <span class="text-xs text-muted">${escapeHtml(request.reference)}</span>
            <span class="ml-auto text-xs text-muted">${relativeTime(request.createdAt)}</span>
          </div>
          <p class="mt-2 text-sm font-semibold">${escapeHtml(request.subject)}</p>
          <p class="mt-1 text-sm leading-relaxed text-muted">${escapeHtml(request.message)}</p>
          <p class="mt-2 text-xs text-muted">Received · reply would go to ${escapeHtml(request.email)}</p>
        </li>`,
      )
      .join('')}
  </ul>`
}
