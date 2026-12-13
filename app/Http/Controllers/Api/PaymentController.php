<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Services\Payments\BookingSettlementService;
use App\Services\Payments\PayPalPaymentService;
use App\Services\Payments\StripePaymentService;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Throwable;

class PaymentController extends Controller
{
    public function __construct(
        private readonly StripePaymentService $stripe,
        private readonly PayPalPaymentService $paypal,
        private readonly BookingSettlementService $settlement,
    ) {}

    public function config(): JsonResponse
    {
        return response()->json([
            'stripe' => [
                'enabled' => $this->stripe->isConfigured(),
                'publishableKey' => $this->stripe->publishableKey(),
                'currency' => strtoupper((string) config('services.stripe.currency', 'usd')),
            ],
            'paypal' => [
                'enabled' => $this->paypal->isConfigured(),
                'mode' => $this->paypal->mode(),
                'currency' => strtoupper((string) config('services.paypal.currency', 'USD')),
            ],
        ]);
    }

    public function createStripeCheckout(Request $request, string $code): JsonResponse
    {
        $booking = Booking::where('code', $code)->with('property')->first();
        if (! $booking) {
            return response()->json(['message' => 'That booking could not be found.'], 404);
        }
        if ($booking->status === 'confirmed') {
            return response()->json(['message' => 'This booking is already paid.', 'booking' => Presenter::booking($booking)], 409);
        }

        $origin = rtrim((string) ($request->input('origin') ?: config('app.url')), '/');
        $successUrl = "{$origin}/booking/processing?code={$booking->code}&provider=stripe&session_id={CHECKOUT_SESSION_ID}";
        $cancelUrl = "{$origin}/booking/{$booking->code}/failed?reason=cancelled";

        if (! $this->stripe->isConfigured()) {
            $sessionId = 'cs_test_'.Str::lower(Str::random(24));
            $booking->update([
                'payment_method' => 'stripe',
                'payment_provider_id' => $sessionId,
            ]);

            return response()->json([
                'mode' => 'sandbox',
                'sessionId' => $sessionId,
                'url' => "{$origin}/booking/processing?code={$booking->code}&provider=stripe&session_id={$sessionId}&mode=sandbox",
            ]);
        }

        try {
            $session = $this->stripe->createCheckoutSession($booking, $successUrl, $cancelUrl);
            $booking->update([
                'payment_method' => 'stripe',
                'payment_provider_id' => $session['id'],
            ]);

            return response()->json([
                'mode' => 'live',
                'sessionId' => $session['id'],
                'url' => $session['url'],
            ]);
        } catch (Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 502);
        }
    }

    public function verifyStripeCheckout(Request $request, string $code): JsonResponse
    {
        $data = $request->validate([
            'sessionId' => ['nullable', 'string'],
            'outcome' => ['nullable', 'in:success,declined'],
        ]);

        $booking = Booking::where('code', $code)->with('property')->first();
        if (! $booking) {
            return response()->json(['message' => 'That booking could not be found.'], 404);
        }

        if (! $this->stripe->isConfigured()) {
            $ok = ($data['outcome'] ?? 'success') === 'success';
            $settled = $this->settlement->settle(
                $booking,
                $ok,
                'stripe',
                $data['sessionId'] ?? $booking->payment_provider_id,
                $ok ? 'pi_test_'.Str::lower(Str::random(16)) : null,
                $ok ? null : 'Stripe sandbox payment was declined.',
            );

            return response()->json(Presenter::booking($settled));
        }

        $sessionId = $data['sessionId'] ?? $booking->payment_provider_id;
        if (! $sessionId) {
            return response()->json(['message' => 'Missing Stripe session ID.'], 422);
        }

        try {
            $session = $this->stripe->retrieveCheckoutSession($sessionId);
            $paid = ($session['payment_status'] ?? null) === 'paid';
            $refCode = $session['client_reference_id'] ?? ($session['metadata']['booking_code'] ?? null);

            if ($refCode && $refCode !== $booking->code) {
                return response()->json(['message' => 'Stripe session does not match this booking.'], 422);
            }

            $settled = $this->settlement->settle(
                $booking,
                $paid,
                'stripe',
                (string) ($session['id'] ?? $sessionId),
                isset($session['payment_intent']) ? (string) $session['payment_intent'] : (string) $sessionId,
                $paid ? null : 'Stripe payment was not completed.',
            );

            return response()->json(Presenter::booking($settled));
        } catch (Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 502);
        }
    }

    public function createPayPalOrder(Request $request, string $code): JsonResponse
    {
        $booking = Booking::where('code', $code)->with('property')->first();
        if (! $booking) {
            return response()->json(['message' => 'That booking could not be found.'], 404);
        }
        if ($booking->status === 'confirmed') {
            return response()->json(['message' => 'This booking is already paid.', 'booking' => Presenter::booking($booking)], 409);
        }

        $origin = rtrim((string) ($request->input('origin') ?: config('app.url')), '/');
        $returnUrl = "{$origin}/booking/processing?code={$booking->code}&provider=paypal";
        $cancelUrl = "{$origin}/booking/{$booking->code}/failed?reason=cancelled";

        if (! $this->paypal->isConfigured()) {
            $orderId = 'PAYPAL_SANDBOX_'.strtoupper(Str::random(12));
            $booking->update([
                'payment_method' => 'paypal',
                'payment_provider_id' => $orderId,
            ]);

            return response()->json([
                'mode' => 'sandbox',
                'orderId' => $orderId,
                'approveUrl' => "{$origin}/booking/processing?code={$booking->code}&provider=paypal&token={$orderId}&mode=sandbox",
            ]);
        }

        try {
            $order = $this->paypal->createOrder($booking, $returnUrl, $cancelUrl);
            $booking->update([
                'payment_method' => 'paypal',
                'payment_provider_id' => $order['id'],
            ]);

            return response()->json([
                'mode' => 'live',
                'orderId' => $order['id'],
                'approveUrl' => $order['approveUrl'],
            ]);
        } catch (Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 502);
        }
    }

    public function capturePayPalOrder(Request $request, string $code): JsonResponse
    {
        $data = $request->validate([
            'orderId' => ['nullable', 'string'],
            'outcome' => ['nullable', 'in:success,declined'],
        ]);

        $booking = Booking::where('code', $code)->with('property')->first();
        if (! $booking) {
            return response()->json(['message' => 'That booking could not be found.'], 404);
        }

        if (! $this->paypal->isConfigured()) {
            $ok = ($data['outcome'] ?? 'success') === 'success';
            $settled = $this->settlement->settle(
                $booking,
                $ok,
                'paypal',
                $data['orderId'] ?? $booking->payment_provider_id,
                $ok ? 'CAP_SANDBOX_'.strtoupper(Str::random(12)) : null,
                $ok ? null : 'PayPal sandbox payment was declined.',
            );

            return response()->json(Presenter::booking($settled));
        }

        $orderId = $data['orderId'] ?? $booking->payment_provider_id;
        if (! $orderId) {
            return response()->json(['message' => 'Missing PayPal order ID.'], 422);
        }

        try {
            $capture = $this->paypal->captureOrder($orderId);
            $completed = strtoupper($capture['status']) === 'COMPLETED';

            $settled = $this->settlement->settle(
                $booking,
                $completed,
                'paypal',
                $orderId,
                $capture['captureId'] ?? $orderId,
                $completed ? null : 'PayPal payment could not be captured.',
            );

            return response()->json(Presenter::booking($settled));
        } catch (Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 502);
        }
    }

    public function stripeWebhook(Request $request): JsonResponse
    {
        $event = $this->stripe->verifyWebhook(
            $request->getContent(),
            $request->header('Stripe-Signature'),
        );

        if (! $event) {
            return response()->json(['message' => 'Invalid Stripe webhook signature.'], 400);
        }

        $type = $event['type'] ?? '';
        $object = $event['data']['object'] ?? [];
        $code = $object['client_reference_id'] ?? ($object['metadata']['booking_code'] ?? null);

        if ($code && $booking = Booking::where('code', $code)->with('property')->first()) {
            if ($type === 'checkout.session.completed' && ($object['payment_status'] ?? null) === 'paid') {
                $this->settlement->settle(
                    $booking,
                    true,
                    'stripe',
                    $object['id'] ?? null,
                    $object['payment_intent'] ?? ($object['id'] ?? null),
                );
            } elseif ($type === 'checkout.session.expired' || $type === 'payment_intent.payment_failed') {
                $this->settlement->settle(
                    $booking,
                    false,
                    'stripe',
                    $object['id'] ?? null,
                    null,
                    'Stripe payment failed or expired.',
                );
            }
        }

        return response()->json(['received' => true]);
    }

    public function paypalWebhook(Request $request): JsonResponse
    {
        $eventType = (string) $request->input('event_type', '');
        $resource = (array) $request->input('resource', []);
        $customId = $resource['custom_id'] ?? null;
        $orderId = $resource['supplementary_data']['related_ids']['order_id'] ?? null;

        $booking = null;
        if ($customId) {
            $booking = Booking::where('code', $customId)->with('property')->first();
        }
        if (! $booking && $orderId) {
            $booking = Booking::where('payment_provider_id', $orderId)->with('property')->first();
        }

        if ($booking) {
            if ($eventType === 'PAYMENT.CAPTURE.COMPLETED') {
                $this->settlement->settle(
                    $booking,
                    true,
                    'paypal',
                    $orderId ?? $booking->payment_provider_id,
                    $resource['id'] ?? $orderId,
                );
            } elseif ($eventType === 'PAYMENT.CAPTURE.DENIED' || $eventType === 'PAYMENT.CAPTURE.DECLINED') {
                $this->settlement->settle(
                    $booking,
                    false,
                    'paypal',
                    $orderId ?? $booking->payment_provider_id,
                    null,
                    'PayPal capture was declined.',
                );
            }
        }

        return response()->json(['received' => true]);
    }
}
