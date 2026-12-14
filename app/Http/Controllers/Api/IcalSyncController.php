<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BlockedDate;
use App\Models\Property;
use App\Models\PropertyIcalFeed;
use App\Support\IcalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class IcalSyncController extends Controller
{
    private function owned(Request $request, string $id): Property
    {
        $property = Property::find($id);
        abort_unless($property && $property->host_user_id === $request->user()->id, 404, 'That listing could not be found.');

        return $property;
    }

    private function ensureToken(Property $property): string
    {
        if (! $property->ical_token) {
            $property->ical_token = Str::random(32);
            $property->save();
        }

        return $property->ical_token;
    }

    private function exportUrl(Property $property): string
    {
        $token = $this->ensureToken($property);

        return url('/api/properties/'.$property->id.'/calendar.ics').'?token='.$token;
    }

    public function export(Request $request, string $id): Response
    {
        $property = Property::findOrFail($id);
        $token = (string) $request->query('token', '');

        abort_unless(
            $property->ical_token && hash_equals($property->ical_token, $token),
            403,
            'Invalid calendar feed token.'
        );

        $ics = IcalService::generateFeed($property);

        return response($ics, 200, [
            'Content-Type' => 'text/calendar; charset=utf-8',
            'Content-Disposition' => 'inline; filename="'.$property->slug.'.ics"',
            'Cache-Control' => 'no-cache, must-revalidate',
        ]);
    }

    public function index(Request $request, string $id): JsonResponse
    {
        $property = $this->owned($request, $id);
        $token = $this->ensureToken($property);

        $feeds = PropertyIcalFeed::where('property_id', $property->id)
            ->latest()
            ->get()
            ->map(fn (PropertyIcalFeed $f) => $f->presented())
            ->values()
            ->all();

        return response()->json([
            'token' => $token,
            'exportUrl' => $this->exportUrl($property),
            'feeds' => $feeds,
        ]);
    }

    public function regenerateToken(Request $request, string $id): JsonResponse
    {
        $property = $this->owned($request, $id);
        $property->ical_token = Str::random(32);
        $property->save();

        return response()->json([
            'token' => $property->ical_token,
            'exportUrl' => $this->exportUrl($property),
        ]);
    }

    public function storeFeed(Request $request, string $id): JsonResponse
    {
        $property = $this->owned($request, $id);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'url' => ['required', 'url', 'max:500'],
        ]);

        $scheme = strtolower((string) parse_url($data['url'], PHP_URL_SCHEME));
        abort_unless(in_array($scheme, ['http', 'https'], true), 422, 'Only HTTP and HTTPS iCal URLs are allowed.');

        $feed = PropertyIcalFeed::create([
            'id' => 'ical_'.Str::lower(Str::ulid()),
            'property_id' => $property->id,
            'name' => trim($data['name']),
            'url' => trim($data['url']),
            'last_status' => 'pending',
            'imported_count' => 0,
        ]);

        return response()->json($feed->presented(), 201);
    }

    public function syncFeed(Request $request, string $id, string $feedId): JsonResponse
    {
        $property = $this->owned($request, $id);
        $feed = PropertyIcalFeed::where('property_id', $property->id)->findOrFail($feedId);

        try {
            $response = Http::timeout(10)->get($feed->url);
            if (! $response->successful()) {
                throw new \RuntimeException('Remote calendar returned HTTP '.$response->status().'.');
            }
            $dates = IcalService::parseBlockedDates($response->body());
            $added = $this->mergeBlockedDates($property, $dates);

            $feed->update([
                'last_synced_at' => now(),
                'last_status' => 'ok',
                'last_error' => null,
                'imported_count' => count($dates),
            ]);

            return response()->json([
                'feed' => $feed->fresh()->presented(),
                'imported' => count($dates),
                'added' => $added,
            ]);
        } catch (\Throwable $e) {
            $feed->update([
                'last_synced_at' => now(),
                'last_status' => 'error',
                'last_error' => Str::limit($e->getMessage(), 240),
            ]);

            return response()->json([
                'message' => 'Calendar sync failed: '.$e->getMessage(),
                'feed' => $feed->fresh()->presented(),
            ], 422);
        }
    }

    public function importRaw(Request $request, string $id): JsonResponse
    {
        $property = $this->owned($request, $id);
        $data = $request->validate([
            'ics' => ['required', 'string', 'max:500000'],
        ]);

        $dates = IcalService::parseBlockedDates($data['ics']);
        $added = $this->mergeBlockedDates($property, $dates);

        return response()->json([
            'imported' => count($dates),
            'added' => $added,
            'dates' => $dates,
        ]);
    }

    public function destroyFeed(Request $request, string $id, string $feedId): JsonResponse
    {
        $property = $this->owned($request, $id);
        PropertyIcalFeed::where('property_id', $property->id)->findOrFail($feedId)->delete();

        return response()->json(['deleted' => true, 'id' => $feedId]);
    }

    /**
     * @param  string[]  $dates
     */
    private function mergeBlockedDates(Property $property, array $dates): int
    {
        if (! $dates) {
            return 0;
        }

        $existing = BlockedDate::where('property_id', $property->id)
            ->pluck('date')
            ->map(fn ($d) => (string) $d)
            ->flip()
            ->all();

        $added = 0;
        foreach ($dates as $date) {
            if (! isset($existing[$date])) {
                BlockedDate::create(['property_id' => $property->id, 'date' => $date]);
                $added++;
            }
        }

        if ($added > 0) {
            $property->touch();
        }

        return $added;
    }
}
