<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClubMilestone extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'club_profile_id',
        'year',
        'title',
        'description',
        'emphasis',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'emphasis' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function clubProfile(): BelongsTo
    {
        return $this->belongsTo(ClubProfile::class);
    }
}
