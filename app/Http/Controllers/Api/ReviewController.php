<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Property;
use App\Models\Review;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ReviewController extends Controller
{
    public function forProperty(Request $request, string $slug): JsonResponse
    {
        $property = Property::where('slug', $slug)->first();
        if (! $property) {
            return response()->json(['message' => 'That stay could not be found.'], 404);
        }

        $user = $request->user('sanctum') ?? $request->user();
        $canModerate = $user && ($property->host_user_id === $user->id || $user->role === 'admin');

        $query = Review::where('property_id', $property->id)->orderByDesc('created_at');
        if (! $canModerate) {
            $query->where(function ($q) {
                $q->whereNull('status')->orWhere('status', 'published');
            });
        }

        return response()->json($query->get()->map(fn (Review $r) => Presenter::review($r))->values());
    }

    public function storeForProperty(Request $request, string $slug): JsonResponse
    {
        $property = Property::where('slug', $slug)->first();
        if (! $property) {
            return response()->json(['message' => 'That stay could not be found.'], 404);
        }

        $data = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'text' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        $user = $request->user();
        $booking = Booking::where('property_id', $property->id)
            ->where('guest_user_id', $user->id)
            ->where('status', '!=', 'failed')
            ->orderByDesc('check_in')
            ->first();

        $review = Review::updateOrCreate(
            [
                'property_id' => $property->id,
                'guest_id' => $user->id,
            ],
            [
                'id' => 'rev_'.Str::lower(Str::ulid()),
                'listing_id' => $property->id,
                'reservation_code' => $booking?->code,
                'guest_name' => $user->name,
                'initials' => Presenter::initials($user->name),
                'rating' => $data['rating'],
                'text' => strip_tags($data['text']),
                'at' => now()->format('F Y'),
                'status' => 'published',
                'demo' => false,
            ]
        );

        return response()->json(Presenter::review($review->fresh()), 201);
    }

    public function reply(Request $request, string $id): JsonResponse
    {
        $review = Review::findOrFail($id);
        $user = $request->user();
        $property = $review->property_id ? Property::find($review->property_id) : null;
        abort_unless($property && $property->host_user_id === $user->id, 403, 'Only the host can reply to this review.');

        $data = $request->validate(['reply' => ['required', 'string', 'min:2', 'max:2000']]);
        $review->update(['host_reply' => strip_tags($data['reply']), 'host_replied_at' => now()->toISOString()]);

        return response()->json(Presenter::review($review->fresh()));
    }

    public function updateStatus(Request $request, string $id): JsonResponse
    {
        $review = Review::findOrFail($id);
        $user = $request->user();
        $property = $review->property_id ? Property::find($review->property_id) : null;
        abort_unless(
            $property && ($property->host_user_id === $user->id || $user->role === 'admin'),
            403,
            'Only the host of this property can hide or publish this review.'
        );

        $data = $request->validate(['status' => ['required', 'in:published,hidden']]);
        $review->update(['status' => $data['status']]);

        return response()->json(Presenter::review($review->fresh()));
    }

    public function respondAsGuest(Request $request, string $id): JsonResponse
    {
        $review = Review::findOrFail($id);
        abort_unless($review->guest_id === $request->user()->id, 403, 'Only the guest can answer this review.');

        $data = $request->validate(['response' => ['required', 'string', 'min:2', 'max:2000']]);
        $review->update(['guest_response' => strip_tags($data['response'])]);

        return response()->json(Presenter::review($review->fresh()));
    }
}
