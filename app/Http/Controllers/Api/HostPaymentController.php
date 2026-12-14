<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;

/**
 * Payout credentials for the signed-in host. Secrets are stored with the
 * encrypted:array cast and are never sent back to the browser: reads return a
 * masked hint plus whether a value is stored.
 */
class HostPaymentController extends Controller
{
    private const FIELDS = [
        'stripe.publishableKey' => 'pk_',
        'stripe.secretKey' => 'sk_',
        'stripe.accountId' => 'acct_',
        'stripe.webhookSecret' => 'whsec_',
    ];

    public function show(Request $request): JsonResponse
    {
        return response()->json($this->summary($request->user()));
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'stripe.publishableKey' => ['nullable', 'string', 'max:200'],
            'stripe.secretKey' => ['nullable', 'string', 'max:200'],
            'stripe.accountId' => ['nullable', 'string', 'max:200'],
            'stripe.webhookSecret' => ['nullable', 'string', 'max:200'],
            'paypal.clientId' => ['nullable', 'string', 'max:200'],
            'paypal.clientSecret' => ['nullable', 'string', 'max:200'],
            'paypal.email' => ['nullable', 'email', 'max:190'],
            'paypal.mode' => ['nullable', 'in:sandbox,live'],
        ]);

        foreach (self::FIELDS as $path => $prefix) {
            $value = data_get($data, $path);
            if ($value !== null && $value !== '' && ! str_starts_with($value, $prefix)) {
                return response()->json([
                    'message' => "The {$path} value must start with {$prefix}.",
                    'errors' => [$path => ["Expected a key starting with {$prefix}."]],
                ], 422);
            }
        }

        $user = $request->user();
        $current = $user->payment_credentials ?? [];
        foreach (['stripe', 'paypal'] as $provider) {
            foreach (($data[$provider] ?? []) as $key => $value) {
                if ($value === null || $value === '') {
                    continue;
                }
                // A masked value means "keep what is stored".
                if (is_string($value) && str_contains($value, '*')) {
                    continue;
                }
                $current[$provider][$key] = trim($value);
            }
        }
        $user->payment_credentials = $current;
        $user->save();

        return response()->json($this->summary($user));
    }

    public function test(Request $request): JsonResponse
    {
        $creds = $request->user()->payment_credentials ?? [];
        $provider = $request->validate(['provider' => ['required', 'in:stripe,paypal']])['provider'];

        if ($provider === 'stripe') {
            $secret = $creds['stripe']['secretKey'] ?? null;
            if (! $secret) {
                return response()->json(['ok' => false, 'message' => 'Add your Stripe secret key first.'], 422);
            }
            $response = Http::withToken($secret)->acceptJson()->timeout(15)->get('https://api.stripe.com/v1/account');
            if ($response->failed()) {
                return response()->json(['ok' => false, 'message' => $this->providerError($response->json('error.message'), $response->status())]);
            }

            return response()->json([
                'ok' => true,
                'message' => 'Stripe accepted the key for '.($response->json('settings.dashboard.display_name') ?? $response->json('id')).'.',
                'account' => $response->json('id'),
            ]);
        }

        $clientId = $creds['paypal']['clientId'] ?? null;
        $secret = $creds['paypal']['clientSecret'] ?? null;
        if (! $clientId || ! $secret) {
            return response()->json(['ok' => false, 'message' => 'Add your PayPal client ID and secret first.'], 422);
        }
        $base = ($creds['paypal']['mode'] ?? 'sandbox') === 'live'
            ? 'https://api-m.paypal.com'
            : 'https://api-m.sandbox.paypal.com';
        $response = Http::asForm()->withBasicAuth($clientId, $secret)->timeout(15)
            ->post($base.'/v1/oauth2/token', ['grant_type' => 'client_credentials']);
        if ($response->failed()) {
            return response()->json(['ok' => false, 'message' => $this->providerError($response->json('error_description'), $response->status())]);
        }

        return response()->json(['ok' => true, 'message' => 'PayPal issued an access token for these credentials.']);
    }

    private function summary($user): array
    {
        $creds = $user->payment_credentials ?? [];
        $mask = static function (?string $value): string {
            if (! $value) {
                return '';
            }
            $tail = substr($value, -4);

            return str_repeat('*', max(4, strlen($value) - 4)).$tail;
        };

        return [
            'stripe' => [
                'publishableKey' => $creds['stripe']['publishableKey'] ?? '',
                'secretKey' => $mask($creds['stripe']['secretKey'] ?? null),
                'accountId' => $creds['stripe']['accountId'] ?? '',
                'webhookSecret' => $mask($creds['stripe']['webhookSecret'] ?? null),
                'hasSecret' => (bool) ($creds['stripe']['secretKey'] ?? false),
            ],
            'paypal' => [
                'clientId' => $creds['paypal']['clientId'] ?? '',
                'clientSecret' => $mask($creds['paypal']['clientSecret'] ?? null),
                'email' => $creds['paypal']['email'] ?? '',
                'mode' => $creds['paypal']['mode'] ?? 'sandbox',
                'hasSecret' => (bool) ($creds['paypal']['clientSecret'] ?? false),
            ],
        ];
    }

    private function providerError(?string $message, int $status): string
    {
        return $message ?: "The provider rejected the request ({$status}).";
    }
}
