<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use App\Models\Property;
use Illuminate\Http\JsonResponse;

class DestinationController extends Controller
{
    public function index(): JsonResponse
    {
        $rows = Destination::orderBy('sort')->get()->map(function (Destination $d) {
            return [
                'slug' => $d->slug,
                'name' => $d->name,
                'state' => $d->state,
                'blurb' => $d->blurb,
                'photo' => $d->photo,
                'stayCount' => Property::query()->published()->where('city', 'like', "%{$d->name}%")->count(),
            ];
        });

        return response()->json($rows);
    }
}
