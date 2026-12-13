<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Support\Cancellations;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class BookingController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', 'string', 'in:all,upcoming,completed,canceled'],
            'page' => ['nullable', 'integer', 'min:1'],
            'perPage' => ['nullable', 'integer', 'min:5', 'max:100'],
        ]);

        $query = Booking::query()->with('property');

        if (! empty($data['search'])) {
            $term = '%'.trim($data['search']).'%';
            $query->where(fn ($w) => $w->where('code', 'like', $term)
                ->orWhere('email', 'like', $term)
                ->orWhere('first_name', 'like', $term)
                ->orWhere('last_name', 'like', $term));
        }

        $status = $data['status'] ?? 'all';
        if ($status === 'canceled') {
            $query->whereNotNull('canceled_at');
        } elseif ($status === 'completed') {
            $query->whereNull('canceled_at')->where('check_out', '<', Carbon::today());
        } elseif ($status === 'upcoming') {
            $query->whereNull('canceled_at')->where('check_out', '>=', Carbon::today());
        }

        $total = $query->count();
        $perPage = (int) ($data['perPage'] ?? 20);
        $page = (int) ($data['page'] ?? 1);

        $rows = $query->orderByDesc('created_at')->forPage($page, $perPage)->get();

        $all = Booking::query()->get(['total', 'platform', 'status']);

        return response()->json([
            'data' => $rows->map(fn (Booking $b) => Presenter::reservation($b))->values()->all(),
            'meta' => ['total' => $total, 'page' => $page, 'perPage' => $perPage, 'pages' => (int) ceil($total / $perPage)],
            'totals' => [
                'bookings' => $all->count(),
                'gross' => (int) $all->where('status', '!=', 'canceled')->sum('total'),
                'fees' => (int) $all->where('status', '!=', 'canceled')->sum('platform'),
                'canceled' => $all->where('status', 'canceled')->count(),
            ],
        ]);
    }

    public function cancel(Request $request, string $code): JsonResponse
    {
        $booking = Booking::with('property')->where('code', $code)->firstOrFail();

        $data = $request->validate(['reason' => ['nullable', 'string', 'max:400']]);

        $estimate = Cancellations::cancel($booking, $data['reason'] ?? null, 'an administrator');

        return response()->json(array_merge(Presenter::reservation($booking->fresh()), [
            'refund' => $estimate['refund'],
            'kept' => $estimate['kept'],
            'explanation' => $estimate['explanation'],
        ]));
    }
}
