<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CouponController extends Controller
{
    public function validateCode(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:40'],
            'subtotal' => ['required', 'integer', 'min:0'],
        ]);

        $code = strtoupper(trim($data['code']));
        $coupon = Coupon::where('code', $code)->first();

        if (! $coupon) {
            return response()->json([
                'valid' => false,
                'discount' => 0,
                'message' => 'Promo code not found.',
            ], 404);
        }

        $result = $coupon->evaluate((int) $data['subtotal']);

        return response()->json([
            'valid' => $result['valid'],
            'discount' => $result['discount'],
            'message' => $result['message'],
            'coupon' => $result['valid'] ? $coupon->presented() : null,
        ], $result['valid'] ? 200 : 422);
    }
}
