<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Destination extends Model
{
    protected $fillable = ['slug', 'name', 'state', 'blurb', 'photo', 'sort'];
}
