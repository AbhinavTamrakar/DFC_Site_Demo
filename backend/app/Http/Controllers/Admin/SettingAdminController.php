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
        $settings = SiteSetting::first() ?? new SiteSetting([
            'social_links' => [
                'facebook' => '',
                'instagram' => '',
                'twitter' => '',
                'youtube' => '',
                'tiktok' => '',
            ],
        ]);

        return response()->json(['data' => $settings]);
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
            'social_links.facebook' => ['nullable', 'string', 'max:500'],
            'social_links.instagram' => ['nullable', 'string', 'max:500'],
            'social_links.twitter' => ['nullable', 'string', 'max:500'],
            'social_links.youtube' => ['nullable', 'string', 'max:500'],
            'social_links.tiktok' => ['nullable', 'string', 'max:500'],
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
