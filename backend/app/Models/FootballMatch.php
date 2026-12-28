<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * A Dhangadhi FC match. Named FootballMatch because "match" is a PHP keyword.
 */
class FootballMatch extends Model
{
    protected $table = 'matches';

    public $timestamps = false;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'opponent',
        'is_home',
        'kickoff_at',
        'venue',
        'status',
        'score_dhangadhi',
        'score_opponent',
        'stream_url',
        'competition',
        'season',
        'is_upcoming',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'is_home' => 'boolean',
            'kickoff_at' => 'datetime',
            'score_dhangadhi' => 'integer',
            'score_opponent' => 'integer',
            'season' => 'integer',
            'is_upcoming' => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
