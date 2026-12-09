<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Destination extends Model
{
    protected $fillable = ['slug', 'name', 'state', 'blurb', 'photo', 'sort', 'status'];

    /** Ordered destinations with how many published stays each city has. */
    public static function presented(): \Illuminate\Support\Collection
    {
        return static::where('status', 'published')->orderBy('sort')->get()->map(fn (Destination $d) => \App\Support\Presenter::destination(
            $d,
            \App\Models\Property::query()->published()->where('city', 'like', "%{$d->name}%")->count(),
        ))->values();
    }
}
