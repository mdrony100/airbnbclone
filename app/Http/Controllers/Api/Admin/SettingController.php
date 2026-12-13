<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;

class SettingController extends Controller
{
    private const SECRET_KEYS = [
        'stripeSecret',
        'stripeWebhookSecret',
        'paypalClientSecret',
        'paypalWebhookId',
    ];

    private function safeSettings(): array
    {
        $all = SiteSetting::all_();

        $all['hasStripeSecret'] = filled($all['stripeSecret'] ?? null) || filled(config('services.stripe.secret'));
        $all['hasStripeWebhookSecret'] = filled($all['stripeWebhookSecret'] ?? null) || filled(config('services.stripe.webhook_secret'));
        $all['hasPaypalClientSecret'] = filled($all['paypalClientSecret'] ?? null) || filled(config('services.paypal.client_secret'));
        $all['hasPaypalWebhookId'] = filled($all['paypalWebhookId'] ?? null) || filled(config('services.paypal.webhook_id'));

        foreach (self::SECRET_KEYS as $secretKey) {
            $all[$secretKey] = '';
        }

        // Non-secret defaults from config/services.php if not yet saved in DB
        $all['stripeKey'] = $all['stripeKey'] ?? (string) config('services.stripe.key', '');
        $all['stripeCurrency'] = $all['stripeCurrency'] ?? (string) config('services.stripe.currency', 'usd');
        $all['paypalClientId'] = $all['paypalClientId'] ?? (string) config('services.paypal.client_id', '');
        $all['paypalMode'] = $all['paypalMode'] ?? (string) config('services.paypal.mode', 'sandbox');
        $all['paypalCurrency'] = $all['paypalCurrency'] ?? (string) config('services.paypal.currency', 'USD');

        return $all;
    }

    public function show(): JsonResponse
    {
        return response()->json(['settings' => $this->safeSettings()]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'siteName' => ['sometimes', 'string', 'max:60'],
            'supportEmail' => ['sometimes', 'email', 'max:120'],
            'supportPhone' => ['sometimes', 'string', 'max:40'],
            'currency' => ['sometimes', 'string', 'in:USD,EUR,GBP,BDT,CAD'],
            'platformFeePercent' => ['sometimes', 'numeric', 'min:0', 'max:50'],
            'payoutMinimum' => ['sometimes', 'numeric', 'min:0', 'max:100000'],
            'stripeEnabled' => ['sometimes', 'boolean'],
            'stripeMode' => ['sometimes', 'string', 'in:sandbox,live'],
            'stripeKey' => ['sometimes', 'nullable', 'string', 'max:255'],
            'stripeSecret' => ['sometimes', 'nullable', 'string', 'max:255'],
            'stripeWebhookSecret' => ['sometimes', 'nullable', 'string', 'max:255'],
            'stripeCurrency' => ['sometimes', 'nullable', 'string', 'max:10'],
            'stripeAccountEmail' => ['sometimes', 'nullable', 'string', 'max:160'],
            'paypalEnabled' => ['sometimes', 'boolean'],
            'paypalMode' => ['sometimes', 'string', 'in:sandbox,live'],
            'paypalClientId' => ['sometimes', 'nullable', 'string', 'max:255'],
            'paypalClientSecret' => ['sometimes', 'nullable', 'string', 'max:255'],
            'paypalWebhookId' => ['sometimes', 'nullable', 'string', 'max:255'],
            'paypalCurrency' => ['sometimes', 'nullable', 'string', 'max:10'],
            'paypalAccountEmail' => ['sometimes', 'nullable', 'string', 'max:160'],
            'bookingAutoApprove' => ['sometimes', 'boolean'],
            'maintenanceMode' => ['sometimes', 'boolean'],
            'announcement' => ['sometimes', 'string', 'max:300'],
            'seoTitle' => ['sometimes', 'string', 'max:160'],
            'seoDescription' => ['sometimes', 'string', 'max:320'],
            'socialTwitter' => ['sometimes', 'string', 'max:120'],
            'socialInstagram' => ['sometimes', 'string', 'max:120'],
            'heroBadge' => ['sometimes', 'string', 'max:120'],
            'heroTitle' => ['sometimes', 'string', 'max:160'],
            'heroSubtitle' => ['sometimes', 'string', 'max:400'],
            'heroPrimaryCta' => ['sometimes', 'string', 'max:40'],
            'heroSecondaryCta' => ['sometimes', 'string', 'max:40'],
            'heroImage' => ['sometimes', 'string', 'max:400'],
            'homeFeaturedTitle' => ['sometimes', 'string', 'max:120'],
            'homeFeaturedSubtitle' => ['sometimes', 'string', 'max:60'],
            'homeFeaturedLinkLabel' => ['sometimes', 'string', 'max:40'],
            'homeDestinationsBody' => ['sometimes', 'string', 'max:300'],
            'homeDestinationsLinkLabel' => ['sometimes', 'string', 'max:40'],
            'homeDestinationsTitle' => ['sometimes', 'string', 'max:120'],
            'homeDestinationsSubtitle' => ['sometimes', 'string', 'max:60'],
            'homeWeekendTitle' => ['sometimes', 'string', 'max:120'],
            'homeWeekendSubtitle' => ['sometimes', 'string', 'max:60'],
            'homeHowTitle' => ['sometimes', 'string', 'max:120'],
            'homeHowSubtitle' => ['sometimes', 'string', 'max:60'],
            'howStep1Title' => ['sometimes', 'string', 'max:80'],
            'howStep1Body' => ['sometimes', 'string', 'max:300'],
            'howStep2Title' => ['sometimes', 'string', 'max:80'],
            'howStep2Body' => ['sometimes', 'string', 'max:300'],
            'howStep3Title' => ['sometimes', 'string', 'max:80'],
            'howStep3Body' => ['sometimes', 'string', 'max:300'],
            'homeTestimonialsTitle' => ['sometimes', 'string', 'max:120'],
            'homeTestimonialsSubtitle' => ['sometimes', 'string', 'max:60'],
            'hostCtaTitle' => ['sometimes', 'string', 'max:160'],
            'hostCtaBody' => ['sometimes', 'string', 'max:400'],
            'hostCtaButton' => ['sometimes', 'string', 'max:40'],
            'homeFaqTitle' => ['sometimes', 'string', 'max:120'],
            'homeFaqSubtitle' => ['sometimes', 'string', 'max:60'],
        ]);

        foreach ($data as $key => $value) {
            if (in_array($key, self::SECRET_KEYS, true)) {
                // Only overwrite secrets when a non-empty value is explicitly supplied.
                if (is_string($value) && trim($value) !== '') {
                    SiteSetting::put($key, Crypt::encryptString(trim($value)));
                }
                continue;
            }
            SiteSetting::put($key, $value);
        }

        return response()->json(['settings' => $this->safeSettings()]);
    }
}
