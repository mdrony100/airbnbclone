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
        // Homepage copy (hero, section headings, host call to action)
        'heroBadge' => '20 handpicked stays across the US',
        'heroTitle' => 'Find a place worth staying in longer.',
        'heroSubtitle' => 'Cabins, coast houses and desert villas from California to Maine. Real prices, full breakdowns, and a booking flow that takes about two minutes.',
        'heroPrimaryCta' => 'Find a stay',
        'heroSecondaryCta' => 'Browse destinations',
        'heroImage' => '',
        'homeFeaturedTitle' => 'Places guests keep coming back to',
        'homeFeaturedSubtitle' => 'Featured stays',
        'homeFeaturedLinkLabel' => 'Browse all stays',
        'homeDestinationsTitle' => 'Where people are going this season',
        'homeDestinationsSubtitle' => 'Popular in the US',
        'homeDestinationsBody' => 'Coast to desert to mountains. Pick a place and we will show you what is open.',
        'homeDestinationsLinkLabel' => 'All destinations',
        'homeWeekendTitle' => 'Two nights, no long haul',
        'homeWeekendSubtitle' => 'Next free weekend',
        'homeHowTitle' => 'Three steps, no phone calls',
        'homeHowSubtitle' => 'How it works',
        'howStep1Title' => 'Find somewhere that fits',
        'howStep1Body' => 'Search by destination and dates, then narrow down by price, size and the things that actually matter to you.',
        'howStep2Title' => 'Check the details',
        'howStep2Body' => 'Every stay lists the real layout, the house rules and the full price breakdown before you commit to anything.',
        'howStep3Title' => 'Book and go',
        'howStep3Body' => 'Reserve with your dates and guest count. You get the exact address once the booking is confirmed.',
        'homeTestimonialsTitle' => 'What staying with us is like',
        'homeTestimonialsSubtitle' => 'Guest stories',

        // Host page benefit cards
        'hostBenefit1Title' => 'You set the price',
        'hostBenefit1Body' => 'Nightly rate, cleaning fee and minimum stay are yours to choose. Change them whenever you like.',
        'hostBenefit2Title' => 'You keep control of the calendar',
        'hostBenefit2Body' => 'Block dates, set seasonal pricing, and decide how far ahead guests can book.',
        'hostBenefit3Title' => 'Transparent fees',
        'hostBenefit3Body' => 'A flat platform fee on completed stays. No listing fee, no subscription, no surprise deductions.',
        'hostBenefit4Title' => 'Support that answers',
        'hostBenefit4Body' => 'A real person on the other end of the line for booking issues, damage claims and payout questions.',
        'hostCtaTitle' => 'Your place, priced by you, described honestly.',
        'hostCtaBody' => 'List a home in minutes, keep control of your calendar and see exactly what you will earn before you publish.',
        'hostCtaButton' => 'Become a host',
        'homeFaqTitle' => 'Before you book',
        'homeFaqSubtitle' => 'FAQ',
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
