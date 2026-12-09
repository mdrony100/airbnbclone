<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payout;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PayoutController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->isApprovedHost(), 403, 'Only approved hosts have payouts.');

        return response()->json(
            Payout::where('user_id', $user->id)->orderByDesc('date')->get()
                ->map(fn (Payout $p) => Presenter::payout($p))->values()
        );
    }
}
