<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Property;
use App\Models\Review;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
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

    public function respondAsGuest(Request $request, string $id): JsonResponse
    {
        $review = Review::findOrFail($id);
        abort_unless($review->guest_id === $request->user()->id, 403, 'Only the guest can answer this review.');

        $data = $request->validate(['response' => ['required', 'string', 'min:2', 'max:2000']]);
        $review->update(['guest_response' => strip_tags($data['response'])]);

        return response()->json(Presenter::review($review->fresh()));
    }
}
