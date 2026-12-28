<?php

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Http\Resources\NewsArticleResource;
use App\Http\Resources\NewsSummaryResource;
use App\Models\NewsArticle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NewsController extends Controller
{
    private const CATEGORIES = ['Club', 'Squad', 'Matchday', 'Store'];

    public function index(Request $request): JsonResponse
    {
        $category = $request->query('category');

        // Category matching is case-sensitive. Reject unknown values with an
        // empty list rather than letting a case-insensitive collation match.
        if ($category !== null && $category !== '' && $category !== 'all') {
            if (! is_string($category) || ! in_array($category, self::CATEGORIES, true)) {
                return response()->json(['data' => []]);
            }
        }

        $query = NewsArticle::query();

        if (is_string($category) && $category !== '' && $category !== 'all') {
            $query->where('category', $category);
        }

        $articles = $query
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'data' => NewsSummaryResource::collection($articles)->resolve($request),
        ]);
    }

    public function show(Request $request, string $slug): JsonResponse
    {
        $article = NewsArticle::query()->where('slug', $slug)->first();

        // MySQL collations compare case-insensitively; keep slug lookup exact.
        if (! $article instanceof NewsArticle || $article->slug !== $slug) {
            throw ApiException::notFound('We could not find that story.');
        }

        return response()->json([
            'data' => (new NewsArticleResource($article))->resolve($request),
        ]);
    }
}
