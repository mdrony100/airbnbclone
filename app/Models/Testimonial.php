<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Testimonial extends Model
{
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = ['id', 'name', 'location', 'text', 'rating', 'sort', 'status'];

    protected function casts(): array
    {
        return ['rating' => 'integer', 'sort' => 'integer'];
    }

    protected static function booted(): void
    {
        static::creating(function (Testimonial $row) {
            $row->id = $row->id ?: 'tst_'.Str::lower(Str::ulid());
        });
    }
}
