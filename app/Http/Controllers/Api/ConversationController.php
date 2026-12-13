<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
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

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'reservationCode' => ['required', 'string'],
        ]);

        $user = $request->user();
        $booking = Booking::with('property')->where('code', $data['reservationCode'])->firstOrFail();

        abort_unless(
            $booking->guest_user_id === $user->id || $booking->host_user_id === $user->id,
            403,
            'You do not have access to this reservation.'
        );

        $property = $booking->property;
        $conversation = Conversation::with('messages')->firstOrCreate(
            ['reservation_code' => $booking->code],
            [
                'id' => 'cnv_'.Str::lower(Str::ulid()),
                'listing_id' => $booking->property_id,
                'property_id' => $booking->property_id,
                'guest_id' => $booking->guest_user_id,
                'host_id' => $booking->host_user_id,
                'guest_name' => trim($booking->first_name.' '.$booking->last_name),
                'host_name' => $property?->host['name'] ?? 'Host',
            ]
        );

        return response()->json(Presenter::conversation($conversation->load('messages')), 201);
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
