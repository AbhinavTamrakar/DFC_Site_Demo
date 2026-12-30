<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Sponsor extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'club_profile_id',
        'name',
        'tier',
        'sort_order',
        'image_url',
    ];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
        ];
    }

    public function clubProfile(): BelongsTo
    {
        return $this->belongsTo(ClubProfile::class);
    }
}
