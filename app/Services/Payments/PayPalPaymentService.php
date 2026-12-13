<?php

namespace App\Services\Payments;

use App\Models\Booking;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class PayPalPaymentService
{
    public function isConfigured(): bool
    {
        return filled(config('services.paypal.client_id'))
            && filled(config('services.paypal.client_secret'));
    }

    public function mode(): string
    {
        return config('services.paypal.mode', 'sandbox') === 'live' ? 'live' : 'sandbox';
    }

    private function baseUrl(): string
    {
        return $this->mode() === 'live'
            ? 'https://api-m.paypal.com'
            : 'https://api-m.sandbox.paypal.com';
    }

    /**
     * Fetch an OAuth2 access token from PayPal.
     */
    public function getAccessToken(): string
    {
        $clientId = config('services.paypal.client_id');
        $clientSecret = config('services.paypal.client_secret');

        if (! $clientId || ! $clientSecret) {
            throw new RuntimeException('PayPal credentials are not configured.');
        }

        $response = Http::asForm()
            ->withBasicAuth($clientId, $clientSecret)
            ->post($this->baseUrl().'/v1/oauth2/token', [
                'grant_type' => 'client_credentials',
            ]);

        if (! $response->successful() || ! $response->json('access_token')) {
            throw new RuntimeException('Unable to authenticate with PayPal.');
        }

        return (string) $response->json('access_token');
    }

    /**
     * Create a PayPal v2 Order for a booking and return its ID and approval URL.
     *
     * @return array{id: string, approveUrl: string}
     */
    public function createOrder(Booking $booking, string $returnUrl, string $cancelUrl): array
    {
        $token = $this->getAccessToken();
        $currency = strtoupper((string) config('services.paypal.currency', 'USD'));
        $amount = number_format((float) $booking->total, 2, '.', '');
        $title = ($booking->property?->title ?? 'StayNest Booking')." ({$booking->nights} nights)";

        $response = Http::withToken($token)
            ->post($this->baseUrl().'/v2/checkout/orders', [
                'intent' => 'CAPTURE',
                'purchase_units' => [
                    [
                        'reference_id' => $booking->code,
                        'custom_id' => $booking->code,
                        'description' => substr($title, 0, 127),
                        'amount' => [
                            'currency_code' => $currency,
                            'value' => $amount,
                        ],
                    ],
                ],
                'application_context' => [
                    'brand_name' => config('app.name', 'StayNest'),
                    'landing_page' => 'LOGIN',
                    'user_action' => 'PAY_NOW',
                    'return_url' => $returnUrl,
                    'cancel_url' => $cancelUrl,
                ],
            ]);

        if (! $response->successful()) {
            $message = $response->json('message') ?? 'Unable to create PayPal order.';
            throw new RuntimeException($message);
        }

        $data = $response->json();
        $approveUrl = '';
        foreach ($data['links'] ?? [] as $link) {
            if (($link['rel'] ?? '') === 'approve') {
                $approveUrl = (string) $link['href'];
                break;
            }
        }

        if (! $approveUrl) {
            throw new RuntimeException('PayPal did not return an approval URL.');
        }

        return [
            'id' => (string) $data['id'],
            'approveUrl' => $approveUrl,
        ];
    }

    /**
     * Capture an approved PayPal order.
     *
     * @return array{status: string, captureId: ?string, raw: array<string, mixed>}
     */
    public function captureOrder(string $orderId): array
    {
        $token = $this->getAccessToken();

        $response = Http::withToken($token)
            ->withBody('{}', 'application/json')
            ->post($this->baseUrl()."/v2/checkout/orders/{$orderId}/capture");

        if (! $response->successful()) {
            $message = $response->json('message') ?? 'Unable to capture PayPal payment.';
            throw new RuntimeException($message);
        }

        $data = $response->json();
        $captureId = $data['purchase_units'][0]['payments']['captures'][0]['id'] ?? null;

        return [
            'status' => (string) ($data['status'] ?? ''),
            'captureId' => $captureId ? (string) $captureId : null,
            'raw' => $data,
        ];
    }
}
