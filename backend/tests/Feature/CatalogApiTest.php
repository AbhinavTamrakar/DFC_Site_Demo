<?php

namespace Tests\Feature;

use App\Models\FootballMatch;
use Carbon\CarbonImmutable;

class CatalogApiTest extends ApiTestCase
{
    public function test_club_endpoint_returns_seeded_club_profile(): void
    {
        $response = $this->getJson('/api/v1/club');

        $response->assertOk()
            ->assertJsonPath('data.name', 'Dhangadhi FC')
            ->assertJsonPath('data.shortName', 'DFC')
            ->assertJsonPath('data.city', 'Dhangadhi')
            ->assertJsonPath('data.province', 'Sudurpashchim Province')
            ->assertJsonPath('data.country', 'Nepal')
            ->assertJsonPath('data.foundedYear', 2021)
            ->assertJsonPath('data.founder', 'Subash Shahi')
            ->assertJsonPath('data.unveiledBy', 'Go Dreamers Pvt. Ltd.')
            ->assertJsonPath('data.homeGround', 'To be announced')
            ->assertJsonPath('data.homeGroundStatus', 'to_be_announced')
            ->assertJsonPath('data.colours', ['Yellow', 'Blue', 'Navy'])
            ->assertJsonPath('data.instagramUrl', 'https://www.instagram.com/dhangadhifc/')
            ->assertJsonPath('data.currentCompetition', 'Nepal Football League (NFL) 2027')
            ->assertJsonPath('data.leagueTitles', 0)
            ->assertJsonPath('data.leagueTitleStatus', 'No league title yet.')
            ->assertJsonPath('data.sponsors', []);

        $data = $response->json('data');
        $this->assertCount(3, $data['story']);
        $this->assertCount(6, $data['milestones']);
        $this->assertCount(2, $data['honours']);
        $this->assertCount(3, $data['backers']);

        $this->assertSame([
            'year' => '2021',
            'title' => 'Club unveiled',
            'description' => 'Dhangadhi FC was founded and unveiled under Go Dreamers Pvt. Ltd., with Subash Shahi as founder.',
            'emphasis' => true,
        ], $data['milestones'][0]);
        $this->assertArrayNotHasKey('emphasis', $data['milestones'][1]);

        $this->assertSame([
            'competition' => 'Nepal Super League',
            'result' => 'Runners-up',
            'years' => ['2021', '2023'],
            'note' => 'Two-time NSL runners-up.',
            'isTitle' => false,
        ], $data['honours'][0]);

        $this->assertSame([
            'name' => 'Go Dreamers Pvt. Ltd.',
            'relationship' => 'Unveiled the club',
            'since' => '2021',
            'description' => "Dhangadhi FC was unveiled under Go Dreamers Pvt. Ltd. Subash Shahi is the club's founder.",
        ], $data['backers'][0]);
    }

    public function test_squad_endpoint_returns_22_players_in_board_order_without_invented_details(): void
    {
        $response = $this->getJson('/api/v1/squad');

        $response->assertOk();
        $players = $response->json('data');

        $this->assertCount(22, $players);
        $this->assertSame('devendra-tamang', $players[0]['id']);
        $this->assertSame('Marquee', $players[0]['role']);
        $this->assertSame('Defender', $players[0]['position']);
        $this->assertSame(1993, $players[0]['birthYear']);
        $this->assertSame('Jhapa, Nepal', $players[0]['birthplace']);

        $this->assertSame('tikendra-singh-thapa', $players[1]['id']);
        $this->assertSame('City star', $players[1]['role']);
        $this->assertSame('Goalkeeper', $players[1]['position']);
        $this->assertArrayNotHasKey('birthYear', $players[1]);
        $this->assertArrayNotHasKey('birthplace', $players[1]);

        foreach (array_slice($players, 2) as $player) {
            $this->assertSame('Squad', $player['role'], $player['name']);
            $this->assertArrayNotHasKey('position', $player);
            $this->assertArrayNotHasKey('birthYear', $player);
            $this->assertArrayNotHasKey('birthplace', $player);
        }

        foreach ($players as $player) {
            $this->assertArrayNotHasKey('shirtNumber', $player);
            $this->assertArrayNotHasKey('shirt_number', $player);
        }

        $this->assertSame('Anmol Karki', $players[21]['name']);
    }

    public function test_results_endpoint_returns_2025_results_in_order_played(): void
    {
        $response = $this->getJson('/api/v1/matches/results');

        $response->assertOk();
        $results = $response->json('data');

        $this->assertCount(6, $results);
        $this->assertSame([
            'nsl-2025-butwal-lumbini',
            'nsl-2025-lalitpur-city',
            'nsl-2025-pokhara-thunders',
            'nsl-2025-kathmandu-rayzrs',
            'nsl-2025-jhapa-fc',
            'nsl-2025-fc-chitwan',
        ], array_column($results, 'id'));
        $this->assertSame([4, 1], [$results[0]['dhangadhiScore'], $results[0]['opponentScore']]);
        $this->assertSame('W', $results[0]['outcome']);
        $this->assertSame(2025, $results[0]['season']);
        $this->assertSame('Nepal Super League', $results[0]['competition']);
        $this->assertSame('League stage', $results[0]['stage']);
        $this->assertSame('L', $results[5]['outcome']);
    }

