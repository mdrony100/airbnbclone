<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BlockedDate extends Model
{
    public $timestamps = false;
    protected $fillable = ['property_id', 'date'];
}
