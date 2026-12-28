<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UpcomingSchedule extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'competition',
        'season',
        'status',
        'message',
    ];

    protected function casts(): array
    {
        return [
            'season' => 'integer',
        ];
    }
}
