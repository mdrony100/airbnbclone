<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class UploadController extends Controller
{
    private const ALLOWED_FOLDERS = ['general', 'listings', 'destinations', 'homepage'];

    public function store(Request $request): JsonResponse
    {
        $folder = (string) $request->input('folder', 'general');
        if (! in_array($folder, self::ALLOWED_FOLDERS, true)) {
            $folder = 'general';
        }

        if ($request->hasFile('files')) {
            $request->validate([
                'files' => ['required', 'array', 'min:1', 'max:20'],
                'files.*' => ['required', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
            ]);
            $uploaded = $request->file('files');
        } else {
            $request->validate([
                'file' => ['required', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
            ]);
            $uploaded = [$request->file('file')];
        }

        $urls = [];
        foreach ($uploaded as $file) {
            $ext = strtolower($file->getClientOriginalExtension() ?: 'jpg');
            $name = Str::lower(Str::ulid()).'.'.$ext;
            $path = $file->storeAs("uploads/{$folder}", $name, 'public');
            $urls[] = Storage::disk('public')->url($path);
        }

        return response()->json([
            'url' => $urls[0] ?? null,
            'urls' => $urls,
        ], 201);
    }
}
