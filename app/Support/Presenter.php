<?php

namespace App\Support;

use App\Models\AppNotification;
use App\Models\Booking;
use App\Models\Conversation;
use App\Models\Destination;
use App\Models\Faq;
use App\Models\Message;
use App\Models\Payout;
use App\Models\Property;
use App\Models\Review;
use App\Models\Testimonial;
use App\Models\Ticket;
use App\Models\User;
use Carbon\Carbon;

class Presenter
{
    public static function property(Property $p): array
    {
        return [
            'id' => $p->id,
            'slug' => $p->slug,
            'hostId' => $p->host_user_id,
            'title' => $p->title,
            'type' => $p->type,
            'summary' => $p->summary,
            'city' => $p->city,
            'state' => $p->state,
            'stateCode' => $p->state_code,
            'region' => $p->region,
            'lat' => (float) $p->lat,
            'lng' => (float) $p->lng,
            'pricePerNight' => (int) $p->price_per_night,
            'cleaningFee' => (int) $p->cleaning_fee,
            'rating' => (float) $p->rating,
            'reviewCount' => (int) $p->review_count,
            'guests' => (int) $p->guests,
            'bedrooms' => (int) $p->bedrooms,
            'beds' => (int) $p->beds,
            'baths' => (float) $p->baths,
            'amenities' => $p->amenities ?? [],
            'host' => $p->host ?? [],
            'description' => $p->description ?? [],
            'houseRules' => $p->house_rules ?? [],
            'photos' => $p->photos ?? [],
            'featured' => (bool) $p->featured,
            'collections' => $p->collections ?? [],
            'blocked' => Pricing::blockedNights($p),
            'minStay' => (int) $p->min_stay,
            'policy' => $p->policy,
            'status' => $p->status,
            // Contract aliases (docs/api-contract.md uses these names)
            'latitude' => (float) $p->lat,
            'longitude' => (float) $p->lng,
            'bathrooms' => (float) $p->baths,
        ];
    }

    public static function listing(Property $p): array
    {
        return [
            'id' => $p->id,
            'hostId' => $p->host_user_id,
            'slug' => $p->slug,
            'hostId' => $p->host_user_id,
            'title' => $p->title,
            'type' => $p->type,
            'description' => implode("\n\n", $p->description ?? []),
            'city' => $p->city,
            'state' => $p->state,
            'stateCode' => $p->state_code,
            'addressLine' => $p->address_line ?? '',
            'zip' => $p->zip ?? '',
            'lat' => (float) $p->lat,
            'lng' => (float) $p->lng,
            'guests' => (int) $p->guests,
            'bedrooms' => (int) $p->bedrooms,
            'beds' => (int) $p->beds,
            'baths' => (float) $p->baths,
            'amenities' => $p->amenities ?? [],
            'houseRules' => $p->house_rules ?? [],
            'photos' => $p->photos ?? [],
            'coverIndex' => (int) $p->cover_index,
            'pricePerNight' => (int) $p->price_per_night,
            'cleaningFee' => (int) $p->cleaning_fee,
            'minStay' => (int) $p->min_stay,
            'policy' => $p->policy,
            'blocked' => Pricing::blockedNights($p),
            'status' => $p->status,
            'rejectionReason' => $p->rejection_reason,
            'submittedAt' => $p->submitted_at?->toISOString(),
            'publishedAt' => $p->published_at?->toISOString(),
            'updatedAt' => $p->updated_at?->toISOString(),
        ];
    }

    public static function account(User $u): array
    {
        return [
            'id' => $u->id,
            'name' => $u->name,
            'email' => $u->email,
            'phone' => $u->phone ?? '',
            'initials' => $u->initials ?: self::initials($u->name),
            'avatarTone' => $u->avatar_tone ?: 'coral',
            'verified' => (bool) $u->email_verified_at,
            'joined' => $u->joined?->toDateString() ?? $u->created_at?->toDateString(),
            'mode' => $u->mode ?: 'traveling',
            'role' => $u->role ?: 'customer',
            'status' => $u->status ?: 'active',
            'host' => $u->host ?? ['status' => 'none', 'submittedAt' => null, 'decidedAt' => null, 'rejectionReason' => null, 'reviewedBy' => null],
            'bio' => $u->bio ?? '',
            'addressLine' => $u->address_line ?? '',
            'city' => $u->city ?? '',
            'state' => $u->state ?? '',
            'postalCode' => $u->postal_code ?? '',
            'country' => $u->country ?: 'United States',
            'dateOfBirth' => $u->date_of_birth?->toDateString(),
            'language' => $u->language ?: 'en',
            'currency' => $u->currency ?: 'USD',
            'hostProfile' => $u->host_profile,
            'notifications' => $u->notifications ?? [
                'emailBookings' => true, 'emailMessages' => true, 'emailMarketing' => false,
                'pushBookings' => true, 'pushMessages' => true,
            ],
        ];
    }

