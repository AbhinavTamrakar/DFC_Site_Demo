<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Seeder;

class ShopSeeder extends Seeder
{
    /**
     * @return array<int, array<string, mixed>>
     */
    public static function products(): array
    {
        return [
            [
                'id' => 'prod-home-jersey',
                'slug' => 'home-jersey',
                'name' => 'Home Jersey',
                'category' => 'jerseys',
                'price' => 1500,
                'currency' => 'NPR',
                'image_url' => '/images/jersey.png',
                'image_alt' => 'Dhangadhi FC yellow home jersey with blue trim and crest',
                'description' => 'The yellow-and-blue Dhangadhi FC home jersey, as pictured. Available in sizes S to XXL.',
                'details' => ['Sizes S, M, L, XL and XXL', 'Yellow and blue home colours', 'As pictured'],
                'sizes' => ['S', 'M', 'L', 'XL', 'XXL'],
                'stock' => 36,
                'featured' => true,
                'sort_order' => 1,
            ],
            [
                'id' => 'prod-training-tee',
                'slug' => 'training-tee',
                'name' => 'Training Tee',
                'category' => 'fanwear',
                'price' => 1000,
                'currency' => 'NPR',
                'image_url' => '/images/products/training-tee.svg',
                'image_alt' => 'Dhangadhi FC blue training tee with a yellow chest stripe',
                'description' => 'A blue training tee with a yellow chest stripe and DFC chest badge. Available in sizes S to XXL.',
                'details' => ['Sizes S, M, L, XL and XXL', 'Blue with yellow chest stripe', 'DFC chest badge'],
                'sizes' => ['S', 'M', 'L', 'XL', 'XXL'],
                'stock' => 48,
                'featured' => false,
                'sort_order' => 2,
            ],
            [
                'id' => 'prod-scarf',
                'slug' => 'scarf',
                'name' => 'Scarf',
                'category' => 'accessories',
                'price' => 600,
                'currency' => 'NPR',
                'image_url' => '/images/products/scarf.svg',
                'image_alt' => 'Dhangadhi FC yellow, blue and navy striped scarf with fringed ends',
                'description' => 'A yellow, blue and navy striped scarf with fringed ends and Dhangadhi FC lettering.',
                'details' => ['One size', 'Yellow, blue and navy stripes', 'Fringed ends'],
                'sizes' => ['One Size'],
                'stock' => 60,
                'featured' => false,
                'sort_order' => 3,
            ],
            [
                'id' => 'prod-cap',
                'slug' => 'cap',
                'name' => 'Cap',
                'category' => 'accessories',
                'price' => 500,
                'currency' => 'NPR',
                'image_url' => '/images/products/cap.svg',
                'image_alt' => 'Navy Dhangadhi FC cap with a yellow front panel and blue visor',
                'description' => 'A navy cap with a yellow front panel, blue visor and DFC lettering.',
                'details' => ['One size', 'Navy crown, yellow front panel', 'Blue curved visor'],
                'sizes' => ['One Size'],
                'stock' => 40,
                'featured' => false,
                'sort_order' => 4,
            ],
            [
                'id' => 'prod-mug',
                'slug' => 'mug',
                'name' => 'Mug',
                'category' => 'accessories',
                'price' => 450,
                'currency' => 'NPR',
                'image_url' => '/images/products/mug.svg',
                'image_alt' => 'Yellow Dhangadhi FC mug with a navy band and blue handle',
                'description' => 'A yellow mug with a navy band, blue handle and Dhangadhi FC lettering.',
                'details' => ['One size', 'Yellow with navy band', 'Blue handle'],
                'sizes' => ['One Size'],
                'stock' => 30,
                'featured' => false,
                'sort_order' => 5,
            ],
        ];
    }

    public function run(): void
    {
        foreach (self::products() as $product) {
            Product::query()->updateOrCreate(['id' => $product['id']], $product);
        }
    }
}
