<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Faq extends Model
{
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = ['id', 'question', 'answer', 'sort', 'status'];

    protected static function booted(): void
    {
        static::creating(function (Faq $faq) {
            $faq->id = $faq->id ?: 'faq_'.Str::lower(Str::ulid());
        });
    }
}
