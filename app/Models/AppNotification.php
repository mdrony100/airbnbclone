<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AppNotification extends Model
{
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = ['id', 'user_id', 'kind', 'title', 'body', 'at', 'read', 'href'];

    protected function casts(): array
    {
        return ['read' => 'boolean'];
    }
}
