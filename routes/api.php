<?php

use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\AmenityController;
use App\Http\Controllers\Api\ChatController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\ConversationController;
use App\Http\Controllers\Api\CouponController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DestinationController;
use App\Http\Controllers\Api\IcalSyncController;
use App\Http\Controllers\Api\ListingController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PageController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\HostPaymentController;
use App\Http\Controllers\Api\HostPaymentHistoryController;
use App\Http\Controllers\Api\PayoutController;
use App\Http\Controllers\Api\PropertyController;
use App\Http\Controllers\Api\ReservationController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\SiteController;
use App\Http\Controllers\Api\TicketController;
use App\Http\Controllers\Api\UploadController;
use App\Http\Controllers\Api\WishlistController;
use App\Http\Controllers\Api\Admin\AmenityController as AdminAmenityController;
use App\Http\Controllers\Api\Admin\AnalyticsController as AdminAnalyticsController;
use App\Http\Controllers\Api\Admin\BookingController as AdminBookingController;
use App\Http\Controllers\Api\Admin\CouponController as AdminCouponController;
use App\Http\Controllers\Api\Admin\DestinationController as AdminDestinationController;
use App\Http\Controllers\Api\Admin\FaqController as AdminFaqController;
use App\Http\Controllers\Api\Admin\TestimonialController as AdminTestimonialController;
use App\Http\Controllers\Api\Admin\OverviewController as AdminOverviewController;
use App\Http\Controllers\Api\Admin\PageController as AdminPageController;
use App\Http\Controllers\Api\Admin\PayoutController as AdminPayoutController;
use App\Http\Controllers\Api\Admin\PropertyController as AdminPropertyController;
use App\Http\Controllers\Api\Admin\ReviewController as AdminReviewController;
use App\Http\Controllers\Api\Admin\SettingController as AdminSettingController;
use App\Http\Controllers\Api\Admin\TicketController as AdminTicketController;
use App\Http\Controllers\Api\Admin\UserController as AdminUserController;
use Illuminate\Support\Facades\Route;

Route::get('/amenities', [AmenityController::class, 'index']);

// Public project chatbot (reads settings, FAQs and the catalogue)
Route::post('/chat', [ChatController::class, 'ask'])->middleware('throttle:30,1');
Route::get('/health', fn () => response()->json(['status' => 'ok', 'time' => now()->toISOString()]));

// Public catalogue
Route::get('/properties', [PropertyController::class, 'index']);
Route::get('/properties/{slug}', [PropertyController::class, 'show']);
Route::get('/properties/{slug}/related', [PropertyController::class, 'related']);
Route::get('/properties/{slug}/reviews', [ReviewController::class, 'forProperty']);
Route::get('/properties/{slug}/availability', [PropertyController::class, 'availability']);
Route::get('/properties/{id}/calendar.ics', [IcalSyncController::class, 'export']);
Route::post('/coupons/validate', [CouponController::class, 'validateCode']);
Route::get('/destinations', [DestinationController::class, 'index']);
Route::get('/pages', [PageController::class, 'index']);
Route::get('/pages/{slug}', [PageController::class, 'show']);
Route::get('/site', [SiteController::class, 'index']);

// Booking + payments (Stripe, PayPal, & demo)
Route::get('/payments/config', [PaymentController::class, 'config']);
Route::post('/bookings', [BookingController::class, 'store']);
Route::get('/bookings/{code}', [BookingController::class, 'show']);
Route::post('/bookings/{code}/confirm', [BookingController::class, 'confirm']);
Route::post('/bookings/{code}/pay', [BookingController::class, 'pay']);
Route::post('/bookings/{code}/stripe/checkout', [PaymentController::class, 'createStripeCheckout']);
Route::post('/bookings/{code}/stripe/verify', [PaymentController::class, 'verifyStripeCheckout']);
Route::post('/bookings/{code}/paypal/order', [PaymentController::class, 'createPayPalOrder']);
Route::post('/bookings/{code}/paypal/capture', [PaymentController::class, 'capturePayPalOrder']);

// Payment provider webhooks
Route::post('/webhooks/stripe', [PaymentController::class, 'stripeWebhook']);
Route::post('/webhooks/paypal', [PaymentController::class, 'paypalWebhook']);

