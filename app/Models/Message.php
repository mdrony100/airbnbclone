<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Message extends Model
{
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id', 'conversation_id', 'sender', 'sender_id', 'author_name', 'body', 'read_by_guest', 'read_by_host',
    ];

    protected function casts(): array
    {
        return ['read_by_guest' => 'boolean', 'read_by_host' => 'boolean'];
    }
}
