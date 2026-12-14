<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HostPaymentHistoryController extends Controller
{
    /** Payments the host's guests have made, one row per reservation. */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->isApprovedHost(), 403, 'Only approved hosts have payments.');

        $rows = Booking::with('property')
            ->where('host_user_id', $user->id)
            ->orderByDesc('check_in')
            ->get()
            ->map(function (Booking $b) {
                $gross = (int) $b->total;
                $fee = (int) $b->platform;
                $refund = (int) ($b->refund_amount ?? 0);

                return [
                    'id' => $b->id,
                    'code' => $b->code,
                    'propertyTitle' => $b->property?->title ?? '',
                    'guest' => trim(($b->first_name ?? '').' '.($b->last_name ?? '')),
                    'checkIn' => $b->check_in?->toDateString(),
                    'checkOut' => $b->check_out?->toDateString(),
                    'nights' => (int) $b->nights,
                    'gross' => $gross,
                    'platformFee' => $fee,
                    'refund' => $refund,
                    'net' => $gross - $fee - $refund,
                    'status' => $b->status,
                    'paymentStatus' => $b->payment_status,
                    'method' => $b->payment_method ?? '',
                    'paidAt' => $b->paid_at?->toDateString(),
                ];
            });

        $rows = $rows->values();

        return response()->json([
            'data' => $rows,
            'totals' => [
                'gross' => (int) $rows->sum('gross'),
                'fees' => (int) $rows->sum('platformFee'),
                'refunds' => (int) $rows->sum('refund'),
                'net' => (int) $rows->sum('net'),
                'count' => $rows->count(),
            ],
        ]);
    }
}
