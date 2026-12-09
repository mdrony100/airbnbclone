<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id', 'name', 'email', 'phone', 'initials', 'avatar_tone', 'mode', 'role', 'status', 'joined',
        'host', 'host_profile', 'notifications', 'email_verified_at', 'password',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'joined' => 'date',
            'host' => 'array',
            'host_profile' => 'array',
            'notifications' => 'array',
            'password' => 'hashed',
        ];
    }

    public function hostStatus(): string
    {
        return $this->host['status'] ?? 'none';
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin' && $this->status === 'active';
    }

    public function isApprovedHost(): bool
    {
        return $this->hostStatus() === 'approved';
    }
}
