<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Payout;
use App\Models\User;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PayoutController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['nullable', 'string', 'in:all,pending,scheduled,approved,paid,completed,held,rejected'],
            'page' => ['nullable', 'integer', 'min:1'],
            'perPage' => ['nullable', 'integer', 'min:5', 'max:100'],
        ]);

        $query = Payout::query();

        if (! empty($data['status']) && $data['status'] !== 'all') {
            $query->where('status', $data['status']);
        }

        $total = $query->count();
        $perPage = (int) ($data['perPage'] ?? 20);
        $page = (int) ($data['page'] ?? 1);

        $rows = $query->orderByDesc('date')->forPage($page, $perPage)->get();

        $rows = $rows->map(function (Payout $p) {
            $booking = $p->reservation_code ? Booking::where('code', $p->reservation_code)->first() : null;
            $hostId = $booking?->host_user_id ?? $p->user_id;
            $host = $hostId ? User::find($hostId) : null;

            return array_merge(Presenter::payout($p), [
                'hostId' => $hostId,
                'hostName' => $host?->name ?? 'Host',
                'hostEmail' => $host?->email ?? '',
            ]);
        })->values()->all();

        $all = Payout::query()->get(['net', 'status']);

        return response()->json([
            'data' => $rows,
            'meta' => ['total' => $total, 'page' => $page, 'perPage' => $perPage, 'pages' => (int) ceil($total / $perPage)],
            'totals' => [
                'pending' => (int) $all->whereIn('status', ['pending', 'scheduled', 'approved'])->sum('net'),
                'paid' => (int) $all->whereIn('status', ['paid', 'completed'])->sum('net'),
                'held' => (int) $all->where('status', 'held')->sum('net'),
            ],
        ]);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $payout = Payout::findOrFail($id);

        $data = $request->validate([
            'status' => ['required', 'string', 'in:pending,scheduled,approved,paid,completed,held,rejected'],
            'method' => ['nullable', 'string', 'max:80'],
        ]);

        $payout->status = $data['status'];
        if (! empty($data['method'])) {
            $payout->method = $data['method'];
        }
        $payout->save();

        return response()->json(Presenter::payout($payout->fresh()));
    }
}
