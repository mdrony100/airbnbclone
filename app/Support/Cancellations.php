<?php

namespace App\Support;

use App\Models\AppNotification;
use App\Models\Booking;
use App\Models\Payout;
use Illuminate\Support\Str;

/**
 * One cancellation path for guests, hosts and admins: refund per policy,
 * hold the host payout, notify the host.
 */
class Cancellations
{
    /** @return array{refund:int, kept:int, explanation:string} */
    public static function cancel(Booking $booking, ?string $reason = null, string $actor = 'guest'): array
    {
        if ($booking->canceled_at) {
            return [
                'refund' => (int) $booking->refund_amount,
                'kept' => (int) $booking->total - (int) $booking->refund_amount,
                'explanation' => 'This reservation was already cancelled.',
            ];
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
                'body' => trim('Cancelled by '.$actor.'. Refund issued: $'.$estimate['refund'].'.'.($reason ? ' Reason: '.$reason : '')),
                'at' => Presenter::nowIso(),
                'read' => false,
                'href' => '/dashboard/host/reservations',
            ]);
        }

        if ($booking->guest_user_id) {
            AppNotification::create([
                'id' => 'nt_'.Str::lower(Str::ulid()),
                'user_id' => $booking->guest_user_id,
                'kind' => 'booking',
                'title' => 'Reservation '.$booking->code.' was cancelled',
                'body' => 'Refund issued: $'.$estimate['refund'].'.'.($reason ? ' Reason: '.$reason : ''),
                'at' => Presenter::nowIso(),
                'read' => false,
                'href' => '/dashboard/trips',
            ]);
        }

        return $estimate;
    }
}
