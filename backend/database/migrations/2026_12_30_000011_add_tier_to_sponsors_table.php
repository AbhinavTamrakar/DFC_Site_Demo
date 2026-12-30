<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('sponsors') && ! Schema::hasColumn('sponsors', 'tier')) {
            Schema::table('sponsors', function (Blueprint $table) {
                $table->string('tier', 100)->nullable();
            });
        }
    }

    public function down(): void
    {
        // Non-destructive
    }
};
