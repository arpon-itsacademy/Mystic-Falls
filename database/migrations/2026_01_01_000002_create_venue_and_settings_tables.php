<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('venues', function (Blueprint $table) {
            $table->id();
            $table->string('name')->default('Mystic Falls');
            $table->string('tagline')->nullable();
            $table->text('description')->nullable();
            $table->unsignedInteger('floor_area_sqft')->nullable();
            $table->unsignedInteger('table_count')->nullable();
            $table->unsignedInteger('seated_capacity')->nullable();
            $table->unsignedInteger('standing_capacity')->nullable();
            $table->json('facilities')->nullable();
            $table->text('address')->nullable();
            $table->text('directions')->nullable();
            $table->text('map_embed_url')->nullable();
            $table->string('phone', 40)->nullable();
            $table->string('email')->nullable();
            $table->json('social_links')->nullable();
            $table->boolean('is_demo_content')->default(true);
            $table->timestamps();
        });

        Schema::create('site_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key', 100)->unique();
            $table->json('value')->nullable();
            $table->string('group', 60)->default('general')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('site_settings');
        Schema::dropIfExists('venues');
    }
};
