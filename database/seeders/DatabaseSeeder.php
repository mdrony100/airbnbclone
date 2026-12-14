<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(StayNestSeeder::class);
        $this->call(DemoAccountsSeeder::class);
        $this->call(ContentSeeder::class);
        $this->call(AmenitySeeder::class);
        $this->call(CouponSeeder::class);
        $this->call(CmsPageSeeder::class);
    }
}
