<?php

namespace App\Http\Resources;

use App\Models\ClubBacker;
use App\Models\ClubHonour;
use App\Models\ClubMilestone;
use App\Models\ClubProfile;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ClubProfile */
class ClubResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'name' => $this->name,
            'shortName' => $this->short_name,
            'city' => $this->city,
            'province' => $this->province,
            'country' => $this->country,
            'foundedYear' => (int) $this->founded_year,
            'founder' => $this->founder,
            'unveiledBy' => $this->unveiled_by,
            'homeGround' => $this->home_ground,
            'homeGroundStatus' => $this->home_ground_status,
            'colours' => $this->colours ?? [],
            'instagramUrl' => $this->instagram_url,
            'currentCompetition' => $this->current_competition,
            'leagueTitles' => (int) $this->league_titles,
            'leagueTitleStatus' => $this->league_title_status,
            'summary' => $this->summary,
            'hero_image_url' => $this->hero_image_url,
            'story' => $this->story ?? [],
            'milestones' => $this->milestones->map(function (ClubMilestone $milestone): array {
                $item = [
                    'year' => $milestone->year,
                    'title' => $milestone->title,
                    'description' => $milestone->description,
                ];

                if ($milestone->emphasis) {
                    $item['emphasis'] = true;
                }

                return $item;
            })->all(),
            'honours' => $this->honours->map(fn (ClubHonour $honour): array => [
                'competition' => $honour->competition,
                'result' => $honour->result,
                'years' => $honour->years ?? [],
                'note' => $honour->note,
                'isTitle' => (bool) $honour->is_title,
            ])->all(),
            'backers' => $this->backers->map(function (ClubBacker $backer): array {
                $item = [
                    'name' => $backer->name,
                    'relationship' => $backer->relationship,
                ];

                if ($backer->since !== null && $backer->since !== '') {
                    $item['since'] = $backer->since;
                }

                $item['description'] = $backer->description;
                if ($backer->image_url !== null && $backer->image_url !== '') {
                    $item['image_url'] = $backer->image_url;
                }

                return $item;
            })->all(),
            'sponsors' => $this->sponsors->map(fn ($sponsor): array => [
                'name' => $sponsor->name,
                'tier' => $sponsor->tier,
                'image_url' => $sponsor->image_url,
            ])->values()->all(),
        ];
    }
}
