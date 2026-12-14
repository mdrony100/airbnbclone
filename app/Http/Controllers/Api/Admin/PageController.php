<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\CmsPage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class PageController extends Controller
{
    public function index(): JsonResponse
    {
        $rows = CmsPage::query()
            ->orderBy('nav_group')
            ->orderBy('sort')
            ->orderBy('menu_label')
            ->get()
            ->map(fn (CmsPage $p) => $p->presented())
            ->values()
            ->all();

        return response()->json(['data' => $rows]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request, true);
        $slug = Str::slug($data['slug'] ?? $data['menuLabel']);
        if (! $slug) {
            $slug = 'page-'.Str::lower(Str::random(5));
        }
        if (CmsPage::whereKey($slug)->exists()) {
            $slug .= '-'.Str::lower(Str::random(3));
        }

        $page = CmsPage::create([
            'slug' => $slug,
            'nav_group' => $data['navGroup'],
            'menu_label' => $data['menuLabel'],
            'path' => $data['path'] ?: '/pages/'.$slug,
            'eyebrow' => $data['eyebrow'] ?? '',
            'title' => $data['title'],
            'lead' => $data['lead'] ?? '',
            'updated_label' => $data['updatedLabel'] ?? now()->format('F Y'),
            'sections' => $data['sections'] ?? [],
            'sort' => (int) ($data['sort'] ?? (CmsPage::where('nav_group', $data['navGroup'])->max('sort') + 1)),
            'status' => $data['status'] ?? 'published',
        ]);

        return response()->json($page->fresh()->presented(), 201);
    }

    public function update(Request $request, string $slug): JsonResponse
    {
        $page = CmsPage::findOrFail($slug);
        $data = $this->validated($request, false);

        $patch = [];
        $map = [
            'navGroup' => 'nav_group',
            'menuLabel' => 'menu_label',
            'path' => 'path',
            'eyebrow' => 'eyebrow',
            'title' => 'title',
            'lead' => 'lead',
            'updatedLabel' => 'updated_label',
            'sections' => 'sections',
            'sort' => 'sort',
            'status' => 'status',
        ];
        foreach ($map as $from => $to) {
            if (array_key_exists($from, $data)) {
                $patch[$to] = $data[$from];
            }
        }

        $page->update($patch);

        return response()->json($page->fresh()->presented());
    }

    public function destroy(string $slug): JsonResponse
    {
        CmsPage::findOrFail($slug)->delete();

        return response()->json(['deleted' => true, 'slug' => $slug]);
    }

    private function validated(Request $request, bool $creating): array
    {
        $req = $creating ? 'required' : 'sometimes';

        return $request->validate([
            'slug' => ['sometimes', 'nullable', 'string', 'max:80'],
            'navGroup' => [$req, Rule::in(['hosting', 'company'])],
            'menuLabel' => [$req, 'string', 'max:80'],
            'path' => [$creating ? 'nullable' : 'sometimes', 'string', 'max:120'],
            'eyebrow' => ['sometimes', 'nullable', 'string', 'max:80'],
            'title' => [$req, 'string', 'max:160'],
            'lead' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'updatedLabel' => ['sometimes', 'nullable', 'string', 'max:60'],
            'sections' => ['sometimes', 'array'],
            'sections.*.h' => ['required_with:sections', 'string', 'max:160'],
            'sections.*.p' => ['required_with:sections', 'array'],
            'sections.*.p.*' => ['string', 'max:3000'],
            'sort' => ['sometimes', 'integer', 'min:0'],
            'status' => ['sometimes', Rule::in(['published', 'hidden'])],
        ]);
    }
}
