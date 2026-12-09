<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppNotification;
use App\Models\Booking;
use App\Models\Payout;
use App\Models\Review;
use App\Support\Pricing;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ReservationController extends Controller
{
    private function find(Request $request, string $code): Booking
    {
        $user = $request->user();
        $booking = Booking::where('code', $code)->with('property')->first();
        abort_unless(
            $booking && ($booking->guest_user_id === $user->id || $booking->host_user_id === $user->id),
            404,
            'That reservation could not be found.'
        );

        return $booking;
    }

    public function show(Request $request, string $code): JsonResponse
    {
        return response()->json(Presenter::reservation($this->find($request, $code)));
    }

    public function cancel(Request $request, string $code): JsonResponse
    {
        $booking = $this->find($request, $code);
        if ($booking->canceled_at) {
            return response()->json(Presenter::reservation($booking));
        }

        $estimate = Pricing::refund($booking);
        $booking->update([
            'status' => 'canceled',
            'canceled_at' => now(),
            'refund_amount' => $estimate['refund'],
            'payment_status' => 'refunded',
        ]);

        if ($booking->host_user_id) {
            $payout = Payout::where('reservation_code', $booking->code)->first();
            if ($payout) {
                $payout->update([
                    'refunds' => $estimate['refund'],
                    'net' => $payout->gross - $payout->platform_fee - $estimate['refund'],
                    'status' => 'held',
                ]);
            }
            AppNotification::create([
                'id' => 'nt_'.Str::lower(Str::ulid()),
                'user_id' => $booking->host_user_id,
                'kind' => 'booking',
                'title' => 'Reservation '.$booking->code.' was cancelled',
                'body' => 'Refund issued: $'.$estimate['refund'].'.',
                'at' => Presenter::nowIso(),
                'read' => false,
                'href' => '/dashboard/host/reservations',
            ]);
        }

        return response()->json(array_merge(Presenter::reservation($booking->fresh()), [
            'refund' => $estimate['refund'],
            'kept' => $estimate['kept'],
            'explanation' => $estimate['explanation'],
        ]));
    }

    public function review(Request $request, string $code): JsonResponse
    {
        $booking = $this->find($request, $code);
        abort_unless($booking->guest_user_id === $request->user()->id, 403, 'Only the guest can review this stay.');

        $data = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'text' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        $user = $request->user();
        $review = Review::updateOrCreate(
            ['reservation_code' => $booking->code],
            [
                'id' => 'rev_'.Str::lower(Str::ulid()),
                'property_id' => $booking->property_id,
                'listing_id' => $booking->property_id,
                'guest_id' => $user->id,
                'guest_name' => $user->name,
                'initials' => Presenter::initials($user->name),
                'rating' => $data['rating'],
                'text' => $data['text'],
                'at' => now()->format('F Y'),
                'demo' => false,
            ]
        );

        return response()->json(Presenter::review($review), 201);
    }
}
