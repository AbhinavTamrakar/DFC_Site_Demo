<?php

namespace App\Http\Controllers;

use App\Http\Resources\OrderResource;
use App\Services\OrderService;
use App\Services\Payments\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function __construct(
        private readonly OrderService $orders,
        private readonly PaymentService $payments,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $result = $this->orders->place($request->json()->all());
        $order = $result['order'];

        $data = [
            'order' => (new OrderResource($order))->resolve($request),
            'tracking' => [
                'orderNumber' => $order->order_number,
                'token' => $result['tracking_token'],
            ],
        ];

        if (in_array($order->payment_method, ['esewa', 'khalti'], true)) {
            $data['payment'] = $this->payments->start($order);
        }

        return response()->json(['data' => $data], 201);
    }

    public function track(Request $request): JsonResponse
    {
        $order = $this->orders->track($request->json()->all());

        return response()->json([
            'data' => (new OrderResource($order))->resolve($request),
        ]);
    }
}
