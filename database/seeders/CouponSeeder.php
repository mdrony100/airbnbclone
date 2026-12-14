<?php

namespace Database\Seeders;

use App\Models\Coupon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class CouponSeeder extends Seeder
{
    public function run(): void
    {
        $today = Carbon::today();

        $coupons = [
            [
                'id' => 'cpn_welcome10',
                'code' => 'WELCOME10',
                'title' => 'Welcome 10% off first stay',
                'description' => 'For new guests booking their first StayNest trip.',
                'discount_type' => 'percent',
                'discount_value' => 10,
                'min_subtotal' => 200,
                'max_discount' => 100,
                'usage_limit' => 500,
                'used_count' => 38,
                'starts_at' => $today->copy()->subDays(15),
                'expires_at' => $today->copy()->addMonths(6),
                'status' => 'active',
            ],
            [
                'id' => 'cpn_weekend50',
                'code' => 'WEEKEND50',
                'title' => 'Weekend getaway $50 off',
                'description' => 'Flat $50 discount on weekend bookings over $350.',
                'discount_type' => 'fixed',
                'discount_value' => 50,
                'min_subtotal' => 350,
                'max_discount' => null,
                'usage_limit' => 200,
                'used_count' => 64,
                'starts_at' => $today->copy()->subDays(10),
                'expires_at' => $today->copy()->addMonths(3),
                'status' => 'active',
            ],
            [
                'id' => 'cpn_longstay15',
                'code' => 'LONGSTAY15',
                'title' => 'Extended stay 15% savings',
                'description' => 'Save 15% on stays totaling $900 or more (capped at $250).',
                'discount_type' => 'percent',
                'discount_value' => 15,
                'min_subtotal' => 900,
                'max_discount' => 250,
                'usage_limit' => 100,
                'used_count' => 19,
                'starts_at' => $today->copy()->subDays(5),
                'expires_at' => $today->copy()->addMonths(4),
                'status' => 'active',
            ],
            [
                'id' => 'cpn_winter75',
                'code' => 'WINTER75',
                'title' => 'Winter cabin promo $75 off',
                'description' => 'Seasonal flat discount for cozy cabin escapes.',
                'discount_type' => 'fixed',
                'discount_value' => 75,
                'min_subtotal' => 500,
                'max_discount' => null,
                'usage_limit' => 150,
                'used_count' => 27,
                'starts_at' => $today->copy()->subDays(20),
                'expires_at' => $today->copy()->addDays(45),
                'status' => 'active',
            ],
            [
                'id' => 'cpn_earlybird20',
                'code' => 'EARLYBIRD20',
                'title' => 'Early bird 20% off',
                'description' => 'Upcoming campaign paused until spring launch.',
                'discount_type' => 'percent',
                'discount_value' => 20,
                'min_subtotal' => 600,
                'max_discount' => 200,
                'usage_limit' => 75,
                'used_count' => 0,
                'starts_at' => $today->copy()->addDays(15),
                'expires_at' => $today->copy()->addMonths(5),
                'status' => 'paused',
            ],
            [
                'id' => 'cpn_vip120',
                'code' => 'VIP120',
                'title' => 'VIP member $120 credit',
                'description' => 'Exclusive credit for returning VIP guests.',
                'discount_type' => 'fixed',
                'discount_value' => 120,
                'min_subtotal' => 1000,
                'max_discount' => null,
                'usage_limit' => 50,
                'used_count' => 12,
                'starts_at' => $today->copy()->subDays(30),
                'expires_at' => $today->copy()->addMonths(2),
                'status' => 'active',
            ],
        ];

        foreach ($coupons as $data) {
            Coupon::updateOrCreate(['code' => $data['code']], $data);
        }
    }
}
