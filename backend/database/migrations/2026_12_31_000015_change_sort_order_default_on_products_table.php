<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Legacy products saved with sort_order 0 move to the end, keeping id order.
        $max = (int) DB::table('products')->max('sort_order');
        $zeroIds = DB::table('products')
            ->where('sort_order', 0)
            ->orderBy('id')
            ->pluck('id');

        foreach ($zeroIds as $id) {
            $max++;
            DB::table('products')->where('id', $id)->update(['sort_order' => $max]);
        }

        Schema::table('products', function (Blueprint $table) {
            $table->unsignedSmallInteger('sort_order')->default(1)->change();
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->unsignedSmallInteger('sort_order')->default(0)->change();
        });
    }
};
