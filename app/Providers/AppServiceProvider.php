<?php

namespace App\Providers;

use App\Models\SiteSetting;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        try {
            if (! Schema::hasTable('site_settings')) {
                return;
            }

            $settings = SiteSetting::all_();

            $decrypt = static function (?string $value): ?string {
                if (! filled($value)) {
                    return null;
                }
                try {
                    return Crypt::decryptString($value);
                } catch (\Throwable) {
                    return $value;
                }
            };

            $overrides = [];
            if (filled($settings['stripeKey'] ?? null)) {
                $overrides['services.stripe.key'] = $settings['stripeKey'];
            }
            if ($stripeSecret = $decrypt($settings['stripeSecret'] ?? null)) {
                $overrides['services.stripe.secret'] = $stripeSecret;
            }
            if ($stripeWebhook = $decrypt($settings['stripeWebhookSecret'] ?? null)) {
                $overrides['services.stripe.webhook_secret'] = $stripeWebhook;
            }
            if (filled($settings['stripeCurrency'] ?? null)) {
                $overrides['services.stripe.currency'] = strtolower((string) $settings['stripeCurrency']);
            }
            if (filled($settings['paypalMode'] ?? null)) {
                $overrides['services.paypal.mode'] = $settings['paypalMode'] === 'live' ? 'live' : 'sandbox';
            }
            if (filled($settings['paypalClientId'] ?? null)) {
                $overrides['services.paypal.client_id'] = $settings['paypalClientId'];
            }
            if ($paypalSecret = $decrypt($settings['paypalClientSecret'] ?? null)) {
                $overrides['services.paypal.client_secret'] = $paypalSecret;
            }
            if ($paypalWebhook = $decrypt($settings['paypalWebhookId'] ?? null)) {
                $overrides['services.paypal.webhook_id'] = $paypalWebhook;
            }
            if (filled($settings['paypalCurrency'] ?? null)) {
                $overrides['services.paypal.currency'] = strtoupper((string) $settings['paypalCurrency']);
            }

            if ($overrides) {
                config($overrides);
            }
        } catch (\Throwable) {
            // Fall back to .env configuration if DB is unavailable (e.g. during bootstrap/CLI).
        }
    }
}
