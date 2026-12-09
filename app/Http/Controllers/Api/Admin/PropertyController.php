<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Property;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PropertyController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', 'string', 'in:all,published,draft,paused,suspended'],
            'page' => ['nullable', 'integer', 'min:1'],
            'perPage' => ['nullable', 'integer', 'min:5', 'max:100'],
        ]);

        $query = Property::query();

        if (! empty($data['search'])) {
            $term = '%'.trim($data['search']).'%';
            $query->where(fn ($w) => $w->where('title', 'like', $term)
                ->orWhere('city', 'like', $term)
                ->orWhere('state', 'like', $term));
        }
        if (! empty($data['status']) && $data['status'] !== 'all') {
            $query->where('status', $data['status']);
        }

        $total = $query->count();
        $perPage = (int) ($data['perPage'] ?? 20);
        $page = (int) ($data['page'] ?? 1);

        $rows = $query->orderByDesc('created_at')->forPage($page, $perPage)->get();

        return response()->json([
            'data' => $rows->map(fn (Property $p) => array_merge(Presenter::listing($p), [
                'summary' => $p->summary,
                'rating' => (float) $p->rating,
                'reviewCount' => (int) $p->review_count,
                'featured' => (bool) $p->featured,
                'hostName' => $p->host['name'] ?? '',
                'hostEmail' => $p->host['email'] ?? '',
                'bookings' => Booking::where('property_id', $p->id)->count(),
            ]))->values()->all(),
            'meta' => ['total' => $total, 'page' => $page, 'perPage' => $perPage, 'pages' => (int) ceil($total / $perPage)],
        ]);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $property = Property::findOrFail($id);

        $data = $request->validate([
            'status' => ['nullable', 'string', 'in:published,draft,paused,suspended'],
            'featured' => ['nullable', 'boolean'],
            'rejectionReason' => ['nullable', 'string', 'max:400'],
            'title' => ['sometimes', 'string', 'max:120'],
            'summary' => ['sometimes', 'string', 'max:400'],
            'pricePerNight' => ['sometimes', 'integer', 'min:1', 'max:100000'],
            'cleaningFee' => ['sometimes', 'integer', 'min:0', 'max:10000'],
            'guests' => ['sometimes', 'integer', 'min:1', 'max:40'],
            'bedrooms' => ['sometimes', 'integer', 'min:0', 'max:30'],
            'beds' => ['sometimes', 'integer', 'min:1', 'max:40'],
            'baths' => ['sometimes', 'numeric', 'min:0', 'max:20'],
        ]);

        $columns = [
            'title' => 'title', 'summary' => 'summary', 'pricePerNight' => 'price_per_night',
            'cleaningFee' => 'cleaning_fee', 'guests' => 'guests', 'bedrooms' => 'bedrooms',
            'beds' => 'beds', 'baths' => 'baths',
        ];
        foreach ($columns as $input => $column) {
            if (array_key_exists($input, $data)) {
                $property->{$column} = $data[$input];
            }
        }

        if (isset($data['status'])) {
            $property->status = $data['status'];
            $property->published_at = $data['status'] === 'published' ? ($property->published_at ?? now()) : $property->published_at;
            $property->rejection_reason = in_array($data['status'], ['suspended', 'draft'], true)
                ? ($data['rejectionReason'] ?? $property->rejection_reason)
                : null;
        }
        if (array_key_exists('featured', $data)) {
            $property->featured = (bool) $data['featured'];
        }

        $property->save();

        return response()->json(array_merge(Presenter::listing($property->fresh()), [
            'summary' => $property->summary,
            'rating' => (float) $property->rating,
            'reviewCount' => (int) $property->review_count,
            'featured' => (bool) $property->featured,
            'hostName' => $property->host['name'] ?? '',
            'hostEmail' => $property->host['email'] ?? '',
            'bookings' => Booking::where('property_id', $property->id)->count(),
        ]));
    }

    public function destroy(string $id): JsonResponse
    {
        $property = Property::findOrFail($id);

        if (Booking::where('property_id', $property->id)->exists()) {
            return response()->json([
                'message' => 'This property has reservations. Suspend it instead of deleting so booking history stays intact.',
            ], 422);
        }

        $property->delete();

        return response()->json(['deleted' => true, 'id' => $id]);
    }
}
