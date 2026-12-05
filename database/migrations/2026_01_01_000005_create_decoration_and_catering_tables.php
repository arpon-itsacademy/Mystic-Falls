<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('decoration_packages', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->json('included_services')->nullable();
            $table->unsignedBigInteger('price_poisha');
            $table->foreignId('primary_media_id')->nullable()->constrained('media_items')->nullOnDelete();
            $table->json('gallery_media_ids')->nullable();
            $table->boolean('is_published')->default(true)->index();
            $table->boolean('is_active')->default(true)->index();
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('catering_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('catering_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('catering_category_id')->constrained('catering_categories')->cascadeOnDelete();
            $table->string('name');
            $table->text('description')->nullable();
            $table->unsignedBigInteger('price_per_person_poisha');
            $table->boolean('allow_custom_selection')->default(true);
            $table->boolean('is_active')->default(true)->index();
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('catering_menus', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->unsignedBigInteger('base_price_per_person_poisha');
            $table->boolean('is_published')->default(true)->index();
            $table->boolean('is_active')->default(true)->index();
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('catering_menu_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('catering_menu_id')->constrained('catering_menus')->cascadeOnDelete();
            $table->foreignId('catering_item_id')->constrained('catering_items')->cascadeOnDelete();
            $table->string('inclusion_type', 20)->default('included'); // included | addon
            $table->unsignedBigInteger('addon_price_per_person_poisha')->nullable();
            $table->integer('sort_order')->default(0);
            $table->timestamps();

            $table->unique(['catering_menu_id', 'catering_item_id']);
        });

        Schema::create('catering_guest_tiers', function (Blueprint $table) {
            $table->id();
            $table->string('tierable_type', 20); // menu | item
            $table->unsignedBigInteger('tierable_id');
            $table->unsignedInteger('min_guests');
            $table->unsignedInteger('max_guests')->nullable();
            $table->unsignedBigInteger('price_per_person_poisha');
            $table->timestamps();

            $table->index(['tierable_type', 'tierable_id']);
        });

        Schema::create('booking_extras', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('pricing_type', 30)->default('fixed'); // fixed | per_guest | percentage_of_subtotal
            $table->unsignedBigInteger('amount_poisha')->default(0);
            $table->unsignedInteger('percentage_bps')->default(0);
            $table->boolean('is_optional')->default(true);
            $table->boolean('is_discount')->default(false);
            $table->boolean('is_active')->default(true);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('booking_extras');
        Schema::dropIfExists('catering_guest_tiers');
        Schema::dropIfExists('catering_menu_items');
        Schema::dropIfExists('catering_menus');
        Schema::dropIfExists('catering_items');
        Schema::dropIfExists('catering_categories');
        Schema::dropIfExists('decoration_packages');
    }
};
