<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('slot_templates', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->time('start_time');
            $table->time('end_time');
            $table->boolean('crosses_midnight')->default(false);
            $table->unsignedBigInteger('base_fee_poisha');
            $table->boolean('is_active')->default(true)->index();
            $table->integer('sort_order')->default(0);
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('blocked_dates', function (Blueprint $table) {
            $table->id();
            $table->date('block_date')->unique();
            $table->string('reason')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('venue_slots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('slot_template_id')->nullable()->constrained('slot_templates')->nullOnDelete();
            $table->date('slot_date')->index();
            $table->string('name');
            $table->dateTime('start_at')->index();
            $table->dateTime('end_at')->index();
            $table->unsignedBigInteger('base_fee_poisha');
            $table->string('status', 30)->default('available')->index(); // available | blocked | booked_offline
            $table->string('block_reason')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['slot_date', 'slot_template_id']);
            $table->index(['slot_date', 'status']);
        });

        Schema::create('pricing_rules', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('scope_type', 20); // exact_date | date_range | month
            $table->foreignId('slot_template_id')->nullable()->constrained('slot_templates')->cascadeOnDelete();
            $table->date('exact_date')->nullable();
            $table->date('start_date')->nullable();
            $table->date('end_date')->nullable();
            $table->unsignedSmallInteger('year')->nullable();
            $table->unsignedTinyInteger('month')->nullable();
            $table->unsignedBigInteger('price_poisha');
            $table->boolean('is_active')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['is_active', 'scope_type', 'slot_template_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pricing_rules');
        Schema::dropIfExists('venue_slots');
        Schema::dropIfExists('blocked_dates');
        Schema::dropIfExists('slot_templates');
    }
};
