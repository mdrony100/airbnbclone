/** Shapes returned by the admin API (routes/api.php, App\Http\Controllers\Api\Admin). */

export type AdminRole = 'customer' | 'host' | 'admin'
export type AccountStatus = 'active' | 'suspended'
export type HostStatus = 'none' | 'pending' | 'approved' | 'rejected'
export type PropertyStatus = 'published' | 'draft' | 'paused' | 'suspended'
export type BookingStatus = 'upcoming' | 'completed' | 'canceled'
export type PayoutStatus = 'pending' | 'scheduled' | 'approved' | 'paid' | 'completed' | 'held' | 'rejected'
export type TicketStatus = 'open' | 'answered' | 'closed'
export type ReviewStatus = 'published' | 'hidden'

export interface Paged<T> {
  data: T[]
  meta: { total: number; page: number; perPage: number; pages: number }
}

export interface AdminStats {
  users: number
  hosts: number
  suspendedUsers: number
  properties: number
  publishedProperties: number
  bookings: number
  upcomingBookings: number
  canceledBookings: number
  grossRevenue: number
  platformRevenue: number
  pendingHostApplications: number
  openTickets: number
  pendingPayouts: number
  hiddenReviews: number
}

export interface MonthlyPoint { month: string; bookings: number; revenue: number }

export interface AdminUserRow {
  id: string
  name: string
  email: string
  phone: string
  initials: string
  avatarTone: string
  verified: boolean
  joined: string | null
  mode: 'traveling' | 'hosting'
  role: AdminRole
  status: AccountStatus
  hostStatus: HostStatus
  properties: number
  trips: number
}

export interface AdminPropertyRow {
  id: string
  slug: string
  title: string
  type: string
  summary?: string
  city: string
  state: string
  stateCode: string
  pricePerNight: number
  status: PropertyStatus
  featured: boolean
  rating: number
  reviewCount: number
  photos: string[]
  hostName: string
  hostEmail: string
  bookings: number
  rejectionReason?: string | null
}

export interface AdminBookingRow {
  code: string
  propertySlug: string | null
  propertyTitle: string
  propertyPhoto: string | null
  city: string
  state: string
  checkIn: string
  checkOut: string
  guests: number
  guestName: string
  guestEmail: string
  hostName: string
  status: BookingStatus
  paymentStatus: string
  breakdown: { nights: number; nightly: number; cleaning: number; platform: number; tax: number; total: number }
  createdAt: string | null
  refundAmount: number | null
}

export interface AdminPayoutRow {
  id: string
  reservationCode: string
  propertyTitle: string
  date: string | null
  gross: number
  platformFee: number
  refunds: number
  net: number
  status: PayoutStatus
  method: string
  hostId: string | null
  hostName: string
  hostEmail: string
}

export interface TicketReplyRow {
  id: string
  sender: 'admin' | 'user'
  authorName: string
  body: string
  at: string | null
}

export interface AdminTicketRow {
  id: string
  subject: string
  body: string
  status: TicketStatus
  at: string | null
  reply: string | null
  replies?: TicketReplyRow[]
  userId: string
  userName: string
  userEmail: string
}

export interface AdminReviewRow {
  id: string
  reservationCode: string
  propertyTitle: string | null
  propertySlug: string | null
  guestName: string
  rating: number
  text: string
  at: string
  status: ReviewStatus
  hostReply: string | null
  hostName: string
}

export interface AdminSettings {
  siteName: string
  supportEmail: string
  supportPhone: string
  currency: string
  platformFeePercent: number
  payoutMinimum: number
  bookingAutoApprove: boolean
  maintenanceMode: boolean
  announcement: string
  seoTitle: string
  seoDescription: string
  socialTwitter: string
  socialInstagram: string
  stripeEnabled?: boolean
  stripeMode?: 'sandbox' | 'live'
  stripeKey?: string
  stripeSecret?: string
  stripeWebhookSecret?: string
  stripeCurrency?: string
  stripeAccountEmail?: string
  hasStripeSecret?: boolean
  hasStripeWebhookSecret?: boolean
  paypalEnabled?: boolean
  paypalMode?: 'sandbox' | 'live'
  paypalClientId?: string
  paypalClientSecret?: string
  paypalWebhookId?: string
  paypalCurrency?: string
  paypalAccountEmail?: string
  hasPaypalClientSecret?: boolean
  hasPaypalWebhookId?: boolean
}

export interface AdminOverview {
  stats: AdminStats
  monthly: MonthlyPoint[]
  recentBookings: AdminBookingRow[]
  pendingHosts: AdminUserRow[]
  openTickets: AdminTicketRow[]
}

export interface AdminDestinationRow {
  slug: string
  name: string
  state: string
  blurb: string
  photo: string
  sort: number
  status: ReviewStatus
  stayCount: number
}

export interface AdminFaqRow {
  id: string
  q: string
  a: string
  sort: number
  status: ReviewStatus
}

export interface AdminTestimonialRow {
  id: string
  name: string
  location: string
  text: string
  rating: number
  sort: number
  status: ReviewStatus
}

export interface AdminAmenityRow {
  id: string
  label: string
  icon: string
  group: string
  sort: number
  status: string
}

export interface AdminCouponRow {
  id: string
  code: string
  title: string
  description: string
  discountType: 'percent' | 'fixed'
  discountValue: number
  minSubtotal: number
  maxDiscount: number | null
  usageLimit: number | null
  usedCount: number
  startsAt: string | null
  expiresAt: string | null
  status: 'active' | 'paused'
  createdAt: string | null
}

export interface AdminCouponPayload {
  code: string
  title: string
  description?: string
  discountType: 'percent' | 'fixed'
  discountValue: number
  minSubtotal?: number
  maxDiscount?: number | null
  usageLimit?: number | null
  startsAt?: string | null
  expiresAt?: string | null
  status?: 'active' | 'paused'
}

export type AnalyticsRange = '30d' | '90d' | '12m' | 'all'

export interface AdminAnalytics {
  range: AnalyticsRange
  summary: {
    grossRevenue: number
    platformRevenue: number
    averageBookingValue: number
    bookings: number
    confirmedBookings: number
    canceledBookings: number
    cancellationRate: number
    totalNights: number
    newUsers: number
    activeProperties: number
  }
  monthly: {
    month: string
    bookings: number
    canceled: number
    revenue: number
    platformFee: number
  }[]
  topProperties: {
    id: string
    title: string
    city: string
    state: string
    bookings: number
    nights: number
    revenue: number
    platformFee: number
  }[]
  statusBreakdown: { status: string; count: number; revenue: number }[]
  paymentBreakdown: { provider: string; count: number; revenue: number }[]
}

export interface AdminPageSection {
  h: string
  p: string[]
}

export interface AdminPageRow {
  slug: string
  navGroup: 'hosting' | 'company'
  menuLabel: string
  path: string
  eyebrow: string
  title: string
  lead: string
  updatedLabel: string
  sections: AdminPageSection[]
  sort: number
  status: 'published' | 'hidden'
  updatedAt: string | null
}

export interface AdminPagePayload {
  slug?: string
  navGroup?: 'hosting' | 'company'
  menuLabel?: string
  path?: string
  eyebrow?: string
  title?: string
  lead?: string
  updatedLabel?: string
  sections?: AdminPageSection[]
  sort?: number
  status?: 'published' | 'hidden'
}
