<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Property;
use App\Models\User;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'role' => ['nullable', 'string', 'in:all,customer,host,admin'],
            'status' => ['nullable', 'string', 'in:all,active,suspended'],
            'page' => ['nullable', 'integer', 'min:1'],
            'perPage' => ['nullable', 'integer', 'min:5', 'max:100'],
        ]);

        $query = User::query();

        if (! empty($data['search'])) {
            $term = '%'.trim($data['search']).'%';
            $query->where(fn ($w) => $w->where('name', 'like', $term)->orWhere('email', 'like', $term));
        }
        if (! empty($data['role']) && $data['role'] !== 'all') {
            $query->where('role', $data['role']);
        }
        if (! empty($data['status']) && $data['status'] !== 'all') {
            $query->where('status', $data['status']);
        }

        $total = $query->count();
        $perPage = (int) ($data['perPage'] ?? 20);
        $page = (int) ($data['page'] ?? 1);

        $users = $query->orderByDesc('created_at')->forPage($page, $perPage)->get();

        return response()->json([
            'data' => $users->map(fn (User $u) => array_merge(Presenter::account($u), [
                'role' => $u->role,
                'status' => $u->status,
                'hostStatus' => $u->hostStatus(),
                'properties' => Property::where('host_user_id', $u->id)->count(),
                'trips' => Booking::where('guest_user_id', $u->id)->count(),
            ]))->values()->all(),
            'meta' => ['total' => $total, 'page' => $page, 'perPage' => $perPage, 'pages' => (int) ceil($total / $perPage)],
        ]);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $user = User::findOrFail($id);

        $data = $request->validate([
            'role' => ['nullable', 'string', 'in:customer,host,admin'],
            'status' => ['nullable', 'string', 'in:active,suspended'],
            'hostStatus' => ['nullable', 'string', 'in:none,pending,approved,rejected'],
            'rejectionReason' => ['nullable', 'string', 'max:400'],
        ]);

        if (isset($data['role'])) {
            $user->role = $data['role'];
        }
        if (isset($data['status'])) {
            if ($user->id === $request->user()->id && $data['status'] === 'suspended') {
                return response()->json(['message' => 'You cannot suspend your own admin account.'], 422);
            }
            $user->status = $data['status'];
        }
        if (isset($data['hostStatus'])) {
            $host = $user->host ?? [];
            $host['status'] = $data['hostStatus'];
            $host['decidedAt'] = $data['hostStatus'] === 'pending' ? null : Presenter::nowIso();
            $host['reviewedBy'] = $request->user()->name;
            $host['rejectionReason'] = $data['hostStatus'] === 'rejected' ? ($data['rejectionReason'] ?? 'Not approved') : null;
            if ($data['hostStatus'] === 'approved' && $user->role === 'customer') {
                $user->role = 'host';
            }
            $user->host = $host;
        }

        $user->save();

        return response()->json(array_merge(Presenter::account($user->fresh()), [
            'role' => $user->role,
            'status' => $user->status,
            'hostStatus' => $user->hostStatus(),
            'properties' => Property::where('host_user_id', $user->id)->count(),
            'trips' => Booking::where('guest_user_id', $user->id)->count(),
        ]));
    }
}
