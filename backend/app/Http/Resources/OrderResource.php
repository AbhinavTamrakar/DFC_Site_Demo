<?php

namespace App\Http\Resources;

use App\Models\Order;
use App\Models\OrderEvent;
use App\Models\OrderItem;
use App\Support\Dates;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Order */
class OrderResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'orderNumber' => $this->order_number,
            'status' => $this->status,
            'paymentMethod' => $this->payment_method,
            'paymentStatus' => $this->payment_status,
            'paymentIsDemo' => (bool) $this->payment_is_demo,
            'items' => $this->items->map(fn (OrderItem $item): array => [
                'productId' => $item->product_id,
                'slug' => $item->product_slug,
                'name' => $item->product_name,
                'imageUrl' => $item->image_url,
                'size' => $item->size,
                'quantity' => (int) $item->quantity,
                'unitPrice' => (int) $item->unit_price,
                'lineTotal' => (int) $item->line_total,
            ])->all(),
            'itemCount' => (int) $this->items->sum('quantity'),
            'subtotal' => (int) $this->subtotal,
            'deliveryFee' => (int) $this->delivery_fee,
            'total' => (int) $this->total,
            'currency' => $this->currency,
            'customer' => array_filter([
                'fullName' => $this->customer_full_name,
                'phone' => $this->customer_phone,
                'email' => $this->customer_email,
            ], fn ($value) => $value !== null && $value !== ''),
            'address' => array_filter([
                'province' => $this->province,
                'district' => $this->district,
                'city' => $this->city,
                'area' => $this->area,
                'landmark' => $this->landmark,
            ], fn ($value) => $value !== null && $value !== ''),
            'deliveryZone' => $this->delivery_zone,
            'placedAt' => Dates::utcIso($this->created_at),
            'updatedAt' => Dates::utcIso($this->updated_at),
            'events' => $this->events->map(fn (OrderEvent $event): array => [
                'status' => $event->status,
                'message' => $event->message,
                'occurredAt' => Dates::utcIso($event->occurred_at),
            ])->all(),
        ];
    }
}
