<?php

namespace Tests\Feature;

use App\Models\Product;

class CartQuoteApiTest extends ApiTestCase
{
    public function test_quote_without_delivery_zone_has_null_fee_and_total(): void
    {
        $response = $this->postJson('/api/v1/cart/quote', [
            'items' => [
                ['productId' => 'prod-home-jersey', 'size' => 'L', 'quantity' => 1],
                ['productId' => 'prod-scarf', 'size' => 'One Size', 'quantity' => 2],
            ],
        ]);

        $response->assertOk()->assertExactJson(['data' => [
            'currency' => 'NPR',
            'lines' => [
                [
                    'productId' => 'prod-home-jersey',
                    'slug' => 'home-jersey',
                    'name' => 'Home Jersey',
                    'imageUrl' => '/images/jersey.png',
                    'size' => 'L',
                    'quantity' => 1,
                    'unitPrice' => 1500,
                    'lineTotal' => 1500,
                    'availableStock' => 36,
                    'inStock' => true,
                ],
                [
                    'productId' => 'prod-scarf',
                    'slug' => 'scarf',
                    'name' => 'Scarf',
                    'imageUrl' => '/images/products/scarf.svg',
                    'size' => 'One Size',
                    'quantity' => 2,
                    'unitPrice' => 600,
                    'lineTotal' => 1200,
                    'availableStock' => 60,
                    'inStock' => true,
                ],
            ],
            'itemCount' => 3,
            'subtotal' => 2700,
            'deliveryZone' => null,
            'deliveryFee' => null,
            'total' => null,
            'issues' => [],
            'deliveryNote' => 'Free inside Kathmandu Valley; Rs 200 for the rest of Nepal. Confirmed at checkout.',
        ]]);

        // Quoting is read-only: stock is only decremented when an order is placed.
        $this->assertSame(36, Product::query()->findOrFail('prod-home-jersey')->stock);
        $this->assertSame(60, Product::query()->findOrFail('prod-scarf')->stock);
    }

    public function test_quote_applies_backend_delivery_fees_and_totals(): void
    {
        $items = [
            ['productId' => 'prod-home-jersey', 'size' => 'L', 'quantity' => 1],
            ['productId' => 'prod-scarf', 'size' => 'One Size', 'quantity' => 2],
        ];

        $this->postJson('/api/v1/cart/quote', [
            'items' => $items,
            'deliveryZone' => 'inside_valley',
        ])->assertOk()
            ->assertJsonPath('data.deliveryZone', 'inside_valley')
            ->assertJsonPath('data.deliveryFee', 0)
            ->assertJsonPath('data.total', 2700)
            ->assertJsonPath('data.deliveryNote', 'Free delivery inside Kathmandu Valley.');

        $this->postJson('/api/v1/cart/quote', [
            'items' => $items,
            'deliveryZone' => 'outside_valley',
        ])->assertOk()
            ->assertJsonPath('data.deliveryZone', 'outside_valley')
            ->assertJsonPath('data.deliveryFee', 200)
            ->assertJsonPath('data.total', 2900)
            ->assertJsonPath('data.deliveryNote', 'Delivery outside Kathmandu Valley: Rs 200.');
    }

    public function test_empty_items_return_a_valid_empty_quote(): void
    {
        $this->postJson('/api/v1/cart/quote', ['items' => []])
            ->assertOk()
            ->assertExactJson(['data' => [
                'currency' => 'NPR',
                'lines' => [],
                'itemCount' => 0,
                'subtotal' => 0,
                'deliveryZone' => null,
                'deliveryFee' => null,
                'total' => null,
                'issues' => [],
                'deliveryNote' => 'Free inside Kathmandu Valley; Rs 200 for the rest of Nepal. Confirmed at checkout.',
            ]]);
    }

    public function test_client_supplied_prices_fees_and_totals_are_ignored(): void
    {
        $this->postJson('/api/v1/cart/quote', [
            'items' => [
                [
                    'productId' => 'prod-home-jersey',
                    'size' => 'L',
                    'quantity' => 1,
                    'price' => 1,
                    'unitPrice' => 1,
                    'lineTotal' => 1,
                    'inStock' => true,
                    'availableStock' => 999,
                ],
            ],
            'deliveryZone' => 'outside_valley',
            'subtotal' => 1,
            'deliveryFee' => 0,
            'total' => 1,
            'currency' => 'USD',
        ])->assertOk()
            ->assertJsonPath('data.lines.0.unitPrice', 1500)
            ->assertJsonPath('data.lines.0.lineTotal', 1500)
            ->assertJsonPath('data.lines.0.availableStock', 36)
            ->assertJsonPath('data.subtotal', 1500)
            ->assertJsonPath('data.deliveryFee', 200)
            ->assertJsonPath('data.total', 1700)
            ->assertJsonPath('data.currency', 'NPR');
    }

