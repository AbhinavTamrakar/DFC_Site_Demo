<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ClubProfile extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'name',
        'short_name',
        'city',
        'province',
        'country',
        'founded_year',
        'founder',
        'unveiled_by',
        'home_ground',
        'home_ground_status',
        'colours',
        'instagram_url',
        'current_competition',
        'league_titles',
        'league_title_status',
        'summary',
        'story',
        'hero_image_url',
    ];

    protected function casts(): array
    {
        return [
            'founded_year' => 'integer',
            'league_titles' => 'integer',
            'colours' => 'array',
            'story' => 'array',
        ];
    }

    public function milestones(): HasMany
    {
        return $this->hasMany(ClubMilestone::class)->orderBy('sort_order')->orderBy('id');
    }

    public function honours(): HasMany
    {
        return $this->hasMany(ClubHonour::class)->orderBy('sort_order')->orderBy('id');
    }

    public function backers(): HasMany
    {
        return $this->hasMany(ClubBacker::class)->orderBy('sort_order')->orderBy('id');
    }

    public function sponsors(): HasMany
    {
        return $this->hasMany(Sponsor::class)->orderBy('sort_order')->orderBy('id');
    }
}
