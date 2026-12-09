<?php

namespace App\Support;

/**
 * The three seeded logins for this demo build. Credentials live here only, so the
 * seeders, the docs and any test read the same values.
 */
final class DemoAccounts
{
    public const ADMIN = [
        'id' => 'acc_admin',
        'name' => 'Nadia Rahman',
        'email' => 'admin@staynest.demo',
        'password' => 'admin1234',
        'role' => 'admin',
        'panel' => 'Admin panel (/admin)',
    ];

    public const HOST = [
        'id' => null,
        'name' => 'Elena Ruiz',
        'email' => 'host@staynest.demo',
        'password' => 'host1234',
        'role' => 'host',
        'panel' => 'Host dashboard (/dashboard/hosting)',
    ];

    public const CUSTOMER = [
        'id' => null,
        'name' => 'Ada Lovelace',
        'email' => 'guest@staynest.demo',
        'password' => 'guest1234',
        'role' => 'customer',
        'panel' => 'Guest dashboard (/dashboard)',
    ];

    /** @return array<int, array<string, string>> */
    public static function all(): array
    {
        return [self::ADMIN, self::HOST, self::CUSTOMER];
    }

    public static function passwordFor(string $email): ?string
    {
        foreach (self::all() as $account) {
            if ($account['email'] === $email) {
                return $account['password'];
            }
        }

        return null;
    }
}
