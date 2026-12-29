<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('club_profiles') && ! Schema::hasColumn('club_profiles', 'hero_image_url')) {
            Schema::table('club_profiles', function (Blueprint $table) {
                $table->string('hero_image_url', 500)->nullable();
            });
        }

        if (Schema::hasTable('players') && ! Schema::hasColumn('players', 'image_url')) {
            Schema::table('players', function (Blueprint $table) {
                $table->string('image_url', 500)->nullable();
            });
        }

        if (Schema::hasTable('sponsors') && ! Schema::hasColumn('sponsors', 'image_url')) {
            Schema::table('sponsors', function (Blueprint $table) {
                $table->string('image_url', 500)->nullable();
            });
        }

        if (Schema::hasTable('club_backers') && ! Schema::hasColumn('club_backers', 'image_url')) {
            Schema::table('club_backers', function (Blueprint $table) {
                $table->string('image_url', 500)->nullable();
            });
        }
    }

    public function down(): void
    {
        // Non-destructive
    }
};
