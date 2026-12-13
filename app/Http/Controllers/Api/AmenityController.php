<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Amenity;
use Illuminate\Http\JsonResponse;

class AmenityController extends Controller
{
    /** Public catalogue used by the search filters and the host listing editor. */
    public function index(): JsonResponse
    {
        return response()->json(array_values(array_filter(
            Amenity::presented(),
            fn (array $a) => $a['status'] === 'published'
        )));
    }
}
