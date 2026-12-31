<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class SettingAdminController extends Controller
{
    public function show(): JsonResponse
    {
        $settings = SiteSetting::first();

        return response()->json([
            'data' => [
                'id' => $settings?->id,
                'logo_url' => $settings?->logo_url,
                'favicon_url' => $settings?->favicon_url,
                'contact_email' => $settings?->contact_email,
                'contact_phone' => $settings?->contact_phone,
                'contact_address' => $settings?->contact_address,
                'social_links' => $settings?->social_links ?? [
                    'facebook' => '',
                    'instagram' => '',
                    'twitter' => '',
                    'youtube' => '',
                    'tiktok' => '',
                ],
                'created_at' => $settings?->created_at?->toIso8601String(),
                'updated_at' => $settings?->updated_at?->toIso8601String(),
            ],
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'logo_url' => ['nullable', 'string', 'max:500'],
            'favicon_url' => ['nullable', 'string', 'max:500'],
            'contact_email' => ['nullable', 'email', 'max:255'],
            'contact_phone' => ['nullable', 'string', 'max:100'],
            'contact_address' => ['nullable', 'string', 'max:500'],
            'social_links' => ['nullable', 'array'],
            'social_links.facebook' => ['nullable', 'string', 'max:500', 'url:http,https'],
            'social_links.instagram' => ['nullable', 'string', 'max:500', 'url:http,https'],
            'social_links.twitter' => ['nullable', 'string', 'max:500', 'url:http,https'],
            'social_links.youtube' => ['nullable', 'string', 'max:500', 'url:http,https'],
            'social_links.tiktok' => ['nullable', 'string', 'max:500', 'url:http,https'],
        ]);

        $settings = SiteSetting::first();
        if ($settings) {
            $settings->update($validated);
        } else {
            $settings = SiteSetting::create($validated);
        }

        return response()->json(['data' => $settings->fresh()]);
    }

    public function upload(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:png,jpg,jpeg,svg,webp,ico', 'max:2048'],
            'type' => ['required', 'in:logo,favicon'],
        ]);

        $path = $request->file('file')->store('settings', 'public');
        $url = Storage::disk('public')->url($path);

        $settings = SiteSetting::first() ?? SiteSetting::create([]);
        $field = $request->input('type') === 'favicon' ? 'favicon_url' : 'logo_url';
        $settings->update([$field => $url]);

        return response()->json([
            'data' => [
                'url' => $url,
                'field' => $field,
                'settings' => $settings->fresh(),
            ],
        ]);
    }
}
