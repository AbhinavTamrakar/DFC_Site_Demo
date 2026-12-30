<?php

namespace App\Http\Controllers;

use App\Models\AnalyticsEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AnalyticsController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'type' => ['required', 'string', Rule::in(['page_view'])],
            'path' => ['required', 'string', 'max:255', 'starts_with:/'],
            'visitorId' => ['required', 'string', 'max:64', 'regex:/^[A-Za-z0-9_-]{8,64}$/'],
            'referrer' => ['nullable', 'string', 'max:500'],
        ]);

        $path = $validated['path'];
        $isAdminPath = $path === '/admin' || str_starts_with($path, '/admin/');
        $referrer = is_string($validated['referrer'] ?? null) ? trim($validated['referrer']) : '';

        if (! $isAdminPath) {
            AnalyticsEvent::query()->create([
                'event_type' => $validated['type'],
                'visitor_id' => $validated['visitorId'],
                'path' => $path,
                'referrer' => $referrer === '' ? null : $referrer,
            ]);
        }

        return response()->json([
            'data' => ['recorded' => ! $isAdminPath],
        ], 201);
    }
}
