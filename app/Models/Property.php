<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Property extends Model
{
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id', 'slug', 'host_user_id', 'title', 'type', 'summary', 'description', 'city', 'state',
        'state_code', 'region', 'address_line', 'zip', 'lat', 'lng', 'price_per_night', 'cleaning_fee',
        'rating', 'review_count', 'guests', 'bedrooms', 'beds', 'baths', 'amenities', 'house_rules',
        'photos', 'host', 'cover_index', 'featured', 'collections', 'min_stay', 'policy', 'status',
        'ical_token', 'rejection_reason', 'submitted_at', 'published_at',
    ];

    protected function casts(): array
    {
        return [
            'description' => 'array',
            'amenities' => 'array',
            'house_rules' => 'array',
            'photos' => 'array',
            'host' => 'array',
            'collections' => 'array',
            'featured' => 'boolean',
            'lat' => 'float',
            'lng' => 'float',
            'baths' => 'float',
            'rating' => 'float',
            'price_per_night' => 'integer',
            'cleaning_fee' => 'integer',
            'guests' => 'integer',
            'bedrooms' => 'integer',
            'beds' => 'integer',
            'review_count' => 'integer',
            'min_stay' => 'integer',
            'cover_index' => 'integer',
            'submitted_at' => 'datetime',
            'published_at' => 'datetime',
        ];
    }

    public function blockedDates(): HasMany
    {
        return $this->hasMany(BlockedDate::class);
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', 'published');
    }
}
