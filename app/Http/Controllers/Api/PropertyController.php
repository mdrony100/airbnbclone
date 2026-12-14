<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use App\Models\Property;
use App\Support\Pricing;
use App\Support\Presenter;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PropertyController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = max(1, min(50, (int) $request->query('perPage', 9)));
        $page = max(1, (int) $request->query('page', 1));

        $query = Property::query()->published();

        if ($slugs = $request->query('slugs')) {
            $query->whereIn('slug', array_filter(array_map('trim', explode(',', (string) $slugs))));
        }
        if ($destination = $request->query('destination')) {
            $dest = Destination::where('slug', $destination)->first();
            $needle = $dest ? $dest->name : $destination;
            $query->where(function ($q) use ($needle) {
                $q->where('city', 'like', "%{$needle}%")
                    ->orWhere('state', 'like', "%{$needle}%")
                    ->orWhere('slug', 'like', '%'.str_replace(' ', '-', strtolower($needle)).'%');
            });
        }

        if ($guests = (int) $request->query('guests', 0)) {
            $query->where('guests', '>=', $guests);
        }
        if ($min = $request->query('minPrice')) {
            $query->where('price_per_night', '>=', (int) $min);
        }
        if ($max = $request->query('maxPrice')) {
            $query->where('price_per_night', '<=', (int) $max);
        }
        $typesParam = $request->query('types');
        $types = is_array($typesParam) ? implode(',', array_filter($typesParam, 'is_string')) : (string) $typesParam;
        if ($types !== '') {
            $query->whereIn('type', array_filter(explode(',', $types)));
        }
        if ($bedrooms = (int) $request->query('bedrooms', 0)) {
            $query->where('bedrooms', '>=', $bedrooms);
        }
        if ($bathrooms = (int) $request->query('bathrooms', 0)) {
            $query->where('baths', '>=', $bathrooms);
        }
        // Accept both ?amenities=wifi,pool and ?amenities[]=wifi.
        $amenitiesParam = $request->query('amenities');
        $amenities = is_array($amenitiesParam) ? implode(',', array_filter($amenitiesParam, 'is_string')) : (string) $amenitiesParam;
        if ($amenities !== '') {
            foreach (array_filter(explode(',', $amenities)) as $amenity) {
                $query->whereJsonContains('amenities', $amenity);
            }
        }
        if ($request->boolean('featured')) {
            $query->where('featured', true);
        }
        if ($collection = $request->query('collection')) {
            $query->whereJsonContains('collections', $collection);
        }

        $checkIn = $request->query('checkIn');
        $checkOut = $request->query('checkOut');
        if ($checkIn && $checkOut && Carbon::parse($checkOut)->gt(Carbon::parse($checkIn))) {
            $query->whereDoesntHave('blockedDates', function ($q) use ($checkIn, $checkOut) {
                $q->where('date', '>=', $checkIn)->where('date', '<', $checkOut);
            })->whereDoesntHave('bookings', function ($q) use ($checkIn, $checkOut) {
                $q->whereIn('status', ['processing', 'confirmed', 'upcoming'])
                    ->where('check_in', '<', $checkOut)
                    ->where('check_out', '>', $checkIn);
            });
        }

        switch ($request->query('sort', 'recommended')) {
            case 'price-asc':
                $query->orderBy('price_per_night');
                break;
            case 'price-desc':
                $query->orderByDesc('price_per_night');
                break;
            case 'rating':
                $query->orderByDesc('rating');
                break;
            default:
                $query->orderByDesc('featured')->orderByDesc('rating');
        }

        if ($limit = (int) $request->query('limit', 0)) {
            $rows = $query->limit($limit)->get();
            $data = $rows->map(fn (Property $p) => Presenter::property($p))->values()->all();

            return response()->json(['data' => $data, 'meta' => [
                'page' => 1, 'perPage' => $limit, 'total' => count($data), 'totalPages' => 1,
            ]]);
        }

        $paginator = $query->paginate($perPage, ['*'], 'page', $page);

        return response()->json([
            'data' => collect($paginator->items())->map(fn (Property $p) => Presenter::property($p))->values()->all(),
            'meta' => [
                'page' => $paginator->currentPage(),
                'perPage' => $paginator->perPage(),
                'total' => $paginator->total(),
                'totalPages' => max(1, $paginator->lastPage()),
            ],
        ]);
    }

    public function show(Request $request, string $slug): JsonResponse
    {
        $property = Property::where('slug', $slug)->first();
        if (! $property) {
            return response()->json(['message' => 'That stay could not be found.'], 404);
        }

        $isOwner = $request->user() && $property->host_user_id === $request->user()->id;
        if ($property->status !== 'published' && ! $isOwner) {
            return response()->json(['message' => 'That stay could not be found.'], 404);
        }

        return response()->json(Presenter::property($property));
    }

    public function related(Request $request, string $slug): JsonResponse
    {
        $base = Property::where('slug', $slug)->firstOrFail();
        $limit = max(1, min(12, (int) $request->query('limit', 3)));

        $rows = Property::query()->published()->where('id', '!=', $base->id)->get()
            ->sortByDesc(function (Property $p) use ($base) {
                $score = 0;
                if ($p->type === $base->type) {
                    $score += 2;
                }
                if ($p->region === $base->region) {
                    $score += 1;
                }

                return $score * 100 + $p->rating;
            })->take($limit);

        return response()->json($rows->map(fn (Property $p) => Presenter::property($p))->values());
    }

    public function availability(string $slug): JsonResponse
    {
        $property = Property::where('slug', $slug)->firstOrFail();

        return response()->json(['blocked' => Pricing::blockedNights($property)]);
    }
}