    public function test_unknown_product_and_invalid_size_are_reported_as_issues(): void
    {
        $response = $this->postJson('/api/v1/cart/quote', [
            'items' => [
                ['productId' => 'prod-unknown', 'size' => 'M', 'quantity' => 2],
                ['productId' => 'prod-home-jersey', 'size' => 'XXXL', 'quantity' => 1],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('data.issues.0.productId', 'prod-unknown')
            ->assertJsonPath('data.issues.0.code', 'unavailable')
            ->assertJsonPath('data.issues.1.productId', 'prod-home-jersey')
            ->assertJsonPath('data.issues.1.code', 'unavailable')
            ->assertJsonPath('data.issues.1.message', 'The selected size for Home Jersey is not available.')
            ->assertJsonPath('data.lines.0.slug', '')
            ->assertJsonPath('data.lines.0.name', 'Unavailable item')
            ->assertJsonPath('data.lines.0.unitPrice', 0)
            ->assertJsonPath('data.lines.0.availableStock', 0)
            ->assertJsonPath('data.lines.0.inStock', false)
            ->assertJsonPath('data.lines.1.inStock', false)
            ->assertJsonPath('data.itemCount', 3);
    }

    public function test_out_of_stock_and_insufficient_stock_are_reported_per_line(): void
    {
        Product::query()->whereKey('prod-scarf')->update(['stock' => 0]);
        Product::query()->whereKey('prod-home-jersey')->update(['stock' => 2]);

        $response = $this->postJson('/api/v1/cart/quote', [
            'items' => [
                ['productId' => 'prod-scarf', 'size' => 'One Size', 'quantity' => 1],
                ['productId' => 'prod-home-jersey', 'size' => 'M', 'quantity' => 3],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('data.lines.0.availableStock', 0)
            ->assertJsonPath('data.lines.0.inStock', false)
            ->assertJsonPath('data.lines.1.availableStock', 2)
            ->assertJsonPath('data.lines.1.inStock', false)
            ->assertJsonPath('data.issues.0.productId', 'prod-scarf')
            ->assertJsonPath('data.issues.0.code', 'out_of_stock')
            ->assertJsonPath('data.issues.0.message', 'Scarf is out of stock.')
            ->assertJsonPath('data.issues.1.productId', 'prod-home-jersey')
            ->assertJsonPath('data.issues.1.code', 'insufficient_stock')
            ->assertJsonPath('data.issues.1.message', 'Only 2 of Home Jersey left in stock.');
    }

    public function test_invalid_quantities_are_reported_as_issues(): void
    {
        $response = $this->postJson('/api/v1/cart/quote', [
            'items' => [
                ['productId' => 'prod-home-jersey', 'size' => 'L', 'quantity' => 0],
                ['productId' => 'prod-training-tee', 'size' => 'L', 'quantity' => 11],
                ['productId' => 'prod-scarf', 'size' => 'One Size', 'quantity' => 'abc'],
                ['productId' => 'prod-cap', 'size' => 'One Size', 'quantity' => -2],
            ],
        ]);

        $response->assertOk();
        $this->assertSame(
            ['invalid_quantity', 'invalid_quantity', 'invalid_quantity', 'invalid_quantity'],
            array_column($response->json('data.issues'), 'code'),
        );
        $response->assertJsonPath('data.issues.0.message', 'Choose a quantity of at least 1 for Home Jersey.')
            ->assertJsonPath('data.issues.1.message', 'You can order up to 10 units of Training Tee per line.')
            ->assertJsonPath('data.lines.0.quantity', 0)
            ->assertJsonPath('data.lines.0.inStock', false)
            ->assertJsonPath('data.lines.1.inStock', false)
            ->assertJsonPath('data.lines.2.quantity', 0)
            ->assertJsonPath('data.lines.3.quantity', 0);
    }

    public function test_duplicate_lines_cannot_together_exceed_available_stock(): void
    {
        Product::query()->whereKey('prod-home-jersey')->update(['stock' => 5]);

        $response = $this->postJson('/api/v1/cart/quote', [
            'items' => [
                ['productId' => 'prod-home-jersey', 'size' => 'L', 'quantity' => 3],
                ['productId' => 'prod-home-jersey', 'size' => 'L', 'quantity' => 3],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('data.lines.0.inStock', false)
            ->assertJsonPath('data.lines.1.inStock', false)
            ->assertJsonCount(1, 'data.issues')
            ->assertJsonPath('data.issues.0.code', 'insufficient_stock')
            ->assertJsonPath('data.issues.0.message', 'Only 5 of Home Jersey left in stock.');
    }

    public function test_quote_rejects_invalid_delivery_zone_and_non_list_items(): void
    {
        $this->assertErrorEnvelope(
            $this->postJson('/api/v1/cart/quote', [
                'items' => [['productId' => 'prod-scarf', 'size' => 'One Size', 'quantity' => 1]],
                'deliveryZone' => 'moon',
            ]),
            422,
            'invalid_delivery_zone',
        );

        $this->assertErrorEnvelope(
            $this->postJson('/api/v1/cart/quote', ['items' => 'not-a-list']),
            422,
            'invalid_items',
        );
    }

    public function test_quote_rejects_more_than_30_lines(): void
    {
        $items = array_fill(0, 31, ['productId' => 'prod-scarf', 'size' => 'One Size', 'quantity' => 1]);

        $this->assertErrorEnvelope(
            $this->postJson('/api/v1/cart/quote', ['items' => $items]),
            422,
            'too_many_items',
        );
    }

    public function test_malformed_or_non_object_json_body_returns_400_envelope(): void
    {
        $headers = ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'];

        $this->assertErrorEnvelope(
            $this->call('POST', '/api/v1/cart/quote', [], [], [], $headers, '{"items": ['),
            400,
            'bad_request',
        );
        $this->assertErrorEnvelope(
            $this->call('POST', '/api/v1/cart/quote', [], [], [], $headers, '[1, 2, 3]'),
            400,
            'bad_request',
        );
    }
}
