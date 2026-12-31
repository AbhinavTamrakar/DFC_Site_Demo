<?php

namespace App\Services;

use App\Exceptions\ApiException;
use App\Models\Order;
use App\Models\Product;
use App\Services\Payments\PaymentGatewayManager;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Server-authoritative guest checkout and tracking.
 *
 * The client only sends product ids, sizes, quantities and delivery details.
 * Prices, stock, fees, totals, payment state and timeline live here.
 */
class OrderService
{
    public const PAYMENT_METHODS = ['esewa', 'khalti', 'cod'];

    public function __construct(
        private readonly CartQuoteService $quotes,
        private readonly PaymentGatewayManager $payments,
    ) {}

    /**
     * @param  array<string, mixed>  $input
     * @return array{order: Order, tracking_token: string}
     */
    public function place(array $input): array
    {
        $items = $input['items'] ?? null;

        if ($items === null || $items === []) {
            throw new ApiException(422, 'empty_cart', 'Your bag is empty.');
        }

        if (! is_array($items) || ! array_is_list($items) || $items === []) {
            throw new ApiException(422, 'invalid_items', 'Send the bag items as a list.');
        }

        $deliveryZone = $this->quotes->normalizeDeliveryZone($input['deliveryZone'] ?? null, required: true);

        $paymentMethod = $input['paymentMethod'] ?? null;
        if (! is_string($paymentMethod) || ! in_array($paymentMethod, self::PAYMENT_METHODS, true)) {
            throw new ApiException(422, 'invalid_payment_method', 'Choose a valid payment method.');
        }

        $isCash = $paymentMethod === 'cod';
        if (! $isCash && ! $this->payments->isAvailable($paymentMethod)) {
            throw new ApiException(
                422,
                'payment_gateway_unavailable',
                $this->payments->label($paymentMethod).' is not configured for online payments yet. Please choose Cash on Delivery.',
            );
        }

        $customer = $this->validateCustomer($input['customer'] ?? null);
        $address = $this->validateAddress($input['address'] ?? null);

        return DB::transaction(function () use ($items, $deliveryZone, $paymentMethod, $customer, $address, $isCash): array {
            // Re-price against locked product rows so concurrent checkouts cannot
            // oversell. The quote is authoritative for prices, stock and fees.
            $quote = $this->quotes->quote($items, $deliveryZone, lockProducts: true);

            if ($quote['issues'] !== []) {
                $first = $quote['issues'][0];

                throw new ApiException(422, 'cart_not_ready', (string) $first['message'], $quote['issues']);
            }

            foreach ($quote['lines'] as $line) {
                $affected = Product::query()
                    ->whereKey($line['productId'])
                    ->where('stock', '>=', $line['quantity'])
                    ->decrement('stock', $line['quantity']);

                if ($affected !== 1) {
                    throw new ApiException(
                        409,
                        'insufficient_stock',
                        "Only {$line['availableStock']} of {$line['name']} left in stock.",
                    );
                }
            }

            $now = CarbonImmutable::now('UTC');
            $orderNumber = $this->generateOrderNumber($now);
            $token = bin2hex(random_bytes(32));
            $paymentLabel = $this->payments->label($paymentMethod);
            $ttlDays = max(1, (int) config('commerce.tracking_token_ttl_days', 30));

            $order = Order::query()->create([
                'order_number' => $orderNumber,
                'status' => $isCash ? 'confirmed' : 'pending',
                'payment_method' => $paymentMethod,
                'payment_status' => $isCash ? 'unpaid' : 'pending',
                'payment_is_demo' => false,
                'subtotal' => (int) $quote['subtotal'],
                'delivery_fee' => (int) $quote['deliveryFee'],
                'total' => (int) $quote['total'],
                'currency' => (string) $quote['currency'],
                'customer_full_name' => $customer['fullName'],
                'customer_phone' => $customer['phone'],
                'customer_email' => $customer['email'],
                'province' => $address['province'],
                'district' => $address['district'],
                'city' => $address['city'],
                'area' => $address['area'],
                'landmark' => $address['landmark'],
                'delivery_zone' => $deliveryZone,
                'tracking_token_hash' => hash('sha256', $token),
                'tracking_token_expires_at' => $now->addDays($ttlDays),
            ]);

            $order->items()->createMany(array_map(fn (array $line): array => [
                'product_id' => $line['productId'],
                'product_slug' => $line['slug'],
                'product_name' => $line['name'],
                'image_url' => $line['imageUrl'],
                'size' => $line['size'],
                'quantity' => (int) $line['quantity'],
                'unit_price' => (int) $line['unitPrice'],
                'line_total' => (int) $line['lineTotal'],
            ], $quote['lines']));

            $events = [
                [
                    'status' => 'placed',
                    'message' => $isCash
                        ? 'Order placed. Payment will be collected in cash on delivery.'
                        : "Order placed. Awaiting {$paymentLabel} payment confirmation.",
                    'occurred_at' => $now,
                ],
            ];

            if ($isCash) {
                $events[] = [
                    'status' => 'confirmed',
                    'message' => 'Order confirmed. Cash will be collected on delivery.',
                    'occurred_at' => $now,
                ];
            }

            $order->events()->createMany($events);

            return [
                'order' => $order->load(['items', 'events']),
                'tracking_token' => $token,
            ];
        }, 3);
    }

