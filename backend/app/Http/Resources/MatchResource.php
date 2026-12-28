<?php

namespace App\Http\Resources;

use App\Models\FootballMatch;
use App\Support\Dates;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin FootballMatch */
class MatchResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $match = [
            'id' => $this->id,
            'opponent' => $this->opponent,
            'isHome' => (bool) $this->is_home,
            'kickoffAt' => Dates::nepalIso($this->kickoff_at),
            'venue' => $this->venue,
            'status' => $this->status,
        ];

        $hasScore = $this->score_dhangadhi !== null && $this->score_opponent !== null;
        if ($hasScore && in_array($this->status, ['live', 'finished'], true)) {
            $match['score'] = [
                'dhangadhi' => (int) $this->score_dhangadhi,
                'opponent' => (int) $this->score_opponent,
            ];
        }

        $streamUrl = $this->safeHttpUrl($this->stream_url);
        if ($streamUrl !== null) {
            $match['streamUrl'] = $streamUrl;
        }

        return $match;
    }

    private function safeHttpUrl(?string $value): ?string
    {
        $url = trim((string) $value);

        if ($url === '' || filter_var($url, FILTER_VALIDATE_URL) === false) {
            return null;
        }

        $scheme = strtolower((string) parse_url($url, PHP_URL_SCHEME));
        $host = parse_url($url, PHP_URL_HOST);

        if (! in_array($scheme, ['http', 'https'], true) || ! is_string($host) || $host === '') {
            return null;
        }

        return $url;
    }
}
