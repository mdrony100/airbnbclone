<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CmsPage;
use Illuminate\Http\JsonResponse;

class PageController extends Controller
{
    public function index(): JsonResponse
    {
        $rows = CmsPage::query()
            ->where('status', 'published')
            ->orderBy('nav_group')
            ->orderBy('sort')
            ->orderBy('menu_label')
            ->get()
            ->map(fn (CmsPage $p) => $p->presented())
            ->values()
            ->all();

        return response()->json($rows);
    }

    public function show(string $slug): JsonResponse
    {
        $page = CmsPage::where('slug', $slug)
            ->where('status', 'published')
            ->first();

        if (! $page) {
            return response()->json(['message' => 'Page not found.'], 404);
        }

        return response()->json($page->presented());
    }
}
