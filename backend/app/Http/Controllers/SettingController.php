<?php

namespace App\Http\Controllers;

use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;

class SettingController extends Controller
{
    private const SOCIAL_PLATFORMS = ['facebook', 'instagram', 'twitter', 'youtube', 'tiktok'];

    public function show(): JsonResponse
    {
        $settings = SiteSetting::query()->first();
        $savedSocial = is_array($settings?->social_links) ? $settings->social_links : [];

        $socialLinks = [];
        foreach (self::SOCIAL_PLATFORMS as $platform) {
            $value = $savedSocial[$platform] ?? '';
            $socialLinks[$platform] = is_string($value) ? trim($value) : '';
        }

        return response()->json([
            'data' => [
                'logoUrl' => $settings?->logo_url,
                'faviconUrl' => $settings?->favicon_url,
                'socialLinks' => $socialLinks,
                'updatedAt' => $settings?->updated_at?->toIso8601String(),
            ],
        ]);
    }
}
