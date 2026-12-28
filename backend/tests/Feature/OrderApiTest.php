<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Product;
use RuntimeException;

class OrderApiTest extends ApiTestCase
{
    /**
     * @return array<string, mixed>
     */
    private function validOrderPayload(): array
    {
        return [
            'customer' => [
                'fullName' => 'Aayush Sharma',
                'phone' => '9812345678',
                'email' => 'aayush@example.com',
            ],
            'address' => [
                'province' => 'Sudurpashchim',
                'district' => 'Kailali',
                'city' => 'Dhangadhi Sub-Metropolitan City',
                'area' => 'Ward 4, Main Road',
                'landmark' => 'Near the clock tower',
            ],
            'deliveryZone' => 'outside_valley',
            'paymentMethod' => 'esewa',
            'items' => [
                ['productId' => 'prod-home-jersey', 'size' => 'L', 'quantity' => 1],
                ['productId' => 'prod-scarf', 'size' => 'One Size', 'quantity' => 2],
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function payloadWith(array $overrides): array
    {
        $payload = $this->validOrderPayload();

        foreach ($overrides as $key => $value) {
            $mergeable = isset($payload[$key])
                && is_array($payload[$key])
                && ! array_is_list($payload[$key])
                && is_array($value)
                && ! array_is_list($value);

            $payload[$key] = $mergeable ? array_replace($payload[$key], $value) : $value;
        }

        return $payload;
    }

    public function test_online_order_is_priced_by_backend_and_returns_tracking_token_once(): void
    {
        $response = $this->postJson('/api/v1/orders', $this->validOrderPayload());

        $response->assertCreated()
            ->assertJsonPath('data.order.status', 'confirmed')
            ->assertJsonPath('data.order.paymentMethod', 'esewa')
            ->assertJsonPath('data.order.paymentStatus', 'paid')
            ->assertJsonPath('data.order.paymentIsDemo', true)
            ->assertJsonPath('data.order.itemCount', 3)
            ->assertJsonPath('data.order.subtotal', 2700)
            ->assertJsonPath('data.order.deliveryFee', 200)
            ->assertJsonPath('data.order.total', 2900)
            ->assertJsonPath('data.order.currency', 'NPR')
            ->assertJsonPath('data.order.deliveryZone', 'outside_valley')
            ->assertJsonPath('data.order.customer.fullName', 'Aayush Sharma')
            ->assertJsonPath('data.order.customer.phone', '9812345678')
            ->assertJsonPath('data.order.customer.email', 'aayush@example.com')
            ->assertJsonPath('data.order.address.province', 'Sudurpashchim')
            ->assertJsonPath('data.order.address.landmark', 'Near the clock tower')
            ->assertJsonPath('data.order.items.0.productId', 'prod-home-jersey')
            ->assertJsonPath('data.order.items.0.unitPrice', 1500)
            ->assertJsonPath('data.order.items.0.lineTotal', 1500)
            ->assertJsonPath('data.order.items.1.productId', 'prod-scarf')
            ->assertJsonPath('data.order.items.1.quantity', 2)
            ->assertJsonPath('data.order.items.1.unitPrice', 600)
            ->assertJsonPath('data.order.items.1.lineTotal', 1200)
            ->assertJsonPath('data.order.events.0.status', 'placed')
            ->assertJsonPath('data.order.events.0.message', 'Demo eSewa payment recorded. No real money was charged.')
            ->assertJsonPath('data.order.events.1.status', 'confirmed')
            ->assertJsonPath('data.order.events.1.message', 'Order confirmed by the demo store.')
            ->assertJsonMissingPath('data.order.paymentToken');

        $order = $response->json('data.order');
        $tracking = $response->json('data.tracking');
        $this->assertMatchesRegularExpression('/^DFC-\d{4}-\d{4}$/', $order['orderNumber']);
        $this->assertSame($order['orderNumber'], $tracking['orderNumber']);
        $this->assertMatchesRegularExpression('/^[a-f0-9]{64}$/', $tracking['token']);

        foreach ([$order['placedAt'], $order['updatedAt'], $order['events'][0]['occurredAt'], $order['events'][1]['occurredAt']] as $timestamp) {
            $this->assertMatchesRegularExpression(
                '/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/',
                $timestamp,
            );
        }

        // The plaintext token is returned once and never stored.
        $stored = Order::query()->where('order_number', $order['orderNumber'])->firstOrFail();
        $this->assertSame(hash('sha256', $tracking['token']), $stored->tracking_token_hash);
        $this->assertNotSame($tracking['token'], $stored->tracking_token_hash);
        $this->assertTrue($stored->tracking_token_expires_at->isFuture());
        $this->assertStringNotContainsString($stored->tracking_token_hash, $response->getContent());
        $response->assertJsonMissingPath('data.order.tracking_token_hash');

        // Stock is decremented atomically by the ordered quantities.
        $this->assertSame(35, Product::query()->findOrFail('prod-home-jersey')->stock);
        $this->assertSame(58, Product::query()->findOrFail('prod-scarf')->stock);
        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseCount('order_items', 2);
        $this->assertDatabaseCount('order_events', 2);
    }

    public function test_khalti_is_a_demo_online_payment_and_cod_is_unpaid(): void
    {
        $khalti = $this->postJson('/api/v1/orders', $this->payloadWith([
            'paymentMethod' => 'khalti',
            'deliveryZone' => 'inside_valley',
        ]));

        $khalti->assertCreated()
            ->assertJsonPath('data.order.paymentMethod', 'khalti')
            ->assertJsonPath('data.order.paymentStatus', 'paid')
            ->assertJsonPath('data.order.paymentIsDemo', true)
            ->assertJsonPath('data.order.deliveryFee', 0)
            ->assertJsonPath('data.order.total', 2700)
            ->assertJsonPath('data.order.events.0.message', 'Demo Khalti payment recorded. No real money was charged.');

        $cod = $this->postJson('/api/v1/orders', $this->payloadWith([
            'paymentMethod' => 'cod',
        ]));

        $cod->assertCreated()
            ->assertJsonPath('data.order.status', 'confirmed')
            ->assertJsonPath('data.order.paymentMethod', 'cod')
            ->assertJsonPath('data.order.paymentStatus', 'unpaid')
            ->assertJsonPath('data.order.paymentIsDemo', true)
            ->assertJsonPath('data.order.deliveryFee', 200)
            ->assertJsonPath('data.order.total', 2900)
            ->assertJsonPath('data.order.events.0.message', 'Order placed. Payment will be collected in cash on delivery.');

        $this->assertDatabaseCount('orders', 2);
        $this->assertSame(34, Product::query()->findOrFail('prod-home-jersey')->stock);
        $this->assertSame(56, Product::query()->findOrFail('prod-scarf')->stock);
    }

    public function test_order_ignores_client_supplied_prices_status_payment_and_totals(): void
    {
        $payload = $this->payloadWith([
            'paymentMethod' => 'cod',
            'deliveryZone' => 'inside_valley',
            // Tampered fields that the backend must never trust.
            'subtotal' => 1,
            'deliveryFee' => 999,
            'total' => 1,
            'status' => 'delivered',
            'paymentStatus' => 'paid',
            'paymentIsDemo' => false,
            'orderNumber' => 'DFC-1999-0001',
        ]);
        $payload['items'][0]['price'] = 1;
        $payload['items'][0]['unitPrice'] = 1;
        $payload['items'][0]['lineTotal'] = 1;

        $response = $this->postJson('/api/v1/orders', $payload)->assertCreated();

        $response->assertJsonPath('data.order.subtotal', 2700)
            ->assertJsonPath('data.order.deliveryFee', 0)
            ->assertJsonPath('data.order.total', 2700)
            ->assertJsonPath('data.order.status', 'confirmed')
            ->assertJsonPath('data.order.paymentStatus', 'unpaid')
            ->assertJsonPath('data.order.paymentIsDemo', true)
            ->assertJsonPath('data.order.items.0.unitPrice', 1500)
            ->assertJsonPath('data.order.items.0.lineTotal', 1500);

        $this->assertNotSame('DFC-1999-0001', $response->json('data.order.orderNumber'));
    }

    public function test_order_can_omit_email_and_landmark_and_normalises_phone_punctuation(): void
    {
        $payload = $this->validOrderPayload();
        $payload['customer'] = ['fullName' => '  Sita Rai  ', 'phone' => '981-234-5678'];
        unset($payload['address']['landmark']);

        $response = $this->postJson('/api/v1/orders', $payload)->assertCreated();

        $response->assertJsonPath('data.order.customer.fullName', 'Sita Rai')
            ->assertJsonPath('data.order.customer.phone', '9812345678')
            ->assertJsonMissingPath('data.order.customer.email')
            ->assertJsonMissingPath('data.order.address.landmark');
    }

    public function test_each_order_gets_a_unique_number_and_token(): void
    {
        $first = $this->postJson('/api/v1/orders', $this->validOrderPayload())->assertCreated()->json('data');
        $second = $this->postJson('/api/v1/orders', $this->validOrderPayload())->assertCreated()->json('data');

        $this->assertNotSame($first['order']['orderNumber'], $second['order']['orderNumber']);
        $this->assertNotSame($first['tracking']['token'], $second['tracking']['token']);
        $this->assertDatabaseCount('orders', 2);
    }

    public function test_order_validation_errors_use_contract_codes(): void
    {
        $cases = [
            'empty_cart' => [['items' => []], 'empty_cart'],
            'empty_cart_missing' => [['items' => null], 'empty_cart'],
            'invalid_name' => [['customer' => ['fullName' => 'A']], 'invalid_name'],
            'invalid_phone_short' => [['customer' => ['phone' => '981234567']], 'invalid_phone'],
            'invalid_phone_prefix' => [['customer' => ['phone' => '8812345678']], 'invalid_phone'],
            'invalid_phone_long' => [['customer' => ['phone' => '98123456789']], 'invalid_phone'],
            'invalid_email' => [['customer' => ['email' => 'not-an-email']], 'invalid_email'],
            'invalid_address' => [['address' => ['area' => '   ']], 'invalid_address'],
            'invalid_delivery_zone' => [['deliveryZone' => 'moon'], 'invalid_delivery_zone'],
            'missing_delivery_zone' => [['deliveryZone' => null], 'invalid_delivery_zone'],
            'invalid_payment_method' => [['paymentMethod' => 'card'], 'invalid_payment_method'],
        ];

        foreach ($cases as $label => [$overrides, $code]) {
            $payload = $this->payloadWith($overrides);
            if ($code === 'empty_cart' && array_key_exists('items', $overrides) && $overrides['items'] === null) {
                unset($payload['items']);
            }

            $this->assertErrorEnvelope(
                $this->postJson('/api/v1/orders', $payload),
                422,
                $code,
            );
        }

        $this->assertDatabaseCount('orders', 0);
        $this->assertSame(36, Product::query()->findOrFail('prod-home-jersey')->stock);
    }

    public function test_cart_not_ready_returns_issues_in_details_and_does_not_touch_stock(): void
    {
        Product::query()->whereKey('prod-home-jersey')->update(['stock' => 1]);

        $payload = $this->validOrderPayload();
        $payload['items'][0]['quantity'] = 2;
        $response = $this->postJson('/api/v1/orders', $payload);

        $this->assertErrorEnvelope($response, 422, 'cart_not_ready');
        $response->assertJsonPath('error.message', 'Only 1 of Home Jersey left in stock.')
            ->assertJsonPath('error.details.0.productId', 'prod-home-jersey')
            ->assertJsonPath('error.details.0.code', 'insufficient_stock')
            ->assertJsonPath('error.details.0.message', 'Only 1 of Home Jersey left in stock.');

        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('order_items', 0);
        $this->assertSame(1, Product::query()->findOrFail('prod-home-jersey')->stock);
        $this->assertSame(60, Product::query()->findOrFail('prod-scarf')->stock);
    }

    public function test_unknown_product_or_bad_size_in_order_returns_cart_not_ready(): void
    {
        $payload = $this->validOrderPayload();
        $payload['items'] = [
            ['productId' => 'prod-missing', 'size' => 'L', 'quantity' => 1],
            ['productId' => 'prod-scarf', 'size' => 'XL', 'quantity' => 1],
        ];

        $response = $this->postJson('/api/v1/orders', $payload);

        $this->assertErrorEnvelope($response, 422, 'cart_not_ready');
        $response->assertJsonPath('error.details.0.code', 'unavailable')
            ->assertJsonPath('error.details.1.code', 'unavailable');
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_stock_changes_are_rolled_back_if_order_creation_fails_after_decrement(): void
    {
        Order::creating(function (): void {
            throw new RuntimeException('Simulated failure after stock update.');
        });

        try {
            $response = $this->postJson('/api/v1/orders', $this->validOrderPayload());
            $this->assertErrorEnvelope($response, 500, 'server_error');
        } finally {
            Order::flushEventListeners();
        }

        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('order_items', 0);
        $this->assertDatabaseCount('order_events', 0);
        $this->assertSame(36, Product::query()->findOrFail('prod-home-jersey')->stock);
        $this->assertSame(60, Product::query()->findOrFail('prod-scarf')->stock);
    }

    public function test_tracking_works_with_token_or_phone_or_order_number_case_insensitively(): void
    {
        $placed = $this->postJson('/api/v1/orders', $this->validOrderPayload())->assertCreated()->json('data');
        $orderNumber = $placed['order']['orderNumber'];
        $token = $placed['tracking']['token'];

        $byToken = $this->postJson('/api/v1/orders/track', [
            'orderNumber' => strtolower($orderNumber),
            'token' => $token,
        ]);
        $byToken->assertOk()
            ->assertJsonPath('data.orderNumber', $orderNumber)
            ->assertJsonPath('data.status', 'confirmed')
            ->assertJsonPath('data.paymentStatus', 'paid')
            ->assertJsonPath('data.total', 2900)
            ->assertJsonPath('data.events.0.status', 'placed')
            ->assertJsonPath('data.events.1.status', 'confirmed')
            ->assertJsonMissingPath('data.tracking')
            ->assertJsonMissingPath('data.tracking_token_hash');

        $this->postJson('/api/v1/orders/track', [
            'orderNumber' => '  '.strtolower($orderNumber).'  ',
            'phone' => '981-234-5678',
        ])->assertOk()->assertJsonPath('data.orderNumber', $orderNumber);

        // If both credentials are supplied, either one matching is sufficient.
        $this->postJson('/api/v1/orders/track', [
            'orderNumber' => $orderNumber,
            'phone' => '9800000000',
            'token' => $token,
        ])->assertOk()->assertJsonPath('data.orderNumber', $orderNumber);

        $this->postJson('/api/v1/orders/track', [
            'orderNumber' => $orderNumber,
            'phone' => '9800000000',
            'token' => 'wrong-token',
        ])->assertStatus(404)->assertJsonPath('error.code', 'order_not_found');
    }

    public function test_tracking_failures_use_validation_codes_or_a_generic_404(): void
    {
        $placed = $this->postJson('/api/v1/orders', $this->validOrderPayload())->assertCreated()->json('data');
        $orderNumber = $placed['order']['orderNumber'];
        $token = $placed['tracking']['token'];

        $this->assertErrorEnvelope(
            $this->postJson('/api/v1/orders/track', ['orderNumber' => '   ', 'phone' => '9812345678']),
            422,
            'invalid_order_number',
        );
        $this->assertErrorEnvelope(
            $this->postJson('/api/v1/orders/track', ['orderNumber' => $orderNumber]),
            422,
            'tracking_details_required',
        );
        $this->assertErrorEnvelope(
            $this->postJson('/api/v1/orders/track', ['orderNumber' => $orderNumber, 'phone' => '', 'token' => null]),
            422,
            'tracking_details_required',
        );

        $unknown = $this->postJson('/api/v1/orders/track', [
            'orderNumber' => 'DFC-2099-0000',
            'phone' => '9812345678',
        ]);
        $wrongPhone = $this->postJson('/api/v1/orders/track', [
            'orderNumber' => $orderNumber,
            'phone' => '9800000000',
        ]);
        $wrongToken = $this->postJson('/api/v1/orders/track', [
            'orderNumber' => $orderNumber,
            'token' => 'not-the-token',
        ]);

        foreach ([$unknown, $wrongPhone, $wrongToken] as $response) {
            $this->assertErrorEnvelope($response, 404, 'order_not_found');
        }

        // Do not reveal whether the order number exists.
        $this->assertSame(
            $unknown->json('error.message'),
            $wrongPhone->json('error.message'),
        );
        $this->assertSame(
            $unknown->json('error.message'),
            $wrongToken->json('error.message'),
        );

        // An expired token fails, while tracking by phone still works.
        $stored = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $stored->tracking_token_expires_at = now()->subMinute();
        $stored->save();

        $this->assertErrorEnvelope(
            $this->postJson('/api/v1/orders/track', ['orderNumber' => $orderNumber, 'token' => $token]),
            404,
            'order_not_found',
        );
        $this->postJson('/api/v1/orders/track', [
            'orderNumber' => $orderNumber,
            'phone' => '9812345678',
        ])->assertOk()->assertJsonPath('data.orderNumber', $orderNumber);
    }

    public function test_orders_and_tracking_reject_malformed_json_with_400_envelope(): void
    {
        $headers = ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'];

        foreach (['/api/v1/orders', '/api/v1/orders/track'] as $endpoint) {
            $this->assertErrorEnvelope(
                $this->call('POST', $endpoint, [], [], [], $headers, '{"broken":'),
                400,
                'bad_request',
            );
        }
    }

    public function test_orders_endpoint_is_rate_limited_with_contract_envelope(): void
    {
        config(['commerce.rate_limits.orders' => 2]);

        $this->postJson('/api/v1/orders', ['paymentMethod' => 'cod'])->assertStatus(422);
        $this->postJson('/api/v1/orders', ['paymentMethod' => 'cod'])->assertStatus(422);

        $limited = $this->postJson('/api/v1/orders', $this->validOrderPayload());
        $this->assertErrorEnvelope($limited, 429, 'rate_limited');
        $limited->assertHeader('Retry-After');
        $limited->assertHeader('X-RateLimit-Limit', '2');

        $this->assertDatabaseCount('orders', 0);
    }
}
