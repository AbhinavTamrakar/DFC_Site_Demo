<?php

namespace App\Http\Controllers;

use App\Services\CartQuoteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function __construct(private readonly CartQuoteService $quotes) {}

    public function quote(Request $request): JsonResponse
    {
        $input = $request->json()->all();

        return response()->json([
            'data' => $this->quotes->quote(
                $input['items'] ?? null,
                $input['deliveryZone'] ?? null,
            ),
        ]);
    }
}
