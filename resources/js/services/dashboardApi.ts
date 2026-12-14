import type {
  Account, AppNotification, Conversation, DashboardState, Listing, Payout, RefundEstimate,
  Reservation, StayReview, SupportTicket,
} from '@/types/dashboard'
import { properties } from '@/data/properties'
import { apiFetch, priceBreakdown } from './api'
import { addDays, daysBetween, todayISO } from '@/utils/dates'

/**
 * Dashboard API client.
 *
 * Every read and write is one authenticated request to the Laravel backend.
 * The server resolves the account from the Sanctum token, so no account id is
 * ever trusted from the client. See docs/api-contract.md and docs/dashboard.md.
 */

let cache: DashboardState | null = null

const emptyState = (): DashboardState => ({
  accounts: [], listings: [], reservations: [], conversations: [],
  reviews: [], payouts: [], notifications: [], tickets: [],
})

export function resetDemoData(): void {
  cache = null
}

/* ------------------------------- refunds ------------------------------- */

export function refundEstimateFor(reservation: Reservation, cancelOn = todayISO()): RefundEstimate {
  const days = daysBetween(cancelOn, reservation.checkIn)
  const paid = reservation.breakdown.total
  const policy = reservation.policy
  let ratio = 0
  let explanation = ''
  let deadline = reservation.checkIn

  if (policy === 'flexible') {
    ratio = days >= 1 ? 1 : 0
    deadline = addDays(reservation.checkIn, -1)
    explanation = days >= 1
      ? 'Flexible policy: full refund up to 24 hours before check-in.'
      : 'Flexible policy: cancellations inside 24 hours are not refundable.'
  } else if (policy === 'moderate') {
    ratio = days >= 5 ? 1 : days >= 1 ? 0.5 : 0
    deadline = addDays(reservation.checkIn, -5)
    explanation = days >= 5
      ? 'Moderate policy: full refund up to 5 days before check-in.'
      : days >= 1
        ? 'Moderate policy: 50% refund when cancelling between 5 days and 24 hours before check-in.'
        : 'Moderate policy: no refund inside 24 hours of check-in.'
  } else {
    ratio = days >= 7 ? 0.5 : 0
    deadline = addDays(reservation.checkIn, -7)
    explanation = days >= 7
      ? 'Strict policy: 50% refund up to 7 days before check-in.'
      : 'Strict policy: no refund inside 7 days of check-in.'
  }

  const refund = Math.round(paid * ratio)
  return { refund, kept: paid - refund, policy, explanation, deadline }
}

/* -------------------------------- client -------------------------------- */

