<?php

namespace Database\Seeders;

use App\Models\NewsArticle;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;

class NewsSeeder extends Seeder
{
    public function run(): void
    {
        $squadNames = array_column(SquadSeeder::players(), 'name');
        $squadBullets = array_map(function (string $name, int $index): string {
            if ($index === 0) {
                return "{$name} — Marquee player, defender";
            }

            if ($index === 1) {
                return "{$name} — City star, goalkeeper";
            }

            return $name;
        }, $squadNames, array_keys($squadNames));

        $articles = [
            [
                'slug' => 'nfl-2027-preparations',
                'title' => 'Dhangadhi FC turn their focus to NFL 2027',
                'excerpt' => 'Preparations are underway for the Nepal Football League (NFL) 2027, with the fixture list and home ground both to be announced.',
                'category' => 'Club',
                'published_at' => '2026-12-22T09:00:00Z',
                'is_sample' => true,
                'image_src' => '/images/news/nfl-2027.svg',
                'image_alt' => 'Graphic reading NFL 2027, fixtures to be announced',
                'body' => [
                    [
                        'type' => 'paragraph',
                        'text' => "Dhangadhi FC's next campaign is the Nepal Football League (NFL) 2027. Preparations are underway, with the club's focus now on the new season.",
                    ],
                    ['type' => 'heading', 'text' => 'What is confirmed'],
                    [
                        'type' => 'bullets',
                        'items' => [
                            'Dhangadhi FC are preparing for the Nepal Football League (NFL) 2027.',
                            'The NFL 2027 fixture list is to be announced.',
                            "The club's home ground is to be announced.",
                        ],
                    ],
                    [
                        'type' => 'paragraph',
                        'text' => 'Dhangadhi FC last competed in the Nepal Super League, where the club finished as runners-up in 2021 and 2023 and third in 2025. The club is still chasing its first league title.',
                    ],
                    [
                        'type' => 'paragraph',
                        'text' => "No sponsor partners have been announced for 2027. Brands interested in backing the club can start a partnership conversation through the club's contact page.",
                    ],
                    [
                        'type' => 'paragraph',
                        'text' => "For now, both the NFL 2027 fixture list and the club's home ground remain to be announced.",
                    ],
                ],
            ],
            [
                'slug' => 'devendra-tamang-marquee-2027',
                'title' => 'Devendra Tamang named marquee player for 2027 squad',
                'excerpt' => "Defender Devendra Tamang, born in Jhapa in 1993, is the marquee player in Dhangadhi FC's 2027 squad.",
                'category' => 'Squad',
                'published_at' => '2026-12-18T09:00:00Z',
                'is_sample' => true,
                'image_src' => '/images/marquee.jpg',
                'image_alt' => "Dhangadhi FC poster announcing Devendra Tamang as the club's marquee player",
                'body' => [
                    [
                        'type' => 'paragraph',
                        'text' => "Devendra Tamang is Dhangadhi FC's marquee player for the 2027 squad.",
                    ],
                    [
                        'type' => 'paragraph',
                        'text' => "Tamang is a defender. He was born in Jhapa, Nepal, in 1993, and is listed as the club's marquee name on the 2027 squad board.",
                    ],
                    ['type' => 'heading', 'text' => 'At a glance'],
                    [
                        'type' => 'bullets',
                        'items' => [
                            'Squad role: Marquee player',
                            'Position: Defender',
                            'Born: 1993',
                            'Birthplace: Jhapa, Nepal',
                        ],
                    ],
                    [
                        'type' => 'paragraph',
                        'text' => "The 22-player squad also includes goalkeeper Tikendra Singh Thapa, who holds the club's city star place. The group is preparing for the Nepal Football League (NFL) 2027.",
                    ],
                ],
            ],
            [
                'slug' => 'tikendra-singh-thapa-city-star',
                'title' => 'Tikendra Singh Thapa takes the city star place',
                'excerpt' => "Goalkeeper Tikendra Singh Thapa is Dhangadhi FC's city star for the 2027 squad.",
                'category' => 'Squad',
                'published_at' => '2026-12-16T09:00:00Z',
                'is_sample' => true,
                'image_src' => '/images/news/city-star.svg',
                'image_alt' => 'Graphic reading City Star, Tikendra Singh Thapa, Goalkeeper',
                'body' => [
                    [
                        'type' => 'paragraph',
                        'text' => "Tikendra Singh Thapa is Dhangadhi FC's city star for the 2027 squad. He plays as a goalkeeper.",
                    ],
                    ['type' => 'heading', 'text' => 'At a glance'],
                    [
                        'type' => 'bullets',
                        'items' => [
                            'Squad role: City star',
                            'Position: Goalkeeper',
                        ],
                    ],
                    [
                        'type' => 'paragraph',
                        'text' => 'The city star place sits alongside the marquee role held by defender Devendra Tamang. Tikendra is one of 22 players in the squad preparing for the Nepal Football League (NFL) 2027.',
                    ],
                ],
            ],
            [
                'slug' => '2027-squad-board-22-players',
                'title' => 'The 2027 squad board: 22 players for the NFL campaign',
                'excerpt' => "Dhangadhi FC's 2027 squad board lists 22 players, led by marquee player Devendra Tamang and city star Tikendra Singh Thapa.",
                'category' => 'Squad',
                'published_at' => '2026-12-14T09:00:00Z',
                'is_sample' => true,
                'image_src' => '/images/squad-board.jpg',
                'image_alt' => 'Dhangadhi FC squad board for the NFL Auction 2027 listing 22 players',
                'body' => [
                    [
                        'type' => 'paragraph',
                        'text' => "Dhangadhi FC's 2027 squad is made up of 22 players. The group was presented on the club's NFL Auction 2027 squad board, with Devendra Tamang named as marquee player and Tikendra Singh Thapa as city star.",
                    ],
                    ['type' => 'heading', 'text' => 'The 22-player squad'],
                    ['type' => 'bullets', 'items' => $squadBullets],
                    [
                        'type' => 'paragraph',
                        'text' => 'Dhangadhi FC are preparing for the Nepal Football League (NFL) 2027. The fixture list is to be announced.',
                    ],
                ],
            ],
            [
                'slug' => '2025-league-stage-review',
                'title' => '2025 league stage: three wins, two draws, one defeat',
                'excerpt' => 'Dhangadhi FC finished third in the 2025 Nepal Super League. Here is the league-stage record, match by match.',
                'category' => 'Matchday',
                'published_at' => '2026-12-10T09:00:00Z',
                'is_sample' => true,
                'image_src' => '/images/news/2025-review.svg',
                'image_alt' => "Graphic reviewing Dhangadhi FC's 2025 league stage: three wins, two draws, one defeat",
                'body' => [
                    [
                        'type' => 'paragraph',
                        'text' => 'Dhangadhi FC finished third in the 2025 Nepal Super League. The league-stage campaign produced three wins, two draws and one defeat from six matches.',
                    ],
                    ['type' => 'heading', 'text' => 'Results'],
                    [
                        'type' => 'bullets',
                        'items' => [
                            'Butwal Lumbini 4–1 (Win)',
                            'Lalitpur City 0–0 (Draw)',
                            'Pokhara Thunders 0–0 (Draw)',
                            'Kathmandu Rayzrs 3–1 (Win)',
                            'Jhapa FC 1–0 (Win)',
                            'FC Chitwan 1–3 (Loss)',
                        ],
                    ],
                    [
                        'type' => 'paragraph',
                        'text' => "Dhangadhi FC's score is listed first in each result.",
                    ],
                    [
                        'type' => 'paragraph',
                        'text' => 'The third-place finish followed Nepal Super League runners-up finishes in 2021 and 2023. Dhangadhi FC have not yet won a league title.',
                    ],
                    [
                        'type' => 'paragraph',
                        'text' => 'The club is now preparing for the Nepal Football League (NFL) 2027.',
                    ],
                ],
            ],
            [
                'slug' => 'club-store-five-piece-collection',
                'title' => 'Club store: five pieces in the yellow-and-blue collection',
                'excerpt' => 'The demo club store carries a home jersey, training tee, scarf, cap and mug. Online payments are demo only.',
                'category' => 'Store',
                'published_at' => '2026-12-08T09:00:00Z',
                'is_sample' => true,
                'image_src' => '/images/jersey.png',
                'image_alt' => 'Dhangadhi FC yellow and blue home jersey',
                'body' => [
                    [
                        'type' => 'paragraph',
                        'text' => 'The Dhangadhi FC club store is a demo storefront for jerseys and merchandise. It does not sell match tickets.',
                    ],
                    ['type' => 'heading', 'text' => 'In the collection'],
                    [
                        'type' => 'bullets',
                        'items' => [
                            'Home Jersey — Rs 1,500, sizes S to XXL',
                            'Training Tee — Rs 1,000, sizes S to XXL',
                            'Scarf — Rs 600',
                            'Cap — Rs 500',
                            'Mug — Rs 450',
                        ],
                    ],
                    [
                        'type' => 'paragraph',
                        'text' => 'Delivery is free inside Kathmandu Valley. Delivery to the rest of Nepal carries an extra Rs 200 in this demo. Checkout supports eSewa, Khalti and Cash on Delivery, with eSewa and Khalti shown as demo online payment options only. The store never asks for a PIN or OTP.',
                    ],
                    [
                        'type' => 'paragraph',
                        'text' => "All prices, stock, delivery fees and payment statuses will be decided by the club's backend when it is connected.",
                    ],
                ],
            ],
        ];

        foreach ($articles as $article) {
            NewsArticle::query()->updateOrCreate(
                ['slug' => $article['slug']],
                [
                    ...$article,
                    'published_at' => CarbonImmutable::parse($article['published_at']),
                ],
            );
        }
    }
}
