<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use Illuminate\Http\JsonResponse;

class ContactAdminController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => ContactMessage::orderByDesc('created_at')->get(),
        ]);
    }

    public function destroy(ContactMessage $contactMessage): JsonResponse
    {
        $contactMessage->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }
}
