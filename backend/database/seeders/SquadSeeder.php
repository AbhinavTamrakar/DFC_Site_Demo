<?php

namespace Database\Seeders;

use App\Models\Player;
use Illuminate\Database\Seeder;

class SquadSeeder extends Seeder
{
    /**
     * The 22-player squad, in board order. Only confirmed details are included:
     * no shirt numbers and no positions or birth details for other players.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function players(): array
    {
        $squad = [
            ['Devendra Tamang', 'Marquee', 'Defender', 1993, 'Jhapa, Nepal'],
            ['Tikendra Singh Thapa', 'City star', 'Goalkeeper', null, null],
            ['Shishir Lekhi', 'Squad', null, null, null],
            ['Ramchandra Wajee', 'Squad', null, null, null],
            ['Dhirendra Bahadur Shaha', 'Squad', null, null, null],
            ['Jhon Bista', 'Squad', null, null, null],
            ['Saurav Limbu', 'Squad', null, null, null],
            ['Pratap Sing Rai', 'Squad', null, null, null],
            ['Pema Tamang', 'Squad', null, null, null],
            ['Yubraj Dhakal', 'Squad', null, null, null],
            ['Biswash Shrestha', 'Squad', null, null, null],
            ['Bikey Chamling Rai', 'Squad', null, null, null],
            ['Harish Raj Bhatta', 'Squad', null, null, null],
            ['Babin Bohora', 'Squad', null, null, null],
            ['Ashok Khawas', 'Squad', null, null, null],
            ['Suresh Kumal', 'Squad', null, null, null],
            ['Sanjaya Subba', 'Squad', null, null, null],
            ['Dhiraj Bista', 'Squad', null, null, null],
            ['Bharat Shah', 'Squad', null, null, null],
            ['Hridayandra Bahadur Singh', 'Squad', null, null, null],
            ['Ram Bhadhur Bohara', 'Squad', null, null, null],
            ['Anmol Karki', 'Squad', null, null, null],
        ];

        $rows = [];

        foreach ($squad as $index => [$name, $role, $position, $birthYear, $birthplace]) {
            $slug = strtolower(str_replace(' ', '-', $name));

            $rows[] = [
                'id' => $slug,
                'slug' => $slug,
                'name' => $name,
                'role' => $role,
                'position' => $position,
                'birth_year' => $birthYear,
                'birthplace' => $birthplace,
                'sort_order' => $index + 1,
            ];
        }

        return $rows;
    }

    public function run(): void
    {
        Player::query()->upsert(
            self::players(),
            ['id'],
            ['slug', 'name', 'role', 'position', 'birth_year', 'birthplace', 'sort_order'],
        );
    }
}
