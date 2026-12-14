import type {
  SiteContent,
  Amenity, Booking, BookingStatus, Destination, GuestDetails, PaymentConfig, PaymentMethod, PriceBreakdown, Property, SearchQuery, SessionUser,
} from '@/types'
import { properties, setCatalogue } from '@/data/properties'
import { destinations, setDestinations } from '@/data/destinations'
import { AMENITIES } from '@/data/content'
import { nightsBetween } from '@/utils/dates'

/**
 * HTTP API layer for the Laravel backend in this repository (routes/api.php).
 *
 * Every function here calls the REST contract in docs/api-contract.md. Point
 * VITE_API_BASE_URL at the Laravel host (default `/api`, proxied by Vite in dev).
 * The bundled demo content in src/data stays as an offline fallback so the UI
 * still renders if the API is unreachable.
 */

const BASE = String((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL ?? '/api').replace(/\/+$/, '')

const TOKEN_KEY = 'staynest.token.v1'
const ACCOUNT_KEY = 'staynest.session.account.v1'

const KEY = {
  wishlist: 'staynest.wishlist.v1',
  bookings: 'staynest.bookings.v1',
  users: 'staynest.users.v1',
  session: 'staynest.session.v1',
}

const read = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
const write = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage may be unavailable in private mode: the app still works in memory */
  }
}

export const PLATFORM_FEE_RATE = 0.09
export const TAX_RATE = 0.085
export const PER_PAGE = 9

export function priceBreakdown(property: Property, checkIn: string, checkOut: string): PriceBreakdown {
  const nights = Math.max(1, nightsBetween(checkIn, checkOut) || 1)
  const nightly = property.pricePerNight * nights
  const cleaning = property.cleaningFee
  const platform = Math.round(nightly * PLATFORM_FEE_RATE)
  const tax = Math.round((nightly + cleaning + platform) * TAX_RATE)
  return { nights, nightly, cleaning, platform, tax, total: nightly + cleaning + platform + tax }
}

export function unavailableDates(property: Property): string[] {
  return property.blocked
}

export function isRangeAvailable(property: Property, checkIn: string, checkOut: string): boolean {
  if (!checkIn || !checkOut) return true
  const nights = nightsBetween(checkIn, checkOut)
  if (nights < 1) return false
  const blocked = new Set(property.blocked)
  for (let i = 0; i < nights; i++) {
    const d = new Date(checkIn + 'T12:00:00')
    d.setDate(d.getDate() + i)
    if (blocked.has(d.toISOString().slice(0, 10))) return false
  }
  return true
}

/* ------------------------------ transport ------------------------------ */

export interface ApiError extends Error {
  status?: number
  errors?: Record<string, string[]>
}

/** The API wraps lists in { data }, older callers pass a bare array. */
function normalizeWishlist(payload: unknown): string[] {
  if (Array.isArray(payload)) return payload.filter((s): s is string => typeof s === 'string')
  const rows = (payload as { data?: unknown } | null)?.data
  return Array.isArray(rows) ? rows.filter((s): s is string => typeof s === 'string') : []
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* ignore */
  }
}

