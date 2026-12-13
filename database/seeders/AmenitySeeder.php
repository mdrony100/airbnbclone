<?php

namespace Database\Seeders;

use App\Models\Amenity;
use Illuminate\Database\Seeder;

/** Seeds the amenity catalogue hosts pick from when describing a stay. */
class AmenitySeeder extends Seeder
{
    public function run(): void
    {
        $rows = [
            ['wifi', 'Fast wifi', 'wifi', 'essentials'],
            ['kitchen', 'Full kitchen', 'kitchen', 'essentials'],
            ['heating', 'Heating', 'heating', 'essentials'],
            ['air-conditioning', 'Air conditioning', 'ac', 'essentials'],
            ['washers', 'Washer and dryer', 'washer', 'essentials'],
            ['workspace', 'Dedicated workspace', 'desk', 'essentials'],
            ['fireplace', 'Fireplace', 'fire', 'features'],
            ['hot-tub', 'Hot tub', 'tub', 'features'],
            ['pool', 'Pool', 'pool', 'features'],
            ['beach-access', 'Beach access', 'beach', 'features'],
            ['mountain-view', 'Mountain view', 'mountain', 'features'],
            ['city-view', 'City view', 'city', 'features'],
            ['garden', 'Garden', 'garden', 'features'],
            ['free-parking', 'Free parking', 'parking', 'features'],
            ['bbq', 'BBQ grill', 'bbq', 'features'],
            ['fire-pit', 'Fire pit', 'firepit', 'features'],
            ['outdoor-shower', 'Outdoor shower', 'shower', 'features'],
            ['tv', 'TV', 'tv', 'features'],
            ['elevator', 'Elevator', 'elevator', 'features'],
            ['gym', 'Gym', 'gym', 'features'],
            ['smoke-alarm', 'Smoke alarm', 'smoke', 'safety'],
            ['co-alarm', 'Carbon monoxide alarm', 'co', 'safety'],
            ['first-aid', 'First aid kit', 'aid', 'safety'],
        ];

        foreach ($rows as $i => [$id, $label, $icon, $group]) {
            Amenity::updateOrCreate(['id' => $id], [
                'label' => $label, 'icon' => $icon, 'group_name' => $group,
                'sort' => $i, 'status' => 'published',
            ]);
        }
    }
}
