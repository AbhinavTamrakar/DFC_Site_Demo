<?php

namespace App\Http\Resources;

use App\Models\NewsArticle;
use App\Support\Dates;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin NewsArticle */
class NewsSummaryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'slug' => $this->slug,
            'title' => $this->title,
            'excerpt' => $this->excerpt,
            'category' => $this->category,
            'publishedAt' => Dates::utcIso($this->published_at),
            'isSample' => (bool) $this->is_sample,
            'image' => [
                'src' => $this->image_src,
                'alt' => $this->image_alt,
            ],
        ];
    }
}