    /**
     * Cancel an unpaid pending order and restore its reserved stock once.
     */
    public function cancelPendingPayment(int $orderId, string $paymentStatus, string $message): Order
    {
        return DB::transaction(function () use ($orderId, $paymentStatus, $message): Order {
            $order = Order::query()->whereKey($orderId)->lockForUpdate()->first();
            if (! $order instanceof Order) {
                throw new RuntimeException('Order not found while cancelling a pending payment.');
            }

            return $this->cancelPendingOrderLocked($order, $paymentStatus, $message);
        });
    }

    /**
     * Caller must hold a row lock on the order inside a transaction.
     */
    public function cancelPendingOrderLocked(Order $order, string $paymentStatus, string $message): Order
    {
        if ($order->status !== 'pending' || $order->payment_status !== 'pending') {
            return $order->load(['items', 'events']);
        }

        $order->loadMissing('items');
        foreach ($order->items as $item) {
            Product::query()->whereKey($item->product_id)->increment('stock', (int) $item->quantity);
        }

        $order->update([
            'status' => 'cancelled',
            'payment_status' => $paymentStatus,
        ]);

        $order->events()->create([
            'status' => 'cancelled',
            'message' => $message,
            'occurred_at' => CarbonImmutable::now('UTC'),
        ]);

        return $order->load(['items', 'events']);
    }

    /**
     * @param  array<string, mixed>  $input
     */
    public function track(array $input): Order
    {
        $orderNumber = is_string($input['orderNumber'] ?? null)
            ? strtoupper(trim($input['orderNumber']))
            : '';

        if ($orderNumber === '') {
            throw new ApiException(422, 'invalid_order_number', 'Enter your order number.');
        }

        $token = is_string($input['token'] ?? null) ? trim($input['token']) : '';
        $rawPhone = $input['phone'] ?? null;
        $phone = is_string($rawPhone) || is_int($rawPhone)
            ? (string) preg_replace('/\D+/', '', (string) $rawPhone)
            : '';

        if ($token === '' && $phone === '') {
            throw new ApiException(
                422,
                'tracking_details_required',
                'Enter the phone number used when the order was placed.',
            );
        }

        $order = Order::query()
            ->where('order_number', $orderNumber)
            ->with(['items', 'events'])
            ->first();

        // One generic 404 for an unknown order and for failed verification, so
        // the endpoint cannot be used to enumerate order numbers.
        $notFound = new ApiException(
            404,
            'order_not_found',
            'We could not find an order with that number. Check the order number and try again.',
        );

        if (! $order instanceof Order) {
            throw $notFound;
        }

        $tokenMatches = false;
        if ($token !== '' && is_string($order->tracking_token_hash) && $order->tracking_token_hash !== '') {
            $notExpired = $order->tracking_token_expires_at === null
                || $order->tracking_token_expires_at->isFuture();
            $tokenMatches = $notExpired
                && hash_equals($order->tracking_token_hash, hash('sha256', $token));
        }

        $phoneMatches = $phone !== '' && hash_equals((string) $order->customer_phone, $phone);

        if (! $tokenMatches && ! $phoneMatches) {
            throw $notFound;
        }

        return $order;
    }

