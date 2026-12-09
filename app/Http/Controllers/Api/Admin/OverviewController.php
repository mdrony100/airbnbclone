<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Payout;
use App\Models\Property;
use App\Models\Review;
use App\Models\Ticket;
use App\Models\User;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;

class OverviewController extends Controller
{
    public function index(): JsonResponse
    {
        $today = Carbon::today();

        $bookings = Booking::query()->get(['total', 'platform', 'status', 'created_at', 'check_out', 'canceled_at']);

        $active = $bookings->where('status', '!=', 'canceled');
        $monthly = collect(range(5, 0))->map(function (int $back) use ($bookings) {
            $month = Carbon::today()->startOfMonth()->subMonths($back);

            $rows = $bookings->filter(fn (Booking $b) => $b->created_at && $b->created_at->isSameMonth($month));

            return [
                'month' => $month->format('M'),
                'bookings' => $rows->count(),
                'revenue' => (int) $rows->where('status', '!=', 'canceled')->sum('total'),
            ];
        })->values()->all();

        return response()->json([
            'stats' => [
                'users' => User::count(),
                'hosts' => User::where('role', 'host')->count(),
                'suspendedUsers' => User::where('status', 'suspended')->count(),
                'properties' => Property::count(),
                'publishedProperties' => Property::where('status', 'published')->count(),
                'bookings' => $bookings->count(),
                'upcomingBookings' => $active->filter(fn (Booking $b) => $b->check_out && $b->check_out->gte($today))->count(),
                'canceledBookings' => $bookings->where('status', 'canceled')->count(),
                'grossRevenue' => (int) $active->sum('total'),
                'platformRevenue' => (int) $active->sum('platform'),
                'pendingHostApplications' => User::where('host->status', 'pending')->count(),
                'openTickets' => Ticket::where('status', '!=', 'closed')->count(),
                'pendingPayouts' => Payout::whereIn('status', ['pending', 'scheduled', 'approved'])->count(),
                'hiddenReviews' => Review::where('status', 'hidden')->count(),
            ],
            'monthly' => $monthly,
            'recentBookings' => Booking::with('property')->latest()->take(6)->get()
                ->map(fn (Booking $b) => Presenter::reservation($b))->values()->all(),
            'pendingHosts' => User::where('host->status', 'pending')->latest()->take(5)->get()
                ->map(fn (User $u) => Presenter::account($u))->values()->all(),
            'openTickets' => Ticket::where('status', '!=', 'closed')->latest()->take(5)->get()
                ->map(fn (Ticket $t) => array_merge(Presenter::ticket($t), [
                    'userName' => User::find($t->user_id)?->name ?? 'Guest',
                ]))->values()->all(),
        ]);
    }
}