    public static function booking(Booking $b): array
    {
        $p = $b->property;

        return [
            'code' => $b->code,
            'propertySlug' => $p?->slug,
            'propertyTitle' => $p?->title,
            'propertyPhoto' => $p ? (($p->photos ?? [])[$p->cover_index] ?? (($p->photos ?? [])[0] ?? null)) : null,
            'city' => $p?->city,
            'state' => $p?->state,
            'checkIn' => $b->check_in->toDateString(),
            'checkOut' => $b->check_out->toDateString(),
            'guests' => (int) $b->guests,
            'guest' => [
                'firstName' => $b->first_name,
                'lastName' => $b->last_name,
                'email' => $b->email,
                'phone' => $b->phone ?? '',
                'message' => $b->message ?? '',
            ],
            'breakdown' => [
                'nights' => (int) $b->nights,
                'nightly' => (int) $b->nightly,
                'cleaning' => (int) $b->cleaning,
                'platform' => (int) $b->platform,
                'tax' => (int) $b->tax,
                'total' => (int) $b->total,
            ],
            'status' => $b->status,
            'paymentStatus' => $b->payment_status,
            'paymentMethod' => $b->payment_method,
            'paymentTransactionId' => $b->payment_transaction_id,
            'paidAt' => $b->paid_at?->toISOString(),
            'createdAt' => $b->created_at?->toISOString(),
            'failureReason' => $b->failure_reason,
        ];
    }

    public static function reservation(Booking $b): array
    {
        $p = $b->property;
        $review = Review::where('reservation_code', $b->code)->first();
        $status = 'upcoming';
        if ($b->canceled_at || $b->status === 'canceled') {
            $status = 'canceled';
        } elseif ($b->status === 'completed' || ($b->check_out && $b->check_out->isPast())) {
            $status = 'completed';
        }

        return [
            'code' => $b->code,
            'listingId' => $b->property_id,
            'propertySlug' => $p?->slug,
            'propertyTitle' => $p?->title,
            'propertyPhoto' => $p ? (($p->photos ?? [])[0] ?? null) : null,
            'city' => $p?->city,
            'state' => $p?->state,
            'addressLine' => $p?->address_line ?? '',
            'checkIn' => $b->check_in->toDateString(),
            'checkOut' => $b->check_out->toDateString(),
            'guests' => (int) $b->guests,
            'guestId' => $b->guest_user_id,
            'guestName' => trim($b->first_name.' '.$b->last_name),
            'guestEmail' => $b->email,
            'hostId' => $b->host_user_id,
            'hostName' => $p->host['name'] ?? '',
            'breakdown' => [
                'nights' => (int) $b->nights,
                'nightly' => (int) $b->nightly,
                'cleaning' => (int) $b->cleaning,
                'platform' => (int) $b->platform,
                'tax' => (int) $b->tax,
                'total' => (int) $b->total,
            ],
            'payout' => [
                'gross' => (int) $b->nightly + (int) $b->cleaning,
                'platformFee' => (int) $b->platform,
                'net' => (int) $b->nightly + (int) $b->cleaning - (int) $b->platform,
            ],
            'status' => $status,
            'paymentStatus' => $b->payment_status,
            'policy' => $b->policy,
            'createdAt' => $b->created_at?->toISOString(),
            'canceledAt' => $b->canceled_at?->toISOString(),
            'refundAmount' => $b->refund_amount,
            'reviewId' => $review?->id,
            'reference' => $b->code,
        ];
    }

    public static function message(Message $m): array
    {
        return [
            'id' => $m->id,
            'from' => $m->sender,
            'authorName' => $m->author_name,
            'body' => $m->body,
            'at' => $m->created_at?->toISOString(),
            'readByHost' => (bool) $m->read_by_host,
            'readByGuest' => (bool) $m->read_by_guest,
        ];
    }

