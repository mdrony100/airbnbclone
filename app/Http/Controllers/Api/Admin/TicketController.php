<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Models\TicketReply;
use App\Models\User;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TicketController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['nullable', 'string', 'in:all,open,answered,closed'],
            'page' => ['nullable', 'integer', 'min:1'],
            'perPage' => ['nullable', 'integer', 'min:5', 'max:100'],
        ]);

        $query = Ticket::query();

        if (! empty($data['status']) && $data['status'] !== 'all') {
            $query->where('status', $data['status']);
        }

        $total = $query->count();
        $perPage = (int) ($data['perPage'] ?? 20);
        $page = (int) ($data['page'] ?? 1);

        $rows = $query->orderByDesc('created_at')->forPage($page, $perPage)->get();

        return response()->json([
            'data' => $rows->map(function (Ticket $t) {
                $user = User::find($t->user_id);

                return array_merge(Presenter::ticket($t), [
                    'userId' => $t->user_id,
                    'userName' => $user?->name ?? 'Guest',
                    'userEmail' => $user?->email ?? '',
                ]);
            })->values()->all(),
            'meta' => ['total' => $total, 'page' => $page, 'perPage' => $perPage, 'pages' => (int) ceil($total / $perPage)],
        ]);
    }

    public function reply(Request $request, string $id): JsonResponse
    {
        $ticket = Ticket::findOrFail($id);

        $data = $request->validate([
            'reply' => ['required', 'string', 'max:2000'],
            'status' => ['nullable', 'string', 'in:open,answered,closed'],
        ]);

        $admin = $request->user();

        // Preserve any legacy single reply string before appending the new message.
        if (filled($ticket->reply) && $ticket->replies()->count() === 0) {
            TicketReply::create([
                'id' => 'tkr_'.Str::lower(Str::ulid()),
                'ticket_id' => $ticket->id,
                'sender' => 'admin',
                'user_id' => $admin?->id,
                'author_name' => $admin?->name ?? 'Admin',
                'body' => $ticket->reply,
                'created_at' => $ticket->updated_at ?? now(),
                'updated_at' => $ticket->updated_at ?? now(),
            ]);
        }

        TicketReply::create([
            'id' => 'tkr_'.Str::lower(Str::ulid()),
            'ticket_id' => $ticket->id,
            'sender' => 'admin',
            'user_id' => $admin?->id,
            'author_name' => $admin?->name ?? 'Admin',
            'body' => $data['reply'],
        ]);

        $ticket->reply = $data['reply'];
        $ticket->status = $data['status'] ?? 'answered';
        $ticket->save();

        $user = User::find($ticket->user_id);

        return response()->json(array_merge(Presenter::ticket($ticket->fresh(['replies'])), [
            'userId' => $ticket->user_id,
            'userName' => $user?->name ?? 'Guest',
            'userEmail' => $user?->email ?? '',
        ]));
    }
}
