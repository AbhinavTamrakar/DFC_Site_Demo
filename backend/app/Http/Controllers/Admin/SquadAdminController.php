<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Player;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SquadAdminController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => Player::orderBy('sort_order')->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'role' => ['required', 'string', 'max:32'],
            'position' => ['nullable', 'string', 'max:64'],
            'birth_year' => ['nullable', 'integer', 'min:1950', 'max:2015'],
            'birthplace' => ['nullable', 'string', 'max:160'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'image_url' => ['nullable', 'string', 'max:500'],
        ]);

        $slug = Str::slug($validated['name']);
        $id = $slug . '-' . Str::random(4);

        $player = Player::create([
            'id' => $id,
            'slug' => $slug . '-' . Str::random(4),
            'name' => $validated['name'],
            'role' => $validated['role'],
            'position' => $validated['position'] ?? null,
            'birth_year' => $validated['birth_year'] ?? null,
            'birthplace' => $validated['birthplace'] ?? null,
            'sort_order' => $validated['sort_order'] ?? 0,
            'image_url' => $validated['image_url'] ?? null,
        ]);

        return response()->json(['data' => $player], 201);
    }

    public function update(Request $request, Player $player): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:160'],
            'role' => ['sometimes', 'string', 'max:32'],
            'position' => ['nullable', 'string', 'max:64'],
            'birth_year' => ['nullable', 'integer', 'min:1950', 'max:2015'],
            'birthplace' => ['nullable', 'string', 'max:160'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'image_url' => ['nullable', 'string', 'max:500'],
        ]);

        $player->update($validated);

        return response()->json(['data' => $player->fresh()]);
    }

    public function destroy(Player $player): JsonResponse
    {
        $player->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }
}
