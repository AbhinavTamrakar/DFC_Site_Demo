<?php

namespace App\Http\Resources;

use App\Models\Player;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Player */
class PlayerResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $player = [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'role' => $this->role,
        ];

        if ($this->position !== null && $this->position !== '') {
            $player['position'] = $this->position;
        }

        if ($this->birth_year !== null) {
            $player['birthYear'] = (int) $this->birth_year;
        }

        if ($this->birthplace !== null && $this->birthplace !== '') {
            $player['birthplace'] = $this->birthplace;
        }

        if ($this->image_url !== null && $this->image_url !== '') {
            $player['image_url'] = $this->image_url;
        }

        return $player;
    }
}
