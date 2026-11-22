/**
 * Search bar behaviour, shared by the homepage and the results page.
 *
 * The markup lives in src/partials/searchbar.html so it is identical everywhere.
 * Submitting navigates to search.html with a query string, which keeps results
 * shareable and makes the back button behave. On the results page we intercept
 * the submit and re-render in place instead of reloading.
 */

import { DESTINATIONS } from './data.js'
import { addDays, isValidISO, readQuery, todayISO } from './utils.js'
import { getLastSearch, saveLastSearch } from './store.js'

const MAX_GUESTS = 10

export function initSearchBar({ onSubmit = null, syncQuery = false } = {}) {
  const form = document.querySelector('[data-searchbar]')
  if (!form) return null

  const select = form.querySelector('#sb-destination')
  const checkin = form.querySelector('#sb-checkin')
  const checkout = form.querySelector('#sb-checkout')
  const guestsValue = form.querySelector('[data-guests-value]')
  const guestsCount = form.querySelector('[data-guests-count]')
  const guestsPanel = form.querySelector('[data-guests-panel]')
  const guestsToggle = form.querySelector('[data-guests-toggle]')
  const inc = form.querySelector('[data-guests-inc]')
  const dec = form.querySelector('[data-guests-dec]')
  const errorBox = form.querySelector('[data-searchbar-error]')

  let guests = 2

  /* ------------------------------------------------------------ options */
  select.innerHTML =
    '<option value="">Anywhere in the US</option>' +
    DESTINATIONS.map(
      (d) => `<option value="${d.slug}">${d.name}, ${d.state}</option>`,
    ).join('')

  /* ------------------------------------------------------------- prefill */
  const query = syncQuery ? readQuery() : getLastSearch()
  const today = todayISO()
  if (query.destination && DESTINATIONS.some((d) => d.slug === query.destination)) {
    select.value = query.destination
  }
  if (isValidISO(query.checkin) && query.checkin >= today) checkin.value = query.checkin
  if (isValidISO(query.checkout) && query.checkout > (checkin.value || today)) checkout.value = query.checkout
  if (query.guests) guests = clampGuests(Number(query.guests))

  checkin.min = today
  checkout.min = addDays(checkin.value || today, 1)
  renderGuests()

  /* ------------------------------------------------------------- guests */
  function clampGuests(value) {
    if (!Number.isFinite(value)) return 2
    return Math.min(MAX_GUESTS, Math.max(1, Math.round(value)))
  }

  function renderGuests() {
    const label = `${guests} ${guests === 1 ? 'guest' : 'guests'}`
    if (guestsValue) guestsValue.textContent = label
    if (guestsCount) guestsCount.textContent = String(guests)
    if (inc) inc.disabled = guests >= MAX_GUESTS
    if (dec) dec.disabled = guests <= 1
  }

  function setPanel(open) {
    guestsPanel.hidden = !open
    guestsToggle.setAttribute('aria-expanded', String(open))
  }

  guestsToggle.addEventListener('click', () => setPanel(guestsPanel.hidden))
  inc.addEventListener('click', () => {
    guests = clampGuests(guests + 1)
    renderGuests()
  })
  dec.addEventListener('click', () => {
    guests = clampGuests(guests - 1)
    renderGuests()
  })
  document.addEventListener('click', (event) => {
    if (guestsPanel.hidden) return
    if (!form.contains(event.target)) setPanel(false)
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !guestsPanel.hidden) {
      setPanel(false)
      guestsToggle.focus()
    }
  })

  /* -------------------------------------------------------------- dates */
  checkin.addEventListener('change', () => {
    const start = checkin.value || today
    checkout.min = addDays(start, 1)
    if (!checkout.value || checkout.value <= start) checkout.value = addDays(start, 3)
    if (onSubmit) submit()
  })
  checkout.addEventListener('change', () => {
    if (onSubmit) submit()
  })

  /* ------------------------------------------------------------- submit */
  function readValues() {
    return {
      destination: select.value,
      checkin: checkin.value,
      checkout: checkout.value,
      guests: String(guests),
    }
  }

  function showError(message) {
    if (!errorBox) return
    errorBox.textContent = message
    errorBox.hidden = !message
  }

  function submit() {
    const values = readValues()
    showError('')

    if (values.checkin && !values.checkout) {
      checkout.value = addDays(values.checkin, 3)
      values.checkout = checkout.value
    }
    if (values.checkin && values.checkout && values.checkout <= values.checkin) {
      showError('Check-out has to be after check-in.')
      checkout.focus()
      return
    }

    saveLastSearch(values)
    if (onSubmit) {
      onSubmit(values)
      return
    }
    const params = new URLSearchParams()
    Object.entries(values).forEach(([key, value]) => {
      if (value) params.set(key, value)
    })
    window.location.href = `search.html?${params.toString()}`
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    setPanel(false)
    submit()
  })

  return { readValues, submit, getGuests: () => guests }
}
