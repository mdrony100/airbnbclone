<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Review extends Model
{
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id', 'property_id', 'reservation_code', 'listing_id', 'guest_id', 'guest_name', 'initials',
        'rating', 'text', 'at', 'demo', 'host_reply', 'host_replied_at', 'guest_response',
    ];

    protected function casts(): array
    {
        return ['rating' => 'integer', 'demo' => 'boolean'];
    }
}
