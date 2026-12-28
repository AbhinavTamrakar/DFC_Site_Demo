<?php

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Http\Resources\ClubResource;
use App\Models\ClubProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClubController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $profile = ClubProfile::query()
            ->with(['milestones', 'honours', 'backers', 'sponsors'])
            ->orderBy('id')
            ->first();

        if (! $profile instanceof ClubProfile) {
            throw ApiException::notFound('We could not find the club profile.');
        }

        return response()->json([
            'data' => ClubResource::make($profile)->resolve($request),
        ]);
    }
}
