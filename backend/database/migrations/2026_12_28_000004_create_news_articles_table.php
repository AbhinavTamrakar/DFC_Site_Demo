<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('news_articles', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 160)->unique();
            $table->string('title', 255);
            $table->text('excerpt');
            $table->string('category', 32)->index();
            $table->dateTime('published_at')->index();
            $table->boolean('is_sample')->default(true);
            $table->string('image_src', 255);
            $table->string('image_alt', 255);
            $table->json('body');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('news_articles');
    }
};
