<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderEvent;
use App\Models\PaymentTransaction;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderAdminController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Order::with(['items', 'events', 'payments'])->orderByDesc('created_at');

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        return response()->json([
            'data' => $query->get()->map(fn (Order $order): array => $this->serializeOrder($order))->all(),
        ]);
    }

    public function show(Order $order): JsonResponse
    {
        return response()->json([
            'data' => $this->serializeOrder($order->load(['items', 'events', 'payments'])),
        ]);
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', 'in:pending,processing,shipped,delivered,cancelled'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $order->update(['status' => $validated['status']]);

        OrderEvent::create([
            'order_id' => $order->id,
            'status' => $validated['status'],
            'message' => $validated['note'] ?? "Order marked as {$validated['status']}.",
            'occurred_at' => CarbonImmutable::now('UTC'),
        ]);

        return response()->json([
            'data' => $this->serializeOrder($order->fresh()->load(['items', 'events', 'payments'])),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeOrder(Order $order): array
    {
        $payments = $order->payments->map(fn (PaymentTransaction $payment): array => [
            'id' => $payment->id,
            'gateway' => $payment->gateway,
            'reference' => $payment->reference,
            'provider_reference' => $payment->provider_reference,
            'amount' => (int) $payment->amount,
            'status' => $payment->status,
            'verified_at' => $payment->verified_at?->toIso8601String(),
        ])->all();

        $latestPayment = $payments === [] ? null : $payments[count($payments) - 1];

        return [
            'id' => $order->id,
            'order_number' => $order->order_number,
            'status' => $order->status,
            'payment_method' => $order->payment_method,
            'payment_status' => $order->payment_status,
            'payment_is_demo' => (bool) $order->payment_is_demo,
            'customer_name' => $order->customer_full_name,
            'customer_email' => $order->customer_email,
            'customer_phone' => $order->customer_phone,
            'subtotal' => (int) $order->subtotal,
            'delivery_fee' => (int) $order->delivery_fee,
            'total_npr' => (int) $order->total,
            'delivery_zone' => $order->delivery_zone,
            'items_count' => (int) $order->items->sum('quantity'),
            'payment_reference' => $latestPayment['reference'] ?? null,
            'provider_reference' => $latestPayment['provider_reference'] ?? null,
            'payments' => $payments,
            'created_at' => $order->created_at?->toIso8601String(),
            'updated_at' => $order->updated_at?->toIso8601String(),
        ];
    }
}
