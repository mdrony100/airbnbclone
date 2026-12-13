<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Property;
use App\Models\Wishlist;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WishlistController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $ids = Wishlist::where('user_id', $request->user()->id)->pluck('property_id');
        $slugs = Property::whereIn('id', $ids)->pluck('slug')->values();

        return response()->json(['data' => $slugs]);
    }

    public function store(Request $request, string $slug): JsonResponse
    {
        $property = Property::where('slug', $slug)->firstOrFail();
        Wishlist::firstOrCreate(['user_id' => $request->user()->id, 'property_id' => $property->id]);

        return $this->index($request);
    }

    public function destroy(Request $request, string $slug): JsonResponse
    {
        $property = Property::where('slug', $slug)->firstOrFail();
        Wishlist::where('user_id', $request->user()->id)->where('property_id', $property->id)->delete();

        return $this->index($request);
    }
}
