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
        'host', 'host_profile', 'notifications', 'payment_credentials', 'email_verified_at', 'password',
        'bio', 'address_line', 'city', 'state', 'postal_code', 'country', 'date_of_birth', 'language', 'currency',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected $casts = ['date_of_birth' => 'date:Y-m-d'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'joined' => 'date',
            'host' => 'array',
            'host_profile' => 'array',
            'notifications' => 'array',
            'payment_credentials' => 'encrypted:array',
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