export const dashboardApi = {
  async hostPaymentHistory(): Promise<{ data: Array<Record<string, unknown>>; totals: { gross: number; fees: number; refunds: number; net: number; count: number } }> {
    return apiFetch<{ data: Array<Record<string, unknown>>; totals: { gross: number; fees: number; refunds: number; net: number; count: number } }>('/host/payment-history', { auth: true })
  },

  async paymentCredentials(): Promise<unknown> {
    return apiFetch('/host/payment-credentials', { auth: true })
  },

  async savePaymentCredentials(payload: Record<string, unknown>): Promise<unknown> {
    return apiFetch('/host/payment-credentials', { method: 'PUT', auth: true, body: JSON.stringify(payload) })
  },

  async testPaymentCredentials(provider: 'stripe' | 'paypal'): Promise<unknown> {
    return apiFetch('/host/payment-credentials/test', { method: 'POST', auth: true, body: JSON.stringify({ provider }) })
  },

  async load(): Promise<DashboardState> {
    const state = await apiFetch<DashboardState>('/dashboard', { auth: true })
    cache = { ...emptyState(), ...state }
    return cache
  },

  reset(): void {
    resetDemoData()
  },

  async account(id: string): Promise<Account | null> {
    const state = cache ?? (await this.load())
    return state.accounts.find((a) => a.id === id) ?? null
  },

  async updateAccount(id: string, patch: Partial<Account>): Promise<Account> {
    const updated = await apiFetch<Account>(`/accounts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(patch),
    })
    return updated
  },

  async submitApplication(id: string, profile: Account['hostProfile']): Promise<Account> {
    const updated = await apiFetch<Account>(`/accounts/${encodeURIComponent(id)}/host-application`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(profile ?? {}),
    })
    return updated
  },

  /** Demo-only: the prototype has no admin console, so the applicant can preview both decisions. */
  async simulateDecision(id: string, decision: 'approved' | 'rejected', reason?: string): Promise<Account> {
    const updated = await apiFetch<Account>(`/accounts/${encodeURIComponent(id)}/host-decision`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ decision, reason }),
    })
    return updated
  },

  async reservations(): Promise<Reservation[]> {
    const state = cache ?? (await this.load())
    return state.reservations
  },

  async reservation(code: string): Promise<Reservation | null> {
    try {
      return await apiFetch<Reservation>(`/reservations/${encodeURIComponent(code)}`, { auth: true })
    } catch {
      return null
    }
  },

  async cancelReservation(code: string): Promise<Reservation> {
    const updated = await apiFetch<Reservation>(`/reservations/${encodeURIComponent(code)}/cancel`, {
      method: 'POST',
      auth: true,
    })
    if (cache) {
      const index = cache.reservations.findIndex((r) => r.code === updated.code)
      if (index === -1) cache.reservations.unshift(updated)
      else cache.reservations[index] = updated
    }
    return updated
  },

  async listConversations(): Promise<Conversation[]> {
    const rows = await apiFetch<Conversation[]>('/conversations', { auth: true })
    if (cache) cache.conversations = rows
    return rows
  },

  async openConversation(reservationCode: string): Promise<Conversation> {
    const conv = await apiFetch<Conversation>('/conversations', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ reservationCode }),
    })
    return conv
  },

  async sendMessage(conversationId: string, from: 'guest' | 'host', _authorName: string, body: string): Promise<Conversation> {
    const updated = await apiFetch<Conversation>(`/conversations/${encodeURIComponent(conversationId)}/messages`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ body, from }),
    })
    return updated
  },

  async markRead(conversationId: string, _role: 'guest' | 'host'): Promise<Conversation | null> {
    try {
      const updated = await apiFetch<Conversation>(`/conversations/${encodeURIComponent(conversationId)}/read`, {
        method: 'POST',
        auth: true,
      })
      return updated
    } catch {
      return null
    }
  },

  async addReview(input: { reservationCode: string; rating: number; text: string }): Promise<StayReview> {
    const review = await apiFetch<StayReview>(`/reservations/${encodeURIComponent(input.reservationCode)}/review`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ rating: input.rating, text: input.text }),
    })
    return review
  },

  async replyToReview(reviewId: string, reply: string): Promise<StayReview> {
    const review = await apiFetch<StayReview>(`/reviews/${encodeURIComponent(reviewId)}/reply`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ reply }),
    })
    return review
  },

  async saveListing(listing: Listing): Promise<Listing> {
    const state = cache ?? (await this.load())
    const exists = state.listings.some((l) => l.id === listing.id)
    const saved = exists
      ? await apiFetch<Listing>(`/listings/${encodeURIComponent(listing.id)}`, {
          method: 'PATCH',
          auth: true,
          body: JSON.stringify(listing),
        })
      : await apiFetch<Listing>('/listings', {
          method: 'POST',
          auth: true,
          body: JSON.stringify(listing),
        })
    return saved
  },

  async deleteListing(id: string): Promise<void> {
    await apiFetch(`/listings/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true })
    if (cache) cache.listings = cache.listings.filter((l) => l.id !== id)
  },

  async setListingStatus(id: string, status: Listing['status'], reason?: string): Promise<Listing> {
    const updated = await apiFetch<Listing>(`/listings/${encodeURIComponent(id)}/status`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ status, reason }),
    })
    return updated
  },

  async setBlockedDates(id: string, dates: string[]): Promise<Listing> {
    const updated = await apiFetch<Listing>(`/listings/${encodeURIComponent(id)}/blocked-dates`, {
      method: 'PUT',
      auth: true,
      body: JSON.stringify({ dates }),
    })
    return updated
  },

  async payouts(): Promise<Payout[]> {
    try {
      return await apiFetch<Payout[]>('/payouts', { auth: true })
    } catch {
      return []
    }
  },

  async rememberNotification(notification: AppNotification): Promise<void> {
    const saved = await apiFetch<AppNotification>('/notifications', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(notification),
    })
  },

  /** Latest notifications for the signed-in account, newest first. */
  async notifications(): Promise<AppNotification[]> {
    const res = await apiFetch<{ data: AppNotification[]; unread: number }>('/notifications', { auth: true })
    if (cache) cache.notifications = res.data
    return res.data
  },

  async markNotificationsRead(ids: string[]): Promise<void> {
    await apiFetch('/notifications/read', { method: 'POST', auth: true, body: JSON.stringify({ ids }) })
    if (cache) cache.notifications.forEach((n) => { if (ids.includes(n.id)) n.read = true })
  },

  async createTicket(subject: string, body: string): Promise<SupportTicket> {
    const ticket = await apiFetch<SupportTicket>('/tickets', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ subject, body }),
    })
    // The dashboard store inserts the returned ticket; touching the cache here
    // would add it twice because the store holds the same array.
    return ticket
  },
}

/** Suggested nightly price band shown in the listing editor, from comparable stays. */
export function priceHint(state: string): { low: number; high: number } {
  const sameState = properties.filter((p) => p.stateCode === state)
  const pool = sameState.length ? sameState : properties
  const prices = pool.map((p) => p.pricePerNight).sort((a, b) => a - b)
  const low = prices[Math.floor(prices.length * 0.25)]
  const high = prices[Math.floor(prices.length * 0.75)]
  return { low, high }
}

export { priceBreakdown }