    public function test_upcoming_schedule_is_to_be_announced_and_matches_is_empty(): void
    {
        $this->getJson('/api/v1/matches/upcoming')
            ->assertOk()
            ->assertExactJson(['data' => [
                'competition' => 'Nepal Football League (NFL)',
                'season' => 2027,
                'status' => 'to_be_announced',
                'message' => 'Dhangadhi FC are preparing for the Nepal Football League (NFL) 2027. The fixture list will be published here once it is announced.',
                'fixtures' => [],
            ]]);

        $this->getJson('/api/v1/matches')
            ->assertOk()
            ->assertExactJson(['data' => []]);
    }

    public function test_scheduled_upcoming_fixture_appears_on_both_match_endpoints(): void
    {
        FootballMatch::query()->create([
            'id' => 'nfl-2027-fixture-01',
            'opponent' => 'Sample Opponent',
            'is_home' => true,
            'kickoff_at' => CarbonImmutable::parse('2027-01-15T11:30:00Z'),
            'venue' => 'Dhangadhi Stadium',
            'status' => 'scheduled',
            'stream_url' => 'javascript:alert(1)',
            'competition' => 'Nepal Football League (NFL)',
            'season' => 2027,
            'is_upcoming' => true,
        ]);

        $this->getJson('/api/v1/matches/upcoming')
            ->assertOk()
            ->assertJsonPath('data.status', 'scheduled')
            ->assertJsonPath('data.fixtures.0.id', 'nfl-2027-fixture-01')
            ->assertJsonPath('data.fixtures.0.competition', 'Nepal Football League (NFL)')
            ->assertJsonPath('data.fixtures.0.season', 2027)
            ->assertJsonPath('data.fixtures.0.opponent', 'Sample Opponent')
            ->assertJsonPath('data.fixtures.0.kickoff', '2027-01-15T11:30:00.000Z')
            ->assertJsonPath('data.fixtures.0.venue', 'Dhangadhi Stadium')
            ->assertJsonPath('data.fixtures.0.status', 'scheduled');

        $response = $this->getJson('/api/v1/matches')->assertOk();
        $response->assertJsonPath('data.0.id', 'nfl-2027-fixture-01')
            ->assertJsonPath('data.0.kickoffAt', '2027-01-15T17:15:00+05:45')
            ->assertJsonPath('data.0.isHome', true)
            ->assertJsonMissingPath('data.0.streamUrl')
            ->assertJsonMissingPath('data.0.score');
    }

    public function test_matches_endpoint_keeps_offsets_and_only_safe_scores_and_streams(): void
    {
        FootballMatch::query()->create([
            'id' => 'live-match',
            'opponent' => 'Away Opponent',
            'is_home' => false,
            'kickoff_at' => CarbonImmutable::parse('2026-12-28T13:30:00Z'),
            'venue' => 'Away venue',
            'status' => 'live',
            'score_dhangadhi' => 1,
            'score_opponent' => 0,
            'stream_url' => 'https://example.com/live',
        ]);
        FootballMatch::query()->create([
            'id' => 'scheduled-match',
            'opponent' => 'Future Opponent',
            'is_home' => true,
            'kickoff_at' => CarbonImmutable::parse('2026-12-29T13:30:00Z'),
            'venue' => 'Home venue',
            'status' => 'scheduled',
            'score_dhangadhi' => 2,
            'score_opponent' => 1,
            'stream_url' => 'ftp://example.com/not-allowed',
        ]);

        $response = $this->getJson('/api/v1/matches')->assertOk();
        $matches = collect($response->json('data'))->keyBy('id');

        $this->assertSame('2026-12-28T19:15:00+05:45', $matches['live-match']['kickoffAt']);
        $this->assertSame(['dhangadhi' => 1, 'opponent' => 0], $matches['live-match']['score']);
        $this->assertSame('https://example.com/live', $matches['live-match']['streamUrl']);
        $this->assertSame('2026-12-29T19:15:00+05:45', $matches['scheduled-match']['kickoffAt']);
        $this->assertArrayNotHasKey('score', $matches['scheduled-match']);
        $this->assertArrayNotHasKey('streamUrl', $matches['scheduled-match']);
    }

