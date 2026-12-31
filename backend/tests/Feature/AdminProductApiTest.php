<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;

class AdminProductApiTest extends ApiTestCase
{
    private function actingAsAdmin(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_admin' => true]));
    }

    public function test_admin_product_routes_require_an_admin(): void
    {
        $this->assertErrorEnvelope($this->getJson('/api/v1/admin/products'), 401, 'unauthenticated');

        Sanctum::actingAs(User::factory()->create(['is_admin' => false]));
        $this->getJson('/api/v1/admin/products')->assertForbidden();
        $this->postJson('/api/v1/admin/products', ['name' => 'Blocked'])->assertForbidden();
        $this->putJson('/api/v1/admin/products/prod-mug', ['name' => 'Blocked'])->assertForbidden();
        $this->putJson('/api/v1/admin/products/reorder', ['ids' => ['prod-mug']])->assertForbidden();
        $this->deleteJson('/api/v1/admin/products/prod-mug')->assertForbidden();
    }

    public function test_admin_can_create_a_product_with_all_fields_and_price_persists(): void
    {
        $this->actingAsAdmin();

        $response = $this->postJson('/api/v1/admin/products', [
            'name' => 'Away Jersey 2027',
            'slug' => '',
            'category' => 'jerseys',
            'price' => 1800,
            'stock' => 25,
            'badge' => 'New',
            'description' => 'The blue away jersey for the 2027 season.',
            'image_url' => '/storage/uploads/products/away-jersey.png',
            'image_alt' => 'Dhangadhi FC blue away jersey',
            'details' => ['Blue away kit', 'Sizes S to XXL'],
            'sizes' => ['S', 'M', 'L', 'XL', 'XXL'],
            'featured' => true,
            'sort_order' => 7,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.name', 'Away Jersey 2027')
            ->assertJsonPath('data.slug', 'away-jersey-2027')
            ->assertJsonPath('data.category', 'jerseys')
            ->assertJsonPath('data.price', 1800)
            ->assertJsonPath('data.stock', 25)
            ->assertJsonPath('data.badge', 'New')
            ->assertJsonPath('data.image_url', '/storage/uploads/products/away-jersey.png')
            ->assertJsonPath('data.image_alt', 'Dhangadhi FC blue away jersey')
            ->assertJsonPath('data.details', ['Blue away kit', 'Sizes S to XXL'])
            ->assertJsonPath('data.sizes', ['S', 'M', 'L', 'XL', 'XXL'])
            ->assertJsonPath('data.featured', true)
            ->assertJsonPath('data.sort_order', 7);

        $id = (string) $response->json('data.id');
        $this->assertSame('prod-away-jersey-2027', $id);

        $this->assertDatabaseHas('products', [
            'id' => $id,
            'slug' => 'away-jersey-2027',
            'price' => 1800,
            'badge' => 'New',
        ]);

        $list = $this->getJson('/api/v1/admin/products')->assertOk();
        $this->assertContains($id, array_column($list->json('data'), 'id'));
    }

    public function test_store_applies_defaults_and_generates_unique_slugs_and_ids(): void
    {
        $this->actingAsAdmin();

        $first = $this->postJson('/api/v1/admin/products', [
            'name' => 'Fan Scarf',
            'category' => 'accessories',
            'price' => 650,
            'stock' => 10,
        ])->assertCreated();

        $first->assertJsonPath('data.slug', 'fan-scarf')
            ->assertJsonPath('data.id', 'prod-fan-scarf')
            ->assertJsonPath('data.image_url', '/images/jersey.png')
            ->assertJsonPath('data.image_alt', 'Fan Scarf')
            ->assertJsonPath('data.sizes', ['One Size'])
            ->assertJsonPath('data.details', [])
            ->assertJsonPath('data.badge', null)
            ->assertJsonPath('data.featured', false)
            ->assertJsonPath('data.sort_order', 6);

        $second = $this->postJson('/api/v1/admin/products', [
            'name' => 'Fan Scarf',
            'category' => 'accessories',
            'price' => 700,
            'stock' => 5,
        ])->assertCreated();

        $second->assertJsonPath('data.slug', 'fan-scarf-2')
            ->assertJsonPath('data.id', 'prod-fan-scarf-2')
            ->assertJsonPath('data.sort_order', 7);
    }

    public function test_new_products_start_sorting_at_one_and_follow_the_last_position(): void
    {
        $this->actingAsAdmin();
        Product::query()->delete();

        $first = $this->postJson('/api/v1/admin/products', [
            'name' => 'First Product',
            'category' => 'accessories',
            'price' => 100,
            'stock' => 5,
        ])->assertCreated();

        $first->assertJsonPath('data.sort_order', 1);

        $second = $this->postJson('/api/v1/admin/products', [
            'name' => 'Second Product',
            'category' => 'accessories',
            'price' => 200,
            'stock' => 5,
        ])->assertCreated();

        $second->assertJsonPath('data.sort_order', 2);

        $explicit = $this->postJson('/api/v1/admin/products', [
            'name' => 'Explicit Sort Product',
            'category' => 'accessories',
            'price' => 300,
            'stock' => 5,
            'sort_order' => 9,
        ])->assertCreated();

        $explicit->assertJsonPath('data.sort_order', 9);

        $next = $this->postJson('/api/v1/admin/products', [
            'name' => 'After Explicit',
            'category' => 'accessories',
            'price' => 400,
            'stock' => 5,
        ])->assertCreated();

        $next->assertJsonPath('data.sort_order', 10);

        $this->assertErrorEnvelope(
            $this->postJson('/api/v1/admin/products', [
                'name' => 'Zero Sort Product',
                'category' => 'accessories',
                'price' => 500,
                'stock' => 5,
                'sort_order' => 0,
            ]),
            422,
            'validation_failed',
        );
    }

    public function test_admin_can_reorder_products_with_grab_sort(): void
    {
        $this->actingAsAdmin();

        $initialIds = Product::query()->orderBy('sort_order')->pluck('id')->all();
        $this->assertSame([
            'prod-home-jersey',
            'prod-training-tee',
            'prod-scarf',
            'prod-cap',
            'prod-mug',
        ], $initialIds);

        $reordered = [
            'prod-mug',
            'prod-home-jersey',
            'prod-cap',
            'prod-scarf',
            'prod-training-tee',
        ];

        $response = $this->putJson('/api/v1/admin/products/reorder', ['ids' => $reordered]);

        $response->assertOk();
        $this->assertSame($reordered, array_column($response->json('data'), 'id'));
        $this->assertSame([1, 2, 3, 4, 5], array_column($response->json('data'), 'sort_order'));

        foreach ($reordered as $index => $id) {
            $this->assertDatabaseHas('products', [
                'id' => $id,
                'sort_order' => $index + 1,
            ]);
        }

        $public = $this->getJson('/api/v1/products')->assertOk();
        $this->assertSame($reordered, array_column($public->json('data'), 'id'));

        $adminList = $this->getJson('/api/v1/admin/products')->assertOk();
        $this->assertSame($reordered, array_column($adminList->json('data'), 'id'));
    }

    public function test_reorder_requires_every_product_once(): void
    {
        $this->actingAsAdmin();

        $this->assertErrorEnvelope(
            $this->putJson('/api/v1/admin/products/reorder', [
                'ids' => ['prod-mug', 'prod-home-jersey'],
            ]),
            422,
            'validation_failed',
        );

        $this->assertErrorEnvelope(
            $this->putJson('/api/v1/admin/products/reorder', [
                'ids' => [
                    'prod-mug',
                    'prod-home-jersey',
                    'prod-training-tee',
                    'prod-scarf',
                    'prod-cap',
                    'prod-unknown',
                ],
            ]),
            422,
            'validation_failed',
        );

        $this->assertErrorEnvelope(
            $this->putJson('/api/v1/admin/products/reorder', [
                'ids' => [
                    'prod-mug',
                    'prod-mug',
                    'prod-training-tee',
                    'prod-scarf',
                    'prod-cap',
                ],
            ]),
            422,
            'validation_failed',
        );
    }

    public function test_store_rejects_duplicate_explicit_slug_and_invalid_fields(): void
    {
        $this->actingAsAdmin();

        $this->assertErrorEnvelope(
            $this->postJson('/api/v1/admin/products', [
                'name' => 'Another Mug',
                'slug' => 'mug',
                'category' => 'accessories',
                'price' => 500,
                'stock' => 5,
            ]),
            422,
            'validation_failed',
        );

        $this->assertErrorEnvelope(
            $this->postJson('/api/v1/admin/products', [
                'name' => 'Bad Category',
                'category' => 'tickets',
                'price' => 500,
                'stock' => 5,
            ]),
            422,
            'validation_failed',
        );

        $this->assertErrorEnvelope(
            $this->postJson('/api/v1/admin/products', [
                'name' => 'Bad Size',
                'category' => 'jerseys',
                'price' => 500,
                'stock' => 5,
                'sizes' => ['XXXL'],
            ]),
            422,
            'validation_failed',
        );
    }

    public function test_admin_can_update_a_product(): void
    {
        $this->actingAsAdmin();

        $response = $this->putJson('/api/v1/admin/products/prod-mug', [
            'name' => 'Mug 2027',
            'slug' => 'mug-2027',
            'category' => 'accessories',
            'price' => 575,
            'stock' => 20,
            'badge' => 'Sale',
            'sizes' => ['One Size'],
            'featured' => true,
            'sort_order' => 9,
        ]);

        $response->assertOk()
            ->assertJsonPath('data.id', 'prod-mug')
            ->assertJsonPath('data.name', 'Mug 2027')
            ->assertJsonPath('data.slug', 'mug-2027')
            ->assertJsonPath('data.price', 575)
            ->assertJsonPath('data.stock', 20)
            ->assertJsonPath('data.badge', 'Sale')
            ->assertJsonPath('data.featured', true)
            ->assertJsonPath('data.sort_order', 9);

        $this->assertDatabaseHas('products', [
            'id' => 'prod-mug',
            'slug' => 'mug-2027',
            'price' => 575,
            'badge' => 'Sale',
        ]);
    }

    public function test_admin_can_delete_a_product(): void
    {
        $this->actingAsAdmin();

        $this->deleteJson('/api/v1/admin/products/prod-mug')
            ->assertOk()
            ->assertJsonPath('data.deleted', true);

        $this->assertDatabaseMissing('products', ['id' => 'prod-mug']);
    }

    public function test_import_creates_and_updates_products(): void
    {
        $this->actingAsAdmin();

        $response = $this->postJson('/api/v1/admin/products/import', [
            'products' => [
                [
                    'row' => 2,
                    'id' => 'prod-mug',
                    'slug' => 'mug',
                    'name' => 'Mug Updated',
                    'category' => 'accessories',
                    'price' => 475,
                    'stock' => 28,
                    'badge' => 'Hot',
                    'description' => 'Updated mug description.',
                    'image_url' => '',
                    'image_alt' => '',
                    'sizes' => ['One Size'],
                    'details' => ['Updated detail'],
                    'featured' => true,
                    'sort_order' => 5,
                ],
                [
                    'row' => 3,
                    'id' => '',
                    'slug' => 'new-cap',
                    'name' => 'New Cap',
                    'category' => 'fanwear',
                    'price' => 650,
                    'stock' => 10,
                    'sizes' => ['S', 'M'],
                    'details' => ['Dope cap'],
                    'featured' => false,
                    'sort_order' => 6,
                ],
                [
                    'row' => 4,
                    'id' => '',
                    'slug' => '',
                    'name' => 'Auto Slug Item',
                    'category' => 'jerseys',
                    'price' => 900,
                    'stock' => 5,
                ],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('data.created', 2)
            ->assertJsonPath('data.updated', 1)
            ->assertJsonPath('data.total', 3);

        $this->assertDatabaseHas('products', [
            'id' => 'prod-mug',
            'name' => 'Mug Updated',
            'price' => 475,
            'stock' => 28,
            'badge' => 'Hot',
            'image_url' => '/images/jersey.png',
            'image_alt' => 'Mug Updated',
        ]);
        $this->assertDatabaseHas('products', [
            'id' => 'prod-new-cap',
            'slug' => 'new-cap',
            'price' => 650,
        ]);
        $this->assertDatabaseHas('products', [
            'id' => 'prod-auto-slug-item',
            'slug' => 'auto-slug-item',
            'price' => 900,
            'sort_order' => 7,
        ]);
        $this->assertSame(7, Product::query()->count());
    }

    public function test_import_rejects_invalid_rows_without_changing_products(): void
    {
        $this->actingAsAdmin();

        $response = $this->postJson('/api/v1/admin/products/import', [
            'products' => [
                [
                    'row' => 2,
                    'name' => '',
                    'category' => 'jerseys',
                    'price' => 100,
                    'stock' => 1,
                ],
                [
                    'row' => 5,
                    'name' => 'Valid Name',
                    'category' => 'tickets',
                    'price' => 100,
                    'stock' => 1,
                ],
            ],
        ]);

        $this->assertErrorEnvelope($response, 422, 'validation_failed');
        $response->assertJsonPath('error.details.errors.0.row', 2);
        $response->assertJsonPath('error.details.errors.1.row', 5);
        $this->assertSame(5, Product::query()->count());
    }

    public function test_admin_upload_accepts_the_products_folder(): void
    {
        Storage::fake('public');
        $this->actingAsAdmin();

        $response = $this->post('/api/v1/admin/upload', [
            'folder' => 'products',
            'file' => UploadedFile::fake()->image('jersey.png'),
        ]);

        $response->assertCreated();
        $path = (string) $response->json('data.path');
        $this->assertStringStartsWith('uploads/products/', $path);
        Storage::disk('public')->assertExists($path);
    }
}
