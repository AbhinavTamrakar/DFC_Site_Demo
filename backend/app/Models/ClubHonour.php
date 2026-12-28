<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClubHonour extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'club_profile_id',
        'competition',
        'result',
        'years',
        'note',
        'is_title',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'years' => 'array',
            'is_title' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function clubProfile(): BelongsTo
    {
        return $this->belongsTo(ClubProfile::class);
    }
}
