<?php

namespace App\Http\Resources;

use App\Models\LeagueResult;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin LeagueResult */
class LeagueResultResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'season' => (int) $this->season,
            'competition' => $this->competition,
            'stage' => $this->stage,
            'opponent' => $this->opponent,
            'dhangadhiScore' => (int) $this->dhangadhi_score,
            'opponentScore' => (int) $this->opponent_score,
            'outcome' => $this->outcome,
        ];
    }
}
