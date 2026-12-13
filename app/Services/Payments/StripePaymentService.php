<?php

namespace App\Services\Payments;

use App\Models\Booking;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class StripePaymentService
{
    public function isConfigured(): bool
    {
        return filled(config('services.stripe.secret'));
    }

    public function publishableKey(): ?string
    {
        return config('services.stripe.key') ?: null;
    }

    /**
     * Create a Stripe Checkout Session for a booking.
     *
     * @return array{id: string, url: string}
     */
    public function createCheckoutSession(Booking $booking, string $successUrl, string $cancelUrl): array
    {
        $secret = config('services.stripe.secret');
        if (! $secret) {
            throw new RuntimeException('Stripe secret key is not configured.');
        }

        $currency = strtolower((string) config('services.stripe.currency', 'usd'));
        $title = ($booking->property?->title ?? 'StayNest Booking')." ({$booking->nights} nights)";

        $response = Http::asForm()
            ->withToken($secret)
            ->post('https://api.stripe.com/v1/checkout/sessions', [
                'mode' => 'payment',
                'success_url' => $successUrl,
                'cancel_url' => $cancelUrl,
                'customer_email' => $booking->email,
                'client_reference_id' => $booking->code,
                'metadata[booking_code]' => $booking->code,
                'metadata[booking_id]' => $booking->id,
                'line_items[0][price_data][currency]' => $currency,
                'line_items[0][price_data][unit_amount]' => (int) $booking->total * 100,
                'line_items[0][price_data][product_data][name]' => $title,
                'line_items[0][price_data][product_data][description]' => "Check-in {$booking->check_in->toDateString()} to {$booking->check_out->toDateString()}",
                'line_items[0][quantity]' => 1,
            ]);

        if (! $response->successful()) {
            $message = $response->json('error.message') ?? 'Unable to create Stripe checkout session.';
            throw new RuntimeException($message);
        }

        $data = $response->json();

        return [
            'id' => (string) $data['id'],
            'url' => (string) $data['url'],
        ];
    }

    /**
     * Retrieve a Stripe Checkout Session by ID.
     *
     * @return array<string, mixed>
     */
    public function retrieveCheckoutSession(string $sessionId): array
    {
        $secret = config('services.stripe.secret');
        if (! $secret) {
            throw new RuntimeException('Stripe secret key is not configured.');
        }

        $response = Http::withToken($secret)
            ->get("https://api.stripe.com/v1/checkout/sessions/{$sessionId}");

        if (! $response->successful()) {
            $message = $response->json('error.message') ?? 'Unable to verify Stripe checkout session.';
            throw new RuntimeException($message);
        }

        return $response->json();
    }

    /**
     * Verify a Stripe webhook signature and return the decoded event payload.
     *
     * @return array<string, mixed>|null
     */
    public function verifyWebhook(string $payload, ?string $signatureHeader, int $tolerance = 300): ?array
    {
        $secret = config('services.stripe.webhook_secret');
        if (! $secret || ! $signatureHeader) {
            return null;
        }

        $parts = [];
        foreach (explode(',', $signatureHeader) as $item) {
            $pair = explode('=', trim($item), 2);
            if (count($pair) === 2) {
                $parts[$pair[0]][] = $pair[1];
            }
        }

        $timestamp = $parts['t'][0] ?? null;
        $signatures = $parts['v1'] ?? [];
        if (! $timestamp || empty($signatures) || ! ctype_digit($timestamp)) {
            return null;
        }

        if (abs(time() - (int) $timestamp) > $tolerance) {
            return null;
        }

        $expected = hash_hmac('sha256', "{$timestamp}.{$payload}", $secret);
        $valid = false;
        foreach ($signatures as $sig) {
            if (hash_equals($expected, $sig)) {
                $valid = true;
                break;
            }
        }

        if (! $valid) {
            return null;
        }

        $decoded = json_decode($payload, true);

        return is_array($decoded) ? $decoded : null;
    }
}
