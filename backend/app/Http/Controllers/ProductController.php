<?php

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    private const CATEGORIES = ['jerseys', 'fanwear', 'accessories'];

    public function index(Request $request): JsonResponse
    {
        $category = $request->query('category');

        if ($category !== null && $category !== '' && $category !== 'all') {
            if (! is_string($category) || ! in_array($category, self::CATEGORIES, true)) {
                return response()->json(['data' => []]);
            }
        }

        $query = Product::query();

        if (is_string($category) && $category !== '' && $category !== 'all') {
            $query->where('category', $category);
        }

        $products = $query
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return response()->json([
            'data' => ProductResource::collection($products)->resolve($request),
        ]);
    }

    public function show(Request $request, string $slug): JsonResponse
    {
        $product = Product::query()->where('slug', $slug)->first();

        // MySQL collations compare case-insensitively; keep slug lookup exact.
        if (! $product instanceof Product || $product->slug !== $slug) {
            throw ApiException::notFound('We could not find that product.');
        }

        return response()->json([
            'data' => (new ProductResource($product))->resolve($request),
        ]);
    }
}
