<?php

namespace Database\Seeders;

use App\Models\LeagueResult;
use App\Models\UpcomingSchedule;
use Illuminate\Database\Seeder;

class MatchSeeder extends Seeder
{
    public function run(): void
    {
        $results = [
            ['nsl-2025-butwal-lumbini', 2025, 'Nepal Super League', 'League stage', 'Butwal Lumbini', 4, 1, 'W'],
            ['nsl-2025-lalitpur-city', 2025, 'Nepal Super League', 'League stage', 'Lalitpur City', 0, 0, 'D'],
            ['nsl-2025-pokhara-thunders', 2025, 'Nepal Super League', 'League stage', 'Pokhara Thunders', 0, 0, 'D'],
            ['nsl-2025-kathmandu-rayzrs', 2025, 'Nepal Super League', 'League stage', 'Kathmandu Rayzrs', 3, 1, 'W'],
            ['nsl-2025-jhapa-fc', 2025, 'Nepal Super League', 'League stage', 'Jhapa FC', 1, 0, 'W'],
            ['nsl-2025-fc-chitwan', 2025, 'Nepal Super League', 'League stage', 'FC Chitwan', 1, 3, 'L'],
        ];

        $rows = [];

        foreach ($results as $index => [$id, $season, $competition, $stage, $opponent, $dhangadhiScore, $opponentScore, $outcome]) {
            $rows[] = [
                'id' => $id,
                'season' => $season,
                'competition' => $competition,
                'stage' => $stage,
                'opponent' => $opponent,
                'dhangadhi_score' => $dhangadhiScore,
                'opponent_score' => $opponentScore,
                'outcome' => $outcome,
                'sort_order' => $index + 1,
            ];
        }

        LeagueResult::query()->upsert(
            $rows,
            ['id'],
            ['season', 'competition', 'stage', 'opponent', 'dhangadhi_score', 'opponent_score', 'outcome', 'sort_order'],
        );

        UpcomingSchedule::query()->updateOrCreate(
            ['id' => 1],
            [
                'competition' => 'Nepal Football League (NFL)',
                'season' => 2027,
                'status' => 'to_be_announced',
                'message' => 'Dhangadhi FC are preparing for the Nepal Football League (NFL) 2027. The fixture list will be published here once it is announced.',
            ],
        );

        // No NFL 2027 fixtures are confirmed yet, so `matches` intentionally stays
        // empty. When fixtures are confirmed, insert rows with UTC `kickoff_at`
        // values and `is_upcoming = true` for scheduled fixtures, or set the
        // upcoming schedule status to "scheduled" with the same fixtures.
    }
}
