<?php

namespace App\Http\Resources;

use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Product */
class ProductResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'category' => $this->category,
            'price' => (int) $this->price,
            'currency' => $this->currency,
            'imageUrl' => $this->image_url,
            'imageAlt' => $this->image_alt,
            'description' => $this->description,
            'badge' => $this->badge,
            'details' => $this->details ?? [],
            'sizes' => $this->sizes ?? [],
            'stock' => (int) $this->stock,
            'featured' => (bool) $this->featured,
        ];
    }
}
