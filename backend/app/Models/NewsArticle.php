<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NewsArticle extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'slug',
        'title',
        'excerpt',
        'category',
        'published_at',
        'is_sample',
        'image_src',
        'image_alt',
        'body',
    ];

    protected function casts(): array
    {
        return [
            'published_at' => 'datetime',
            'is_sample' => 'boolean',
            'body' => 'array',
        ];
    }
}
