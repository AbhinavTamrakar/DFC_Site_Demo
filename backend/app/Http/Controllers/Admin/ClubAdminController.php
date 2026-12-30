<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ClubBacker;
use App\Models\ClubHonour;
use App\Models\ClubMilestone;
use App\Models\ClubProfile;
use App\Models\Sponsor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClubAdminController extends Controller
{
    public function show(): JsonResponse
    {
        return response()->json([
            'data' => [
                'profile' => ClubProfile::first(),
                'honours' => ClubHonour::orderBy('id')->get(),
                'milestones' => ClubMilestone::orderBy('id')->get(),
                'backers' => ClubBacker::orderBy('id')->get(),
                'sponsors' => Sponsor::orderBy('id')->get(),
            ],
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $profile = ClubProfile::first();
        $data = $request->all();

        if ($profile) {
            $profile->update($data);
        } else {
            $profile = ClubProfile::create($data);
        }

        return response()->json(['data' => $profile->fresh()]);
    }

    public function storeHonour(Request $request): JsonResponse
    {
        $data = $request->all();
        $data['club_profile_id'] = $data['club_profile_id'] ?? ClubProfile::firstOrFail()->id;
        $data['note'] = $data['note'] ?? '';
        $honour = ClubHonour::create($data);

        return response()->json(['data' => $honour], 201);
    }

    public function updateHonour(Request $request, ClubHonour $honour): JsonResponse
    {
        $honour->update($request->all());

        return response()->json(['data' => $honour->fresh()]);
    }

    public function destroyHonour(ClubHonour $honour): JsonResponse
    {
        $honour->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function storeMilestone(Request $request): JsonResponse
    {
        $data = $request->all();
        $data['club_profile_id'] = $data['club_profile_id'] ?? ClubProfile::firstOrFail()->id;
        $data['description'] = $data['description'] ?? '';
        $milestone = ClubMilestone::create($data);

        return response()->json(['data' => $milestone], 201);
    }

    public function updateMilestone(Request $request, ClubMilestone $milestone): JsonResponse
    {
        $milestone->update($request->all());

        return response()->json(['data' => $milestone->fresh()]);
    }

    public function destroyMilestone(ClubMilestone $milestone): JsonResponse
    {
        $milestone->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function storeBacker(Request $request): JsonResponse
    {
        $data = $request->all();
        $data['club_profile_id'] = $data['club_profile_id'] ?? ClubProfile::firstOrFail()->id;
        $data['relationship'] = $data['relationship'] ?? $data['role'] ?? 'Owner';
        $data['description'] = $data['description'] ?? '';
        $backer = ClubBacker::create($data);

        return response()->json(['data' => $backer], 201);
    }

    public function updateBacker(Request $request, ClubBacker $backer): JsonResponse
    {
        $data = $request->all();
        if (isset($data['role']) && ! isset($data['relationship'])) {
            $data['relationship'] = $data['role'];
        }
        $backer->update($data);

        return response()->json(['data' => $backer->fresh()]);
    }

    public function destroyBacker(ClubBacker $backer): JsonResponse
    {
        $backer->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function storeSponsor(Request $request): JsonResponse
    {
        $data = $request->all();
        $data['club_profile_id'] = $data['club_profile_id'] ?? ClubProfile::firstOrFail()->id;
        $sponsor = Sponsor::create($data);

        return response()->json(['data' => $sponsor], 201);
    }

    public function updateSponsor(Request $request, Sponsor $sponsor): JsonResponse
    {
        $sponsor->update($request->all());

        return response()->json(['data' => $sponsor->fresh()]);
    }

    public function destroySponsor(Sponsor $sponsor): JsonResponse
    {
        $sponsor->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }
}
