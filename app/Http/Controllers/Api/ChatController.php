<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use App\Models\Property;
use App\Models\Faq;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Answers visitor questions about the whole StayNest project.
 * Everything it says is read from the database (settings, FAQs, listings,
 * destinations), so editing the admin panel changes the answers too.
 */
class ChatController extends Controller
{
    public function ask(Request $request): JsonResponse
    {
        $data = $request->validate(['message' => 'required|string|max:400']);
        $q = Str::lower(trim($data['message']));
        $settings = SiteSetting::query()->pluck('value', 'key')->map(fn ($v) => $this->plain($v));

        $answer = $this->match($q, $settings);

        return response()->json([
            'answer' => $answer,
            'suggestions' => $this->suggestions(),
        ]);
    }

    /** SiteSetting values are JSON encoded. */
    private function plain(mixed $value): string
    {
        $decoded = json_decode((string) $value, true);

        return is_scalar($decoded) ? (string) $decoded : (string) $value;
    }

    private function suggestions(): array
    {
        return ['What is StayNest?', 'How do I book a stay?', 'Cancellation policy', 'How do I become a host?', 'Contact support'];
    }

    private function match(string $q, $s): string
    {
        $site = $s->get('siteName', 'StayNest');

        $has = fn (array $words): bool => (bool) array_filter($words, fn ($w) => str_contains($q, $w));

        if ($has(['hello', 'hi ', 'hey', 'salam', 'assalam'])) {
            return "Hi, welcome to {$site}. Ask me about booking, prices, cancellation, hosting or the stays we list.";
        }

        if ($has(['what is', 'about', 'project', 'who are you', 'what do you do', 'staynest ki'])) {
            $count = Property::query()->where('status', 'published')->count();
            $dest = Destination::query()->count();
            return "{$site} is a vacation rental marketplace for the United States. Hosts list houses, cabins, villas and beach houses; guests search, book and pay in one flow. "
                ."Right now there are {$count} published stays across {$dest} destinations, with the booking, payments, host dashboard and admin panel all in the same app.";
        }

        if ($has(['cancel', 'refund', 'policy'])) {
            return "Cancellation terms are set per stay and shown on the listing before you book. Flexible gives a full refund up to 24 hours before check-in, moderate gives a full refund up to 5 days before and 50% between 5 days and 24 hours, and strict gives 50% up to 7 days before with no refund inside 7 days. Cancel from My trips and the refund is calculated from the policy.";
        }

        if ($has(['price', 'cost', 'fee', 'how much', 'charge', 'payment', 'pay'])) {
            $fee = $s->get('platformFeePercent', '12');
            $min = $s->get('payoutMinimum', '50');
            $from = (int) Property::query()->where('status', 'published')->min('price_per_night');
            return "Every stay shows the full breakdown before you pay: nightly rate, cleaning fee, the {$fee}% platform fee and any tax, all in the total. Stays start from \${$from} a night. Hosts are paid out once the booking is complete, with a \${$min} minimum payout.";
        }

        if ($has(['book', 'reserve', 'how it works', 'how does it work'])) {
            $steps = collect([1, 2, 3])
                ->map(fn ($n) => trim($s->get("howStep{$n}Title", '') . ': ' . $s->get("howStep{$n}Body", '')))
                ->filter(fn ($line) => $line !== ':')
                ->values();
            $body = $steps->isEmpty()
                ? 'Search by destination and dates, open a stay to check the details, then reserve with your dates and guest count.'
                : $steps->map(fn ($line, $i) => ($i + 1) . ". {$line}")->implode(' ');
            return "Booking takes about two minutes. {$body} The exact address arrives once the booking is confirmed.";
        }

        if ($has(['host', 'list my', 'rent out', 'earning', 'become a'])) {
            return "You can list your own place from the same account: apply from the Become a host page, add photos, set the nightly rate, cleaning fee and minimum stay, and manage the calendar, reservations and earnings in the host dashboard. Payouts follow the {$s->get('platformFeePercent', '12')}% platform fee shown on every booking.";
        }

        if ($has(['review', 'rating', 'star'])) {
            return "Guests can review a stay after their trip; reviews show a star rating and text, and the host can reply once. The average rating on a listing updates as new reviews are published.";
        }

        if ($has(['wishlist', 'save', 'favourite', 'favorite'])) {
            return "Tap the heart on any stay to save it. Wishlists are stored on your account, so the same list follows you on any device and drives the hearts across the site.";
        }

        if ($has(['account', 'sign up', 'register', 'login', 'password'])) {
            return "Create an account with your email, verify it, then sign in. Your account holds trips, messages, wishlists, reviews, notification and payment preferences, and the host application if you want to list a place.";
        }

        if ($has(['contact', 'support', 'help', 'problem', 'refund request', 'talk to'])) {
            return "Support is at {$s->get('supportEmail', 'support@staynest.demo')} or {$s->get('supportPhone', '')}. Signed-in guests can also open a ticket from Support in the dashboard, and replies land in the same thread until it is closed.";
        }

        if ($has(['destination', 'city', 'where', 'area', 'location'])) {
            $dest = Destination::query()->limit(12)->get(['name', 'state']);
            $list = $dest->map(fn ($d) => "{$d->name}, {$d->state}")->implode('; ');
            $named = $dest->first(fn ($d) => str_contains($q, Str::lower($d->name)));
            if ($named) {
                $stays = Property::query()->where('status', 'published')
                    ->where(fn ($w) => $w->where('city', $named->name)->orWhere('state', $named->state))->count();
                return "{$named->name}, {$named->state} has {$stays} published stay(s). Open the search page to see dates, prices and the full breakdown.";
            }
            return "We list stays in: {$list}. Tell me a destination and I will tell you what is there, or search by dates to see availability.";
        }

        if ($has(['cabin', 'villa', 'apartment', 'beach', 'house', 'type'])) {
            $rows = Property::query()->where('status', 'published')->selectRaw('type, count(*) as total')->groupBy('type')->pluck('total', 'type');
            $list = $rows->map(fn ($n, $t) => "{$n} " . Str::plural($t, (int) $n))->implode(', ');
            return $list ? "We list: {$list}. Each listing shows the real layout, house rules, minimum stay and the full price breakdown." : 'Our catalogue is being updated right now; please check the search page.';
        }

        if ($has(['faq', 'question'])) {
            $faq = Faq::query()->where('status', 'published')->first();
            return $faq ? "One of the questions guests ask most: \"{$faq->q}\" {$faq->a} More are on the Help centre page." : 'The Help centre collects the questions guests ask most.';
        }

        $faq = Faq::query()->where('status', 'published')->get()
            ->first(fn ($f) => Str::contains(Str::lower($f->q . ' ' . $f->a), array_filter(explode(' ', $q))));
        if ($faq) {
            return "{$faq->q} {$faq->a}";
        }

        return "I can answer questions about how {$site} works: booking and payments, prices and fees, cancellation, wishlists, reviews, hosting, the destinations we cover, and support. Try one of the suggestions below, or email {$s->get('supportEmail', 'support@staynest.demo')}.";
    }
}
