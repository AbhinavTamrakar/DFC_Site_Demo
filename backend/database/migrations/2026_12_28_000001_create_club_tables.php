<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('club_profiles', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('short_name', 20);
            $table->string('city', 80);
            $table->string('province', 120);
            $table->string('country', 80);
            $table->unsignedSmallInteger('founded_year');
            $table->string('founder', 120);
            $table->string('unveiled_by', 160);
            $table->string('home_ground', 160);
            $table->string('home_ground_status', 32);
            $table->json('colours');
            $table->string('instagram_url', 255);
            $table->string('current_competition', 160);
            $table->unsignedTinyInteger('league_titles')->default(0);
            $table->string('league_title_status', 255);
            $table->text('summary');
            $table->json('story');
        });

        Schema::create('club_milestones', function (Blueprint $table) {
            $table->id();
            $table->foreignId('club_profile_id')->constrained('club_profiles')->cascadeOnDelete();
            $table->string('year', 10);
            $table->string('title', 160);
            $table->text('description');
            $table->boolean('emphasis')->default(false);
            $table->unsignedSmallInteger('sort_order')->default(0);
        });

        Schema::create('club_honours', function (Blueprint $table) {
            $table->id();
            $table->foreignId('club_profile_id')->constrained('club_profiles')->cascadeOnDelete();
            $table->string('competition', 160);
            $table->string('result', 120);
            $table->json('years');
            $table->text('note');
            $table->boolean('is_title')->default(false);
            $table->unsignedSmallInteger('sort_order')->default(0);
        });

        Schema::create('club_backers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('club_profile_id')->constrained('club_profiles')->cascadeOnDelete();
            $table->string('name', 160);
            $table->string('relationship', 160);
            $table->string('since', 10)->nullable();
            $table->text('description');
            $table->unsignedSmallInteger('sort_order')->default(0);
        });

        Schema::create('sponsors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('club_profile_id')->constrained('club_profiles')->cascadeOnDelete();
            $table->string('name', 160);
            $table->unsignedSmallInteger('sort_order')->default(0);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sponsors');
        Schema::dropIfExists('club_backers');
        Schema::dropIfExists('club_honours');
        Schema::dropIfExists('club_milestones');
        Schema::dropIfExists('club_profiles');
    }
};
