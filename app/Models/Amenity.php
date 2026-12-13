<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Amenity extends Model
{
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = ['id', 'label', 'icon', 'group_name', 'sort', 'status'];

    public static function presented(): array
    {
        return static::query()->orderBy('sort')->orderBy('label')->get()->map(fn (Amenity $a) => [
            'id' => $a->id,
            'label' => $a->label,
            'icon' => $a->icon,
            'group' => $a->group_name,
            'sort' => (int) $a->sort,
            'status' => $a->status,
        ])->all();
    }
}
