<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;

class Coupon extends Model
{
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'id',
        'code',
        'title',
        'description',
        'discount_type',
        'discount_value',
        'min_subtotal',
        'max_discount',
        'usage_limit',
        'used_count',
        'starts_at',
        'expires_at',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'discount_value' => 'integer',
            'min_subtotal' => 'integer',
            'max_discount' => 'integer',
            'usage_limit' => 'integer',
            'used_count' => 'integer',
            'starts_at' => 'date',
            'expires_at' => 'date',
        ];
    }

    public function presented(): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'title' => $this->title,
            'description' => $this->description ?? '',
            'discountType' => $this->discount_type,
            'discountValue' => (int) $this->discount_value,
            'minSubtotal' => (int) $this->min_subtotal,
            'maxDiscount' => $this->max_discount !== null ? (int) $this->max_discount : null,
            'usageLimit' => $this->usage_limit !== null ? (int) $this->usage_limit : null,
            'usedCount' => (int) $this->used_count,
            'startsAt' => $this->starts_at?->toDateString(),
            'expiresAt' => $this->expires_at?->toDateString(),
            'status' => $this->status,
            'createdAt' => $this->created_at?->toISOString(),
        ];
    }

    /**
     * Evaluate whether this coupon can be applied to the given subtotal.
     *
     * @return array{valid: bool, discount: int, message: string}
     */
    public function evaluate(int $subtotal): array
    {
        if ($this->status !== 'active') {
            return ['valid' => false, 'discount' => 0, 'message' => 'This promo code is currently paused.'];
        }

        $today = Carbon::today();
        if ($this->starts_at && $today->lt($this->starts_at)) {
            return ['valid' => false, 'discount' => 0, 'message' => 'This promo code is not active yet.'];
        }
        if ($this->expires_at && $today->gt($this->expires_at)) {
            return ['valid' => false, 'discount' => 0, 'message' => 'This promo code has expired.'];
        }
        if ($this->usage_limit !== null && $this->used_count >= $this->usage_limit) {
            return ['valid' => false, 'discount' => 0, 'message' => 'This promo code has reached its usage limit.'];
        }
        if ($subtotal < $this->min_subtotal) {
            return ['valid' => false, 'discount' => 0, 'message' => 'Minimum booking subtotal of $'.$this->min_subtotal.' is required.'];
        }

        if ($this->discount_type === 'percent') {
            $discount = (int) round($subtotal * ($this->discount_value / 100));
            if ($this->max_discount !== null) {
                $discount = min($discount, (int) $this->max_discount);
            }
        } else {
            $discount = (int) $this->discount_value;
        }

        $discount = max(0, min($discount, $subtotal));

        return ['valid' => true, 'discount' => $discount, 'message' => 'Promo code applied.'];
    }
}
