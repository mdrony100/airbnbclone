<?php

namespace Database\Seeders;

use App\Models\CmsPage;
use Illuminate\Database\Seeder;

class CmsPageSeeder extends Seeder
{
    public function run(): void
    {
        $pages = [
            // Hosting group
            [
                'slug' => 'become-a-host',
                'nav_group' => 'hosting',
                'menu_label' => 'Become a host',
                'path' => '/host',
                'eyebrow' => 'Become a host',
                'title' => 'Host the place you would want to stay in',
                'lead' => 'List a house, cabin, villa or apartment. You set the price and the rules; we handle the booking, the pricing breakdown and the guest messages.',
                'updated_label' => 'December 2026',
                'sections' => [],
                'sort' => 1,
                'status' => 'published',
            ],
            [
                'slug' => 'host-resources',
                'nav_group' => 'hosting',
                'menu_label' => 'Host resources',
                'path' => '/pages/host-resources',
                'eyebrow' => 'Hosting guide',
                'title' => 'Resources for hosts',
                'lead' => 'Practical checklists, pricing advice, calendar sync tips, and guest hospitality standards.',
                'updated_label' => 'December 2026',
                'sections' => [
                    ['h' => 'Preparing your listing', 'p' => ['Upload clear daylight photos, describe every bedroom honestly, and list the amenities guests care about most.']],
                    ['h' => 'Syncing external calendars', 'p' => ['Use iCal Calendar sync in your host dashboard to keep Airbnb, Vrbo, and Google Calendar dates blocked automatically.']],
                    ['h' => 'Payouts and fees', 'p' => ['Connect your Stripe or PayPal account in Host Settings to receive payouts seamlessly after check-in.']],
                ],
                'sort' => 2,
                'status' => 'published',
            ],
            [
                'slug' => 'contact',
                'nav_group' => 'hosting',
                'menu_label' => 'Contact us',
                'path' => '/contact',
                'eyebrow' => 'Contact',
                'title' => 'Get in touch with StayNest',
                'lead' => 'Questions about a booking, hosting your home, or platform support? Reach out and our team will respond promptly.',
                'updated_label' => 'December 2026',
                'sections' => [],
                'sort' => 3,
                'status' => 'published',
            ],

            // Company group
            [
                'slug' => 'about',
                'nav_group' => 'company',
                'menu_label' => 'About',
                'path' => '/about',
                'eyebrow' => 'About',
                'title' => 'A smaller, more honest way to book a holiday home',
                'lead' => 'StayNest is a vacation rental marketplace for the United States. We list houses, apartments, cabins, villas and beach houses, and we do the boring parts well.',
                'updated_label' => 'December 2026',
                'sections' => [
                    ['h' => 'Our approach', 'p' => ['We started from a simple observation: booking a holiday home takes longer than it should, mostly because the information you need is scattered across photos, descriptions and a price that changes at the last step.', 'StayNest puts the layout, the house rules, the availability calendar and the full price breakdown on one page.']],
                ],
                'sort' => 1,
                'status' => 'published',
            ],
            [
                'slug' => 'help',
                'nav_group' => 'company',
                'menu_label' => 'Help centre',
                'path' => '/help',
                'eyebrow' => 'Help centre',
                'title' => 'How can we help?',
                'lead' => 'Answers to the questions guests ask most, plus the policies behind them.',
                'updated_label' => 'December 2026',
                'sections' => [],
                'sort' => 2,
                'status' => 'published',
            ],
            [
                'slug' => 'terms',
                'nav_group' => 'company',
                'menu_label' => 'Terms',
                'path' => '/terms',
                'eyebrow' => 'Legal',
                'title' => 'Terms of service',
                'lead' => 'The terms governing your use of StayNest as a guest or host.',
                'updated_label' => 'November 2026',
                'sections' => [
                    ['h' => 'About these terms', 'p' => ['These terms govern your use of StayNest, a vacation rental marketplace for properties in the United States. By using the site you agree to them.']],
                    ['h' => 'Bookings and confirmation', 'p' => ['A booking is created when you complete checkout and payment succeeds. The exact address and check-in instructions are released after confirmation.']],
                    ['h' => 'Prices and fees', 'p' => ['The total shown at checkout includes the nightly rate, the host cleaning fee, the StayNest service fee and estimated taxes. Nothing is added after you confirm.']],
                    ['h' => 'Guest & host responsibilities', 'p' => ['Guests agree to respect house rules and occupancy limits. Hosts agree to describe properties accurately and keep calendars current.']],
                ],
                'sort' => 3,
                'status' => 'published',
            ],
            [
                'slug' => 'privacy',
                'nav_group' => 'company',
                'menu_label' => 'Privacy',
                'path' => '/privacy',
                'eyebrow' => 'Legal',
                'title' => 'Privacy policy',
                'lead' => 'How StayNest collects, protects, and uses your personal information.',
                'updated_label' => 'November 2026',
                'sections' => [
                    ['h' => 'What we collect', 'p' => ['We collect the account details, booking information, and messages needed to run the marketplace.']],
                    ['h' => 'How we protect data', 'p' => ['Payment credentials and API secrets are stored encrypted. Exact property addresses are only shared after booking confirmation.']],
                ],
                'sort' => 4,
                'status' => 'published',
            ],
            [
                'slug' => 'cancellation-policy',
                'nav_group' => 'company',
                'menu_label' => 'Cancellation policy',
                'path' => '/cancellation-policy',
                'eyebrow' => 'Legal',
                'title' => 'Cancellation policy',
                'lead' => 'Clear refund rules for flexible, moderate, and strict stays.',
                'updated_label' => 'November 2026',
                'sections' => [
                    ['h' => 'Flexible', 'p' => ['Full refund up to 24 hours before check-in.']],
                    ['h' => 'Moderate', 'p' => ['Full refund up to 5 days before check-in, and 50% refund between 5 days and 24 hours.']],
                    ['h' => 'Strict', 'p' => ['50% refund up to 7 days before check-in. No refund within 7 days.']],
                ],
                'sort' => 5,
                'status' => 'published',
            ],
        ];

        foreach ($pages as $data) {
            CmsPage::updateOrCreate(['slug' => $data['slug']], $data);
        }
    }
}
