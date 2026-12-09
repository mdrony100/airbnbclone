<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Faq;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FaqController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => Faq::orderBy('sort')->get()->map(fn (Faq $f) => Presenter::faq($f))->values()->all(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $faq = Faq::create($this->validated($request) + ['sort' => (int) Faq::max('sort') + 1]);

        return response()->json(Presenter::faq($faq->fresh()), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $faq = Faq::findOrFail($id);
        $faq->update($this->validated($request, true));

        return response()->json(Presenter::faq($faq->fresh()));
    }

    public function destroy(string $id): JsonResponse
    {
        Faq::findOrFail($id)->delete();

        return response()->json(['deleted' => true, 'id' => $id]);
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';

        $data = $request->validate([
            'q' => [$required, 'string', 'max:200'],
            'a' => [$required, 'string', 'max:2000'],
            'status' => ['sometimes', 'string', 'in:published,hidden'],
            'sort' => ['sometimes', 'integer', 'min:0', 'max:999'],
        ]);

        $columns = [];
        if (array_key_exists('q', $data)) {
            $columns['question'] = $data['q'];
        }
        if (array_key_exists('a', $data)) {
            $columns['answer'] = $data['a'];
        }
        if (array_key_exists('status', $data)) {
            $columns['status'] = $data['status'];
        }
        if (array_key_exists('sort', $data)) {
            $columns['sort'] = $data['sort'];
        }

        return $columns;
    }
}
