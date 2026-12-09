<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Property;
use App\Models\Review;
use App\Support\Presenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['nullable', 'string', 'in:all,published,hidden'],
            'rating' => ['nullable', 'integer', 'min:1', 'max:5'],
            'page' => ['nullable', 'integer', 'min:1'],
            'perPage' => ['nullable', 'integer', 'min:5', 'max:100'],
        ]);

        $query = Review::query();

        if (! empty($data['status']) && $data['status'] !== 'all') {
            $query->where('status', $data['status']);
        }
        if (! empty($data['rating'])) {
            $query->where('rating', (int) $data['rating']);
        }

        $total = $query->count();
        $perPage = (int) ($data['perPage'] ?? 20);
        $page = (int) ($data['page'] ?? 1);

        $rows = $query->orderByDesc('at')->forPage($page, $perPage)->get();

        return response()->json([
            'data' => $rows->map(fn (Review $r) => array_merge(Presenter::review($r), [
                'status' => $r->status,
                'hostName' => Property::find($r->property_id)?->host['name'] ?? '',
            ]))->values()->all(),
            'meta' => ['total' => $total, 'page' => $page, 'perPage' => $perPage, 'pages' => (int) ceil($total / $perPage)],
            'totals' => [
                'published' => Review::where('status', 'published')->count(),
                'hidden' => Review::where('status', 'hidden')->count(),
                'average' => round((float) Review::avg('rating'), 2),
            ],
        ]);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $review = Review::findOrFail($id);

        $data = $request->validate([
            'status' => ['required', 'string', 'in:published,hidden'],
        ]);

        $review->status = $data['status'];
        $review->save();

        return response()->json(array_merge(Presenter::review($review->fresh()), [
            'status' => $review->status,
            'hostName' => Property::find($review->property_id)?->host['name'] ?? '',
        ]));
    }
}
