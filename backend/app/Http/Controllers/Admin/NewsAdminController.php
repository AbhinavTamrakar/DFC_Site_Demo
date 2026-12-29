<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\NewsArticle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class NewsAdminController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => NewsArticle::orderByDesc('published_at')->orderByDesc('id')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', 'unique:news_articles,slug'],
            'category' => ['required', 'string', 'max:100'],
            'excerpt' => ['required', 'string'],
            'content' => ['required', 'string'],
            'author' => ['nullable', 'string', 'max:255'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'published_at' => ['nullable', 'date'],
        ]);

        $validated['slug'] = $validated['slug'] ?? Str::slug($validated['title']);
        $article = NewsArticle::create($validated);

        return response()->json(['data' => $article], 201);
    }

    public function update(Request $request, NewsArticle $newsArticle): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'slug' => ['sometimes', 'string', 'max:255', 'unique:news_articles,slug,' . $newsArticle->id],
            'category' => ['sometimes', 'string', 'max:100'],
            'excerpt' => ['sometimes', 'string'],
            'content' => ['sometimes', 'string'],
            'author' => ['nullable', 'string', 'max:255'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'published_at' => ['nullable', 'date'],
        ]);

        $newsArticle->update($validated);

        return response()->json(['data' => $newsArticle->fresh()]);
    }

    public function destroy(NewsArticle $newsArticle): JsonResponse
    {
        $newsArticle->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }
}
