<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use App\Models\Property;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class DestinationController extends Controller
{
    public function index(): JsonResponse
    {
        $rows = Destination::orderBy('sort')->get()->map(fn (Destination $d) => Presenter::destination(
            $d,
            Property::query()->published()->where('city', 'like', "%{$d->name}%")->count(),
        ))->values();

        return response()->json(['data' => $rows]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $data['slug'] = Str::slug($data['name']);

        if (Destination::where('slug', $data['slug'])->exists()) {
            return response()->json(['message' => 'A destination with that name already exists.'], 422);
        }

        $destination = Destination::create($data);

        return response()->json(Presenter::destination($destination, 0), 201);
    }

    public function update(Request $request, string $slug): JsonResponse
    {
        $destination = Destination::where('slug', $slug)->firstOrFail();
        $data = $this->validated($request, $destination);

        if (isset($data['name']) && $data['name'] !== $destination->name) {
            $data['slug'] = Str::slug($data['name']);
            if (Destination::where('slug', $data['slug'])->where('id', '!=', $destination->id)->exists()) {
                return response()->json(['message' => 'A destination with that name already exists.'], 422);
            }
        }

        $destination->update($data);
        $fresh = $destination->fresh();

        return response()->json(Presenter::destination(
            $fresh,
            Property::query()->published()->where('city', 'like', "%{$fresh->name}%")->count(),
        ));
    }

    public function destroy(string $slug): JsonResponse
    {
        Destination::where('slug', $slug)->firstOrFail()->delete();

        return response()->json(['deleted' => true, 'slug' => $slug]);
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?Destination $existing = null): array
    {
        $required = $existing ? 'sometimes' : 'required';

        return $request->validate([
            'name' => [$required, 'string', 'max:80'],
            'state' => [$required, 'string', 'max:40'],
            'blurb' => ['sometimes', 'nullable', 'string', 'max:300'],
            'photo' => ['sometimes', 'nullable', 'string', 'max:400'],
            'sort' => ['sometimes', 'integer', 'min:0', 'max:999'],
            'status' => ['sometimes', 'string', 'in:published,hidden'],
        ]);
    }
}
