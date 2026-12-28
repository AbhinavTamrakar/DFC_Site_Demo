<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LeagueResult extends Model
{
    public $timestamps = false;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'season',
        'competition',
        'stage',
        'opponent',
        'dhangadhi_score',
        'opponent_score',
        'outcome',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'season' => 'integer',
            'dhangadhi_score' => 'integer',
            'opponent_score' => 'integer',
            'sort_order' => 'integer',
        ];
    }
}
