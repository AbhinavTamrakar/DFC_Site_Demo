<?php

namespace App\Http\Controllers\Admin;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ProductAdminController extends Controller
{
    private const CATEGORIES = ['jerseys', 'fanwear', 'accessories'];

    private const SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'One Size'];

    private const DEFAULT_IMAGE_URL = '/images/jersey.png';

    private const DEFAULT_CURRENCY = 'NPR';

    public function index(): JsonResponse
    {
        return response()->json([
            'data' => $this->orderedProducts(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->normalizeSlugInput($request);
        $validated = $request->validate($this->rules());

        $name = trim((string) $validated['name']);
        $slug = $this->cleanString($validated['slug'] ?? null)
            ?? $this->uniqueSlug($this->slugFromName($name));

        $product = Product::create([
            'id' => $this->uniqueId('prod-'.$slug),
            'slug' => $slug,
            'name' => $name,
            'category' => $validated['category'],
            'price' => (int) $validated['price'],
            'currency' => $validated['currency'] ?? self::DEFAULT_CURRENCY,
            'image_url' => $this->cleanString($validated['image_url'] ?? null) ?? self::DEFAULT_IMAGE_URL,
            'image_alt' => $this->cleanString($validated['image_alt'] ?? null) ?? $name,
            'description' => trim((string) ($validated['description'] ?? '')),
            'badge' => $this->cleanString($validated['badge'] ?? null),
            'details' => $this->normalizeDetails($validated['details'] ?? []),
            'sizes' => $this->normalizeSizes($validated['sizes'] ?? null),
            'stock' => (int) $validated['stock'],
            'featured' => (bool) ($validated['featured'] ?? false),
            'sort_order' => array_key_exists('sort_order', $validated)
                ? (int) $validated['sort_order']
                : $this->nextSortOrder(),
        ]);

        return response()->json(['data' => $product], 201);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $this->normalizeSlugInput($request);
        $validated = $request->validate($this->rules($product->id));

        $data = [];

        if (array_key_exists('name', $validated)) {
            $data['name'] = trim((string) $validated['name']);
        }
        if (array_key_exists('category', $validated)) {
            $data['category'] = $validated['category'];
        }
        if (array_key_exists('price', $validated)) {
            $data['price'] = (int) $validated['price'];
        }
        if (array_key_exists('stock', $validated)) {
            $data['stock'] = (int) $validated['stock'];
        }
        if (array_key_exists('currency', $validated)) {
            $data['currency'] = $validated['currency'];
        }
        if (array_key_exists('description', $validated)) {
            $data['description'] = trim((string) ($validated['description'] ?? ''));
        }
        if (array_key_exists('badge', $validated)) {
            $data['badge'] = $this->cleanString($validated['badge']);
        }
        if (array_key_exists('details', $validated)) {
            $data['details'] = $this->normalizeDetails($validated['details'] ?? []);
        }
        if (array_key_exists('sizes', $validated)) {
            $data['sizes'] = $this->normalizeSizes($validated['sizes']);
        }
        if (array_key_exists('featured', $validated)) {
            $data['featured'] = (bool) $validated['featured'];
        }
        if (array_key_exists('sort_order', $validated)) {
            $data['sort_order'] = (int) $validated['sort_order'];
        }
        if (array_key_exists('slug', $validated)) {
            $slug = $this->cleanString($validated['slug']);
            $data['slug'] = $slug !== null
                ? $slug
                : $this->uniqueSlug($this->slugFromName((string) ($validated['name'] ?? $product->name)), $product->id);
        }
        if (array_key_exists('image_url', $validated)) {
            $data['image_url'] = $this->cleanString($validated['image_url']) ?? self::DEFAULT_IMAGE_URL;
        }
        if (array_key_exists('image_alt', $validated)) {
            $data['image_alt'] = $this->cleanString($validated['image_alt'])
                ?? trim((string) ($validated['name'] ?? $product->name));
        }

        $product->update($data);

        return response()->json(['data' => $product->fresh()]);
    }

    public function import(Request $request): JsonResponse
    {
        $request->validate([
            'products' => ['required', 'array', 'min:1', 'max:500'],
        ]);

        $rows = $request->input('products');
        $errors = [];
        $seenIds = [];
        $seenSlugs = [];
        $prepared = [];

        foreach ($rows as $index => $row) {
            $rowNumber = is_array($row) && isset($row['row']) && is_numeric($row['row'])
                ? (int) $row['row']
                : $index + 2;

            if (! is_array($row)) {
                $errors[] = ['row' => $rowNumber, 'message' => 'Row must be an object.'];

                continue;
            }

            unset($row['row']);
            if (array_key_exists('slug', $row) && is_string($row['slug'])) {
                $row['slug'] = $this->normalizeSlugString($row['slug']);
            }
            if (array_key_exists('id', $row)) {
                $row['id'] = is_string($row['id']) ? trim($row['id']) : null;
            }

            $validator = Validator::make($row, $this->importRules());
            if ($validator->fails()) {
                $errors[] = [
                    'row' => $rowNumber,
                    'message' => implode('; ', $validator->errors()->all()),
                ];

                continue;
            }

            $validated = $validator->validated();
            $name = trim((string) $validated['name']);
            $slug = $this->cleanString($validated['slug'] ?? null);
            $explicitId = $this->cleanString($validated['id'] ?? null);

            if ($explicitId !== null) {
                if (! preg_match('/^[a-z0-9][a-z0-9-]{0,63}$/', $explicitId)) {
                    $errors[] = [
                        'row' => $rowNumber,
                        'message' => 'id may only contain lowercase letters, numbers and hyphens (max 64 characters).',
                    ];

                    continue;
                }
                if (isset($seenIds[$explicitId])) {
                    $errors[] = ['row' => $rowNumber, 'message' => 'Duplicate id "'.$explicitId.'" in this file.'];

                    continue;
                }
                $seenIds[$explicitId] = true;
            }

            if ($slug !== null) {
                if (isset($seenSlugs[$slug])) {
                    $errors[] = ['row' => $rowNumber, 'message' => 'Duplicate slug "'.$slug.'" in this file.'];

                    continue;
                }
                $seenSlugs[$slug] = true;
            }

            $target = $explicitId !== null ? Product::query()->find($explicitId) : null;
            if ($explicitId === null && $slug !== null) {
                $target = Product::query()->where('slug', $slug)->first();
            }

            if ($slug !== null) {
                $slugOwner = Product::query()->where('slug', $slug)->first();
                if ($slugOwner !== null && ($target === null || $slugOwner->id !== $target->id)) {
                    $errors[] = [
                        'row' => $rowNumber,
                        'message' => 'slug "'.$slug.'" already belongs to another product.',
                    ];

                    continue;
                }
            }

            $data = [
                'name' => $name,
                'category' => $validated['category'],
                'price' => (int) $validated['price'],
                'stock' => (int) $validated['stock'],
            ];

            if (array_key_exists('currency', $validated)) {
                $data['currency'] = $validated['currency'];
            }
            if (array_key_exists('description', $validated)) {
                $data['description'] = trim((string) ($validated['description'] ?? ''));
            }
            if (array_key_exists('badge', $validated)) {
                $data['badge'] = $this->cleanString($validated['badge']);
            }
            if (array_key_exists('image_url', $validated)) {
                $data['image_url'] = $this->cleanString($validated['image_url']);
            }
            if (array_key_exists('image_alt', $validated)) {
                $data['image_alt'] = $this->cleanString($validated['image_alt']);
            }
            if (array_key_exists('details', $validated)) {
                $data['details'] = $this->normalizeDetails($validated['details'] ?? []);
            }
            if (array_key_exists('sizes', $validated)) {
                $data['sizes'] = $this->normalizeSizes($validated['sizes']);
            }
            if (array_key_exists('featured', $validated)) {
                $data['featured'] = (bool) $validated['featured'];
            }
            if (array_key_exists('sort_order', $validated)) {
                $data['sort_order'] = (int) $validated['sort_order'];
            }
            if ($slug !== null) {
                $data['slug'] = $slug;
            }

            $prepared[] = [
                'target' => $target,
                'id' => $explicitId,
                'data' => $data,
            ];
        }

        if ($errors !== []) {
            throw new ApiException(
                422,
                'validation_failed',
                'Please fix the errors in the CSV file and try again.',
                ['errors' => $errors],
            );
        }

        $created = 0;
        $updated = 0;

        DB::transaction(function () use ($prepared, &$created, &$updated): void {
            foreach ($prepared as $item) {
                /** @var Product|null $target */
                $target = $item['target'];
                $data = $item['data'];

                if ($target !== null) {
                    if (array_key_exists('image_url', $data) && $data['image_url'] === null) {
                        $data['image_url'] = self::DEFAULT_IMAGE_URL;
                    }
                    if (array_key_exists('image_alt', $data) && $data['image_alt'] === null) {
                        $data['image_alt'] = (string) ($data['name'] ?? $target->name);
                    }
                    if (array_key_exists('slug', $data) && $data['slug'] === null) {
                        $data['slug'] = $this->uniqueSlug(
                            $this->slugFromName((string) ($data['name'] ?? $target->name)),
                            $target->id,
                        );
                    }

                    $target->update($data);
                    $updated++;

                    continue;
                }

                $slug = $data['slug'] ?? $this->uniqueSlug($this->slugFromName((string) $data['name']));
                $id = $item['id'] ?? $this->uniqueId('prod-'.$slug);

                Product::create([
                    'id' => $id,
                    'slug' => $slug,
                    'name' => $data['name'],
                    'category' => $data['category'],
                    'price' => $data['price'],
                    'currency' => $data['currency'] ?? self::DEFAULT_CURRENCY,
                    'image_url' => $data['image_url'] ?? self::DEFAULT_IMAGE_URL,
                    'image_alt' => $data['image_alt'] ?? $data['name'],
                    'description' => $data['description'] ?? '',
                    'badge' => $data['badge'] ?? null,
                    'details' => $data['details'] ?? [],
                    'sizes' => $data['sizes'] ?? ['One Size'],
                    'stock' => $data['stock'],
                    'featured' => $data['featured'] ?? false,
                    'sort_order' => $data['sort_order'] ?? $this->nextSortOrder(),
                ]);
                $created++;
            }
        });

        return response()->json([
            'data' => [
                'created' => $created,
                'updated' => $updated,
                'total' => $created + $updated,
            ],
        ]);
    }

    public function destroy(Product $product): JsonResponse
    {
        $product->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function reorder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['string', 'distinct'],
        ]);

        /** @var array<int, string> $ids */
        $ids = array_values($validated['ids']);
        $existingIds = Product::query()->pluck('id')->all();

        if (count($ids) !== count($existingIds)) {
            throw ValidationException::withMessages([
                'ids' => ['Send every product id exactly once to reorder the catalog.'],
            ]);
        }

        $missing = array_values(array_diff($existingIds, $ids));
        if ($missing !== []) {
            throw ValidationException::withMessages([
                'ids' => ['Unknown product id(s): '.implode(', ', array_slice($missing, 0, 5))],
            ]);
        }

        DB::transaction(function () use ($ids): void {
            foreach ($ids as $index => $id) {
                Product::query()->whereKey($id)->update(['sort_order' => $index + 1]);
            }
        });

        return response()->json(['data' => $this->orderedProducts()]);
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(?string $ignoreId = null): array
    {
        $slugRule = Rule::unique('products', 'slug');
        if ($ignoreId !== null) {
            $slugRule->ignore($ignoreId, 'id');
        }

        $required = $ignoreId === null ? 'required' : 'sometimes';

        return [
            'name' => [$required, 'string', 'max:160'],
            'slug' => ['nullable', 'string', 'max:120', $slugRule],
            'category' => [$required, 'string', Rule::in(self::CATEGORIES)],
            'price' => [$required, 'integer', 'min:0', 'max:100000000'],
            'currency' => ['sometimes', 'string', Rule::in([self::DEFAULT_CURRENCY])],
            'stock' => [$required, 'integer', 'min:0', 'max:10000000'],
            'badge' => ['nullable', 'string', 'max:50'],
            'description' => ['nullable', 'string'],
            'image_url' => ['nullable', 'string', 'max:255'],
            'image_alt' => ['nullable', 'string', 'max:255'],
            'details' => ['nullable', 'array'],
            'details.*' => ['string', 'max:255'],
            'sizes' => ['nullable', 'array', 'min:1'],
            'sizes.*' => ['string', Rule::in(self::SIZES)],
            'featured' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:1', 'max:65535'],
        ];
    }

    /**
     * @return Collection<int, Product>
     */
    private function orderedProducts()
    {
        return Product::query()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();
    }

    /** New products go after the current last position (1 for the first product). */
    private function nextSortOrder(): int
    {
        return max(1, ((int) Product::query()->max('sort_order')) + 1);
    }

    /**
     * @return array<string, mixed>
     */
    private function importRules(): array
    {
        $rules = $this->rules();
        $rules['slug'] = ['nullable', 'string', 'max:120'];

        return $rules;
    }

    private function normalizeSlugInput(Request $request): void
    {
        if (! $request->has('slug')) {
            return;
        }

        $slug = $request->input('slug');
        $request->merge([
            'slug' => is_string($slug) ? $this->normalizeSlugString($slug) : null,
        ]);
    }

    private function normalizeSlugString(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $slug = Str::slug(trim($value));
        if ($slug === '') {
            return null;
        }

        return rtrim(substr($slug, 0, 120), '-');
    }

    private function slugFromName(string $name): string
    {
        return $this->normalizeSlugString($name) ?? 'product';
    }

    private function uniqueSlug(string $base, ?string $ignoreId = null): string
    {
        $base = rtrim(substr($base, 0, 120), '-');
        if ($base === '') {
            $base = 'product';
        }

        $candidate = $base;
        $counter = 2;

        while (true) {
            $query = Product::query()->where('slug', $candidate);
            if ($ignoreId !== null) {
                $query->where('id', '!=', $ignoreId);
            }

            if (! $query->exists()) {
                return $candidate;
            }

            $suffix = '-'.$counter;
            $candidate = rtrim(substr($base, 0, 120 - strlen($suffix)), '-').$suffix;
            $counter++;
        }
    }

    private function uniqueId(string $base): string
    {
        $base = rtrim(substr($base, 0, 64), '-');
        if ($base === '') {
            $base = 'prod-item';
        }

        $candidate = $base;
        $counter = 2;

        while (Product::query()->whereKey($candidate)->exists()) {
            $suffix = '-'.$counter;
            $candidate = rtrim(substr($base, 0, 64 - strlen($suffix)), '-').$suffix;
            $counter++;
        }

        return $candidate;
    }

    private function cleanString(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);

        return $trimmed === '' ? null : $trimmed;
    }

    /**
     * @return array<int, string>
     */
    private function normalizeDetails(mixed $details): array
    {
        if (! is_array($details)) {
            return [];
        }

        $result = [];
        foreach ($details as $detail) {
            if (! is_string($detail)) {
                continue;
            }
            $trimmed = trim($detail);
            if ($trimmed !== '') {
                $result[] = $trimmed;
            }
        }

        return array_values($result);
    }

    /**
     * @return array<int, string>
     */
    private function normalizeSizes(mixed $sizes): array
    {
        if (! is_array($sizes)) {
            return ['One Size'];
        }

        $result = [];
        foreach ($sizes as $size) {
            if (is_string($size) && in_array($size, self::SIZES, true) && ! in_array($size, $result, true)) {
                $result[] = $size;
            }
        }

        return $result === [] ? ['One Size'] : array_values($result);
    }
}
