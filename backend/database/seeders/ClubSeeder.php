<?php

namespace Database\Seeders;

use App\Models\ClubProfile;
use Illuminate\Database\Seeder;

class ClubSeeder extends Seeder
{
    public function run(): void
    {
        $profile = ClubProfile::query()->updateOrCreate(
            ['id' => 1],
            [
                'name' => 'Dhangadhi FC',
                'short_name' => 'DFC',
                'city' => 'Dhangadhi',
                'province' => 'Sudurpashchim Province',
                'country' => 'Nepal',
                'founded_year' => 2021,
                'founder' => 'Subash Shahi',
                'unveiled_by' => 'Go Dreamers Pvt. Ltd.',
                'home_ground' => 'To be announced',
                'home_ground_status' => 'to_be_announced',
                'colours' => ['Yellow', 'Blue', 'Navy'],
                'instagram_url' => 'https://www.instagram.com/dhangadhifc/',
                'current_competition' => 'Nepal Football League (NFL) 2027',
                'league_titles' => 0,
                'league_title_status' => 'No league title yet.',
                'summary' => 'Founded in 2021, Dhangadhi FC represent Dhangadhi and Sudurpashchim Province. Nepal Super League runners-up in 2021 and 2023, third in 2025, and now preparing for the Nepal Football League 2027.',
                'story' => [
                    'Dhangadhi FC was founded in 2021 and unveiled under Go Dreamers Pvt. Ltd., with Subash Shahi as founder. The club carries the yellow and blue of Dhangadhi and Sudurpashchim Province.',
                    'In the Nepal Super League, Dhangadhi finished as runners-up in 2021 and again in 2023. The club placed third in 2025. A first league title is still to come.',
                    'Since 2026, Sudurpashchim Sports Ventures and Kantipur Media Group have backed the club. On the pitch, the next target is the Nepal Football League (NFL) 2027, with fixtures and a home ground still to be announced.',
                ],
            ],
        );

        $profile->milestones()->delete();
        $profile->milestones()->createMany([
            [
                'year' => '2021',
                'title' => 'Club unveiled',
                'description' => 'Dhangadhi FC was founded and unveiled under Go Dreamers Pvt. Ltd., with Subash Shahi as founder.',
                'emphasis' => true,
                'sort_order' => 1,
            ],
            [
                'year' => '2021',
                'title' => 'NSL runners-up',
                'description' => 'Finished as runners-up in the Nepal Super League.',
                'emphasis' => false,
                'sort_order' => 2,
            ],
            [
                'year' => '2023',
                'title' => 'NSL runners-up again',
                'description' => 'A second Nepal Super League runners-up finish.',
                'emphasis' => false,
                'sort_order' => 3,
            ],
            [
                'year' => '2025',
                'title' => 'Third in the NSL',
                'description' => 'Finished third in the Nepal Super League with three wins, two draws and one defeat in the league stage.',
                'emphasis' => false,
                'sort_order' => 4,
            ],
            [
                'year' => '2026',
                'title' => 'New backing',
                'description' => 'Sudurpashchim Sports Ventures and Kantipur Media Group began backing the club.',
                'emphasis' => false,
                'sort_order' => 5,
            ],
            [
                'year' => '2027',
                'title' => 'NFL 2027',
                'description' => 'Preparing for the Nepal Football League (NFL) 2027. Fixtures and home ground to be announced.',
                'emphasis' => true,
                'sort_order' => 6,
            ],
        ]);

        $profile->honours()->delete();
        $profile->honours()->createMany([
            [
                'competition' => 'Nepal Super League',
                'result' => 'Runners-up',
                'years' => ['2021', '2023'],
                'note' => 'Two-time NSL runners-up.',
                'is_title' => false,
                'sort_order' => 1,
            ],
            [
                'competition' => 'Nepal Super League',
                'result' => 'Third place',
                'years' => ['2025'],
                'note' => 'Third in the 2025 Nepal Super League.',
                'is_title' => false,
                'sort_order' => 2,
            ],
        ]);

        $profile->backers()->delete();
        $profile->backers()->createMany([
            [
                'name' => 'Go Dreamers Pvt. Ltd.',
                'relationship' => 'Unveiled the club',
                'since' => '2021',
                'description' => "Dhangadhi FC was unveiled under Go Dreamers Pvt. Ltd. Subash Shahi is the club's founder.",
                'sort_order' => 1,
            ],
            [
                'name' => 'Sudurpashchim Sports Ventures',
                'relationship' => 'Backer',
                'since' => '2026',
                'description' => 'Backing Dhangadhi FC since 2026.',
                'sort_order' => 2,
            ],
            [
                'name' => 'Kantipur Media Group',
                'relationship' => 'Backer',
                'since' => '2026',
                'description' => 'Backing Dhangadhi FC since 2026.',
                'sort_order' => 3,
            ],
        ]);

        // No sponsors have been announced. Keep this empty until partnerships are real.
        $profile->sponsors()->delete();
    }
}
