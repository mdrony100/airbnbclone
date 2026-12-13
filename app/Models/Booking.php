<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Booking extends Model
{
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id', 'code', 'property_id', 'guest_user_id', 'host_user_id', 'check_in', 'check_out', 'guests',
        'first_name', 'last_name', 'email', 'phone', 'message', 'nights', 'nightly', 'cleaning',
        'platform', 'tax', 'total', 'status', 'payment_status', 'payment_method', 'payment_provider_id',
        'payment_transaction_id', 'paid_at', 'policy', 'failure_reason',
        'canceled_at', 'refund_amount', 'reservation_code',
    ];

    protected function casts(): array
    {
        return [
            'check_in' => 'date',
            'check_out' => 'date',
            'canceled_at' => 'datetime',
            'paid_at' => 'datetime',
            'nights' => 'integer',
            'nightly' => 'integer',
            'cleaning' => 'integer',
            'platform' => 'integer',
            'tax' => 'integer',
            'total' => 'integer',
            'refund_amount' => 'integer',
            'guests' => 'integer',
        ];
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }
}
