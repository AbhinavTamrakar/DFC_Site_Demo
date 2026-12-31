<?php

namespace App\Http\Controllers;

use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;

class SettingController extends Controller
{
    public function show(): JsonResponse
    {
        $settings = SiteSetting::query()->first();

        return response()->json([
            'data' => [
                'logoUrl' => $settings?->logo_url,
                'faviconUrl' => $settings?->favicon_url,
                'updatedAt' => $settings?->updated_at?->toIso8601String(),
            ],
        ]);
    }
}
