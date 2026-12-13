<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    private function session(User $user, string $token): array
    {
        return [
            'token' => $token,
            'user' => [
                'name' => $user->name,
                'email' => $user->email,
                'verified' => (bool) $user->email_verified_at,
                'role' => $user->role ?: 'customer',
            ],
            'account' => Presenter::account($user),
        ];
    }

    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        $user = User::create([
            'id' => 'acc_'.Str::lower(Str::ulid()),
            'name' => trim($data['name']),
            'email' => strtolower(trim($data['email'])),
            'password' => $data['password'],
            'initials' => Presenter::initials($data['name']),
            'avatar_tone' => 'coral',
            'mode' => 'traveling',
            'joined' => now()->toDateString(),
            'host' => ['status' => 'none', 'submittedAt' => null, 'decidedAt' => null, 'rejectionReason' => null, 'reviewedBy' => null],
            'notifications' => [
                'emailBookings' => true, 'emailMessages' => true, 'emailMarketing' => false,
                'pushBookings' => true, 'pushMessages' => true,
            ],
        ]);

        return response()->json($this->session($user, $user->createToken('staynest')->plainTextToken), 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', strtolower(trim($data['email'])))->first();
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return response()->json([
                'message' => 'That email and password do not match.',
                'errors' => ['email' => ['That email and password do not match.']],
            ], 422);
        }

        if ($user->status === 'suspended') {
            return response()->json([
                'message' => 'This account is suspended. Contact support to restore access.',
                'errors' => ['email' => ['This account is suspended. Contact support to restore access.']],
            ], 403);
        }

        return response()->json($this->session($user, $user->createToken('staynest')->plainTextToken));
    }

    /** Demo shortcut for the seeded guest and host accounts (documented in the README). */
    public function demo(Request $request): JsonResponse
    {
        $data = $request->validate(['account' => ['nullable', 'string']]);
        $key = $data['account'] ?? 'acc_ada';
        $user = User::where('id', $key)->orWhere('email', $key)->first();

        if (! $user) {
            return response()->json(['message' => 'That demo account does not exist.'], 404);
        }

        return response()->json($this->session($user, $user->createToken('staynest-demo')->plainTextToken));
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'user' => ['name' => $user->name, 'email' => $user->email, 'verified' => (bool) $user->email_verified_at, 'role' => $user->role ?: 'customer'],
            'account' => Presenter::account($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Signed out.']);
    }

    public function forgot(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email']]);
        $token = Str::random(48);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => strtolower(trim($data['email']))],
            ['token' => Hash::make($token), 'created_at' => now()]
        );

        $payload = ['message' => 'If that email exists, a reset link is on its way.'];
        if (config('app.debug')) {
            $payload['token'] = $token;
        }

        return response()->json($payload);
    }

    public function reset(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        $email = strtolower(trim($data['email']));
        $row = DB::table('password_reset_tokens')->where('email', $email)->first();
        if (! $row || ! Hash::check($data['token'], $row->token)) {
            return response()->json([
                'message' => 'That reset link is no longer valid.',
                'errors' => ['token' => ['That reset link is no longer valid.']],
            ], 422);
        }

        $user = User::where('email', $email)->first();
        if (! $user) {
            return response()->json(['message' => 'That reset link is no longer valid.'], 422);
        }

        $user->update(['password' => $data['password']]);
        $user->tokens()->delete();
        DB::table('password_reset_tokens')->where('email', $email)->delete();

        return response()->json(['message' => 'Your password has been reset.']);
    }

    public function verifyEmail(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email']]);
        $user = User::where('email', strtolower(trim($data['email'])))->first();
        if (! $user) {
            return response()->json(['message' => 'That account could not be found.'], 404);
        }

        if (! $user->email_verified_at) {
            $user->update(['email_verified_at' => now()]);
        }

        return response()->json([
            'user' => ['name' => $user->name, 'email' => $user->email, 'verified' => true, 'role' => $user->role ?: 'customer'],
            'account' => Presenter::account($user),
        ]);
    }
}
