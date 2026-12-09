<?php

namespace App\Support;

use App\Models\Booking;
use App\Models\Property;
use Carbon\Carbon;

class Pricing
{
    public const PLATFORM_FEE_RATE = 0.09;
    public const TAX_RATE = 0.085;

    public static function nights(string $checkIn, string $checkOut): int
    {
        return (int) Carbon::parse($checkIn)->startOfDay()->diffInDays(Carbon::parse($checkOut)->startOfDay(), false);
    }

    /** Mirrors priceBreakdown() in the Vue client exactly. */
    public static function breakdown(Property $property, string $checkIn, string $checkOut): array
    {
        $nights = max(1, self::nights($checkIn, $checkOut));
        $nightly = $property->price_per_night * $nights;
        $cleaning = $property->cleaning_fee;
        $platform = (int) round($nightly * self::PLATFORM_FEE_RATE);
        $tax = (int) round(($nightly + $cleaning + $platform) * self::TAX_RATE);

        return [
            'nights' => $nights,
            'nightly' => $nightly,
            'cleaning' => $cleaning,
            'platform' => $platform,
            'tax' => $tax,
            'total' => $nightly + $cleaning + $platform + $tax,
        ];
    }

    /** Refund computed from the policy snapshotted on the booking, never the live property policy. */
    public static function refund(Booking $booking, ?string $cancelOn = null): array
    {
        $cancelOn = $cancelOn ?: Carbon::today()->toDateString();
        $checkIn = $booking->check_in->toDateString();
        $days = (int) Carbon::parse($cancelOn)->startOfDay()->diffInDays(Carbon::parse($checkIn)->startOfDay(), false);
        $paid = $booking->total;
        $policy = $booking->policy ?: 'moderate';

        if ($policy === 'flexible') {
            $ratio = $days >= 1 ? 1 : 0;
            $deadline = Carbon::parse($checkIn)->subDay()->toDateString();
            $explanation = $days >= 1
                ? 'Flexible policy: full refund up to 24 hours before check-in.'
                : 'Flexible policy: cancellations inside 24 hours are not refundable.';
        } elseif ($policy === 'strict') {
            $ratio = $days >= 7 ? 0.5 : 0;
            $deadline = Carbon::parse($checkIn)->subDays(7)->toDateString();
            $explanation = $days >= 7
                ? 'Strict policy: 50% refund up to 7 days before check-in.'
                : 'Strict policy: no refund inside 7 days of check-in.';
        } else {
            $ratio = $days >= 5 ? 1 : ($days >= 1 ? 0.5 : 0);
            $deadline = Carbon::parse($checkIn)->subDays(5)->toDateString();
            $explanation = $days >= 5
                ? 'Moderate policy: full refund up to 5 days before check-in.'
                : ($days >= 1
                    ? 'Moderate policy: 50% refund when cancelling between 5 days and 24 hours before check-in.'
                    : 'Moderate policy: no refund inside 24 hours of check-in.');
        }

        $refund = (int) round($paid * $ratio);

        return [
            'refund' => $refund,
            'kept' => $paid - $refund,
            'policy' => $policy,
            'explanation' => $explanation,
            'deadline' => $deadline,
        ];
    }

    public static function blockedNights(Property $property): array
    {
        $dates = $property->blockedDates()->pluck('date')
            ->map(fn ($d) => Carbon::parse($d)->toDateString())->all();

        $booked = $property->bookings()
            ->whereIn('status', ['processing', 'confirmed', 'upcoming', 'completed'])
            ->get(['check_in', 'check_out']);

        foreach ($booked as $b) {
            $cursor = $b->check_in->copy();
            while ($cursor->lt($b->check_out)) {
                $dates[] = $cursor->toDateString();
                $cursor->addDay();
            }
        }

        $dates = array_values(array_unique($dates));
        sort($dates);

        return $dates;
    }
}
