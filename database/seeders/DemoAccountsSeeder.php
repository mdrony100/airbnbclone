<?php

namespace Database\Seeders;

use App\Models\AppNotification;
use App\Models\Property;
use App\Models\SiteSetting;
use App\Models\Ticket;
use App\Models\User;
use App\Support\DemoAccounts;
use App\Support\Presenter;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Creates the three demo logins (admin, host, customer) with known passwords and
 * keeps every seeded account's role consistent with its host application status.
 */
class DemoAccountsSeeder extends Seeder
{
    /** The documented host login needs listings of its own, or its dashboard is empty. */
    private function giveHostAPortfolio(User $host): void
    {
        if (Property::where('host_user_id', $host->id)->exists()) {
            return;
        }

        $listings = Property::query()->orderBy('slug')->get(['id', 'host', 'host_user_id']);
        $theirs = $listings->filter(fn (Property $p) => (($p->host['name'] ?? null) === $host->name));

        if ($theirs->isEmpty()) {
            $theirs = $listings->take(4);
        }

        Property::whereIn('id', $theirs->pluck('id'))->update(['host_user_id' => $host->id]);
    }

    /** Demo inbox items so the bell in every header has something to show. */
    private function seedNotifications(): void
    {
        $rows = [
            'admin@staynest.demo' => [
                ['system', 'New host application', 'Priya Raman applied to host in Hudson Valley.', '/admin/users'],
                ['payout', 'Payout batch due Friday', 'Scheduled payouts are waiting for approval.', '/admin/payouts'],
            ],
            'host@staynest.demo' => [
                ['booking', 'New reservation', 'A guest booked four nights at your cabin.', '/dashboard/host/reservations'],
                ['message', 'New guest message', 'A guest asked about a late checkout.', '/dashboard/host/messages'],
            ],
        ];

        foreach ($rows as $email => $items) {
            $user = User::where('email', $email)->first();
            if (! $user) {
                continue;
            }
            foreach ($items as [$kind, $title, $body, $href]) {
                AppNotification::firstOrCreate(
                    ['user_id' => $user->id, 'title' => $title],
                    [
                        'id' => 'nt_'.Str::lower(Str::ulid()),
                        'kind' => $kind,
                        'body' => $body,
                        'at' => Presenter::nowIso(),
                        'read' => false,
                        'href' => $href,
                    ],
                );
            }
        }
    }

    public function run(): void
    {
        $this->seedNotifications();

        $admin = User::updateOrCreate(
            ['id' => DemoAccounts::ADMIN['id']],
            [
                'name' => DemoAccounts::ADMIN['name'],
                'email' => DemoAccounts::ADMIN['email'],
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
                'password' => Hash::make(DemoAccounts::ADMIN['password']),
            ],
        );

        // Roles follow the seeded host state: approved hosts are `host`, everyone else `customer`.
        User::where('id', '!=', $admin->id)->get()->each(function (User $user) {
            $status = $user->host['status'] ?? 'none';
            $user->role = $status === 'approved' ? 'host' : 'customer';
            $user->status = $user->status ?: 'active';
            $user->save();
        });

        // The documented host and customer logins get their own password and role.
        foreach ([DemoAccounts::HOST, DemoAccounts::CUSTOMER] as $account) {
            // Match on the email: these accounts already exist from the catalogue seed.
            $user = User::updateOrCreate(
                ['email' => $account['email']],
                [
                    'name' => $account['name'],
                    'email' => $account['email'],
                    'role' => $account['role'],
                    'status' => 'active',
                    'email_verified_at' => now(),
                    'password' => Hash::make($account['password']),
                ],
            );

            if ($account['role'] === 'host') {
                $this->giveHostAPortfolio($user);
            }

            if ($account['role'] === 'host' && ($user->host['status'] ?? 'none') !== 'approved') {
                $host = $user->host ?? [];
                $host['status'] = 'approved';
                $host['decidedAt'] = now()->subMonths(2)->toISOString();
                $user->host = $host;
                $user->save();
            }
        }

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

        $this->command?->table(
            ['Role', 'Email', 'Password', 'Where'],
            array_map(fn (array $a) => [$a['role'], $a['email'], $a['password'], $a['panel']], DemoAccounts::all()),
        );
    }
}
