<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppNotification;
use App\Models\Booking;
use App\Models\Conversation;
use App\Models\Payout;
use App\Models\Property;
use App\Models\Review;
use App\Models\Ticket;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        Booking::whereNull('guest_user_id')
            ->where('email', $user->email)
            ->update(['guest_user_id' => $user->id]);

        $linkedCodes = Booking::where('guest_user_id', $user->id)->pluck('code')->all();
        if ($linkedCodes) {
            Conversation::whereNull('guest_id')
                ->whereIn('reservation_code', $linkedCodes)
                ->update(['guest_id' => $user->id]);
        }

        $listings = Property::where('host_user_id', $user->id)->orderByDesc('updated_at')->get();
        $listingIds = $listings->pluck('id')->all();

        $reservations = Booking::with('property')
            ->where('status', '!=', 'failed')
            ->where(function ($q) use ($user) {
                $q->where('guest_user_id', $user->id)->orWhere('host_user_id', $user->id);
            })
            ->orderByDesc('check_in')->get();

        $conversations = Conversation::with('messages')
            ->where(function ($q) use ($user) {
                $q->where('guest_id', $user->id)->orWhere('host_id', $user->id);
            })
            ->orderByDesc('updated_at')->get();

        $reviews = Review::where(function ($q) use ($user, $listingIds) {
            $q->where('guest_id', $user->id);
            if ($listingIds) {
                $q->orWhereIn('property_id', $listingIds);
            }
        })->orderByDesc('created_at')->get();

        return response()->json([
            'accounts' => [Presenter::account($user)],
            'listings' => $listings->map(fn (Property $p) => Presenter::listing($p))->values(),
            'reservations' => $reservations->map(fn (Booking $b) => Presenter::reservation($b))->values(),
            'conversations' => $conversations->map(fn (Conversation $c) => Presenter::conversation($c))->values(),
            'reviews' => $reviews->map(fn (Review $r) => Presenter::review($r))->values(),
            'payouts' => Payout::where('user_id', $user->id)->orderByDesc('date')->get()
                ->map(fn (Payout $p) => Presenter::payout($p))->values(),
            'notifications' => AppNotification::where('user_id', $user->id)->orderByDesc('at')->get()
                ->map(fn (AppNotification $n) => Presenter::notification($n))->values(),
            'tickets' => Ticket::where('user_id', $user->id)->orderByDesc('created_at')->get()
                ->map(fn (Ticket $t) => Presenter::ticket($t))->values(),
        ]);
    }
}
