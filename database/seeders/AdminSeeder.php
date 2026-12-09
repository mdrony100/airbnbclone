<?php

namespace Database\Seeders;

use App\Models\SiteSetting;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Gives the marketplace an administrator account and keeps every demo account's
 * role consistent with its host application status.
 */
class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::updateOrCreate(
            ['id' => 'acc_admin'],
            [
                'name' => 'Nadia Rahman',
                'email' => 'admin@staynest.demo',
                'phone' => '+1 (415) 555-0100',
                'initials' => 'NR',
                'avatar_tone' => 'moss',
                'mode' => 'traveling',
                'role' => 'admin',
                'status' => 'active',
                'joined' => now()->toDateString(),
                'host' => ['status' => 'none', 'submittedAt' => null, 'decidedAt' => null, 'rejectionReason' => null, 'reviewedBy' => null],
                'notifications' => [
                    'emailBookings' => true, 'emailMessages' => true, 'emailMarketing' => false,
                    'pushBookings' => true, 'pushMessages' => true,
                ],
                'email_verified_at' => now(),
                'password' => Hash::make('password'),
            ],
        );

        // Roles follow the seeded host state: approved hosts are `host`, everyone else `customer`.
        User::where('id', '!=', $admin->id)->get()->each(function (User $user) {
            $status = $user->host['status'] ?? 'none';
            $user->role = $status === 'approved' ? 'host' : 'customer';
            $user->status = $user->status ?: 'active';
            $user->save();
        });

        $applicant = User::where('email', 'priya@staynest.demo')->first() ?? User::where('role', 'customer')->first();
        if ($applicant && ($applicant->host['status'] ?? 'none') === 'none') {
            $host = $applicant->host ?? [];
            $host['status'] = 'pending';
            $host['submittedAt'] = now()->subDays(2)->toISOString();
            $applicant->host = $host;
            $applicant->save();
        }

        if (Ticket::where('status', '!=', 'closed')->count() === 0 && Ticket::count() > 0) {
            Ticket::query()->take(2)->get()->each(fn (Ticket $t) => $t->update(['status' => 'open']));
        }

        foreach (SiteSetting::DEFAULTS as $key => $value) {
            if (! SiteSetting::query()->whereKey($key)->exists()) {
                SiteSetting::put($key, $value);
            }
        }

        $this->command?->info('Admin ready: admin@staynest.demo / password');
    }
}
