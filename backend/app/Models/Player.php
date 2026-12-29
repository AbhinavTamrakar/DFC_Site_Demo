<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Player extends Model
{
    public $timestamps = false;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'slug',
        'name',
        'role',
        'position',
        'birth_year',
        'birthplace',
        'sort_order',
        'image_url',
    ];

    protected function casts(): array
    {
        return [
            'birth_year' => 'integer',
            'sort_order' => 'integer',
        ];
    }
}
