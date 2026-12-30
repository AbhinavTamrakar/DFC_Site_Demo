<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\FootballMatch;
use App\Models\LeagueResult;
use App\Models\UpcomingSchedule;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class MatchAdminController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => FootballMatch::orderByDesc('kickoff_at')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->all();
        $data['id'] = $data['id'] ?? (Str::slug($data['opponent'] ?? 'match').'-'.Str::random(4));
        $data['kickoff_at'] = ! empty($data['kickoff_at']) ? $data['kickoff_at'] : now();
        $data['venue'] = ! empty($data['venue']) ? $data['venue'] : 'TBD';
        $data['status'] = ! empty($data['status']) ? $data['status'] : 'scheduled';

        $match = FootballMatch::create($data);

        return response()->json(['data' => $match], 201);
    }

    public function update(Request $request, FootballMatch $footballMatch): JsonResponse
    {
        $footballMatch->update($request->all());

        return response()->json(['data' => $footballMatch->fresh()]);
    }

    public function destroy(FootballMatch $footballMatch): JsonResponse
    {
        $footballMatch->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function indexSchedules(): JsonResponse
    {
        return response()->json([
            'data' => UpcomingSchedule::orderBy('id')->get(),
        ]);
    }

    public function storeSchedule(Request $request): JsonResponse
    {
        $data = [
            'competition' => $request->input('competition') ?: 'Nepal Football League',
            'season' => (int) ($request->input('season') ?: 2027),
            'status' => (string) ($request->input('status') ?? $request->input('status_label') ?? 'Fixtures TBA'),
            'message' => (string) ($request->input('message') ?? $request->input('notes') ?? ''),
        ];

        $schedule = UpcomingSchedule::create($data);

        return response()->json(['data' => $schedule], 201);
    }

    public function updateSchedule(Request $request, UpcomingSchedule $upcomingSchedule): JsonResponse
    {
        $data = array_filter([
            'competition' => $request->input('competition'),
            'season' => $request->has('season') ? (int) $request->input('season') : null,
            'status' => $request->input('status') ?? $request->input('status_label'),
            'message' => $request->input('message') ?? $request->input('notes'),
        ], fn ($v) => $v !== null);

        $upcomingSchedule->update($data);

        return response()->json(['data' => $upcomingSchedule->fresh()]);
    }

    public function destroySchedule(UpcomingSchedule $upcomingSchedule): JsonResponse
    {
        $upcomingSchedule->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function indexResults(): JsonResponse
    {
        return response()->json([
            'data' => LeagueResult::orderBy('sort_order')->orderByDesc('season')->get(),
        ]);
    }

    public function storeResult(Request $request): JsonResponse
    {
        [$dhangadhiScore, $opponentScore] = $this->parseScore($request);

        $result = LeagueResult::create([
            'id' => $request->input('id') ?? (Str::slug($request->input('opponent', 'result')).'-'.Str::random(4)),
            'season' => (int) $request->input('season', 2025),
            'competition' => $request->input('competition', 'Nepal Super League'),
            'stage' => $request->input('stage', 'League Stage'),
            'opponent' => $request->input('opponent'),
            'dhangadhi_score' => $dhangadhiScore,
            'opponent_score' => $opponentScore,
            'outcome' => strtoupper(substr((string) $request->input('outcome', 'W'), 0, 1)),
            'sort_order' => (int) $request->input('sort_order', 0),
        ]);

        return response()->json(['data' => $result], 201);
    }

    public function updateResult(Request $request, LeagueResult $leagueResult): JsonResponse
    {
        $data = $request->only(['season', 'competition', 'stage', 'opponent', 'outcome', 'sort_order']);
        if ($request->has('score') || $request->has('dhangadhi_score')) {
            [$dhangadhiScore, $opponentScore] = $this->parseScore($request);
            $data['dhangadhi_score'] = $dhangadhiScore;
            $data['opponent_score'] = $opponentScore;
        }

        $leagueResult->update($data);

        return response()->json(['data' => $leagueResult->fresh()]);
    }

    public function destroyResult(LeagueResult $leagueResult): JsonResponse
    {
        $leagueResult->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }

    private function parseScore(Request $request): array
    {
        if ($request->filled('score') && str_contains((string) $request->input('score'), '-')) {
            $parts = array_map('trim', explode('-', (string) $request->input('score')));

            return [(int) ($parts[0] ?? 0), (int) ($parts[1] ?? 0)];
        }

        return [
            (int) $request->input('dhangadhi_score', 0),
            (int) $request->input('opponent_score', 0),
        ];
    }
}
