<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Amenity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AmenityController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => Amenity::presented()]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $id = Str::slug($data['label']);
        if (Amenity::whereKey($id)->exists()) {
            $id .= '-'.Str::lower(Str::random(4));
        }

        $amenity = Amenity::create($data + ['id' => $id, 'sort' => (int) Amenity::max('sort') + 1]);

        return response()->json(collect(Amenity::presented())->firstWhere('id', $amenity->id), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $amenity = Amenity::findOrFail($id);
        $amenity->update($this->validated($request));

        return response()->json(collect(Amenity::presented())->firstWhere('id', $amenity->id));
    }

    public function destroy(string $id): JsonResponse
    {
        Amenity::findOrFail($id)->delete();

        return response()->json(['deleted' => true, 'id' => $id]);
    }

    private function validated(Request $request): array
    {
        $data = $request->validate([
            'label' => ['required', 'string', 'max:80'],
            'icon' => ['sometimes', 'string', 'max:40'],
            'group' => ['sometimes', Rule::in(['essentials', 'features', 'safety'])],
            'status' => ['sometimes', Rule::in(['published', 'hidden'])],
        ]);

        $payload = ['label' => $data['label']];

        if (isset($data['icon'])) {
            $payload['icon'] = $data['icon'];
        }
        if (isset($data['group'])) {
            $payload['group_name'] = $data['group'];
        }
        if (isset($data['status'])) {
            $payload['status'] = $data['status'];
        }

        return $payload;
    }
}