    public function test_news_list_is_sorted_sample_content_with_case_sensitive_category_filter(): void
    {
        $response = $this->getJson('/api/v1/news')->assertOk();
        $news = $response->json('data');

        $this->assertCount(6, $news);
        $this->assertSame([
            'nfl-2027-preparations',
            'devendra-tamang-marquee-2027',
            'tikendra-singh-thapa-city-star',
            '2027-squad-board-22-players',
            '2025-league-stage-review',
            'club-store-five-piece-collection',
        ], array_column($news, 'slug'));

        foreach ($news as $article) {
            $this->assertTrue($article['isSample']);
            $this->assertMatchesRegularExpression(
                '/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/',
                $article['publishedAt'],
            );
            $this->assertSame(['src', 'alt'], array_keys($article['image']));
            $this->assertArrayNotHasKey('body', $article);
        }

        $this->getJson('/api/v1/news?category=Squad')
            ->assertOk()
            ->assertJsonCount(3, 'data');

        $this->getJson('/api/v1/news?category=Club')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'nfl-2027-preparations');

        $this->getJson('/api/v1/news?category=all')->assertOk()->assertJsonCount(6, 'data');
        $this->getJson('/api/v1/news?category=club')->assertOk()->assertExactJson(['data' => []]);
        $this->getJson('/api/v1/news?category=Unknown')->assertOk()->assertExactJson(['data' => []]);
    }

    public function test_news_detail_returns_body_and_404_for_unknown_slug(): void
    {
        $response = $this->getJson('/api/v1/news/nfl-2027-preparations')->assertOk();

        $response->assertJsonPath('data.slug', 'nfl-2027-preparations')
            ->assertJsonPath('data.title', 'Dhangadhi FC turn their focus to NFL 2027')
            ->assertJsonPath('data.isSample', true)
            ->assertJsonPath('data.image.src', '/images/news/nfl-2027.svg')
            ->assertJsonPath('data.body.0.type', 'paragraph')
            ->assertJsonPath('data.body.1.type', 'heading')
            ->assertJsonPath('data.body.2.type', 'bullets');
        $this->assertNotEmpty($response->json('data.body.2.items'));

        $this->assertErrorEnvelope($this->getJson('/api/v1/news/does-not-exist'), 404, 'not_found');
        $this->assertErrorEnvelope($this->getJson('/api/v1/news/NFL-2027-PREPARATIONS'), 404, 'not_found');
    }

    public function test_products_list_has_five_merchandise_items_and_filters_by_category(): void
    {
        $response = $this->getJson('/api/v1/products')->assertOk();
        $products = $response->json('data');

        $this->assertCount(5, $products);
        $this->assertSame(
            ['prod-home-jersey', 'prod-training-tee', 'prod-scarf', 'prod-cap', 'prod-mug'],
            array_column($products, 'id'),
        );
        $this->assertSame([1500, 1000, 600, 500, 450], array_column($products, 'price'));
        $this->assertSame([36, 48, 60, 40, 30], array_column($products, 'stock'));

        foreach ($products as $product) {
            $this->assertSame('NPR', $product['currency']);
            $this->assertNotSame('tickets', $product['category']);
        }

        $this->getJson('/api/v1/products?category=jerseys')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'home-jersey');

        $this->getJson('/api/v1/products?category=fanwear')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'training-tee');

        $this->getJson('/api/v1/products?category=accessories')->assertOk()->assertJsonCount(3, 'data');
        $this->getJson('/api/v1/products?category=all')->assertOk()->assertJsonCount(5, 'data');
        $this->getJson('/api/v1/products?category=tickets')->assertOk()->assertExactJson(['data' => []]);
        $this->getJson('/api/v1/products?category=Jerseys')->assertOk()->assertExactJson(['data' => []]);
    }

    public function test_product_detail_and_404_for_unknown_slug(): void
    {
        $this->getJson('/api/v1/products/home-jersey')
            ->assertOk()
            ->assertJsonPath('data.id', 'prod-home-jersey')
            ->assertJsonPath('data.name', 'Home Jersey')
            ->assertJsonPath('data.category', 'jerseys')
            ->assertJsonPath('data.price', 1500)
            ->assertJsonPath('data.sizes', ['S', 'M', 'L', 'XL', 'XXL'])
            ->assertJsonPath('data.featured', true)
            ->assertJsonPath('data.stock', 36);

        $this->assertErrorEnvelope($this->getJson('/api/v1/products/does-not-exist'), 404, 'not_found');
        $this->assertErrorEnvelope($this->getJson('/api/v1/products/Home-Jersey'), 404, 'not_found');
    }

    public function test_unknown_api_routes_and_methods_return_error_envelopes(): void
    {
        $this->assertErrorEnvelope($this->getJson('/api/v1/unknown'), 404, 'not_found');

        // No CSRF/session middleware on API routes: a plain POST reaches the 405 handler.
        $this->assertErrorEnvelope($this->postJson('/api/v1/club', []), 405, 'method_not_allowed');
    }

    public function test_api_responses_are_not_cacheable_and_have_nosniff_header(): void
    {
        $response = $this->getJson('/api/v1/club')->assertOk();

        $this->assertStringContainsString('no-store', (string) $response->headers->get('Cache-Control'));
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
    }
}
