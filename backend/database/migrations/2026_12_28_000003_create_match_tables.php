<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('league_results', function (Blueprint $table) {
            $table->string('id', 100)->primary();
            $table->unsignedSmallInteger('season');
            $table->string('competition', 160);
            $table->string('stage', 120);
            $table->string('opponent', 160);
            $table->unsignedTinyInteger('dhangadhi_score');
            $table->unsignedTinyInteger('opponent_score');
            $table->string('outcome', 1);
            $table->unsignedSmallInteger('sort_order')->default(0)->index();
        });

        Schema::create('upcoming_schedules', function (Blueprint $table) {
            $table->id();
            $table->string('competition', 160);
            $table->unsignedSmallInteger('season');
            $table->string('status', 32);
            $table->text('message');
        });

        Schema::create('matches', function (Blueprint $table) {
            $table->string('id', 100)->primary();
            $table->string('opponent', 160);
            $table->boolean('is_home')->default(true);
            // Stored in UTC. Serialised in Nepal time with an explicit offset.
            $table->dateTime('kickoff_at')->index();
            $table->string('venue', 160);
            $table->string('status', 24)->default('scheduled');
            $table->unsignedTinyInteger('score_dhangadhi')->nullable();
            $table->unsignedTinyInteger('score_opponent')->nullable();
            $table->string('stream_url', 2048)->nullable();
            $table->string('competition', 160)->nullable();
            $table->unsignedSmallInteger('season')->nullable();
            $table->boolean('is_upcoming')->default(false);
            $table->unsignedSmallInteger('sort_order')->default(0);

            $table->index(['is_upcoming', 'status', 'kickoff_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('matches');
        Schema::dropIfExists('upcoming_schedules');
        Schema::dropIfExists('league_results');
    }
};
