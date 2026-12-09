<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Testimonial;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TestimonialController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => Testimonial::orderBy('sort')->get()
                ->map(fn (Testimonial $t) => Presenter::testimonial($t))->values()->all(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $row = Testimonial::create($this->validated($request) + ['sort' => (int) Testimonial::max('sort') + 1]);

        return response()->json(Presenter::testimonial($row->fresh()), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $row = Testimonial::findOrFail($id);
        $row->update($this->validated($request, true));

        return response()->json(Presenter::testimonial($row->fresh()));
    }

    public function destroy(string $id): JsonResponse
    {
        Testimonial::findOrFail($id)->delete();

        return response()->json(['deleted' => true, 'id' => $id]);
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'name' => [$required, 'string', 'max:80'],
            'location' => ['sometimes', 'nullable', 'string', 'max:80'],
            'text' => [$required, 'string', 'max:600'],
            'rating' => ['sometimes', 'integer', 'min:1', 'max:5'],
            'status' => ['sometimes', 'string', 'in:published,hidden'],
            'sort' => ['sometimes', 'integer', 'min:0', 'max:999'],
        ]) + [];
    }
}
