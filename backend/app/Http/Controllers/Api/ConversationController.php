<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\Message;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ConversationController extends Controller
{
    private function visible(Request $request, string $id): Conversation
    {
        $user = $request->user();
        $conversation = Conversation::with('messages')->find($id);
        abort_unless(
            $conversation && ($conversation->guest_id === $user->id || $conversation->host_id === $user->id),
            404,
            'That conversation could not be found.'
        );

        return $conversation;
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $rows = Conversation::with('messages')
            ->where(function ($q) use ($user) {
                $q->where('guest_id', $user->id)->orWhere('host_id', $user->id);
            })->orderByDesc('updated_at')->get();

        return response()->json($rows->map(fn (Conversation $c) => Presenter::conversation($c))->values());
    }

    public function show(Request $request, string $id): JsonResponse
    {
        return response()->json(Presenter::conversation($this->visible($request, $id)));
    }

    public function storeMessage(Request $request, string $id): JsonResponse
    {
        $conversation = $this->visible($request, $id);
        $user = $request->user();

        $data = $request->validate([
            'body' => ['required', 'string', 'min:1', 'max:4000'],
            'from' => ['nullable', 'in:guest,host'],
        ]);

        $isGuest = $conversation->guest_id === $user->id;
        $sender = $isGuest ? 'guest' : 'host';

        if (isset($data['from']) && $data['from'] !== $sender) {
            abort(403, 'You can only message as your own side of this conversation.');
        }

        Message::create([
            'id' => 'msg_'.Str::lower(Str::ulid()),
            'conversation_id' => $conversation->id,
            'sender' => $sender,
            'sender_id' => $user->id,
            'author_name' => $user->name,
            'body' => strip_tags($data['body']),
            'read_by_guest' => $isGuest,
            'read_by_host' => ! $isGuest,
        ]);
        $conversation->touch();

        return response()->json(Presenter::conversation($this->visible($request, $id)));
    }

    public function markRead(Request $request, string $id): JsonResponse
    {
        $conversation = $this->visible($request, $id);
        $user = $request->user();
        $isGuest = $conversation->guest_id === $user->id;

        Message::where('conversation_id', $conversation->id)
            ->where('sender', $isGuest ? 'host' : 'guest')
            ->update([$isGuest ? 'read_by_guest' : 'read_by_host' => true]);

        return response()->json(Presenter::conversation($this->visible($request, $id)));
    }
}
