<?php

namespace Tests\Feature;

use App\Models\Amenity;
use App\Models\BlockedDate;
use App\Models\Booking;
use App\Models\Coupon;
use App\Models\Property;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class NewModulesTest extends TestCase
{
    use RefreshDatabase;

    private function makeUser(string $role = 'customer', string $id = 'usr_test'): User
    {
        return User::create([
            'id' => $id,
            'name' => ucfirst($role).' User',
            'email' => $id.'@staynest.test',
            'password' => bcrypt('password'),
            'role' => $role,
            'status' => 'active',
        ]);
    }

    private function makeProperty(User $host, string $id = 'prop_test'): Property
    {
        return Property::create([
            'id' => $id,
            'slug' => 'cabin-'.$id,
            'host_user_id' => $host->id,
            'title' => 'Test Pine Cabin',
            'type' => 'cabin',
            'summary' => 'Cozy pine cabin.',
            'description' => ['Cozy pine cabin.'],
            'city' => 'Big Sur',
            'state' => 'California',
            'state_code' => 'CA',
            'region' => 'West',
            'lat' => 36.2704,
            'lng' => -121.8081,
            'price_per_night' => 200,
            'cleaning_fee' => 50,
            'guests' => 4,
            'bedrooms' => 2,
            'beds' => 2,
            'baths' => 1,
            'amenities' => [],
            'house_rules' => [],
            'photos' => ['https://example.com/photo.jpg'],
            'collections' => [],
            'host' => ['name' => $host->name, 'initials' => 'HU'],
            'status' => 'published',
        ]);
    }

    public function test_admin_amenities_crud_and_authorization(): void
    {
        $guest = $this->makeUser('customer', 'usr_guest_a');
        $admin = $this->makeUser('admin', 'usr_admin_a');

        Sanctum::actingAs($guest);
        $this->getJson('/api/admin/amenities')->assertForbidden();

        Sanctum::actingAs($admin);

        $created = $this->postJson('/api/admin/amenities', [
            'label' => 'Ev Charger',
            'icon' => 'sparkles',
            'group' => 'features',
            'status' => 'published',
        ])->assertCreated()->json();

        $this->assertSame('Ev Charger', $created['label']);
        $this->assertSame('features', $created['group']);

        $this->getJson('/api/admin/amenities')
            ->assertOk()
            ->assertJsonFragment(['id' => $created['id'], 'label' => 'Ev Charger']);

        $this->patchJson('/api/admin/amenities/'.$created['id'], [
            'label' => 'Fast EV Charger',
            'status' => 'hidden',
        ])->assertOk()
            ->assertJsonFragment(['label' => 'Fast EV Charger', 'status' => 'hidden']);

        $this->deleteJson('/api/admin/amenities/'.$created['id'])
            ->assertOk()
            ->assertJson(['deleted' => true]);

        $this->assertNull(Amenity::find($created['id']));
    }

    public function test_coupons_crud_and_public_validation(): void
    {
        $admin = $this->makeUser('admin', 'usr_admin_c');
        Sanctum::actingAs($admin);

        $created = $this->postJson('/api/admin/coupons', [
            'code' => 'welcome10',
            'title' => 'Welcome 10% off',
            'discountType' => 'percent',
            'discountValue' => 10,
            'minSubtotal' => 200,
            'maxDiscount' => 50,
            'usageLimit' => 5,
            'startsAt' => Carbon::today()->subDay()->toDateString(),
            'expiresAt' => Carbon::today()->addDays(10)->toDateString(),
            'status' => 'active',
        ])->assertCreated()->json();

        $this->assertSame('WELCOME10', $created['code']);

        // Valid subtotal -> capped at $50
        $this->postJson('/api/coupons/validate', [
            'code' => 'welcome10',
            'subtotal' => 800,
        ])->assertOk()
            ->assertJson([
                'valid' => true,
                'discount' => 50,
            ]);

        // Below minimum subtotal -> 422
        $this->postJson('/api/coupons/validate', [
            'code' => 'WELCOME10',
            'subtotal' => 100,
        ])->assertStatus(422)
            ->assertJson(['valid' => false]);

        // Pause coupon
        $this->patchJson('/api/admin/coupons/'.$created['id'], [
            'code' => 'WELCOME10',
            'title' => 'Welcome 10% off',
            'discountType' => 'percent',
            'discountValue' => 10,
            'status' => 'paused',
        ])->assertOk()->assertJson(['status' => 'paused']);

        $this->postJson('/api/coupons/validate', [
            'code' => 'WELCOME10',
            'subtotal' => 500,
        ])->assertStatus(422)
            ->assertJson(['valid' => false]);

        $this->deleteJson('/api/admin/coupons/'.$created['id'])
            ->assertOk()
            ->assertJson(['deleted' => true]);

        $this->assertNull(Coupon::find($created['id']));
    }

    public function test_admin_analytics_and_csv_export(): void
    {
        $admin = $this->makeUser('admin', 'usr_admin_an');
        $host = $this->makeUser('host', 'usr_host_an');
        $property = $this->makeProperty($host, 'prop_an');

        Booking::create([
            'id' => 'bkg_an1',
            'code' => 'SN-AN1',
            'property_id' => $property->id,
            'guest_user_id' => $admin->id,
            'host_user_id' => $host->id,
            'first_name' => 'Test',
            'last_name' => 'Guest',
            'email' => 'guest@staynest.test',
            'check_in' => Carbon::today()->addDays(5),
            'check_out' => Carbon::today()->addDays(8),
            'guests' => 2,
            'nights' => 3,
            'nightly' => 200,
            'cleaning' => 50,
            'platform' => 70,
            'tax' => 30,
            'total' => 750,
            'status' => 'confirmed',
            'payment_status' => 'paid',
            'payment_method' => 'stripe',
        ]);

        Booking::create([
            'id' => 'bkg_an2',
            'code' => 'SN-AN2',
            'property_id' => $property->id,
            'guest_user_id' => $admin->id,
            'host_user_id' => $host->id,
            'first_name' => 'Canceled',
            'last_name' => 'Guest',
            'email' => 'canceled@staynest.test',
            'check_in' => Carbon::today()->addDays(15),
            'check_out' => Carbon::today()->addDays(17),
            'guests' => 2,
            'nights' => 2,
            'nightly' => 200,
            'cleaning' => 50,
            'platform' => 45,
            'tax' => 20,
            'total' => 515,
            'status' => 'canceled',
            'payment_status' => 'refunded',
            'payment_method' => 'paypal',
        ]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/analytics?range=12m')
            ->assertOk()
            ->assertJsonPath('summary.grossRevenue', 750)
            ->assertJsonPath('summary.platformRevenue', 70)
            ->assertJsonPath('summary.bookings', 2)
            ->assertJsonPath('summary.canceledBookings', 1)
            ->assertJsonPath('summary.cancellationRate', 50)
            ->assertJsonPath('topProperties.0.id', $property->id);

        $csv = $this->get('/api/admin/analytics/export?range=12m')
            ->assertOk()
            ->assertHeader('content-type', 'text/csv; charset=UTF-8');

        $content = $csv->streamedContent();
        $this->assertStringContainsString('SN-AN1', $content);
        $this->assertStringContainsString('Test Pine Cabin', $content);
    }

    public function test_host_ical_export_import_and_sync(): void
    {
        $host = $this->makeUser('host', 'usr_host_ic');
        $otherHost = $this->makeUser('host', 'usr_host_ic2');
        $property = $this->makeProperty($host, 'prop_ic');

        $futureStart = Carbon::today()->addDays(10);
        $futureEnd = Carbon::today()->addDays(13);

        Booking::create([
            'id' => 'bkg_ic1',
            'code' => 'SN-IC1',
            'property_id' => $property->id,
            'guest_user_id' => $otherHost->id,
            'host_user_id' => $host->id,
            'first_name' => 'ICal',
            'last_name' => 'Guest',
            'email' => 'ical@staynest.test',
            'check_in' => $futureStart,
            'check_out' => $futureEnd,
            'guests' => 2,
            'nights' => 3,
            'nightly' => 200,
            'cleaning' => 50,
            'platform' => 70,
            'tax' => 30,
            'total' => 750,
            'status' => 'confirmed',
            'payment_status' => 'paid',
        ]);

        // Unauthorized host cannot view iCal settings
        Sanctum::actingAs($otherHost);
        $this->getJson('/api/listings/'.$property->id.'/ical')->assertNotFound();

        Sanctum::actingAs($host);
        $info = $this->getJson('/api/listings/'.$property->id.'/ical')
            ->assertOk()
            ->json();

        $token = $info['token'];
        $this->assertNotEmpty($token);

        // Wrong token rejected
        $this->get('/api/properties/'.$property->id.'/calendar.ics?token=wrong')->assertForbidden();

        // Valid export URL contains VCALENDAR and booking event
        $icsExport = $this->get('/api/properties/'.$property->id.'/calendar.ics?token='.$token)
            ->assertOk()
            ->getContent();
        $this->assertStringContainsString('BEGIN:VCALENDAR', $icsExport);
        $this->assertStringContainsString('SN-IC1', $icsExport);

        // Raw import blocks future nights
        $importStart = Carbon::today()->addDays(20);
        $importEnd = Carbon::today()->addDays(22);
        $rawIcs = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:"
            .$importStart->format('Ymd')."\r\nDTEND;VALUE=DATE:"
            .$importEnd->format('Ymd')."\r\nSUMMARY:External Stay\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";

        $this->postJson('/api/listings/'.$property->id.'/ical/import', ['ics' => $rawIcs])
            ->assertOk()
            ->assertJson(['imported' => 2, 'added' => 2]);

        $this->assertTrue(BlockedDate::where('property_id', $property->id)->where('date', $importStart->toDateString())->exists());
        $this->assertTrue(BlockedDate::where('property_id', $property->id)->where('date', $importStart->copy()->addDay()->toDateString())->exists());

        // External feed add + sync via Http::fake
        $syncStart = Carbon::today()->addDays(30);
        $syncEnd = Carbon::today()->addDays(31);
        Http::fake([
            'https://airbnb.example.com/cal.ics' => Http::response(
                "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:"
                .$syncStart->format('Ymd')."\r\nDTEND;VALUE=DATE:"
                .$syncEnd->format('Ymd')."\r\nSUMMARY:Airbnb\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n",
                200
            ),
        ]);

        $feed = $this->postJson('/api/listings/'.$property->id.'/ical/feeds', [
            'name' => 'Airbnb',
            'url' => 'https://airbnb.example.com/cal.ics',
        ])->assertCreated()->json();

        $this->postJson('/api/listings/'.$property->id.'/ical/feeds/'.$feed['id'].'/sync')
            ->assertOk()
            ->assertJsonPath('added', 1)
            ->assertJsonPath('feed.lastStatus', 'ok');

        $this->assertTrue(BlockedDate::where('property_id', $property->id)->where('date', $syncStart->toDateString())->exists());

        $this->deleteJson('/api/listings/'.$property->id.'/ical/feeds/'.$feed['id'])
            ->assertOk()
            ->assertJson(['deleted' => true]);
    }
}
