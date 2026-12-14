<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CouponController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Coupon::query()->latest();

        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.strtolower($search).'%';
            $query->where(function ($q) use ($like) {
                $q->whereRaw('LOWER(code) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(title) LIKE ?', [$like]);
            });
        }

        if ($status = $request->query('status')) {
            if (in_array($status, ['active', 'paused'], true)) {
                $query->where('status', $status);
            }
        }

        $all = $query->get();

        return response()->json([
            'data' => $all->map(fn (Coupon $c) => $c->presented())->values()->all(),
            'totals' => [
                'total' => Coupon::count(),
                'active' => Coupon::where('status', 'active')->count(),
                'paused' => Coupon::where('status', 'paused')->count(),
                'used' => (int) Coupon::sum('used_count'),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $coupon = Coupon::create($data + [
            'id' => 'cpn_'.Str::lower(Str::ulid()),
            'used_count' => 0,
        ]);

        return response()->json($coupon->presented(), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $coupon = Coupon::findOrFail($id);
        $data = $this->validated($request, $coupon);
        $coupon->update($data);

        return response()->json($coupon->fresh()->presented());
    }

    public function destroy(string $id): JsonResponse
    {
        Coupon::findOrFail($id)->delete();

        return response()->json(['deleted' => true, 'id' => $id]);
    }

    private function validated(Request $request, ?Coupon $existing = null): array
    {
        $uniqueCode = Rule::unique('coupons', 'code');
        if ($existing) {
            $uniqueCode->ignore($existing->id);
        }

        $discountType = $request->input('discountType', $existing?->discount_type ?? 'percent');
        $valueRules = ['required', 'integer', 'min:1'];
        if ($discountType === 'percent') {
            $valueRules[] = 'max:100';
        } else {
            $valueRules[] = 'max:100000';
        }

        $data = $request->validate([
            'code' => ['required', 'string', 'max:40', $uniqueCode],
            'title' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'discountType' => ['required', Rule::in(['percent', 'fixed'])],
            'discountValue' => $valueRules,
            'minSubtotal' => ['nullable', 'integer', 'min:0'],
            'maxDiscount' => ['nullable', 'integer', 'min:1'],
            'usageLimit' => ['nullable', 'integer', 'min:1'],
            'startsAt' => ['nullable', 'date_format:Y-m-d'],
            'expiresAt' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:startsAt'],
            'status' => ['sometimes', Rule::in(['active', 'paused'])],
        ]);

        return [
            'code' => strtoupper(trim($data['code'])),
            'title' => trim($data['title']),
            'description' => $data['description'] ?? null,
            'discount_type' => $data['discountType'],
            'discount_value' => (int) $data['discountValue'],
            'min_subtotal' => (int) ($data['minSubtotal'] ?? 0),
            'max_discount' => isset($data['maxDiscount']) && $data['maxDiscount'] !== '' ? (int) $data['maxDiscount'] : null,
            'usage_limit' => isset($data['usageLimit']) && $data['usageLimit'] !== '' ? (int) $data['usageLimit'] : null,
            'starts_at' => $data['startsAt'] ?? null,
            'expires_at' => $data['expiresAt'] ?? null,
            'status' => $data['status'] ?? ($existing?->status ?? 'active'),
        ];
    }
}
