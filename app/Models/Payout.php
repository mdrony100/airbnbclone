<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payout extends Model
{
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id', 'user_id', 'reservation_code', 'property_title', 'date', 'gross', 'platform_fee',
        'refunds', 'net', 'status', 'method',
    ];

    protected function casts(): array
    {
        return ['date' => 'date', 'gross' => 'integer', 'platform_fee' => 'integer', 'refunds' => 'integer', 'net' => 'integer'];
    }
}