    public static function conversation(Conversation $c): array
    {
        $p = $c->property_id ? Property::find($c->property_id) : null;

        return [
            'id' => $c->id,
            'reservationCode' => $c->reservation_code,
            'listingId' => $c->listing_id ?? $c->property_id,
            'propertyTitle' => $p?->title ?? '',
            'propertyPhoto' => $p ? (($p->photos ?? [])[0] ?? null) : null,
            'guestId' => $c->guest_id,
            'guestName' => $c->guest_name,
            'hostId' => $c->host_id,
            'hostName' => $c->host_name,
            'messages' => $c->messages->map(fn (Message $m) => self::message($m))->values()->all(),
        ];
    }

    public static function review(Review $r): array
    {
        return [
            'id' => $r->id,
            'reservationCode' => $r->reservation_code,
            'listingId' => $r->listing_id,
            'propertySlug' => $r->property_id ? Property::find($r->property_id)?->slug : null,
            'propertyTitle' => $r->property_id ? Property::find($r->property_id)?->title : null,
            'guestId' => $r->guest_id,
            'guestName' => $r->guest_name,
            'rating' => (int) $r->rating,
            'text' => $r->text,
            'at' => $r->at,
            'hostReply' => $r->host_reply,
            'hostRepliedAt' => $r->host_replied_at,
            'status' => $r->status ?? 'published',
        ];
    }

    public static function payout(Payout $p): array
    {
        return [
            'id' => $p->id,
            'reservationCode' => $p->reservation_code,
            'propertyTitle' => $p->property_title,
            'date' => $p->date?->toDateString(),
            'gross' => (int) $p->gross,
            'platformFee' => (int) $p->platform_fee,
            'refunds' => (int) $p->refunds,
            'net' => (int) $p->net,
            'status' => $p->status,
            'method' => $p->method ?? '',
        ];
    }

    public static function notification(AppNotification $n): array
    {
        return [
            'id' => $n->id,
            'kind' => $n->kind,
            'title' => $n->title,
            'body' => $n->body ?? '',
            'at' => $n->at,
            'read' => (bool) $n->read,
            'href' => $n->href,
        ];
    }

    public static function ticket(Ticket $t): array
    {
        $replies = [];
        try {
            $rows = $t->relationLoaded('replies') ? $t->replies : $t->replies()->get();
            foreach ($rows as $r) {
                $replies[] = [
                    'id' => $r->id,
                    'sender' => $r->sender,
                    'authorName' => $r->author_name ?? ($r->sender === 'admin' ? 'Support' : 'Guest'),
                    'body' => $r->body,
                    'at' => $r->created_at?->toISOString(),
                ];
            }
        } catch (\Throwable) {
            // Table may not exist before migration runs.
        }

        if (! $replies && filled($t->reply)) {
            $replies[] = [
                'id' => $t->id.'_legacy',
                'sender' => 'admin',
                'authorName' => 'Support',
                'body' => $t->reply,
                'at' => $t->updated_at?->toISOString(),
            ];
        }

        return [
            'id' => $t->id,
            'subject' => $t->subject,
            'body' => $t->body,
            'status' => $t->status,
            'at' => $t->created_at?->toISOString(),
            'reply' => $t->reply,
            'replies' => $replies,
        ];
    }

    public static function destination(Destination $d, int $stayCount = 0): array
    {
        return [
            'slug' => $d->slug,
            'name' => $d->name,
            'state' => $d->state,
            'blurb' => $d->blurb,
            'photo' => $d->photo,
            'sort' => (int) $d->sort,
            'status' => $d->status ?: 'published',
            'stayCount' => $stayCount,
        ];
    }

    public static function faq(Faq $f): array
    {
        return [
            'id' => $f->id,
            'q' => $f->question,
            'a' => $f->answer,
            'sort' => (int) $f->sort,
            'status' => $f->status,
        ];
    }

    public static function testimonial(Testimonial $t): array
    {
        return [
            'id' => $t->id,
            'name' => $t->name,
            'location' => $t->location ?? '',
            'text' => $t->text,
            'rating' => (int) $t->rating,
            'sort' => (int) $t->sort,
            'status' => $t->status,
        ];
    }

    public static function initials(string $name): string
    {
        $parts = preg_split('/\s+/', trim($name));
        $first = mb_substr($parts[0] ?? 'S', 0, 1);
        $last = count($parts) > 1 ? mb_substr(end($parts), 0, 1) : '';

        return mb_strtoupper($first.$last);
    }

    public static function nowIso(): string
    {
        return Carbon::now()->toISOString();
    }
}
