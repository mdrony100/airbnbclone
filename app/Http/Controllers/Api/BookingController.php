<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Property;
use App\Services\Payments\BookingSettlementService;
use App\Support\Pricing;
use App\Support\Presenter;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class BookingController extends Controller
{
    public function __construct(private readonly BookingSettlementService $settlement) {}

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'propertySlug' => ['required', 'string'],
            'checkIn' => ['required', 'date_format:Y-m-d'],
            'checkOut' => ['required', 'date_format:Y-m-d', 'after:checkIn'],
            'guests' => ['required', 'integer', 'min:1'],
            'guest.firstName' => ['required', 'string', 'max:80'],
            'guest.lastName' => ['required', 'string', 'max:80'],
            'guest.email' => ['required', 'email', 'max:190'],
            'guest.phone' => ['nullable', 'string', 'max:40'],
            'guest.message' => ['nullable', 'string', 'max:2000'],
            'paymentMethod' => ['nullable', 'string', 'in:stripe,paypal,card_demo'],
            'acceptedPolicies' => ['accepted'],
        ]);

        $property = Property::where('slug', $data['propertySlug'])->first();
        if (! $property) {
            return response()->json(['message' => 'That stay could not be found.'], 404);
        }

        $nights = Pricing::nights($data['checkIn'], $data['checkOut']);
        if ($nights < 1) {
            return response()->json(['message' => 'Choose at least one night.', 'errors' => ['checkOut' => ['Choose at least one night.']]], 422);
        }
        if ($nights > 365) {
            return response()->json(['message' => 'Stays are limited to 365 nights.', 'errors' => ['checkOut' => ['Stays are limited to 365 nights.']]], 422);
        }
        if ($data['guests'] > $property->guests) {
            $msg = "This stay sleeps up to {$property->guests} guests.";

            return response()->json(['message' => $msg, 'errors' => ['guests' => [$msg]]], 422);
        }
        if ($nights < $property->min_stay) {
            $msg = "This stay has a {$property->min_stay} night minimum.";

            return response()->json(['message' => $msg, 'errors' => ['checkIn' => [$msg]]], 422);
        }

        $blocked = collect(Pricing::blockedNights($property));
        $cursor = Carbon::parse($data['checkIn']);
        $end = Carbon::parse($data['checkOut']);
        while ($cursor->lt($end)) {
            if ($blocked->contains($cursor->toDateString())) {
                return response()->json(['message' => 'Those dates are no longer available.'], 409);
            }
            $cursor->addDay();
        }

        $breakdown = Pricing::breakdown($property, $data['checkIn'], $data['checkOut']);

        $guestUser = $request->user('sanctum') ?? $request->user();

        $booking = Booking::create([
            'id' => 'bkg_'.Str::lower(Str::ulid()),
            'code' => 'SN-'.strtoupper(Str::random(6)),
            'property_id' => $property->id,
            'guest_user_id' => $guestUser?->id,
            'host_user_id' => $property->host_user_id,
            'check_in' => $data['checkIn'],
            'check_out' => $data['checkOut'],
            'guests' => $data['guests'],
            'first_name' => $data['guest']['firstName'],
            'last_name' => $data['guest']['lastName'],
            'email' => $data['guest']['email'],
            'phone' => $data['guest']['phone'] ?? null,
            'message' => $data['guest']['message'] ?? null,
            'nights' => $breakdown['nights'],
            'nightly' => $breakdown['nightly'],
            'cleaning' => $breakdown['cleaning'],
            'platform' => $breakdown['platform'],
            'tax' => $breakdown['tax'],
            'total' => $breakdown['total'],
            'status' => 'processing',
            'payment_status' => 'pending',
            'payment_method' => $data['paymentMethod'] ?? 'card_demo',
            'policy' => $property->policy,
        ]);

        return response()->json(array_merge(Presenter::booking($booking->fresh()), [
            'total' => $breakdown['total'],
            'currency' => 'USD',
        ]), 201);
    }

    public function show(string $code): JsonResponse
    {
        $booking = Booking::where('code', $code)->with('property')->first();
        if (! $booking) {
            return response()->json(['message' => 'That booking could not be found.'], 404);
        }

        return response()->json(Presenter::booking($booking));
    }

    /** Demo payment confirmation: mirrors the sandbox card convention (a card ending 0002 declines). */
    public function confirm(Request $request, string $code): JsonResponse
    {
        $data = $request->validate(['cardNumber' => ['nullable', 'string']]);
        $booking = Booking::where('code', $code)->with('property')->first();
        if (! $booking) {
            return response()->json(['message' => 'That booking could not be found.'], 404);
        }

        $card = preg_replace('/\s+/', '', (string) ($data['cardNumber'] ?? ''));

        return $this->settle($booking, ! str_ends_with($card, '0002'));
    }

    public function pay(Request $request, string $code): JsonResponse
    {
        $data = $request->validate(['outcome' => ['required', 'in:success,declined']]);
        $booking = Booking::where('code', $code)->with('property')->first();
        if (! $booking) {
            return response()->json(['message' => 'That booking could not be found.'], 404);
        }

        return $this->settle($booking, $data['outcome'] === 'success');
    }

    private function settle(Booking $booking, bool $success): JsonResponse
    {
        $settled = $this->settlement->settle(
            $booking,
            $success,
            $booking->payment_method ?: 'card_demo',
            null,
            null,
            $success ? null : 'The card was declined by the issuer (demo).',
        );

        return response()->json(Presenter::booking($settled));
    }
}
