<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Key/value store for the site settings the admin panel edits.
 * Values are JSON encoded so booleans and numbers keep their type.
 */
class SiteSetting extends Model
{
    protected $primaryKey = 'key';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = ['key', 'value'];

    public const DEFAULTS = [
        'siteName' => 'StayNest',
        'supportEmail' => 'support@staynest.demo',
        'supportPhone' => '+1 (415) 555-0142',
        'currency' => 'USD',
        'platformFeePercent' => 12,
        'payoutMinimum' => 50,
        'bookingAutoApprove' => true,
        'maintenanceMode' => false,
        'announcement' => '',
        'seoTitle' => 'StayNest — Vacation rentals across the United States',
        'seoDescription' => 'Find handpicked homes, cabins, villas and beach houses across the United States. Book direct with transparent pricing.',
        'socialTwitter' => '',
        'socialInstagram' => '',
    ];

    /** @return array<string, mixed> */
    public static function all_(): array
    {
        $stored = self::query()->pluck('value', 'key')->all();
        $out = self::DEFAULTS;

        foreach ($stored as $key => $raw) {
            if (! array_key_exists($key, self::DEFAULTS)) {
                continue;
            }
            $out[$key] = json_decode((string) $raw, true);
        }

        return $out;
    }

    public static function put(string $key, mixed $value): void
    {
        self::query()->updateOrCreate(
            ['key' => $key],
            ['value' => json_encode($value)],
        );
    }
}
