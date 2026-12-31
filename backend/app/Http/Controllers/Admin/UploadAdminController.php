<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class UploadAdminController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:png,jpg,jpeg,webp,svg', 'max:4096'],
            'folder' => ['nullable', 'string', 'in:hero,players,news,sponsors,backers,products,general'],
        ]);

        $folder = $request->input('folder', 'general');
        $path = $request->file('file')->store("uploads/{$folder}", 'public');
        $url = Storage::disk('public')->url($path);

        return response()->json([
            'data' => [
                'url' => $url,
                'path' => $path,
            ],
        ], 201);
    }
}
