import { apiFetch } from './api'
import type { AdminAmenityRow, AdminAnalytics, AdminCouponPayload, AdminCouponRow, AdminPagePayload, AdminPageRow, AnalyticsRange,
  AccountStatus, AdminDestinationRow, AdminFaqRow, AdminTestimonialRow, AdminBookingRow, AdminOverview, AdminPayoutRow, AdminPropertyRow, AdminReviewRow,
  AdminRole, AdminSettings, AdminTicketRow, AdminUserRow, HostStatus, Paged, PropertyStatus,
  PayoutStatus, ReviewStatus, TicketStatus,
} from '@/types/admin'

/**
 * Admin API client. Every call is authenticated with the signed-in account's
 * Sanctum token and the server enforces `role === 'admin'` on each route.
 */

const auth = { auth: true } as const

const query = (params: Record<string, string | number | undefined>): string => {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '' && value !== 'all') search.set(key, String(value))
  })
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export const adminApi = {
  overview(): Promise<AdminOverview> {
    return apiFetch<AdminOverview>('/admin/overview', auth)
  },

  users(params: { search?: string; role?: AdminRole | 'all'; status?: AccountStatus | 'all'; page?: number } = {}): Promise<Paged<AdminUserRow>> {
    return apiFetch<Paged<AdminUserRow>>(`/admin/users${query(params)}`, auth)
  },

  updateUser(id: string, patch: { role?: AdminRole; status?: AccountStatus; hostStatus?: HostStatus; rejectionReason?: string }): Promise<AdminUserRow> {
    return apiFetch<AdminUserRow>(`/admin/users/${encodeURIComponent(id)}`, { ...auth, method: 'PATCH', body: JSON.stringify(patch) })
  },

  properties(params: { search?: string; status?: PropertyStatus | 'all'; page?: number } = {}): Promise<Paged<AdminPropertyRow>> {
    return apiFetch<Paged<AdminPropertyRow>>(`/admin/properties${query(params)}`, auth)
  },

  updateProperty(id: string, patch: {
    status?: PropertyStatus
    featured?: boolean
    rejectionReason?: string
    title?: string
    summary?: string
    pricePerNight?: number
    cleaningFee?: number
    guests?: number
    bedrooms?: number
    beds?: number
    baths?: number
  }): Promise<AdminPropertyRow> {
    return apiFetch<AdminPropertyRow>(`/admin/properties/${encodeURIComponent(id)}`, { ...auth, method: 'PATCH', body: JSON.stringify(patch) })
  },

  deleteProperty(id: string): Promise<{ deleted: boolean; id: string }> {
    return apiFetch<{ deleted: boolean; id: string }>(`/admin/properties/${encodeURIComponent(id)}`, { ...auth, method: 'DELETE' })
  },

  bookings(params: { search?: string; status?: string; page?: number } = {}): Promise<Paged<AdminBookingRow> & { totals: { bookings: number; gross: number; fees: number; canceled: number } }> {
    return apiFetch(`/admin/bookings${query(params)}`, auth)
  },

  cancelBooking(code: string, reason: string): Promise<AdminBookingRow & { refund: number; kept: number; explanation: string }> {
    return apiFetch(`/admin/bookings/${encodeURIComponent(code)}/cancel`, { ...auth, method: 'POST', body: JSON.stringify({ reason }) })
  },

  payouts(params: { status?: PayoutStatus | 'all'; page?: number } = {}): Promise<Paged<AdminPayoutRow> & { totals: { pending: number; paid: number; held: number } }> {
    return apiFetch(`/admin/payouts${query(params)}`, auth)
  },

  updatePayout(id: string, patch: { status: PayoutStatus; method?: string }): Promise<AdminPayoutRow> {
    return apiFetch<AdminPayoutRow>(`/admin/payouts/${encodeURIComponent(id)}`, { ...auth, method: 'PATCH', body: JSON.stringify(patch) })
  },

  tickets(params: { status?: TicketStatus | 'all'; page?: number } = {}): Promise<Paged<AdminTicketRow>> {
    return apiFetch<Paged<AdminTicketRow>>(`/admin/tickets${query(params)}`, auth)
  },

  replyTicket(id: string, reply: string, status: TicketStatus): Promise<AdminTicketRow> {
    return apiFetch<AdminTicketRow>(`/admin/tickets/${encodeURIComponent(id)}/reply`, { ...auth, method: 'POST', body: JSON.stringify({ reply, status }) })
  },

  reviews(params: { status?: ReviewStatus | 'all'; rating?: number; page?: number } = {}): Promise<Paged<AdminReviewRow> & { totals: { published: number; hidden: number; average: number } }> {
    return apiFetch(`/admin/reviews${query(params)}`, auth)
  },

  moderateReview(id: string, status: ReviewStatus): Promise<AdminReviewRow> {
    return apiFetch<AdminReviewRow>(`/admin/reviews/${encodeURIComponent(id)}`, { ...auth, method: 'PATCH', body: JSON.stringify({ status }) })
  },

  destinations(): Promise<{ data: AdminDestinationRow[] }> {
    return apiFetch<{ data: AdminDestinationRow[] }>('/admin/destinations', auth)
  },

  createDestination(payload: { name: string; state: string; blurb?: string; photo?: string; sort?: number }): Promise<AdminDestinationRow> {
    return apiFetch<AdminDestinationRow>('/admin/destinations', { ...auth, method: 'POST', body: JSON.stringify(payload) })
  },

  updateDestination(slug: string, payload: Partial<{ name: string; state: string; blurb: string; photo: string; sort: number; status: ReviewStatus }>): Promise<AdminDestinationRow> {
    return apiFetch<AdminDestinationRow>(`/admin/destinations/${encodeURIComponent(slug)}`, { ...auth, method: 'PATCH', body: JSON.stringify(payload) })
  },

  deleteDestination(slug: string): Promise<{ deleted: boolean }> {
    return apiFetch<{ deleted: boolean }>(`/admin/destinations/${encodeURIComponent(slug)}`, { ...auth, method: 'DELETE' })
  },

  faqs(): Promise<{ data: AdminFaqRow[] }> {
    return apiFetch<{ data: AdminFaqRow[] }>('/admin/faqs', auth)
  },

  createFaq(payload: { q: string; a: string }): Promise<AdminFaqRow> {
    return apiFetch<AdminFaqRow>('/admin/faqs', { ...auth, method: 'POST', body: JSON.stringify(payload) })
  },

  updateFaq(id: string, payload: Partial<{ q: string; a: string; status: ReviewStatus; sort: number }>): Promise<AdminFaqRow> {
    return apiFetch<AdminFaqRow>(`/admin/faqs/${encodeURIComponent(id)}`, { ...auth, method: 'PATCH', body: JSON.stringify(payload) })
  },

  deleteFaq(id: string): Promise<{ deleted: boolean }> {
    return apiFetch<{ deleted: boolean }>(`/admin/faqs/${encodeURIComponent(id)}`, { ...auth, method: 'DELETE' })
  },

  testimonials(): Promise<{ data: AdminTestimonialRow[] }> {
    return apiFetch<{ data: AdminTestimonialRow[] }>('/admin/testimonials', auth)
  },

  createTestimonial(payload: { name: string; location?: string; text: string; rating?: number }): Promise<AdminTestimonialRow> {
    return apiFetch<AdminTestimonialRow>('/admin/testimonials', { ...auth, method: 'POST', body: JSON.stringify(payload) })
  },

  updateTestimonial(id: string, payload: Partial<{ name: string; location: string; text: string; rating: number; status: ReviewStatus; sort: number }>): Promise<AdminTestimonialRow> {
    return apiFetch<AdminTestimonialRow>(`/admin/testimonials/${encodeURIComponent(id)}`, { ...auth, method: 'PATCH', body: JSON.stringify(payload) })
  },

  deleteTestimonial(id: string): Promise<{ deleted: boolean }> {
    return apiFetch<{ deleted: boolean }>(`/admin/testimonials/${encodeURIComponent(id)}`, { ...auth, method: 'DELETE' })
  },

  amenities(): Promise<{ data: AdminAmenityRow[] }> {
    return apiFetch<{ data: AdminAmenityRow[] }>('/admin/amenities', auth)
  },

  createAmenity(payload: { label: string; group: string; icon?: string; status?: string }): Promise<AdminAmenityRow> {
    return apiFetch<AdminAmenityRow>('/admin/amenities', { ...auth, method: 'POST', body: JSON.stringify(payload) })
  },

  updateAmenity(id: string, payload: Partial<Pick<AdminAmenityRow, 'label' | 'group' | 'icon' | 'status'>>): Promise<AdminAmenityRow> {
    return apiFetch<AdminAmenityRow>(`/admin/amenities/${encodeURIComponent(id)}`, { ...auth, method: 'PATCH', body: JSON.stringify(payload) })
  },

  deleteAmenity(id: string): Promise<{ deleted: boolean }> {
    return apiFetch<{ deleted: boolean }>(`/admin/amenities/${encodeURIComponent(id)}`, { ...auth, method: 'DELETE' })
  },

  coupons(params: { search?: string; status?: 'active' | 'paused' | 'all' } = {}): Promise<{ data: AdminCouponRow[]; totals: { total: number; active: number; paused: number; used: number } }> {
    return apiFetch(`/admin/coupons${query(params)}`, auth)
  },

  createCoupon(payload: AdminCouponPayload): Promise<AdminCouponRow> {
    return apiFetch<AdminCouponRow>('/admin/coupons', { ...auth, method: 'POST', body: JSON.stringify(payload) })
  },

  updateCoupon(id: string, payload: AdminCouponPayload): Promise<AdminCouponRow> {
    return apiFetch<AdminCouponRow>(`/admin/coupons/${encodeURIComponent(id)}`, { ...auth, method: 'PATCH', body: JSON.stringify(payload) })
  },

  deleteCoupon(id: string): Promise<{ deleted: boolean; id: string }> {
    return apiFetch<{ deleted: boolean; id: string }>(`/admin/coupons/${encodeURIComponent(id)}`, { ...auth, method: 'DELETE' })
  },

  analytics(range: AnalyticsRange = '12m'): Promise<AdminAnalytics> {
    return apiFetch<AdminAnalytics>(`/admin/analytics${query({ range })}`, auth)
  },

  pages(): Promise<{ data: AdminPageRow[] }> {
    return apiFetch<{ data: AdminPageRow[] }>('/admin/pages', auth)
  },

  createPage(payload: AdminPagePayload): Promise<AdminPageRow> {
    return apiFetch<AdminPageRow>('/admin/pages', { ...auth, method: 'POST', body: JSON.stringify(payload) })
  },

  updatePage(slug: string, payload: AdminPagePayload): Promise<AdminPageRow> {
    return apiFetch<AdminPageRow>(`/admin/pages/${encodeURIComponent(slug)}`, { ...auth, method: 'PATCH', body: JSON.stringify(payload) })
  },

  deletePage(slug: string): Promise<{ deleted: boolean; slug: string }> {
    return apiFetch<{ deleted: boolean; slug: string }>(`/admin/pages/${encodeURIComponent(slug)}`, { ...auth, method: 'DELETE' })
  },

  settings(): Promise<{ settings: AdminSettings }> {
    return apiFetch<{ settings: AdminSettings }>('/admin/settings', auth)
  },

  saveSettings(patch: Partial<AdminSettings>): Promise<{ settings: AdminSettings }> {
    return apiFetch<{ settings: AdminSettings }>('/admin/settings', { ...auth, method: 'PATCH', body: JSON.stringify(patch) })
  },
}

export const usd = (value: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(value) || 0)

export const shortDate = (value: string | null): string => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export const dayRange = (from: string, to: string): string => `${shortDate(from)} → ${shortDate(to)}`
