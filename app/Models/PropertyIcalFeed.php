<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PropertyIcalFeed extends Model
{
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'id',
        'property_id',
        'name',
        'url',
        'last_synced_at',
        'last_status',
        'last_error',
        'imported_count',
    ];

    protected function casts(): array
    {
        return [
            'last_synced_at' => 'datetime',
            'imported_count' => 'integer',
        ];
    }

    public function presented(): array
    {
        return [
            'id' => $this->id,
            'propertyId' => $this->property_id,
            'name' => $this->name,
            'url' => $this->url,
            'lastSyncedAt' => $this->last_synced_at?->toISOString(),
            'lastStatus' => $this->last_status,
            'lastError' => $this->last_error,
            'importedCount' => (int) $this->imported_count,
        ];
    }
}
