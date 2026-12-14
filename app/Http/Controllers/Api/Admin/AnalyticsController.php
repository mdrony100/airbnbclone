<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Property;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AnalyticsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $range = $this->normalizeRange((string) $request->query('range', '12m'));
        $cutoff = $this->cutoffFor($range);

        $bookingQuery = Booking::query()->with('property');
        if ($cutoff) {
            $bookingQuery->where('created_at', '>=', $cutoff);
        }
        $bookings = $bookingQuery->get();

        $active = $bookings->where('status', '!=', 'canceled');
        $canceled = $bookings->where('status', 'canceled');

        $totalBookings = $bookings->count();
        $grossRevenue = (int) $active->sum('total');
        $platformRevenue = (int) $active->sum('platform');
        $totalNights = (int) $active->sum('nights');
        $averageBookingValue = $active->count() > 0 ? (int) round($grossRevenue / $active->count()) : 0;
        $cancellationRate = $totalBookings > 0 ? round(($canceled->count() / $totalBookings) * 100, 1) : 0.0;

        $usersQuery = User::query();
        if ($cutoff) {
            $usersQuery->where('created_at', '>=', $cutoff);
        }

        $monthsBack = match ($range) {
            '30d' => 1,
            '90d' => 3,
            default => 11,
        };

        $monthly = collect(range($monthsBack, 0))->map(function (int $back) use ($bookings) {
            $month = Carbon::today()->startOfMonth()->subMonths($back);
            $rows = $bookings->filter(fn (Booking $b) => $b->created_at && $b->created_at->isSameMonth($month));
            $activeRows = $rows->where('status', '!=', 'canceled');

            return [
                'month' => $month->format('M y'),
                'bookings' => $rows->count(),
                'canceled' => $rows->where('status', 'canceled')->count(),
                'revenue' => (int) $activeRows->sum('total'),
                'platformFee' => (int) $activeRows->sum('platform'),
            ];
        })->values()->all();

        $topProperties = $active
            ->groupBy('property_id')
            ->map(function ($group, $propertyId) {
                /** @var Booking $first */
                $first = $group->first();
                $property = $first?->property;

                return [
                    'id' => (string) $propertyId,
                    'title' => $property?->title ?? 'Deleted property',
                    'city' => $property?->city ?? '—',
                    'state' => $property?->state ?? '—',
                    'bookings' => $group->count(),
                    'nights' => (int) $group->sum('nights'),
                    'revenue' => (int) $group->sum('total'),
                    'platformFee' => (int) $group->sum('platform'),
                ];
            })
            ->sortByDesc('revenue')
            ->take(10)
            ->values()
            ->all();

        $statusBreakdown = $bookings
            ->groupBy(fn (Booking $b) => $b->status ?: 'unknown')
            ->map(fn ($group, $status) => [
                'status' => (string) $status,
                'count' => $group->count(),
                'revenue' => (int) $group->sum('total'),
            ])
            ->values()
            ->all();

        $paymentBreakdown = $active
            ->groupBy(fn (Booking $b) => $b->payment_method ?: 'demo')
            ->map(fn ($group, $provider) => [
                'provider' => (string) $provider,
                'count' => $group->count(),
                'revenue' => (int) $group->sum('total'),
            ])
            ->sortByDesc('revenue')
            ->values()
            ->all();

        return response()->json([
            'range' => $range,
            'summary' => [
                'grossRevenue' => $grossRevenue,
                'platformRevenue' => $platformRevenue,
                'averageBookingValue' => $averageBookingValue,
                'bookings' => $totalBookings,
                'confirmedBookings' => $active->count(),
                'canceledBookings' => $canceled->count(),
                'cancellationRate' => $cancellationRate,
                'totalNights' => $totalNights,
                'newUsers' => $usersQuery->count(),
                'activeProperties' => Property::where('status', 'published')->count(),
            ],
            'monthly' => $monthly,
            'topProperties' => $topProperties,
            'statusBreakdown' => $statusBreakdown,
            'paymentBreakdown' => $paymentBreakdown,
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $range = $this->normalizeRange((string) $request->query('range', '12m'));
        $cutoff = $this->cutoffFor($range);

        $query = Booking::query()->with('property')->latest();
        if ($cutoff) {
            $query->where('created_at', '>=', $cutoff);
        }

        $filename = 'staynest-analytics-'.$range.'-'.now()->format('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fputcsv($out, [
                'Code', 'Property', 'Guest', 'Check-in', 'Check-out', 'Nights',
                'Status', 'Payment status', 'Provider', 'Total (USD)', 'Platform fee (USD)', 'Created at',
            ]);

            $query->chunk(200, function ($rows) use ($out) {
                foreach ($rows as $b) {
                    $guest = trim(($b->first_name ?? '').' '.($b->last_name ?? ''));
                    fputcsv($out, [
                        $b->code,
                        $b->property?->title ?? 'Deleted property',
                        $guest !== '' ? $guest : ($b->email ?? 'Guest'),
                        $b->check_in?->toDateString(),
                        $b->check_out?->toDateString(),
                        (int) $b->nights,
                        $b->status,
                        $b->payment_status,
                        $b->payment_method ?? 'demo',
                        (int) $b->total,
                        (int) $b->platform,
                        $b->created_at?->toDateTimeString(),
                    ]);
                }
            });

            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    private function normalizeRange(string $range): string
    {
        return in_array($range, ['30d', '90d', '12m', 'all'], true) ? $range : '12m';
    }

    private function cutoffFor(string $range): ?Carbon
    {
        return match ($range) {
            '30d' => Carbon::now()->subDays(30),
            '90d' => Carbon::now()->subDays(90),
            '12m' => Carbon::now()->subMonths(12),
            default => null,
        };
    }
}