// Auth
Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/auth/demo', [AuthController::class, 'demo']);
Route::post('/auth/forgot', [AuthController::class, 'forgot']);
Route::post('/auth/reset', [AuthController::class, 'reset']);
Route::post('/auth/verify-email', [AuthController::class, 'verifyEmail']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    Route::get('/wishlist', [WishlistController::class, 'index']);
    Route::post('/wishlist/{slug}', [WishlistController::class, 'store']);
    Route::delete('/wishlist/{slug}', [WishlistController::class, 'destroy']);

    Route::post('/uploads', [UploadController::class, 'store']);
    Route::get('/dashboard', [DashboardController::class, 'index']);
    Route::patch('/accounts/{id}', [AccountController::class, 'update']);
    Route::post('/accounts/{id}/host-application', [AccountController::class, 'hostApplication']);
    Route::post('/accounts/{id}/host-decision', [AccountController::class, 'hostDecision']);

    Route::post('/listings', [ListingController::class, 'store']);
    Route::patch('/listings/{id}', [ListingController::class, 'update']);
    Route::delete('/listings/{id}', [ListingController::class, 'destroy']);
    Route::post('/listings/{id}/status', [ListingController::class, 'status']);
    Route::put('/listings/{id}/blocked-dates', [ListingController::class, 'blockedDates']);
    Route::get('/listings/{id}/ical', [IcalSyncController::class, 'index']);
    Route::post('/listings/{id}/ical/regenerate-token', [IcalSyncController::class, 'regenerateToken']);
    Route::post('/listings/{id}/ical/feeds', [IcalSyncController::class, 'storeFeed']);
    Route::post('/listings/{id}/ical/feeds/{feedId}/sync', [IcalSyncController::class, 'syncFeed']);
    Route::post('/listings/{id}/ical/import', [IcalSyncController::class, 'importRaw']);
    Route::delete('/listings/{id}/ical/feeds/{feedId}', [IcalSyncController::class, 'destroyFeed']);

    Route::get('/reservations/{code}', [ReservationController::class, 'show']);
    Route::post('/reservations/{code}/cancel', [ReservationController::class, 'cancel']);
    Route::post('/reservations/{code}/review', [ReservationController::class, 'review']);
    Route::post('/properties/{slug}/reviews', [ReviewController::class, 'storeForProperty']);
    Route::post('/reviews/{id}/reply', [ReviewController::class, 'reply']);
    Route::patch('/reviews/{id}/status', [ReviewController::class, 'updateStatus']);
    Route::post('/reviews/{id}/respond-as-guest', [ReviewController::class, 'respondAsGuest']);

    Route::get('/conversations', [ConversationController::class, 'index']);
    Route::post('/conversations', [ConversationController::class, 'store']);
    Route::get('/conversations/{id}', [ConversationController::class, 'show']);
    Route::post('/conversations/{id}/messages', [ConversationController::class, 'storeMessage']);
    Route::post('/conversations/{id}/read', [ConversationController::class, 'markRead']);

    Route::post('/notifications', [NotificationController::class, 'store']);
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/read', [NotificationController::class, 'markRead']);

    Route::get('/host/payment-credentials', [HostPaymentController::class, 'show']);
    Route::put('/host/payment-credentials', [HostPaymentController::class, 'update']);
    Route::post('/host/payment-credentials/test', [HostPaymentController::class, 'test']);

    Route::get('/host/payment-history', [HostPaymentHistoryController::class, 'index']);
    Route::get('/payouts', [PayoutController::class, 'index']);
    Route::post('/tickets', [TicketController::class, 'store']);
});

// ---------------------------------------------------------------------------
// Admin panel. Every route requires a Sanctum token from an account whose role
// is `admin` and whose status is `active` (see App\Http\Middleware\EnsureAdmin).
// ---------------------------------------------------------------------------
Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function () {
    Route::get('/amenities', [AdminAmenityController::class, 'index']);
    Route::post('/amenities', [AdminAmenityController::class, 'store']);
    Route::patch('/amenities/{id}', [AdminAmenityController::class, 'update']);
    Route::delete('/amenities/{id}', [AdminAmenityController::class, 'destroy']);

    Route::get('/coupons', [AdminCouponController::class, 'index']);
    Route::post('/coupons', [AdminCouponController::class, 'store']);
    Route::patch('/coupons/{id}', [AdminCouponController::class, 'update']);
    Route::delete('/coupons/{id}', [AdminCouponController::class, 'destroy']);

    Route::get('/analytics', [AdminAnalyticsController::class, 'index']);
    Route::get('/analytics/export', [AdminAnalyticsController::class, 'export']);

    Route::get('/overview', [AdminOverviewController::class, 'index']);

    Route::get('/users', [AdminUserController::class, 'index']);
    Route::patch('/users/{id}', [AdminUserController::class, 'update']);

    Route::get('/properties', [AdminPropertyController::class, 'index']);
    Route::patch('/properties/{id}', [AdminPropertyController::class, 'update']);
    Route::delete('/properties/{id}', [AdminPropertyController::class, 'destroy']);

    Route::get('/bookings', [AdminBookingController::class, 'index']);
    Route::post('/bookings/{code}/cancel', [AdminBookingController::class, 'cancel']);

    Route::get('/payouts', [AdminPayoutController::class, 'index']);
    Route::patch('/payouts/{id}', [AdminPayoutController::class, 'update']);

    Route::get('/tickets', [AdminTicketController::class, 'index']);
    Route::post('/tickets/{id}/reply', [AdminTicketController::class, 'reply']);

    Route::get('/reviews', [AdminReviewController::class, 'index']);
    Route::patch('/reviews/{id}', [AdminReviewController::class, 'update']);

    Route::get('/destinations', [AdminDestinationController::class, 'index']);
    Route::post('/destinations', [AdminDestinationController::class, 'store']);
    Route::patch('/destinations/{slug}', [AdminDestinationController::class, 'update']);
    Route::delete('/destinations/{slug}', [AdminDestinationController::class, 'destroy']);

    Route::get('/faqs', [AdminFaqController::class, 'index']);
    Route::post('/faqs', [AdminFaqController::class, 'store']);
    Route::patch('/faqs/{id}', [AdminFaqController::class, 'update']);
    Route::delete('/faqs/{id}', [AdminFaqController::class, 'destroy']);

    Route::get('/testimonials', [AdminTestimonialController::class, 'index']);
    Route::post('/testimonials', [AdminTestimonialController::class, 'store']);
    Route::patch('/testimonials/{id}', [AdminTestimonialController::class, 'update']);
    Route::delete('/testimonials/{id}', [AdminTestimonialController::class, 'destroy']);

    Route::get('/settings', [AdminSettingController::class, 'show']);
    Route::patch('/settings', [AdminSettingController::class, 'update']);

    Route::get('/pages', [AdminPageController::class, 'index']);
    Route::post('/pages', [AdminPageController::class, 'store']);
    Route::patch('/pages/{slug}', [AdminPageController::class, 'update']);
    Route::delete('/pages/{slug}', [AdminPageController::class, 'destroy']);
});
