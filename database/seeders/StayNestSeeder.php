<?php

namespace Database\Seeders;

use App\Models\AppNotification;
use App\Models\BlockedDate;
use App\Models\Booking;
use App\Models\Conversation;
use App\Models\Destination;
use App\Models\Message;
use App\Models\Payout;
use App\Models\Property;
use App\Models\Review;
use App\Models\Ticket;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use App\Support\DemoAccounts;
use Illuminate\Support\Str;

/**
 * Seeds the Laravel database from the demo content that shipped with the Vue app
 * (database/seed-data/staynest.json, exported from resources/js/data).
 */
class StayNestSeeder extends Seeder
{
    public function run(): void
    {
        $data = json_decode(file_get_contents(database_path('seed-data/staynest.json')), true);

        $this->seedAccounts($data['dashboard']['accounts']);
        $this->seedDestinations($data['destinations']);
        $this->seedProperties($data['properties'], $data['dashboard']['listings']);
        $this->seedPropertyReviews($data['reviews']);
        $this->seedReservations($data['dashboard']['reservations']);
        $this->seedConversations($data['dashboard']['conversations']);
        $this->seedStayReviews($data['dashboard']['reviews']);
        $this->seedPayouts($data['dashboard']['payouts']);
        $this->seedNotifications($data['dashboard']['notifications']);
        $this->seedTickets($data['dashboard']['tickets']);
    }

    private function seedAccounts(array $accounts): void
    {
        foreach ($accounts as $a) {
            User::updateOrCreate(['id' => $a['id']], [
                'name' => $a['name'],
                'email' => $a['email'],
                'phone' => $a['phone'] ?? null,
                'initials' => $a['initials'] ?? null,
                'avatar_tone' => $a['avatarTone'] ?? null,
                'mode' => $a['mode'] ?? 'traveling',
                'joined' => $a['joined'] ?? null,
                'host' => $a['host'] ?? null,
                'host_profile' => $a['hostProfile'] ?? null,
                'notifications' => $a['notifications'] ?? null,
                'email_verified_at' => ! empty($a['verified']) ? now() : null,
                'password' => Hash::make(DemoAccounts::passwordFor($a['email']) ?? 'demo1234'),
            ]);
        }

        // Guest-side accounts that only appear inside seeded reservations and threads.
        $extras = [
            'acc_elena' => ['Elena Ruiz', 'elena@staynest.demo'],
            'acc_tom' => ['Tom Becker', 'tom@staynest.demo'],
            'acc_priya' => ['Priya Raman', 'priya@staynest.demo'],
        ];
        foreach ($extras as $id => [$name, $email]) {
            User::updateOrCreate(['id' => $id], [
                'name' => $name,
                'email' => $email,
                'initials' => strtoupper(substr($name, 0, 1).substr(strrchr($name, ' '), 1, 1)),
                'avatar_tone' => 'teal',
                'mode' => 'traveling',
                'joined' => now()->subYear()->toDateString(),
                'host' => ['status' => 'none', 'submittedAt' => null, 'decidedAt' => null, 'rejectionReason' => null, 'reviewedBy' => null],
                'notifications' => ['emailBookings' => true, 'emailMessages' => true, 'emailMarketing' => false, 'pushBookings' => true, 'pushMessages' => true],
                'email_verified_at' => now(),
                'password' => Hash::make(Str::random(32)),
            ]);
        }
    }

    private function seedDestinations(array $destinations): void
    {
        foreach ($destinations as $i => $d) {
            Destination::updateOrCreate(['slug' => $d['slug']], [
                'name' => $d['name'],
                'state' => $d['state'],
                'blurb' => $d['blurb'],
                'photo' => $d['photo'],
                'sort' => $i,
            ]);
        }
    }

    private function seedProperties(array $properties, array $listings): void
    {
        $listingMeta = collect($listings)->keyBy('slug');

        foreach ($properties as $p) {
            $meta = $listingMeta->get($p['slug']);

            $property = Property::updateOrCreate(['id' => 'lst_'.$p['slug']], [
                'slug' => $p['slug'],
                'host_user_id' => $meta['hostId'] ?? null,
                'title' => $p['title'],
                'type' => $p['type'],
                'summary' => $p['summary'],
                'description' => $p['description'],
                'city' => $p['city'],
                'state' => $p['state'],
                'state_code' => $p['stateCode'],
                'region' => $p['region'],
                'address_line' => $meta['addressLine'] ?? null,
                'zip' => $meta['zip'] ?? null,
                'lat' => $p['lat'],
                'lng' => $p['lng'],
                'price_per_night' => $p['pricePerNight'],
                'cleaning_fee' => $p['cleaningFee'],
                'rating' => $p['rating'],
                'review_count' => $p['reviewCount'],
                'guests' => $p['guests'],
                'bedrooms' => $p['bedrooms'],
                'beds' => $p['beds'],
                'baths' => $p['baths'],
                'amenities' => $p['amenities'],
                'house_rules' => $p['houseRules'],
                'photos' => $p['photos'],
                'host' => $p['host'],
                'cover_index' => $meta['coverIndex'] ?? 0,
                'featured' => $p['featured'],
                'collections' => $p['collections'],
                'min_stay' => $meta['minStay'] ?? 1,
                'policy' => $meta['policy'] ?? 'moderate',
                'status' => $meta['status'] ?? 'published',
                'rejection_reason' => $meta['rejectionReason'] ?? null,
                'submitted_at' => $meta['submittedAt'] ?? null,
                'published_at' => $meta['publishedAt'] ?? now()->subDays(30),
            ]);

            BlockedDate::where('property_id', $property->id)->delete();
            foreach (array_unique($p['blocked'] ?? []) as $date) {
                BlockedDate::create(['property_id' => $property->id, 'date' => $date]);
            }
        }
    }

