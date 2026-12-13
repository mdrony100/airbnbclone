/**
 * Small shared utilities: formatting, dates, icons, DOM helpers.
 * No dependencies, ES modules only.
 */

/* ------------------------------------------------------------------ money */

export function money(value) {
  const n = Math.round(Number(value) || 0)
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
}

export function moneyExact(value) {
  return (Number(value) || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 })
}

/* ------------------------------------------------------------------ dates */

const MS_DAY = 86400000

/** Local date -> 'YYYY-MM-DD' (never UTC, so a date never shifts by a day). */
export function toISO(date) {
  const d = new Date(date)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/** 'YYYY-MM-DD' -> local Date at midday (avoids DST edge cases). */
export function parseISO(iso) {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d, 12, 0, 0, 0)
}

export function todayISO() {
  return toISO(new Date())
}

export function addDays(iso, days) {
  const d = parseISO(iso) || new Date()
  d.setDate(d.getDate() + days)
  return toISO(d)
}

export function nightsBetween(checkIn, checkOut) {
  const a = parseISO(checkIn)
  const b = parseISO(checkOut)
  if (!a || !b) return 0
  return Math.round((b - a) / MS_DAY)
}

export function isValidISO(iso) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(iso || '')) && !!parseISO(iso)
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** 'Nov 27' */
export function formatShort(iso) {
  const d = parseISO(iso)
  if (!d) return ''
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`
}

/** 'Fri, Nov 27, 2026' */
export function formatLong(iso) {
  const d = parseISO(iso)
  if (!d) return ''
  return `${DAYS_SHORT[d.getDay()]}, ${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
}

/** 'November 2026' */
/** "Just now", "12m ago", "3h ago", "2d ago", then a date. */
export function relativeTime(iso) {
  const then = new Date(iso).getTime()
  if (!then) return ''
  const minutes = Math.round((Date.now() - then) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days}d ago`
  return formatShort(toISO(new Date(then)))
}

export function formatMonthYear(date) {
  return `${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`
}

/** 'Nov 27 – Dec 1, 2026', 'Dec 30, 2026 – Jan 3, 2027' */
export function formatRange(checkIn, checkOut) {
  const a = parseISO(checkIn)
  const b = parseISO(checkOut)
  if (!a) return ''
  if (!b) return formatShort(checkIn)
  const sameYear = a.getFullYear() === b.getFullYear()
  const sameMonth = sameYear && a.getMonth() === b.getMonth()
  if (sameMonth) return `${MONTHS_SHORT[a.getMonth()]} ${a.getDate()} – ${b.getDate()}, ${a.getFullYear()}`
  if (sameYear) return `${MONTHS_SHORT[a.getMonth()]} ${a.getDate()} – ${MONTHS_SHORT[b.getMonth()]} ${b.getDate()}, ${a.getFullYear()}`
  return `${MONTHS_SHORT[a.getMonth()]} ${a.getDate()}, ${a.getFullYear()} – ${MONTHS_SHORT[b.getMonth()]} ${b.getDate()}, ${b.getFullYear()}`
}

/** '4 nights' / '1 night' */
export function nightsLabel(n) {
  return `${n} ${n === 1 ? 'night' : 'nights'}`
}

export function guestsLabel(n) {
  return `${n} ${n === 1 ? 'guest' : 'guests'}`
}

/* ------------------------------------------------------------------ icons */

const ICONS = {
  heart: '<path d="M12 20.3S4 15.4 4 9.9A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.9c0 5.5-8 10.4-8 10.4Z"/>',
  search: '<circle cx="11" cy="11" r="6.2"/><path d="m20 20-4.6-4.6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M8 3v4M16 3v4M3 11h18"/>',
  users: '<circle cx="9" cy="8" r="3.4"/><path d="M2.6 20a6.4 6.4 0 0 1 12.8 0"/><path d="M16.2 4.8a3.4 3.4 0 0 1 0 6.4"/><path d="M17.8 14.3A6 6 0 0 1 21.4 20"/>',
  star: '<path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.9-5.2 2.9 1-5.9L3.5 9.8l5.9-.8Z"/>',
  chevronRight: '<path d="m9 5 7 7-7 7"/>',
  chevronLeft: '<path d="m15 5-7 7 7 7"/>',
  chevronDown: '<path d="m5 9 7 7 7-7"/>',
  x: '<path d="m5.5 5.5 13 13M18.5 5.5l-13 13"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  filter: '<path d="M4 7h5M15 7h5M4 17h9M19 17h1M4 12h1M11 12h9"/><circle cx="12" cy="7" r="2"/><circle cx="16" cy="17" r="2"/><circle cx="8" cy="12" r="2"/>',
  map: '<path d="M9.5 4 3 6.6v13.2L9.5 17l5 2.8 6.5-2.6V4L15.5 6.8 9.5 4Z"/><path d="M9.5 4v13M15 6.8v13"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  pin: '<path d="M12 21.5s7-6.6 7-11.5a7 7 0 1 0-14 0c0 4.9 7 11.5 7 11.5Z"/><circle cx="12" cy="10" r="2.6"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  arrowRight: '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
  arrowLeft: '<path d="M20 12H5"/><path d="m11 6-6 6 6 6"/>',
  shield: '<path d="M12 3 5 6v5.4c0 4.4 2.9 7.7 7 9.6 4.1-1.9 7-5.2 7-9.6V6l-7-3Z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 8h.01"/>',
  alert: '<path d="M12 4 3 20h18L12 4Z"/><path d="M12 10v4M12 17h.01"/>',
  sparkle: '<path d="m12 3.5 1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9Z"/><path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7Z"/>',
  share: '<path d="M12 15.5V4"/><path d="m8 8 4-4 4 4"/><path d="M5 13v6.5h14V13"/>',
  logout: '<path d="M15 5h3.5A1.5 1.5 0 0 1 20 6.5v11A1.5 1.5 0 0 1 18.5 19H15"/><path d="M11 8l-4 4 4 4"/><path d="M7 12h9"/>',
  wifi: '<path d="M3.5 9a13 13 0 0 1 17 0"/><path d="M6.5 12.6a8.5 8.5 0 0 1 11 0"/><path d="M9.5 16.1a4 4 0 0 1 5 0"/><path d="M12 19.5h.01"/>',
  kitchen: '<path d="M6.5 3.5v5a2.2 2.2 0 0 0 4.4 0v-5"/><path d="M8.7 10.7V20.5"/><path d="M15.5 3.5v17"/><path d="M15.5 3.5c2.2 0 3.2 1.7 3.2 4.2 0 2.3-1 4-3.2 4"/>',
  washer: '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><circle cx="12" cy="13" r="4.2"/><path d="M8 7h.01M11.5 7h.01"/>',
  heating: '<path d="M12 3c2.4 3.4 4.4 5.5 4.4 8.4a4.4 4.4 0 0 1-8.8 0c0-1.9.9-3.4 2-4.7.2 1.6.8 2.4 1.6 2.4.9 0 1.2-1.6.8-6.1Z"/>',
  ac: '<path d="M12 3v18"/><path d="m4.6 7.5 14.8 9"/><path d="m19.4 7.5-14.8 9"/>',
  parking: '<circle cx="12" cy="12" r="8.6"/><path d="M10 16.5V8h3.1a2.6 2.6 0 0 1 0 5.2H10"/>',
  workspace: '<rect x="3" y="4.5" width="18" height="11" rx="1.6"/><path d="M8.5 19.5h7M12 15.5v4"/>',
  hot_tub: '<path d="M4 11.5h16v4a4.5 4.5 0 0 1-4.5 4.5h-7A4.5 4.5 0 0 1 4 15.5v-4Z"/><path d="M8 8.5c0-1.2 1.2-1.6 1.2-2.8M12 8.5c0-1.2 1.2-1.6 1.2-2.8M16 8.5c0-1.2 1.2-1.6 1.2-2.8"/>',
  pool: '<path d="M3 8.5c2 0 2 1.6 4 1.6s2-1.6 4-1.6 2 1.6 4 1.6 2-1.6 4-1.6"/><path d="M3 13c2 0 2 1.6 4 1.6s2-1.6 4-1.6 2 1.6 4 1.6 2-1.6 4-1.6"/><path d="M3 17.5c2 0 2 1.6 4 1.6s2-1.6 4-1.6 2 1.6 4 1.6 2-1.6 4-1.6"/>',
  fireplace: '<rect x="5" y="3.5" width="14" height="13" rx="1.5"/><path d="M12 13.6c-1.6 0-2.6-1.1-2.6-2.5 0-1.6 1.3-2.3 2.6-4 1.3 1.7 2.6 2.4 2.6 4 0 1.4-1 2.5-2.6 2.5Z"/><path d="M8 20.5h8"/>',
  firepit: '<path d="M12 4c2.2 2.6 3.6 4.3 3.6 6.4A3.6 3.6 0 0 1 12 14a3.6 3.6 0 0 1-3.6-3.6C8.4 8.3 9.8 6.6 12 4Z"/><path d="m4.5 20 15-3.4M19.5 20 4.5 16.6"/>',
  bbq: '<circle cx="12" cy="9" r="5.2"/><path d="M7 9h10"/><path d="M12 14.2V20M8.5 20h7"/>',
  deck: '<path d="M4 20v-9.5h16V20"/><path d="M12 10.5V4"/><path d="M4 10.5c2.2-3 4.9-4.4 8-4.4s5.8 1.4 8 4.4"/>',
  beach: '<circle cx="12" cy="8" r="3.2"/><path d="M3 16c2 0 2 1.6 4 1.6s2-1.6 4-1.6 2 1.6 4 1.6 2-1.6 4-1.6"/><path d="M3 20c2 0 2 1.2 4 1.2"/>',
  sauna: '<rect x="5.5" y="3.5" width="13" height="17" rx="1.6"/><path d="M9.5 8.5c0 1 .9 1.4.9 2.4M14 8.5c0 1 .9 1.4.9 2.4"/><path d="M8.5 17h7"/>',
  outdoor_shower: '<path d="M6 3.5v7"/><path d="M6 10.5h6.5"/><path d="M9 10.5v2"/><path d="M9 16.5h.01M12 15h.01M9 20h.01M13.5 19h.01"/>',
  tv: '<rect x="3" y="4.5" width="18" height="12" rx="1.6"/><path d="M8.5 20.5h7M12 16.5v4"/>',
  crib: '<rect x="4" y="6" width="16" height="13" rx="1.5"/><path d="M8 6v13M12 6v13M16 6v13"/><path d="M3 9.5h2M19 9.5h2"/>',
  pets: '<circle cx="7.5" cy="8" r="1.8"/><circle cx="12" cy="6.2" r="1.8"/><circle cx="16.5" cy="8" r="1.8"/><path d="M12 10.5c2.6 0 4.6 2 4.6 4.3 0 2-1.7 3.2-4.6 3.2s-4.6-1.2-4.6-3.2c0-2.3 2-4.3 4.6-4.3Z"/>',
  ev: '<path d="M13 3 6 13.2h4.8L10 21l7.2-10.4H12.4L13 3Z"/>',
  bolt: '<path d="M13 3 6 13.2h4.8L10 21l7.2-10.4H12.4L13 3Z"/>',
  book: '<path d="M4 5.5A2 2 0 0 1 6 3.5h13v17H6a2 2 0 0 0-2 2v-17Z"/><path d="M8 3.5v17"/>',
  key: '<circle cx="8" cy="8" r="3.6"/><path d="m10.6 10.6 8 8M16 16l2-2M18.5 18.5 21 16"/>',
  spark: '<path d="m12 3.5 1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9Z"/>',
  sliders: '<path d="M4 8h16M4 16h16"/><circle cx="9" cy="8" r="2.2"/><circle cx="15" cy="16" r="2.2"/>',
  home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-9.5Z"/>',
  message: '<path d="M20.5 12c0 4.1-3.8 7.4-8.5 7.4-1 0-2-.15-2.9-.43L4 20.5l1.6-3.8A7 7 0 0 1 3.5 12c0-4.1 3.8-7.4 8.5-7.4s8.5 3.3 8.5 7.4Z"/>',
  user: '<circle cx="12" cy="8.2" r="3.8"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  luggage: '<rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V4.5h6V7M9.5 11v5M14.5 11v5"/>',
  receipt: '<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2v-17Z"/><path d="M9 8h6M9 12h6"/>',
  download: '<path d="M12 4v11"/><path d="m7.5 11 4.5 4.5L16.5 11"/><path d="M4.5 19.5h15"/>',
  send: '<path d="M4 12 20.5 4l-4 16.5-4.6-6.1L4 12Z"/><path d="m11.9 14.4 4-4.6"/>',
  bell: '<path d="M6.5 10a5.5 5.5 0 0 1 11 0c0 4 1.5 5.5 1.5 5.5H5S6.5 14 6.5 10Z"/><path d="M10 18.5a2.2 2.2 0 0 0 4 0"/>',
  pencil: '<path d="M4.5 19.5h4L20 8a2.1 2.1 0 0 0-3-3L5.5 16.5v3Z"/><path d="m14.5 6.5 3 3"/>',
  trash: '<path d="M4.5 7h15"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l.8 12.2A1.5 1.5 0 0 0 8.8 20.5h6.4a1.5 1.5 0 0 0 1.5-1.3L17.5 7"/>',
  phone: '<path d="M7 3.5h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 5 5.7 2 2 0 0 1 7 3.5Z"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 4.5V10h-5.5"/>',
  mapPin: '<path d="M12 21.5s7-6.6 7-11.5a7 7 0 1 0-14 0c0 4.9 7 11.5 7 11.5Z"/><circle cx="12" cy="10" r="2.6"/>',
  lifebuoy: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.6"/><path d="m6 6 3.6 3.6M18 6l-3.6 3.6M18 18l-3.6-3.6M6 18l3.6-3.6"/>',
}

/**
 * Inline SVG icon. `filled` paints the shape (used for the saved heart).
 * Icons are decorative by default; pass a label to expose them to screen readers.
 */
export function icon(name, { cls = 'h-5 w-5', filled = false, label = '' } = {}) {
  const body = ICONS[name] || ICONS.info
  const paint = filled ? 'currentColor' : 'none'
  const a11y = label ? `role="img" aria-label="${escapeHtml(label)}"` : 'aria-hidden="true"'
  return `<svg viewBox="0 0 24 24" class="${cls}" fill="${paint}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" ${a11y}>${body}</svg>`
}

/** Amenity id -> icon name. */
const AMENITY_ICONS = {
  wifi: 'wifi', kitchen: 'kitchen', washer: 'washer', heating: 'heating', ac: 'ac', parking: 'parking',
  workspace: 'workspace', hot_tub: 'hot_tub', pool: 'pool', fireplace: 'fireplace', firepit: 'firepit',
  bbq: 'bbq', deck: 'deck', beach: 'beach', sauna: 'sauna', outdoor_shower: 'outdoor_shower',
  tv: 'tv', crib: 'crib', pets: 'pets', ev: 'ev',
}

export function amenityIcon(id, opts) {
  return icon(AMENITY_ICONS[id] || 'check', opts)
}

/* -------------------------------------------------------------------- DOM */

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function el(selector, root = document) {
  return root.querySelector(selector)
}

export function els(selector, root = document) {
  return Array.from(root.querySelectorAll(selector))
}

export function on(target, event, handler, options) {
  if (target) target.addEventListener(event, handler, options)
}

/* ------------------------------------------------------------------ query */

export function readQuery(search = window.location.search) {
  const params = new URLSearchParams(search)
  const out = {}
  params.forEach((value, key) => {
    out[key] = value
  })
  return out
}

/**
 * Writes the query string without adding history entries on every keystroke.
 * `replace` keeps the back button meaningful (one entry per real search).
 */
export function writeQuery(query, { replace = true, path = window.location.pathname } = {}) {
  const params = new URLSearchParams()
  Object.entries(query).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) params.set(key, value)
  })
  const qs = params.toString()
  const url = `${path}${qs ? `?${qs}` : ''}`
  if (replace) window.history.replaceState({}, '', url)
  else window.history.pushState({}, '', url)
}

/* ---------------------------------------------------------------- misc */

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

export function debounce(fn, wait = 200) {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), wait)
  }
}

/** '4.94' -> '4.94'; keeps one or two decimals consistent in the UI. */
export function rating(value) {
  return Number(value).toFixed(2)
}
