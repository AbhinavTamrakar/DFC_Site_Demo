<?php

namespace Tests\Feature;

use App\Models\AnalyticsEvent;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Carbon\CarbonImmutable;
use Laravel\Sanctum\Sanctum;

class AdminDashboardApiTest extends ApiTestCase
{
    private function admin(): User
    {
        return User::factory()->create(['is_admin' => true]);
    }

    private function recordView(string $visitorId, string $path, CarbonImmutable $at): void
    {
        $timestamp = $at->utc()->toDateTimeString();

        AnalyticsEvent::query()->insert([
            'event_type' => 'page_view',
            'visitor_id' => $visitorId,
            'path' => $path,
            'referrer' => null,
            'created_at' => $timestamp,
            'updated_at' => $timestamp,
        ]);
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function orderPayload(array $overrides = []): array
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
            'deliveryZone' => 'inside_valley',
            'paymentMethod' => 'cod',
            'items' => [
                ['productId' => 'prod-home-jersey', 'size' => 'L', 'quantity' => 1],
            ],
        ];

        return array_replace_recursive($payload, $overrides);
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function placeOrder(array $overrides = []): string
    {
        $response = $this->postJson('/api/v1/orders', $this->orderPayload($overrides));
        $response->assertCreated();

        return (string) $response->json('data.order.orderNumber');
    }

    public function test_dashboard_requires_an_admin(): void
    {
        $unauthenticated = $this->getJson('/api/v1/admin/dashboard');
        $this->assertErrorEnvelope($unauthenticated, 401, 'unauthenticated');

        Sanctum::actingAs(User::factory()->create(['is_admin' => false]));
        $this->getJson('/api/v1/admin/dashboard')
            ->assertForbidden()
            ->assertJsonPath('error.code', 'forbidden');
    }

    public function test_dashboard_returns_analytics_summary_and_daily_traffic(): void
    {
        $this->travelTo(CarbonImmutable::parse('2026-12-30 12:00:00', 'Asia/Kathmandu'));
        $now = CarbonImmutable::now('Asia/Kathmandu');

        $this->recordView('visitor-a', '/', $now);
        $this->recordView('visitor-a', '/shop', $now);
        $this->recordView('visitor-b', '/shop/home-jersey', $now->subDay());
        $this->recordView('visitor-a', '/club', $now->subDays(3));
        $this->recordView('visitor-c', '/', $now->subDays(15));

        Sanctum::actingAs($this->admin());

        $response = $this->getJson('/api/v1/admin/dashboard')->assertOk();

        $response->assertJsonPath('data.analytics.total_views', 5)
            ->assertJsonPath('data.analytics.unique_visitors', 3)
            ->assertJsonPath('data.analytics.today_views', 2)
            ->assertJsonPath('data.analytics.shop_views', 2)
            ->assertJsonCount(14, 'data.analytics.daily');

        $daily = collect($response->json('data.analytics.daily'))->keyBy('date');

        $this->assertSame('2026-12-17', $response->json('data.analytics.daily.0.date'));
        $this->assertSame('2026-12-30', $response->json('data.analytics.daily.13.date'));
        $this->assertSame(['date' => '2026-12-30', 'views' => 2, 'visitors' => 1], $daily['2026-12-30']);
        $this->assertSame(['date' => '2026-12-29', 'views' => 1, 'visitors' => 1], $daily['2026-12-29']);
        $this->assertSame(['date' => '2026-12-27', 'views' => 1, 'visitors' => 1], $daily['2026-12-27']);
        $this->assertSame(['date' => '2026-12-28', 'views' => 0, 'visitors' => 0], $daily['2026-12-28']);
    }

    public function test_dashboard_returns_shop_totals_stock_and_units_bought(): void
    {
        $this->travelTo(CarbonImmutable::parse('2026-12-30 12:00:00', 'Asia/Kathmandu'));

        $this->placeOrder([
            'items' => [
                ['productId' => 'prod-home-jersey', 'size' => 'L', 'quantity' => 1],
                ['productId' => 'prod-scarf', 'size' => 'One Size', 'quantity' => 2],
            ],
        ]);

        $this->travelTo(CarbonImmutable::parse('2026-12-28 10:00:00', 'Asia/Kathmandu'));
        $earlierOrder = $this->placeOrder([
            'items' => [
                ['productId' => 'prod-home-jersey', 'size' => 'L', 'quantity' => 2],
            ],
        ]);

        $this->travelTo(CarbonImmutable::parse('2026-12-30 13:00:00', 'Asia/Kathmandu'));
        $cancelledOrder = $this->placeOrder([
            'items' => [
                ['productId' => 'prod-cap', 'size' => 'One Size', 'quantity' => 4],
            ],
        ]);

        Order::query()->where('order_number', $earlierOrder)->update(['status' => 'processing']);
        Order::query()->where('order_number', $cancelledOrder)->update(['status' => 'cancelled']);
        Product::query()->where('id', 'prod-mug')->update(['stock' => 3]);
        Product::query()->where('id', 'prod-training-tee')->update(['stock' => 0]);

        Sanctum::actingAs($this->admin());

        $response = $this->getJson('/api/v1/admin/dashboard')->assertOk();

        $response->assertJsonPath('data.counts.orders', 3)
            ->assertJsonPath('data.shop.total_orders', 3)
            ->assertJsonPath('data.shop.orders_today', 2)
            ->assertJsonPath('data.shop.orders_last_7_days', 3)
            ->assertJsonPath('data.shop.pending_orders', 1)
            ->assertJsonPath('data.shop.cancelled_orders', 1)
            ->assertJsonPath('data.shop.items_bought', 5)
            ->assertJsonPath('data.shop.revenue', 5700)
            ->assertJsonPath('data.shop.total_products', 5)
            ->assertJsonPath('data.shop.total_stock_units', 130)
            ->assertJsonPath('data.shop.low_stock_products', 1)
            ->assertJsonPath('data.shop.out_of_stock_products', 1)
            ->assertJsonCount(5, 'data.shop.items')
            ->assertJsonCount(3, 'data.recent_orders');

        $items = collect($response->json('data.shop.items'))->keyBy('slug');

        $this->assertSame('out_of_stock', $items['training-tee']['status']);
        $this->assertSame(0, $items['training-tee']['stock']);
        $this->assertSame('low_stock', $items['mug']['status']);
        $this->assertSame(3, $items['mug']['stock']);
        $this->assertSame('in_stock', $items['home-jersey']['status']);
        $this->assertSame(33, $items['home-jersey']['stock']);
        $this->assertSame(3, $items['home-jersey']['units_bought']);
        $this->assertSame(2, $items['scarf']['units_bought']);
        $this->assertSame(0, $items['cap']['units_bought']);
        $this->assertSame('training-tee', $response->json('data.shop.items.0.slug'));
        $this->assertSame('mug', $response->json('data.shop.items.1.slug'));
    }
}
