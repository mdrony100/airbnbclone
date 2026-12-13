<?php

namespace App\Services\Payments;

use App\Models\AppNotification;
use App\Models\Booking;
use App\Models\Conversation;
use App\Models\Payout;
use App\Support\Presenter;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BookingSettlementService
{
    /**
     * Settle a booking payment idempotently.
     */
    public function settle(
        Booking $booking,
        bool $success,
        ?string $paymentMethod = null,
        ?string $providerId = null,
        ?string $transactionId = null,
        ?string $failureReason = null,
    ): Booking {
        return DB::transaction(function () use (
            $booking,
            $success,
            $paymentMethod,
            $providerId,
            $transactionId,
            $failureReason,
        ): Booking {
            $locked = Booking::where('id', $booking->id)->with('property')->lockForUpdate()->firstOrFail();

            if ($locked->status === 'confirmed' || $locked->status === 'failed') {
                return $locked;
            }

            if (! $success) {
                $locked->update([
                    'status' => 'failed',
                    'payment_status' => 'failed',
                    'payment_method' => $paymentMethod ?? $locked->payment_method,
                    'payment_provider_id' => $providerId ?? $locked->payment_provider_id,
                    'failure_reason' => $failureReason ?? 'The payment was declined by the provider.',
                ]);

                return $locked->fresh(['property']);
            }

            $locked->update([
                'status' => 'confirmed',
                'payment_status' => 'paid',
                'payment_method' => $paymentMethod ?? $locked->payment_method,
                'payment_provider_id' => $providerId ?? $locked->payment_provider_id,
                'payment_transaction_id' => $transactionId ?? $locked->payment_transaction_id,
                'paid_at' => now(),
                'reservation_code' => $locked->code,
                'failure_reason' => null,
            ]);

            $property = $locked->property;

            if ($property && $property->host_user_id) {
                $payoutMethod = match ($locked->payment_method) {
                    'paypal' => 'PayPal payout',
                    'stripe' => 'Stripe payout',
                    default => 'Bank transfer',
                };

                Payout::firstOrCreate(
                    ['reservation_code' => $locked->code],
                    [
                        'id' => 'pay_'.Str::lower(Str::ulid()),
                        'user_id' => $property->host_user_id,
                        'property_title' => $property->title,
                        'date' => $locked->check_out->toDateString(),
                        'gross' => $locked->nightly + $locked->cleaning,
                        'platform_fee' => $locked->platform,
                        'refunds' => 0,
                        'net' => $locked->nightly + $locked->cleaning - $locked->platform,
                        'status' => 'scheduled',
                        'method' => $payoutMethod,
                    ]
                );

                Conversation::firstOrCreate(
                    ['reservation_code' => $locked->code],
                    [
                        'id' => 'cnv_'.Str::lower(Str::ulid()),
                        'listing_id' => $property->id,
                        'property_id' => $property->id,
                        'guest_id' => $locked->guest_user_id,
                        'host_id' => $property->host_user_id,
                        'guest_name' => trim($locked->first_name.' '.$locked->last_name),
                        'host_name' => $property->host['name'] ?? 'Host',
                    ]
                );

                AppNotification::create([
                    'id' => 'nt_'.Str::lower(Str::ulid()),
                    'user_id' => $property->host_user_id,
                    'kind' => 'booking',
                    'title' => 'New booking for '.$property->title,
                    'body' => $locked->check_in->toDateString().' to '.$locked->check_out->toDateString(),
                    'at' => Presenter::nowIso(),
                    'read' => false,
                    'href' => '/dashboard/host/reservations',
                ]);
            }

            return $locked->fresh(['property']);
        });
    }
}