    /**
     * @return array{fullName: string, phone: string, email: ?string}
     */
    private function validateCustomer(mixed $customer): array
    {
        if (! is_array($customer)) {
            throw new ApiException(422, 'invalid_name', 'Please enter your full name.');
        }

        $fullName = is_string($customer['fullName'] ?? null) ? trim($customer['fullName']) : '';
        if (mb_strlen($fullName) < 2 || mb_strlen($fullName) > 120) {
            throw new ApiException(422, 'invalid_name', 'Please enter your full name.');
        }

        $rawPhone = $customer['phone'] ?? null;
        $phone = is_string($rawPhone) || is_int($rawPhone)
            ? (string) preg_replace('/\D+/', '', (string) $rawPhone)
            : '';

        if (preg_match('/^9\d{9}$/', $phone) !== 1) {
            throw new ApiException(
                422,
                'invalid_phone',
                'Please enter a valid 10-digit Nepal mobile number.',
            );
        }

        $rawEmail = $customer['email'] ?? null;
        if ($rawEmail !== null && ! is_string($rawEmail)) {
            throw new ApiException(422, 'invalid_email', 'Please enter a valid email address.');
        }

        $email = is_string($rawEmail) ? trim($rawEmail) : '';
        if ($email !== '' && (mb_strlen($email) > 254 || preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/u', $email) !== 1)) {
            throw new ApiException(422, 'invalid_email', 'Please enter a valid email address.');
        }

        return [
            'fullName' => $fullName,
            'phone' => $phone,
            'email' => $email === '' ? null : $email,
        ];
    }

    /**
     * @return array{province: string, district: string, city: string, area: string, landmark: ?string}
     */
    private function validateAddress(mixed $address): array
    {
        if (! is_array($address)) {
            throw new ApiException(422, 'invalid_address', 'Please complete your delivery address.');
        }

        $limits = [
            'province' => 120,
            'district' => 120,
            'city' => 120,
            'area' => 255,
            'landmark' => 255,
        ];
        $values = [];

        foreach (['province', 'district', 'city', 'area'] as $field) {
            $raw = $address[$field] ?? null;
            $value = is_string($raw) ? trim($raw) : '';

            if ($value === '' || mb_strlen($value) > $limits[$field]) {
                throw new ApiException(422, 'invalid_address', 'Please complete your delivery address.');
            }

            $values[$field] = $value;
        }

        $rawLandmark = $address['landmark'] ?? null;
        if ($rawLandmark !== null && ! is_string($rawLandmark)) {
            throw new ApiException(422, 'invalid_address', 'Please check your delivery address.');
        }

        $landmark = is_string($rawLandmark) ? trim($rawLandmark) : '';
        if (mb_strlen($landmark) > $limits['landmark']) {
            throw new ApiException(422, 'invalid_address', 'Please check your delivery address.');
        }

        return [...$values, 'landmark' => $landmark === '' ? null : $landmark];
    }

    private function generateOrderNumber(CarbonImmutable $now): string
    {
        for ($attempt = 0; $attempt < 50; $attempt++) {
            $candidate = sprintf('DFC-%d-%04d', $now->year, random_int(1000, 9999));

            if (! Order::query()->where('order_number', $candidate)->exists()) {
                return $candidate;
            }
        }

        throw new RuntimeException('Unable to allocate a unique order number.');
    }
}
