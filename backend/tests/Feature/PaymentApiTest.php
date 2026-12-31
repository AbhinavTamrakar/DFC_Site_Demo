<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\PaymentGateway;
use App\Models\PaymentTransaction;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\Client\Request as HttpRequest;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;

class PaymentApiTest extends ApiTestCase
{
    private const ESEWA_SECRET = 'esewa-test-secret';

    private const KHALTI_SECRET = 'khalti-test-secret';

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function orderPayload(string $paymentMethod, array $overrides = []): array
    {
        $payload = [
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
            'paymentMethod' => $paymentMethod,
            'items' => [
                ['productId' => 'prod-home-jersey', 'size' => 'L', 'quantity' => 1],
                ['productId' => 'prod-scarf', 'size' => 'One Size', 'quantity' => 2],
            ],
        ];

        return array_replace_recursive($payload, $overrides);
    }

    private function configureEsewa(bool $enabled = true): PaymentGateway
    {
        return PaymentGateway::query()->create([
            'gateway' => 'esewa',
            'enabled' => $enabled,
            'mode' => 'sandbox',
            'merchant_code' => 'EPAYTEST',
            'secret_key' => self::ESEWA_SECRET,
        ]);
    }

    private function configureKhalti(bool $enabled = true): PaymentGateway
    {
        return PaymentGateway::query()->create([
            'gateway' => 'khalti',
            'enabled' => $enabled,
            'mode' => 'sandbox',
            'merchant_code' => null,
            'secret_key' => self::KHALTI_SECRET,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function esewaCallbackData(string $reference, string $status = 'COMPLETE', int $total = 2900, string $secret = self::ESEWA_SECRET): array
    {
        $data = [
            'transaction_code' => 'ESEWA-TXN-001',
            'status' => $status,
            'total_amount' => (string) $total,
            'transaction_uuid' => $reference,
            'product_code' => 'EPAYTEST',
            'signed_field_names' => 'transaction_code,status,total_amount,transaction_uuid,product_code,signed_field_names',
        ];

        $message = implode(',', array_map(
            fn (string $field): string => $field.'='.(string) ($data[$field] ?? ''),
            explode(',', $data['signed_field_names']),
        ));
        $data['signature'] = base64_encode(hash_hmac('sha256', $message, $secret, true));

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function esewaCallbackUrl(array $data): string
    {
        return '/api/v1/payments/esewa/success?data='.rawurlencode((string) base64_encode((string) json_encode($data)));
    }

    private function fakeEsewaStatus(string $status = 'COMPLETE', ?int $total = 2900): void
    {
        Http::fake(function (HttpRequest $request) use ($status, $total) {
            if (str_starts_with($request->url(), 'https://rc.esewa.com.np/api/epay/transaction/status/')) {
                return Http::response([
                    'status' => $status,
                    'ref_id' => 'ESEWA-REF-001',
                    'total_amount' => $total,
                    'transaction_uuid' => $request->data()['transaction_uuid'] ?? null,
                    'product_code' => 'EPAYTEST',
                ], 200);
            }

            return Http::response(['detail' => 'not found'], 404);
        });
    }

    private function fakeKhalti(int $initiateStatus = 200, array $lookup = [], string $pidx = 'pidx-test-123'): void
    {
        $initiateUrl = 'https://test-pay.khalti.com/?pidx='.$pidx;

        Http::fake(function (HttpRequest $request) use ($initiateUrl, $initiateStatus, $lookup, $pidx) {
            if ($request->url() === 'https://dev.khalti.com/api/v2/epayment/initiate/') {
                if ($initiateStatus !== 200) {
                    return Http::response(['detail' => 'gateway error'], $initiateStatus);
                }

                return Http::response([
                    'pidx' => $pidx,
                    'payment_url' => $initiateUrl,
                ], 200);
            }

            if ($request->url() === 'https://dev.khalti.com/api/v2/epayment/lookup/') {
                return Http::response($lookup, 200);
            }

            return Http::response(['detail' => 'not found'], 404);
        });
    }

    public function test_payment_methods_are_public_and_reflect_gateway_configuration(): void
    {
        $this->getJson('/api/v1/payments/methods')
            ->assertOk()
            ->assertJsonPath('data.esewa.enabled', false)
            ->assertJsonPath('data.esewa.mode', null)
            ->assertJsonPath('data.khalti.enabled', false)
            ->assertJsonPath('data.khalti.mode', null)
            ->assertJsonPath('data.cod.enabled', true)
            ->assertJsonPath('data.cod.mode', null);

        $this->configureEsewa();
        $this->configureKhalti();

        $this->getJson('/api/v1/payments/methods')
            ->assertOk()
            ->assertJsonPath('data.esewa.enabled', true)
            ->assertJsonPath('data.esewa.mode', 'sandbox')
            ->assertJsonPath('data.khalti.enabled', true)
            ->assertJsonPath('data.khalti.mode', 'sandbox')
            ->assertJsonPath('data.cod.enabled', true);
    }

    public function test_esewa_success_callback_verifies_signature_and_confirms_order_idempotently(): void
    {
        $this->configureEsewa();
        $this->fakeEsewaStatus('COMPLETE');

        $placed = $this->postJson('/api/v1/orders', $this->orderPayload('esewa'))->assertCreated();
        $orderNumber = (string) $placed->json('data.order.orderNumber');
        $transaction = PaymentTransaction::query()->firstOrFail();
        $reference = (string) $transaction->reference;
        $callback = $this->esewaCallbackData($reference);

        $this->get($this->esewaCallbackUrl($callback))
            ->assertRedirect('http://localhost:3000/shop?payment=success&gateway=esewa&order='.$orderNumber);

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $this->assertSame('confirmed', $order->status);
        $this->assertSame('paid', $order->payment_status);
        $this->assertFalse($order->payment_is_demo);
        $this->assertSame(2, $order->events()->count());
        $this->assertSame('confirmed', $order->events()->reorder('id', 'desc')->firstOrFail()->status);

        $transaction->refresh();
        $this->assertSame(PaymentTransaction::STATUS_SUCCESS, $transaction->status);
        $this->assertSame('ESEWA-REF-001', $transaction->provider_reference);
        $this->assertNotNull($transaction->verified_at);

        // Reserved stock is kept after payment succeeds.
        $this->assertSame(35, Product::query()->findOrFail('prod-home-jersey')->stock);
        $this->assertSame(58, Product::query()->findOrFail('prod-scarf')->stock);

        // Replaying the callback is a no-op.
        $this->get($this->esewaCallbackUrl($callback))
            ->assertRedirect('http://localhost:3000/shop?payment=success&gateway=esewa&order='.$orderNumber);
        $this->assertSame(2, $order->events()->count());
        $this->assertDatabaseCount('payment_transactions', 1);
        $this->assertSame(35, Product::query()->findOrFail('prod-home-jersey')->stock);
    }

    public function test_esewa_callback_with_a_bad_signature_does_not_change_the_order(): void
    {
        $this->configureEsewa();
        $this->fakeEsewaStatus('COMPLETE');

        $placed = $this->postJson('/api/v1/orders', $this->orderPayload('esewa'))->assertCreated();
        $orderNumber = (string) $placed->json('data.order.orderNumber');
        $transaction = PaymentTransaction::query()->firstOrFail();
        $callback = $this->esewaCallbackData((string) $transaction->reference, secret: 'wrong-secret');

        $this->get($this->esewaCallbackUrl($callback))
            ->assertRedirect('http://localhost:3000/shop?payment=failed&gateway=esewa&order='.$orderNumber);

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $this->assertSame('pending', $order->status);
        $this->assertSame('pending', $order->payment_status);
        $this->assertSame(PaymentTransaction::STATUS_PENDING, $transaction->fresh()->status);
        $this->assertSame(35, Product::query()->findOrFail('prod-home-jersey')->stock);
        $this->assertSame(1, $order->events()->count());
    }

    public function test_esewa_amount_mismatch_is_rejected(): void
    {
        $this->configureEsewa();
        $this->fakeEsewaStatus('COMPLETE', 2900);

        $placed = $this->postJson('/api/v1/orders', $this->orderPayload('esewa'))->assertCreated();
        $orderNumber = (string) $placed->json('data.order.orderNumber');
        $transaction = PaymentTransaction::query()->firstOrFail();

        // A correctly signed callback claiming a lower amount is rejected.
        $tamperedAmount = $this->esewaCallbackData((string) $transaction->reference, total: 100);
        $this->get($this->esewaCallbackUrl($tamperedAmount))
            ->assertRedirect('http://localhost:3000/shop?payment=failed&gateway=esewa&order='.$orderNumber);

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $this->assertSame('pending', $order->status);
        $this->assertSame('pending', $order->payment_status);
        $this->assertSame(PaymentTransaction::STATUS_PENDING, $transaction->fresh()->status);
        $this->assertSame(35, Product::query()->findOrFail('prod-home-jersey')->stock);
    }

    public function test_esewa_status_api_amount_mismatch_cancels_order(): void
    {
        $this->configureEsewa();
        $this->fakeEsewaStatus('COMPLETE', 100);

        $placed = $this->postJson('/api/v1/orders', $this->orderPayload('esewa'))->assertCreated();
        $orderNumber = (string) $placed->json('data.order.orderNumber');
        $transaction = PaymentTransaction::query()->firstOrFail();

        // A valid signed callback is not trusted when the provider status API disagrees on amount.
        $validCallback = $this->esewaCallbackData((string) $transaction->reference);
        $this->get($this->esewaCallbackUrl($validCallback))
            ->assertRedirect('http://localhost:3000/shop?payment=failed&gateway=esewa&order='.$orderNumber);

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $this->assertSame('cancelled', $order->status);
        $this->assertSame('failed', $order->payment_status);
        $this->assertSame(PaymentTransaction::STATUS_FAILED, $transaction->fresh()->status);
        $this->assertSame(36, Product::query()->findOrFail('prod-home-jersey')->stock);
        $this->assertSame(60, Product::query()->findOrFail('prod-scarf')->stock);
    }

    public function test_esewa_failure_callback_cancels_order_and_restores_stock_once(): void
    {
        $this->configureEsewa();

        $placed = $this->postJson('/api/v1/orders', $this->orderPayload('esewa'))->assertCreated();
        $orderNumber = (string) $placed->json('data.order.orderNumber');
        $reference = (string) PaymentTransaction::query()->firstOrFail()->reference;

        $this->get('/api/v1/payments/esewa/failure?reference='.rawurlencode($reference))
            ->assertRedirect('http://localhost:3000/shop?payment=cancelled&gateway=esewa&order='.$orderNumber);

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $this->assertSame('cancelled', $order->status);
        $this->assertSame('cancelled', $order->payment_status);
        $this->assertSame(PaymentTransaction::STATUS_CANCELLED, PaymentTransaction::query()->firstOrFail()->status);
        $this->assertSame(2, $order->events()->count());
        $this->assertSame(36, Product::query()->findOrFail('prod-home-jersey')->stock);
        $this->assertSame(60, Product::query()->findOrFail('prod-scarf')->stock);

        // A second failure callback cannot restore stock twice.
        $this->get('/api/v1/payments/esewa/failure?reference='.rawurlencode($reference))
            ->assertRedirect('http://localhost:3000/shop?payment=cancelled&gateway=esewa&order='.$orderNumber);
        $this->assertSame(2, $order->events()->count());
        $this->assertSame(36, Product::query()->findOrFail('prod-home-jersey')->stock);
        $this->assertSame(60, Product::query()->findOrFail('prod-scarf')->stock);
    }

    public function test_khalti_return_verifies_with_provider_lookup_and_is_idempotent(): void
    {
        $this->configureKhalti();
        $this->fakeKhalti(lookup: [
            'pidx' => 'pidx-test-123',
            'status' => 'Completed',
            'total_amount' => 290000,
            'transaction_id' => 'KHALTI-TXN-001',
        ]);

        $placed = $this->postJson('/api/v1/orders', $this->orderPayload('khalti'))->assertCreated();
        $orderNumber = (string) $placed->json('data.order.orderNumber');
        $this->assertSame('pidx-test-123', PaymentTransaction::query()->firstOrFail()->provider_reference);

        $this->get('/api/v1/payments/khalti/return?pidx=pidx-test-123&status=Completed&purchase_order_id='.$orderNumber)
            ->assertRedirect('http://localhost:3000/shop?payment=success&gateway=khalti&order='.$orderNumber);

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $this->assertSame('confirmed', $order->status);
        $this->assertSame('paid', $order->payment_status);
        $this->assertSame(2, $order->events()->count());
        $transaction = PaymentTransaction::query()->firstOrFail();
        $this->assertSame(PaymentTransaction::STATUS_SUCCESS, $transaction->status);
        $this->assertSame('pidx-test-123', $transaction->provider_reference);
        $this->assertSame('KHALTI-TXN-001', $transaction->response_payload['transaction_id'] ?? null);
        $this->assertSame(35, Product::query()->findOrFail('prod-home-jersey')->stock);

        $this->get('/api/v1/payments/khalti/return?pidx=pidx-test-123&status=Completed')
            ->assertRedirect('http://localhost:3000/shop?payment=success&gateway=khalti&order='.$orderNumber);
        $this->assertSame(2, $order->events()->count());
        // Initiate + first lookup only; the replayed return is answered from stored state.
        Http::assertSentCount(2);
    }

    public function test_khalti_cancelled_pending_and_amount_mismatch_flows(): void
    {
        $this->configureKhalti();

        $pidx = 'pidx-test-123';
        $lookup = [
            'pidx' => 'pidx-test-123',
            'status' => 'Pending',
            'total_amount' => 290000,
            'transaction_id' => 'KHALTI-TXN-001',
        ];
        $this->fakeKhaltiDynamic($pidx, $lookup);

        $pending = $this->postJson('/api/v1/orders', $this->orderPayload('khalti'))->assertCreated();
        $pendingNumber = (string) $pending->json('data.order.orderNumber');
        $this->get('/api/v1/payments/khalti/return?pidx=pidx-test-123')
            ->assertRedirect('http://localhost:3000/shop?payment=pending&gateway=khalti&order='.$pendingNumber);
        $this->assertSame('pending', Order::query()->where('order_number', $pendingNumber)->value('status'));
        $this->assertSame(35, Product::query()->findOrFail('prod-home-jersey')->stock);

        // Completed but wrong amount: fail and restore stock.
        $lookup = [
            'pidx' => 'pidx-test-123',
            'status' => 'Completed',
            'total_amount' => 100,
            'transaction_id' => 'KHALTI-TXN-002',
        ];
        $this->get('/api/v1/payments/khalti/return?pidx=pidx-test-123')
            ->assertRedirect('http://localhost:3000/shop?payment=failed&gateway=khalti&order='.$pendingNumber);
        $order = Order::query()->where('order_number', $pendingNumber)->firstOrFail();
        $this->assertSame('cancelled', $order->status);
        $this->assertSame('failed', $order->payment_status);
        $this->assertSame(36, Product::query()->findOrFail('prod-home-jersey')->stock);
        $this->assertSame(60, Product::query()->findOrFail('prod-scarf')->stock);

        // User-cancelled payment on a fresh attempt restores stock as well.
        $pidx = 'pidx-test-456';
        $lookup = [
            'pidx' => 'pidx-test-456',
            'status' => 'User canceled',
            'total_amount' => 290000,
            'transaction_id' => 'KHALTI-TXN-003',
        ];
        $cancelled = $this->postJson('/api/v1/orders', $this->orderPayload('khalti'))->assertCreated();
        $cancelledNumber = (string) $cancelled->json('data.order.orderNumber');
        $this->get('/api/v1/payments/khalti/return?pidx=pidx-test-456')
            ->assertRedirect('http://localhost:3000/shop?payment=cancelled&gateway=khalti&order='.$cancelledNumber);
        $cancelledOrder = Order::query()->where('order_number', $cancelledNumber)->firstOrFail();
        $this->assertSame('cancelled', $cancelledOrder->status);
        $this->assertSame('cancelled', $cancelledOrder->payment_status);
        $this->assertSame(36, Product::query()->findOrFail('prod-home-jersey')->stock);
    }

    /**
     * Khalti fake whose pidx and lookup payload can change between requests.
     *
     * @param  array<string, mixed>  $lookup
     */
    private function fakeKhaltiDynamic(string &$pidx, array &$lookup): void
    {
        Http::fake(function (HttpRequest $request) use (&$pidx, &$lookup) {
            if ($request->url() === 'https://dev.khalti.com/api/v2/epayment/initiate/') {
                return Http::response([
                    'pidx' => $pidx,
                    'payment_url' => 'https://test-pay.khalti.com/?pidx='.$pidx,
                ], 200);
            }

            if ($request->url() === 'https://dev.khalti.com/api/v2/epayment/lookup/') {
                return Http::response($lookup, 200);
            }

            return Http::response(['detail' => 'not found'], 404);
        });
    }

    public function test_khalti_initiation_failure_cancels_order_and_restores_stock(): void
    {
        $this->configureKhalti();
        $this->fakeKhalti(initiateStatus: 500);

        $response = $this->postJson('/api/v1/orders', $this->orderPayload('khalti'));

        $this->assertErrorEnvelope($response, 502, 'payment_initiation_failed');
        $order = Order::query()->firstOrFail();
        $this->assertSame('cancelled', $order->status);
        $this->assertSame('failed', $order->payment_status);
        $this->assertSame(PaymentTransaction::STATUS_FAILED, PaymentTransaction::query()->firstOrFail()->status);
        $this->assertSame(36, Product::query()->findOrFail('prod-home-jersey')->stock);
        $this->assertSame(60, Product::query()->findOrFail('prod-scarf')->stock);
    }

    public function test_expire_command_cancels_only_stale_pending_payments_and_restores_stock(): void
    {
        $this->configureEsewa();

        $stale = $this->postJson('/api/v1/orders', $this->orderPayload('esewa'))->assertCreated();
        $staleNumber = (string) $stale->json('data.order.orderNumber');
        Order::query()->where('order_number', $staleNumber)->update(['created_at' => now()->subMinutes(31)]);

        $fresh = $this->postJson('/api/v1/orders', $this->orderPayload('esewa'))->assertCreated();
        $freshNumber = (string) $fresh->json('data.order.orderNumber');
        $this->assertSame(34, Product::query()->findOrFail('prod-home-jersey')->stock);

        $this->artisan('payments:expire')->assertExitCode(0);

        $staleOrder = Order::query()->where('order_number', $staleNumber)->firstOrFail();
        $this->assertSame('cancelled', $staleOrder->status);
        $this->assertSame('expired', $staleOrder->payment_status);
        $this->assertSame('expired', PaymentTransaction::query()->where('order_id', $staleOrder->id)->value('status'));

        $freshOrder = Order::query()->where('order_number', $freshNumber)->firstOrFail();
        $this->assertSame('pending', $freshOrder->status);
        $this->assertSame('pending', $freshOrder->payment_status);
        // Fresh order still holds its reserved stock.
        $this->assertSame(35, Product::query()->findOrFail('prod-home-jersey')->stock);
        $this->assertSame(58, Product::query()->findOrFail('prod-scarf')->stock);
    }

    public function test_admin_can_manage_gateway_settings_without_exposing_secrets(): void
    {
        $this->assertErrorEnvelope(
            $this->getJson('/api/v1/admin/payment-gateways'),
            401,
            'unauthenticated',
        );

        Sanctum::actingAs(User::factory()->create(['is_admin' => false]));
        $this->getJson('/api/v1/admin/payment-gateways')
            ->assertForbidden()
            ->assertJsonPath('error.code', 'forbidden');

        Sanctum::actingAs(User::factory()->create(['is_admin' => true]));

        $initial = $this->getJson('/api/v1/admin/payment-gateways')->assertOk();
        $initial->assertJsonPath('data.gateways.esewa.enabled', false)
            ->assertJsonPath('data.gateways.esewa.mode', 'sandbox')
            ->assertJsonPath('data.gateways.esewa.secret_key_configured', false)
            ->assertJsonPath('data.gateways.khalti.secret_key_configured', false);

        $update = $this->putJson('/api/v1/admin/payment-gateways/esewa', [
            'enabled' => true,
            'mode' => 'sandbox',
            'merchant_code' => 'EPAYTEST',
            'secret_key' => 'super-secret-esewa-key',
        ]);

        $update->assertOk()
            ->assertJsonPath('data.gateway.enabled', true)
            ->assertJsonPath('data.gateway.mode', 'sandbox')
            ->assertJsonPath('data.gateway.merchant_code', 'EPAYTEST')
            ->assertJsonPath('data.gateway.secret_key_configured', true)
            ->assertJsonMissingPath('data.gateway.secret_key');

        $this->assertStringNotContainsString('super-secret-esewa-key', $update->getContent());
        $rawStored = DB::table('payment_gateways')->where('gateway', 'esewa')->value('secret_key');
        $this->assertSame('super-secret-esewa-key', PaymentGateway::query()->where('gateway', 'esewa')->firstOrFail()->secret_key);
        $this->assertNotSame('super-secret-esewa-key', $rawStored);

        // A blank secret keeps the existing key.
        $this->putJson('/api/v1/admin/payment-gateways/esewa', [
            'enabled' => true,
            'secret_key' => '',
        ])->assertOk()->assertJsonPath('data.gateway.secret_key_configured', true);
        $this->assertSame(
            'super-secret-esewa-key',
            PaymentGateway::query()->where('gateway', 'esewa')->firstOrFail()->secret_key,
        );

        // Enabling eSewa without a product code is rejected.
        $this->assertErrorEnvelope(
            $this->putJson('/api/v1/admin/payment-gateways/esewa', [
                'enabled' => true,
                'merchant_code' => '',
            ]),
            422,
            'validation_failed',
        );
        $this->assertErrorEnvelope(
            $this->putJson('/api/v1/admin/payment-gateways/khalti', [
                'enabled' => true,
                'secret_key' => '',
            ]),
            422,
            'validation_failed',
        );

        // Clearing the key disables availability.
        $this->putJson('/api/v1/admin/payment-gateways/esewa', [
            'enabled' => false,
            'clear_secret' => true,
        ])->assertOk()
            ->assertJsonPath('data.gateway.enabled', false)
            ->assertJsonPath('data.gateway.secret_key_configured', false);

        $this->getJson('/api/v1/payments/methods')
            ->assertOk()
            ->assertJsonPath('data.esewa.enabled', false)
            ->assertJsonPath('data.khalti.enabled', false);

        $this->assertErrorEnvelope(
            $this->putJson('/api/v1/admin/payment-gateways/paypal', ['enabled' => true]),
            404,
            'not_found',
        );
    }

    public function test_admin_orders_include_payment_status_and_reference(): void
    {
        $this->configureKhalti();
        $this->fakeKhalti(lookup: [
            'pidx' => 'pidx-test-123',
            'status' => 'Completed',
            'total_amount' => 290000,
            'transaction_id' => 'KHALTI-TXN-001',
        ]);

        $placed = $this->postJson('/api/v1/orders', $this->orderPayload('khalti'))->assertCreated();
        $orderNumber = (string) $placed->json('data.order.orderNumber');
        $this->get('/api/v1/payments/khalti/return?pidx=pidx-test-123')->assertRedirect();

        Sanctum::actingAs(User::factory()->create(['is_admin' => true]));

        $this->getJson('/api/v1/admin/orders')
            ->assertOk()
            ->assertJsonPath('data.0.order_number', $orderNumber)
            ->assertJsonPath('data.0.customer_name', 'Aayush Sharma')
            ->assertJsonPath('data.0.total_npr', 2900)
            ->assertJsonPath('data.0.payment_method', 'khalti')
            ->assertJsonPath('data.0.payment_status', 'paid')
            ->assertJsonPath('data.0.provider_reference', 'pidx-test-123')
            ->assertJsonPath('data.0.payments.0.status', 'success')
            ->assertJsonMissingPath('data.0.payments.0.request_payload');
    }
}
