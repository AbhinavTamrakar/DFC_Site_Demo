<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    public $timestamps = false;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'slug',
        'name',
        'category',
        'price',
        'currency',
        'image_url',
        'image_alt',
        'description',
        'badge',
        'details',
        'sizes',
        'stock',
        'featured',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'details' => 'array',
            'sizes' => 'array',
            'stock' => 'integer',
            'featured' => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
