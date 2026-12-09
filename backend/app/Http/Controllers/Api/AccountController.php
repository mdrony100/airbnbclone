<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AccountController extends Controller
{
    public function update(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->id === $id, 403, 'You can only change your own account.');

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'initials' => ['sometimes', 'string', 'max:4'],
            'avatarTone' => ['sometimes', 'string', 'max:20'],
            'mode' => ['sometimes', 'in:traveling,hosting'],
            'notifications' => ['sometimes', 'array'],
            'hostProfile' => ['sometimes', 'nullable', 'array'],
            'hostProfile.about' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ]);

        $patch = [];
        foreach (['name', 'phone'] as $field) {
            if (array_key_exists($field, $data)) {
                $patch[$field] = $data[$field];
            }
        }
        if (array_key_exists('initials', $data)) {
            $patch['initials'] = $data['initials'];
        }
        if (array_key_exists('avatarTone', $data)) {
            $patch['avatar_tone'] = $data['avatarTone'];
        }
        if (array_key_exists('mode', $data)) {
            $patch['mode'] = $data['mode'];
        }
        if (array_key_exists('notifications', $data)) {
            $patch['notifications'] = array_merge($user->notifications ?? [], $data['notifications']);
        }
        if (array_key_exists('hostProfile', $data) && is_array($data['hostProfile'])) {
            $profile = array_merge($user->host_profile ?? [], $data['hostProfile']);
            if (isset($profile['about'])) {
                $profile['about'] = strip_tags((string) $profile['about']);
            }
            $patch['host_profile'] = $profile;
        }

        $user->update($patch);

        return response()->json(Presenter::account($user->fresh()));
    }

    public function hostApplication(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->id === $id, 403, 'You can only apply for your own account.');

        $data = $request->validate([
            'displayName' => ['required', 'string', 'max:120'],
            'about' => ['nullable', 'string', 'max:2000'],
            'contactEmail' => ['nullable', 'email'],
            'phone' => ['nullable', 'string', 'max:40'],
            'businessName' => ['nullable', 'string', 'max:160'],
            'businessType' => ['nullable', 'in:individual,company'],
            'rulesAccepted' => ['accepted'],
        ]);

        $profile = array_merge($user->host_profile ?? [], $data);
        $profile['about'] = strip_tags((string) ($data['about'] ?? ''));
        $profile['payout'] = $user->host_profile['payout'] ?? [
            'status' => 'pending', 'method' => 'Bank transfer', 'holder' => $data['displayName'],
            'last4' => '', 'schedule' => 'Paid 24 hours after check-in',
        ];

        $user->update([
            'host_profile' => $profile,
            'host' => [
                'status' => 'pending',
                'submittedAt' => now()->toISOString(),
                'decidedAt' => null,
                'rejectionReason' => null,
                'reviewedBy' => null,
            ],
        ]);

        return response()->json(Presenter::account($user->fresh()));
    }

    /** Demo-only review decision so the prototype can show the approved and rejected states. */
    public function hostDecision(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->id === $id, 403, 'You can only change your own account.');

        $data = $request->validate([
            'decision' => ['required', 'in:approved,rejected'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $user->update([
            'host' => [
                'status' => $data['decision'],
                'submittedAt' => $user->host['submittedAt'] ?? now()->toISOString(),
                'decidedAt' => now()->toISOString(),
                'rejectionReason' => $data['decision'] === 'rejected' ? ($data['reason'] ?? 'Listing needs more detail before it can go live.') : null,
                'reviewedBy' => 'StayNest host review (demo)',
            ],
        ]);

        return response()->json(Presenter::account($user->fresh()));
    }
}