export async function uploadFiles(
  files: File[],
  folder: 'general' | 'listings' | 'destinations' | 'homepage' = 'general',
): Promise<string[]> {
  if (!files.length) return []
  const form = new FormData()
  form.append('folder', folder)
  if (files.length === 1) {
    form.append('file', files[0])
  } else {
    files.forEach((f) => form.append('files[]', f))
  }

  let token = getToken()
  if (!token) token = await ensureSession()
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${BASE}/uploads`, {
    method: 'POST',
    headers,
    body: form,
  })
  const text = await res.text()
  let data: { url?: string; urls?: string[]; message?: string; errors?: Record<string, string[]> } | null = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }
  if (!res.ok) {
    const firstError = data?.errors ? Object.values(data.errors).flat()[0] : null
    throw new Error(firstError || data?.message || 'Upload failed.')
  }
  return data?.urls?.length ? data.urls : data?.url ? [data.url] : []
}

export async function apiFetch<T>(path: string, options: RequestInit & { auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (options.body) headers['Content-Type'] = 'application/json'
  let token = getToken()
  if (options.auth && !token) token = await ensureSession()
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(BASE + path, { ...options, headers: { ...headers, ...(options.headers as Record<string, string> | undefined) } })
  const text = await res.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }

  if (!res.ok) {
    if (res.status === 401) setToken(null)
    const payload = (data ?? {}) as { message?: string; errors?: Record<string, string[]> }
    const err = new Error(payload.message || 'Something went wrong. Please try again.') as ApiError
    err.status = res.status
    err.errors = payload.errors
    throw err
  }

  return data as T
}

/**
 * The dashboard demo buttons sign in without a password. This exchanges the
 * remembered demo account for a real Sanctum token so every dashboard read is
 * still authenticated server-side (the API never trusts an account id).
 */
let sessionPromise: Promise<string | null> | null = null
export async function ensureSession(): Promise<string | null> {
  const existing = getToken()
  if (existing) return existing
  const account = localStorage.getItem(ACCOUNT_KEY)
  if (!account) return null
  if (!sessionPromise) {
    sessionPromise = (async () => {
      try {
        const res = await apiFetch<{ token: string }>('/auth/demo', {
          method: 'POST',
          body: JSON.stringify({ account }),
        })
        setToken(res.token)
        return res.token
      } catch {
        return null
      } finally {
        sessionPromise = null
      }
    })()
  }
  return sessionPromise
}

/* ------------------------------- catalogue ------------------------------ */

let catalogue: Promise<void> | null = null

/** Loads the live catalogue once and keeps the bundled demo arrays in step. */
export async function bootstrapCatalogue(): Promise<void> {
  if (!catalogue) {
    catalogue = (async () => {
      try {
        const [props, dests] = await Promise.all([
          apiFetch<{ data: Property[] }>('/properties?perPage=50'),
          apiFetch<Destination[]>('/destinations'),
        ])
        if (props?.data?.length) setCatalogue(props.data)
        if (Array.isArray(dests) && dests.length) setDestinations(dests)
      } catch {
        /* API offline: the bundled demo content stays in place */
      }
    })()
  }
  return catalogue
}

export interface SearchResult {
  data: Property[]
  meta: { page: number; perPage: number; total: number; totalPages: number }
}

function searchQuery(q: SearchQuery): string {
  const params = new URLSearchParams()
  if (q.destination) params.set('destination', q.destination)
  if (q.checkIn) params.set('checkIn', q.checkIn)
  if (q.checkOut) params.set('checkOut', q.checkOut)
  if (q.guests) params.set('guests', String(q.guests))
  if (q.minPrice) params.set('minPrice', String(q.minPrice))
  if (q.maxPrice) params.set('maxPrice', String(q.maxPrice))
  if (q.types.length) params.set('types', q.types.join(','))
  if (q.bedrooms) params.set('bedrooms', String(q.bedrooms))
  if (q.bathrooms) params.set('bathrooms', String(q.bathrooms))
  if (q.amenities.length) params.set('amenities', q.amenities.join(','))
  if (q.sort) params.set('sort', q.sort)
  params.set('page', String(q.page || 1))
  params.set('perPage', String(PER_PAGE))
  return params.toString()
}

const toBooking = (row: Record<string, unknown>): Booking => ({
  code: String(row.code ?? ''),
  propertySlug: String(row.propertySlug ?? ''),
  propertyTitle: String(row.propertyTitle ?? ''),
  propertyPhoto: String(row.propertyPhoto ?? ''),
  city: String(row.city ?? ''),
  state: String(row.state ?? ''),
  checkIn: String(row.checkIn ?? ''),
  checkOut: String(row.checkOut ?? ''),
  guests: Number(row.guests ?? 1),
  guest: (row.guest as GuestDetails) ?? { firstName: '', lastName: '', email: '', phone: '', message: '' },
  breakdown: row.breakdown as PriceBreakdown,
  status: (row.status as BookingStatus) ?? 'processing',
  paymentStatus: row.paymentStatus ? String(row.paymentStatus) : undefined,
  paymentMethod: row.paymentMethod ? String(row.paymentMethod) : undefined,
  paymentTransactionId: row.paymentTransactionId ? String(row.paymentTransactionId) : undefined,
  paidAt: row.paidAt ? String(row.paidAt) : undefined,
  createdAt: String(row.createdAt ?? new Date().toISOString()),
  failureReason: row.failureReason ? String(row.failureReason) : undefined,
})

/* --------------------------------- api --------------------------------- */

export const api = {
  /** Resolve saved slugs from the API, so the wishlist never reads the bundled catalogue. */
  async bySlugs(slugs: string[]): Promise<Property[]> {
    const unique = Array.from(new Set(slugs.filter(Boolean)))
    if (!unique.length) return []
    try {
      const res = await apiFetch<{ data?: Property[]; items?: Property[] }>(
        `/properties?slugs=${encodeURIComponent(unique.join(','))}&perPage=${unique.length}`,
      )
      // The API wraps lists in { data }; keep the older { items } shape working.
      return res.data ?? res.items ?? []
    } catch {
      return properties.filter((p) => unique.includes(p.slug))
    }
  },

  /** Amenity catalogue, maintained in the admin panel. */
  async amenities(): Promise<Amenity[]> {
    try {
      return await apiFetch<Amenity[]>('/amenities')
    } catch {
      return AMENITIES
    }
  },

  async site(): Promise<SiteContent> {
    return apiFetch<SiteContent>('/site')
  },

  async destinations(): Promise<Destination[]> {
    await bootstrapCatalogue()
    return destinations
  },

  async searchProperties(q: SearchQuery): Promise<SearchResult> {
    await bootstrapCatalogue()
    try {
      return await apiFetch<SearchResult>(`/properties?${searchQuery(q)}`)
    } catch {
      return { data: [], meta: { page: 1, perPage: PER_PAGE, total: 0, totalPages: 1 } }
    }
  },

  async property(slug: string): Promise<Property | null> {
    try {
      return await apiFetch<Property>(`/properties/${encodeURIComponent(slug)}`)
    } catch (error) {
      if ((error as ApiError).status === 404) return null
      throw error
    }
  },

  async featured(limit = 6): Promise<Property[]> {
    const res = await apiFetch<{ data: Property[] }>(`/properties?featured=1&limit=${limit}`)
    return res.data
  },

  async collection(name: string, limit = 4): Promise<Property[]> {
    const res = await apiFetch<{ data: Property[] }>(`/properties?collection=${encodeURIComponent(name)}&limit=${limit}`)
    return res.data
  },

  async related(slug: string, limit = 4): Promise<Property[]> {
    return apiFetch<Property[]>(`/properties/${encodeURIComponent(slug)}/related?limit=${limit}`)
  },

  async propertyReviews(slug: string): Promise<Array<{ id: string; guestId?: string | null; guestName: string; rating: number; text: string; at: string; hostReply?: string | null; status?: 'published' | 'hidden' }>> {
    return apiFetch(`/properties/${encodeURIComponent(slug)}/reviews`, { auth: Boolean(getToken()) })
  },

  async submitPropertyReview(slug: string, payload: { rating: number; text: string }): Promise<{ id: string; guestId?: string | null; guestName: string; rating: number; text: string; at: string; hostReply?: string | null; status?: 'published' | 'hidden' }> {
    return apiFetch(`/properties/${encodeURIComponent(slug)}/reviews`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    })
  },

  async setReviewStatus(reviewId: string, status: 'published' | 'hidden'): Promise<{ id: string; status: 'published' | 'hidden' }> {
    return apiFetch(`/reviews/${encodeURIComponent(reviewId)}/status`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ status }),
    })
  },

  async availability(slug: string): Promise<{ blocked: string[] }> {
    return apiFetch<{ blocked: string[] }>(`/properties/${encodeURIComponent(slug)}/availability`)
  },

  async paymentConfig(): Promise<PaymentConfig> {
    return apiFetch<PaymentConfig>('/payments/config')
  },

  async createBooking(input: {
    propertySlug: string
    checkIn: string
    checkOut: string
    guests: number
    guest: GuestDetails
    paymentMethod?: PaymentMethod
  }): Promise<Booking> {
    const booking = await apiFetch<Record<string, unknown>>('/bookings', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ ...input, acceptedPolicies: true }),
    })
    const parsed = toBooking(booking)
    write(KEY.bookings, [parsed, ...read<Booking[]>(KEY.bookings, []).filter((b) => b.code !== parsed.code)])
    return parsed
  },

  async createStripeCheckout(code: string): Promise<{ mode: 'live' | 'sandbox'; sessionId: string; url: string }> {
    return apiFetch<{ mode: 'live' | 'sandbox'; sessionId: string; url: string }>(
      `/bookings/${encodeURIComponent(code)}/stripe/checkout`,
      {
        method: 'POST',
        body: JSON.stringify({ origin: window.location.origin }),
      },
    )
  },

  async verifyStripeCheckout(code: string, sessionId?: string, outcome?: 'success' | 'declined'): Promise<Booking> {
    const booking = await apiFetch<Record<string, unknown>>(
      `/bookings/${encodeURIComponent(code)}/stripe/verify`,
      {
        method: 'POST',
        body: JSON.stringify({ sessionId, outcome }),
      },
    )
    const parsed = toBooking(booking)
    write(KEY.bookings, read<Booking[]>(KEY.bookings, []).map((b) => (b.code === parsed.code ? parsed : b)))
    return parsed
  },

  async createPayPalOrder(code: string): Promise<{ mode: 'live' | 'sandbox'; orderId: string; approveUrl: string }> {
    return apiFetch<{ mode: 'live' | 'sandbox'; orderId: string; approveUrl: string }>(
      `/bookings/${encodeURIComponent(code)}/paypal/order`,
      {
        method: 'POST',
        body: JSON.stringify({ origin: window.location.origin }),
      },
    )
  },

  async capturePayPalOrder(code: string, orderId?: string, outcome?: 'success' | 'declined'): Promise<Booking> {
    const booking = await apiFetch<Record<string, unknown>>(
      `/bookings/${encodeURIComponent(code)}/paypal/capture`,
      {
        method: 'POST',
        body: JSON.stringify({ orderId, outcome }),
      },
    )
    const parsed = toBooking(booking)
    write(KEY.bookings, read<Booking[]>(KEY.bookings, []).map((b) => (b.code === parsed.code ? parsed : b)))
    return parsed
  },

  /**
   * Demo payment result. A card ending 0002 fails, everything else succeeds,
   * mirroring the usual sandbox convention so the failure screen is testable.
   */
  async confirmBooking(code: string, cardNumber: string): Promise<Booking> {
    const booking = await apiFetch<Record<string, unknown>>(`/bookings/${encodeURIComponent(code)}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ cardNumber }),
    })
    const parsed = toBooking(booking)
    write(KEY.bookings, read<Booking[]>(KEY.bookings, []).map((b) => (b.code === parsed.code ? parsed : b)))
    return parsed
  },

  async booking(code: string): Promise<Booking | null> {
    try {
      const booking = await apiFetch<Record<string, unknown>>(`/bookings/${encodeURIComponent(code)}`)
      return toBooking(booking)
    } catch (error) {
      if ((error as ApiError).status === 404) return null
      throw error
    }
  },

  async myBookings(): Promise<Booking[]> {
    const local = read<Booking[]>(KEY.bookings, [])
    if (!getToken()) return local
    try {
      const state = await apiFetch<{ reservations: Record<string, unknown>[] }>('/dashboard', { auth: true })
      const account = localStorage.getItem(ACCOUNT_KEY)
      return (state.reservations ?? [])
        .filter((r) => !account || r.guestId === account)
        .map((r) => {
          const name = String(r.guestName ?? '').split(' ')
          return toBooking({
            ...r,
            guest: { firstName: name[0] ?? '', lastName: name.slice(1).join(' '), email: r.guestEmail, phone: '', message: '' },
            status: r.status === 'canceled' ? 'failed' : 'confirmed',
          })
        })
    } catch {
      return local
    }
  },

  wishlist(): string[] {
    return read<string[]>(KEY.wishlist, [])
  },

  /**
   * Loads the wishlist stored against the account and merges anything saved
   * before signing in, so the list follows the user across devices.
   */
  async pullWishlist(): Promise<string[]> {
    const local = read<string[]>(KEY.wishlist, [])
    if (!getToken()) return local
    try {
      const server = normalizeWishlist(await apiFetch<unknown>('/wishlist', { auth: true }))
      const merged = [...new Set([...server, ...local])]
      const add = merged.filter((s) => !server.includes(s))
      if (add.length) {
        await Promise.all(add.map((s) => apiFetch(`/wishlist/${encodeURIComponent(s)}`, { method: 'POST', auth: true })))
      }
      write(KEY.wishlist, merged)
      return merged
    } catch {
      return local
    }
  },

  setWishlist(slugs: string[]): void {
    write(KEY.wishlist, slugs)
    if (!getToken()) return
    void (async () => {
      try {
        const server = normalizeWishlist(await apiFetch<unknown>('/wishlist', { auth: true }))
        const add = slugs.filter((s) => !server.includes(s))
        const remove = server.filter((s) => !slugs.includes(s))
        await Promise.all([
          ...add.map((s) => apiFetch(`/wishlist/${encodeURIComponent(s)}`, { method: 'POST', auth: true })),
          ...remove.map((s) => apiFetch(`/wishlist/${encodeURIComponent(s)}`, { method: 'DELETE', auth: true })),
        ])
      } catch {
        /* the local list stays authoritative until the API is reachable */
      }
    })()
  },

  currentUser(): SessionUser | null {
    return read<SessionUser | null>(KEY.session, null)
  },

  async login(email: string, password: string): Promise<SessionUser> {
    const res = await apiFetch<{ token: string; user: SessionUser; account: { id: string } }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    setToken(res.token)
    try {
      localStorage.setItem(ACCOUNT_KEY, res.account.id)
    } catch {
      /* ignore */
    }
    write(KEY.session, res.user)
    return res.user
  },

  async register(name: string, email: string, password: string): Promise<SessionUser> {
    const res = await apiFetch<{ token: string; user: SessionUser; account: { id: string } }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    })
    setToken(res.token)
    try {
      localStorage.setItem(ACCOUNT_KEY, res.account.id)
    } catch {
      /* ignore */
    }
    write(KEY.session, res.user)
    return res.user
  },

  async verifyEmail(email: string): Promise<SessionUser> {
    const res = await apiFetch<{ user: SessionUser }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
    write(KEY.session, res.user)
    return res.user
  },

  async requestReset(email: string): Promise<void> {
    await apiFetch<{ message: string; token?: string }>('/auth/forgot', {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
  },

  async resetPassword(email: string, password: string, token?: string): Promise<void> {
    let resetToken = token
    if (!resetToken) {
      const res = await apiFetch<{ token?: string }>('/auth/forgot', {
        method: 'POST',
        body: JSON.stringify({ email }),
      })
      resetToken = res.token
    }
    if (!resetToken) throw new Error('That reset link is no longer valid.')
    await apiFetch('/auth/reset', {
      method: 'POST',
      body: JSON.stringify({ email, password, token: resetToken }),
    })
  },

  logout(): void {
    if (getToken()) {
      void apiFetch('/auth/logout', { method: 'POST', auth: true }).catch(() => undefined)
    }
    setToken(null)
    write(KEY.session, null)
  },
}

export { properties }
