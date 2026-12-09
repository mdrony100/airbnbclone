<?php

namespace Database\Seeders;

use App\Models\Faq;
use App\Models\Testimonial;
use Illuminate\Database\Seeder;

/** Seeds the homepage FAQs and guest stories that the admin panel then manages. */
class ContentSeeder extends Seeder
{
    public function run(): void
    {
        if (Faq::count() === 0) {
            $faqs = [
                ['What is StayNest?', 'StayNest is a marketplace for vacation rentals across the United States. We list houses, apartments, cabins, villas and beach houses, and handle the booking from search through confirmation.'],
                ['How much does it cost to book?', 'You pay the nightly rate for each night of your stay, a one-off cleaning fee set by the host, and our platform fee. Any applicable tax is included in the total shown before you pay.'],
                ['When do I get the exact address?', 'The exact address and check-in instructions are released once a booking is confirmed. Until then, listings show an approximate location and a map of the surrounding area.'],
                ['Can I change or cancel a booking?', 'Cancellation terms are set per stay and shown on the listing before you book. Free cancellation is available on most stays up to a set number of days before check-in.'],
                ['What if something is wrong when I arrive?', 'Contact the host first through your booking, since most issues are solved fastest that way. If that does not resolve it, our support team will step in and help.'],
                ['Is this a real booking platform yet?', 'Not yet. This is a demonstration build: checkout and payment are simulated, and the listings are fictional demo content created for the project. No payment is taken and no booking is real.'],
            ];

            foreach ($faqs as $index => [$q, $a]) {
                Faq::create(['question' => $q, 'answer' => $a, 'sort' => $index, 'status' => 'published']);
            }
        }

        if (Testimonial::count() === 0) {
            $stories = [
                ['Nadia R.', 'Chicago, IL', 'We booked a cabin outside Asheville on a Thursday and were in it by Saturday. The price it showed was the price we paid.', 5],
                ['Tom & Priya', 'Austin, TX', 'Third stay through StayNest this year. The houses are described honestly, which sounds like a low bar until you use other sites.', 5],
                ['Ellis M.', 'Brooklyn, NY', 'Filtering by real things like bedrooms and a workspace made the shortlist obvious. No surprises at checkout.', 5],
                ['Marco D.', 'Seattle, WA', 'Asked the host a question at 9pm and had an answer in twenty minutes. The place was even better than the photos.', 5],
            ];

            foreach ($stories as $index => [$name, $location, $text, $rating]) {
                Testimonial::create(['name' => $name, 'location' => $location, 'text' => $text, 'rating' => $rating, 'sort' => $index, 'status' => 'published']);
            }
        }
    }
}
