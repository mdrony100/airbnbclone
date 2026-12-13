<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BlockedDate;
use App\Models\Booking;
use App\Models\Property;
use App\Support\Presenter;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ListingController extends Controller
{
    private function owned(Request $request, string $id): Property
    {
        $property = Property::find($id);
        abort_unless($property && $property->host_user_id === $request->user()->id, 404, 'That listing could not be found.');

        return $property;
    }

    private function payload(array $data, ?Property $existing = null): array
    {
        $map = [
            'title' => 'title', 'type' => 'type', 'city' => 'city', 'state' => 'state',
            'stateCode' => 'state_code', 'addressLine' => 'address_line', 'zip' => 'zip',
            'guests' => 'guests', 'bedrooms' => 'bedrooms', 'beds' => 'beds', 'baths' => 'baths',
            'amenities' => 'amenities', 'houseRules' => 'house_rules', 'photos' => 'photos',
            'coverIndex' => 'cover_index', 'pricePerNight' => 'price_per_night',
            'cleaningFee' => 'cleaning_fee', 'minStay' => 'min_stay', 'policy' => 'policy',
            'lat' => 'lat', 'lng' => 'lng',
        ];

        $patch = [];
        foreach ($map as $from => $to) {
            if (array_key_exists($from, $data)) {
                $patch[$to] = $data[$from];
            }
        }
        if (array_key_exists('description', $data)) {
            $text = (string) $data['description'];
            $patch['description'] = array_values(array_filter(array_map('trim', preg_split('/\n\s*\n/', $text))));
            if (! $patch['description']) {
                $patch['description'] = [$text];
            }
            if (! $existing && empty($data['summary'])) {
                $patch['summary'] = Str::limit($text, 140);
            }
        }
        if (array_key_exists('summary', $data)) {
            $patch['summary'] = $data['summary'];
        }

        return $patch;
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'type' => ['required', 'in:house,apartment,cabin,villa,beachhouse'],
            'description' => ['required', 'string'],
            'city' => ['required', 'string', 'max:120'],
            'state' => ['required', 'string', 'max:120'],
            'stateCode' => ['required', 'string', 'max:4'],
            'addressLine' => ['nullable', 'string', 'max:190'],
            'zip' => ['nullable', 'string', 'max:12'],
            'guests' => ['required', 'integer', 'min:1', 'max:30'],
            'bedrooms' => ['required', 'integer', 'min:0', 'max:30'],
            'beds' => ['required', 'integer', 'min:1', 'max:40'],
            'baths' => ['required', 'numeric', 'min:0.5', 'max:30'],
            'amenities' => ['array'],
            'houseRules' => ['array'],
            'photos' => ['required', 'array', 'min:1'],
            'photos.*' => ['string', 'max:500'],
            'pricePerNight' => ['required', 'integer', 'min:1'],
            'cleaningFee' => ['nullable', 'integer', 'min:0'],
            'minStay' => ['nullable', 'integer', 'min:1', 'max:365'],
            'policy' => ['nullable', 'in:flexible,moderate,strict'],
            'lat' => ['nullable', 'numeric'],
            'lng' => ['nullable', 'numeric'],
        ]);

        $slug = Str::slug($data['title']);
        $base = $slug;
        $i = 2;
        while (Property::where('slug', $slug)->exists()) {
            $slug = $base.'-'.$i++;
        }

        $user = $request->user();
        $profile = $user->host_profile ?? [];

        $property = Property::create(array_merge($this->payload($data), [
            'id' => 'lst_'.Str::lower(Str::ulid()),
            'slug' => $slug,
            'host_user_id' => $user->id,
            'summary' => Str::limit($data['description'], 140),
            'region' => $this->regionFor($data['state']),
            'rating' => 0,
            'review_count' => 0,
            'featured' => false,
            'collections' => [],
            'status' => 'draft',
            'host' => [
                'name' => $profile['displayName'] ?? $user->name,
                'initials' => Presenter::initials($profile['displayName'] ?? $user->name),
                'superhost' => false,
                'joined' => (string) ($user->joined?->year ?? now()->year),
                'bio' => $profile['about'] ?? '',
                'responseRate' => 100,
                'responseTime' => 'within an hour',
            ],
        ]));

        return response()->json(Presenter::listing($property->fresh()), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $property = $this->owned($request, $id);
        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:160'],
            'type' => ['sometimes', 'in:house,apartment,cabin,villa,beachhouse'],
            'description' => ['sometimes', 'string'],
            'city' => ['sometimes', 'string', 'max:120'],
            'state' => ['sometimes', 'string', 'max:120'],
            'stateCode' => ['sometimes', 'string', 'max:4'],
            'addressLine' => ['sometimes', 'nullable', 'string', 'max:190'],
            'zip' => ['sometimes', 'nullable', 'string', 'max:12'],
            'guests' => ['sometimes', 'integer', 'min:1', 'max:30'],
            'bedrooms' => ['sometimes', 'integer', 'min:0', 'max:30'],
            'beds' => ['sometimes', 'integer', 'min:1', 'max:40'],
            'baths' => ['sometimes', 'numeric', 'min:0.5', 'max:30'],
            'amenities' => ['sometimes', 'array'],
            'houseRules' => ['sometimes', 'array'],
            'photos' => ['sometimes', 'array', 'min:1'],
            'coverIndex' => ['sometimes', 'integer', 'min:0'],
            'pricePerNight' => ['sometimes', 'integer', 'min:1'],
            'cleaningFee' => ['sometimes', 'integer', 'min:0'],
            'minStay' => ['sometimes', 'integer', 'min:1', 'max:365'],
            'policy' => ['sometimes', 'in:flexible,moderate,strict'],
            'lat' => ['sometimes', 'numeric'],
            'lng' => ['sometimes', 'numeric'],
        ]);

        $property->update($this->payload($data, $property));

        return response()->json(Presenter::listing($property->fresh()));
    }

    public function status(Request $request, string $id): JsonResponse
    {
        $property = $this->owned($request, $id);
        $data = $request->validate([
            'status' => ['required', 'in:draft,pending,published,paused,rejected'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $target = $data['status'];
        $current = $property->status;

        if ($target === 'published' && ! in_array($current, ['published', 'paused'], true)) {
            return response()->json([
                'message' => 'A listing can only be published after StayNest reviews it.',
            ], 403);
        }
        if ($target === 'rejected') {
            return response()->json(['message' => 'Only StayNest review can reject a listing.'], 403);
        }

        $patch = ['status' => $target];
        if ($target === 'pending') {
            $patch['submitted_at'] = now();
            $patch['rejection_reason'] = null;
        }
        if ($target === 'published' && ! $property->published_at) {
            $patch['published_at'] = now();
        }
        $property->update($patch);

        return response()->json(Presenter::listing($property->fresh()));
    }

    public function blockedDates(Request $request, string $id): JsonResponse
    {
        $property = $this->owned($request, $id);
        $data = $request->validate([
            'dates' => ['present', 'array'],
            'dates.*' => ['date_format:Y-m-d'],
        ]);

        $today = Carbon::today();
        $requested = collect($data['dates'])
            ->filter(fn ($d) => Carbon::parse($d)->gte($today))
            ->unique()->values();

        $booked = collect();
        $bookings = Booking::where('property_id', $property->id)
            ->whereIn('status', ['processing', 'confirmed', 'upcoming'])->get();
        foreach ($bookings as $b) {
            $cursor = $b->check_in->copy();
            while ($cursor->lt($b->check_out)) {
                $booked->push($cursor->toDateString());
                $cursor->addDay();
            }
        }

        $final = $requested->merge($booked)->unique()->sort()->values();

        BlockedDate::where('property_id', $property->id)->delete();
        foreach ($final as $date) {
            BlockedDate::create(['property_id' => $property->id, 'date' => $date]);
        }
        $property->touch();

        return response()->json(Presenter::listing($property->fresh()));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $property = $this->owned($request, $id);
        $property->delete();

        return response()->json(['message' => 'Listing removed.']);
    }

    private function regionFor(string $state): string
    {
        $map = [
            'California' => 'West', 'Oregon' => 'West', 'Washington' => 'West', 'Alaska' => 'West', 'Hawaii' => 'West',
            'Colorado' => 'West', 'Utah' => 'West', 'Nevada' => 'West', 'Idaho' => 'West', 'Montana' => 'West',
            'Wyoming' => 'West', 'Arizona' => 'Southwest', 'New Mexico' => 'Southwest', 'Texas' => 'Southwest',
            'Florida' => 'South', 'Georgia' => 'South', 'North Carolina' => 'South', 'South Carolina' => 'South',
            'Tennessee' => 'South', 'Virginia' => 'South', 'Louisiana' => 'South', 'Alabama' => 'South',
            'New York' => 'Northeast', 'Vermont' => 'Northeast', 'Maine' => 'Northeast', 'Massachusetts' => 'Northeast',
            'Illinois' => 'Midwest', 'Michigan' => 'Midwest', 'Minnesota' => 'Midwest', 'Ohio' => 'Midwest',
            'Wisconsin' => 'Midwest', 'Missouri' => 'Midwest',
        ];

        return $map[$state] ?? 'West';
    }
}
