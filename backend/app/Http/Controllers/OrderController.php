<?php

namespace App\Http\Controllers;

use App\Http\Resources\OrderResource;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function __construct(private readonly OrderService $orders) {}

    public function store(Request $request): JsonResponse
    {
        $result = $this->orders->place($request->json()->all());
        $order = $result['order'];

        return response()->json([
            'data' => [
                'order' => (new OrderResource($order))->resolve($request),
                'tracking' => [
                    'orderNumber' => $order->order_number,
                    'token' => $result['tracking_token'],
                ],
            ],
        ], 201);
    }

    public function track(Request $request): JsonResponse
    {
        $order = $this->orders->track($request->json()->all());

        return response()->json([
            'data' => (new OrderResource($order))->resolve($request),
        ]);
    }
}