    private function seedPropertyReviews(array $reviews): void
    {
        foreach ($reviews as $group) {
            $property = Property::where('slug', $group['slug'])->first();
            if (! $property) {
                continue;
            }
            foreach ($group['reviews'] as $r) {
                Review::updateOrCreate(['id' => $r['id']], [
                    'property_id' => $property->id,
                    'guest_name' => $r['guest'],
                    'initials' => $r['initials'],
                    'rating' => $r['rating'],
                    'text' => $r['text'],
                    'at' => $r['date'],
                    'demo' => true,
                ]);
            }
        }
    }

    private function seedReservations(array $reservations): void
    {
        foreach ($reservations as $r) {
            $property = Property::where('slug', $r['propertySlug'])->first();
            if (! $property) {
                continue;
            }
            $b = $r['breakdown'];
            [$first, $last] = array_pad(explode(' ', $r['guestName'], 2), 2, '');

            Booking::updateOrCreate(['code' => $r['code']], [
                'id' => 'bkg_'.Str::slug($r['code']),
                'property_id' => $property->id,
                'guest_user_id' => $r['guestId'],
                'host_user_id' => $r['hostId'],
                'check_in' => $r['checkIn'],
                'check_out' => $r['checkOut'],
                'guests' => $r['guests'],
                'first_name' => $first,
                'last_name' => $last,
                'email' => $r['guestEmail'],
                'nights' => $b['nights'],
                'nightly' => $b['nightly'],
                'cleaning' => $b['cleaning'],
                'platform' => $b['platform'],
                'tax' => $b['tax'],
                'total' => $b['total'],
                'status' => $r['status'],
                'payment_status' => $r['paymentStatus'],
                'policy' => $r['policy'],
                'canceled_at' => $r['canceledAt'] ?? null,
                'refund_amount' => $r['refundAmount'] ?? null,
                'reservation_code' => $r['code'],
            ]);
        }
    }

    private function seedConversations(array $conversations): void
    {
        foreach ($conversations as $c) {
            Conversation::updateOrCreate(['id' => $c['id']], [
                'reservation_code' => $c['reservationCode'] ?? null,
                'listing_id' => $c['listingId'] ?? null,
                'property_id' => Property::where('id', $c['listingId'] ?? '')->value('id'),
                'guest_id' => $c['guestId'],
                'host_id' => $c['hostId'],
                'guest_name' => $c['guestName'],
                'host_name' => $c['hostName'],
            ]);

            Message::where('conversation_id', $c['id'])->delete();
            foreach ($c['messages'] as $i => $m) {
                Message::create([
                    'id' => $c['id'].'-'.$m['id'],
                    'conversation_id' => $c['id'],
                    'sender' => $m['from'],
                    'sender_id' => $m['from'] === 'guest' ? $c['guestId'] : $c['hostId'],
                    'author_name' => $m['authorName'],
                    'body' => $m['body'],
                    'read_by_guest' => (bool) ($m['readByGuest'] ?? true),
                    'read_by_host' => (bool) ($m['readByHost'] ?? true),
                    'created_at' => Carbon::parse($m['at'])->addSeconds($i),
                    'updated_at' => Carbon::parse($m['at'])->addSeconds($i),
                ]);
            }
        }
    }

    private function seedStayReviews(array $reviews): void
    {
        foreach ($reviews as $r) {
            Review::updateOrCreate(['id' => $r['id']], [
                'reservation_code' => $r['reservationCode'],
                'listing_id' => $r['listingId'],
                'property_id' => Property::where('slug', $r['propertySlug'])->value('id'),
                'guest_id' => $r['guestId'],
                'guest_name' => $r['guestName'],
                'initials' => strtoupper(substr($r['guestName'], 0, 1)),
                'rating' => $r['rating'],
                'text' => $r['text'],
                'at' => Carbon::parse($r['at'])->format('F Y'),
                'demo' => false,
                'host_reply' => $r['hostReply'] ?? null,
                'host_replied_at' => $r['hostRepliedAt'] ?? null,
            ]);
        }
    }

    private function seedPayouts(array $payouts): void
    {
        foreach ($payouts as $p) {
            Payout::updateOrCreate(['id' => $p['id']], [
                'user_id' => 'acc_ada',
                'reservation_code' => $p['reservationCode'],
                'property_title' => $p['propertyTitle'],
                'date' => $p['date'],
                'gross' => $p['gross'],
                'platform_fee' => $p['platformFee'],
                'refunds' => $p['refunds'] ?? 0,
                'net' => $p['net'],
                'status' => $p['status'],
                'method' => $p['method'] ?? 'Bank transfer',
            ]);
        }
    }

    private function seedNotifications(array $notifications): void
    {
        foreach ($notifications as $n) {
            AppNotification::updateOrCreate(['id' => $n['id']], [
                'user_id' => 'acc_ada',
                'kind' => $n['kind'],
                'title' => $n['title'],
                'body' => $n['body'] ?? null,
                'at' => $n['at'] ?? null,
                'read' => (bool) ($n['read'] ?? false),
                'href' => $n['href'] ?? null,
            ]);
        }
    }

    private function seedTickets(array $tickets): void
    {
        foreach ($tickets as $t) {
            Ticket::updateOrCreate(['id' => $t['id']], [
                'user_id' => 'acc_ada',
                'subject' => $t['subject'],
                'body' => $t['body'],
                'status' => $t['status'],
                'reply' => $t['reply'] ?? null,
            ]);
        }
    }
}
