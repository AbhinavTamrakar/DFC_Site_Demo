<?php

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Http\Resources\LeagueResultResource;
use App\Http\Resources\MatchResource;
use App\Models\FootballMatch;
use App\Models\LeagueResult;
use App\Models\UpcomingSchedule;
use App\Support\Dates;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MatchController extends Controller
{
    public function results(Request $request): JsonResponse
    {
        $results = LeagueResult::query()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return response()->json([
            'data' => LeagueResultResource::collection($results)->resolve($request),
        ]);
    }

    public function upcoming(Request $request): JsonResponse
    {
        $schedule = UpcomingSchedule::query()->orderBy('id')->first();

        if (! $schedule instanceof UpcomingSchedule) {
            throw ApiException::notFound('The upcoming schedule is not available yet.');
        }

        $fixtures = FootballMatch::query()
            ->where('is_upcoming', true)
            ->where('status', 'scheduled')
            ->orderBy('kickoff_at')
            ->orderBy('id')
            ->get()
            ->map(fn (FootballMatch $match): array => [
                'id' => $match->id,
                'competition' => $match->competition ?? $schedule->competition,
                'season' => (int) ($match->season ?? $schedule->season),
                'opponent' => $match->opponent,
                'kickoff' => Dates::utcIso($match->kickoff_at),
                'venue' => $match->venue,
                'status' => 'scheduled',
            ])
            ->values()
            ->all();

        return response()->json([
            'data' => [
                'competition' => $schedule->competition,
                'season' => (int) $schedule->season,
                'status' => $fixtures === [] ? $schedule->status : 'scheduled',
                'message' => $schedule->message,
                'fixtures' => $fixtures,
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $matches = FootballMatch::query()
            ->orderBy('kickoff_at')
            ->orderBy('id')
            ->get();

        return response()->json([
            'data' => MatchResource::collection($matches)->resolve($request),
        ]);
    }
}
