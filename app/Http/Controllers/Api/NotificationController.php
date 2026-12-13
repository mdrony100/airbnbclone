<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppNotification;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class NotificationController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'kind' => ['required', 'in:booking,message,payout,listing,system'],
            'title' => ['required', 'string', 'max:160'],
            'body' => ['nullable', 'string', 'max:500'],
            'href' => ['nullable', 'string', 'max:190'],
            'at' => ['nullable', 'string', 'max:40'],
            'read' => ['nullable', 'boolean'],
        ]);

        $notification = AppNotification::create([
            'id' => 'nt_'.Str::lower(Str::ulid()),
            'user_id' => $request->user()->id,
            'kind' => $data['kind'],
            'title' => $data['title'],
            'body' => $data['body'] ?? null,
            'href' => $data['href'] ?? null,
            'at' => $data['at'] ?? Presenter::nowIso(),
            'read' => (bool) ($data['read'] ?? false),
        ]);

        return response()->json(Presenter::notification($notification), 201);
    }

    public function index(Request $request): JsonResponse
    {
        $rows = AppNotification::where('user_id', $request->user()->id)
            ->orderByDesc('at')
            ->get();

        return response()->json([
            'data' => $rows->map(fn (AppNotification $n) => Presenter::notification($n))->all(),
            'unread' => $rows->where('read', false)->count(),
        ]);
    }

    public function markRead(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array'],
            'ids.*' => ['string'],
        ]);

        AppNotification::where('user_id', $request->user()->id)
            ->whereIn('id', $data['ids'])
            ->update(['read' => true]);

        return response()->json(['message' => 'Notifications marked as read.']);
    }
}
