<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TicketController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'subject' => ['required', 'string', 'max:160'],
            'body' => ['required', 'string', 'min:10', 'max:4000'],
        ]);

        // A double click or a retried request must not open the same ticket twice.
        $duplicate = Ticket::where('user_id', $request->user()->id)
            ->where('subject', strip_tags($data['subject']))
            ->where('body', strip_tags($data['body']))
            ->where('created_at', '>=', now()->subSeconds(10))
            ->first();

        if ($duplicate) {
            return response()->json(Presenter::ticket($duplicate), 200);
        }

        $ticket = Ticket::create([
            'id' => 'tk_'.Str::lower(Str::ulid()),
            'user_id' => $request->user()->id,
            'subject' => strip_tags($data['subject']),
            'body' => strip_tags($data['body']),
            'status' => 'open',
        ]);

        return response()->json(Presenter::ticket($ticket->fresh()), 201);
    }
}
