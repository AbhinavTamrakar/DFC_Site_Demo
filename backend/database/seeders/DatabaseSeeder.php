<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            ClubSeeder::class,
            SquadSeeder::class,
            MatchSeeder::class,
            NewsSeeder::class,
            ShopSeeder::class,
        ]);
    }
}
