<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use App\Models\Property;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;

class DestinationController extends Controller
{
    public function index(): JsonResponse
    {
        $rows = Destination::orderBy('sort')->get()->map(fn (Destination $d) => Presenter::destination(
            $d,
            Property::query()->published()->where('city', 'like', "%{$d->name}%")->count(),
        ));

        return response()->json($rows);
    }
}
