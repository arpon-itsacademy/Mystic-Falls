<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->string('booking_reference', 40)->unique();
            $table->string('idempotency_key', 100)->nullable()->unique();
            $table->foreignId('venue_slot_id')->constrained('venue_slots')->restrictOnDelete();
            $table->date('slot_date')->index();
            $table->string('slot_name');
            $table->dateTime('start_at')->index();
            $table->dateTime('end_at')->index();
            $table->string('status', 30)->default('pending')->index(); // pending | confirmed | declined | cancelled | expired
            $table->dateTime('hold_expires_at')->nullable()->index();
            $table->dateTime('confirmed_at')->nullable();
            $table->dateTime('declined_at')->nullable();
            $table->dateTime('cancelled_at')->nullable();
            $table->dateTime('expired_at')->nullable();
            $table->string('customer_name');
            $table->string('customer_phone_raw', 40);
            $table->string('customer_phone_normalized', 20)->index();
            $table->string('customer_email')->nullable();
            $table->string('event_type', 100);
            $table->unsignedInteger('guest_count');
            $table->text('customer_notes')->nullable();
            $table->text('internal_notes')->nullable();
            $table->string('decoration_mode', 20)->default('own'); // own | package
            $table->foreignId('decoration_package_id')->nullable()->constrained('decoration_packages')->nullOnDelete();
            $table->json('decoration_snapshot')->nullable();
            $table->string('catering_mode', 20)->default('own'); // own | preset | custom
            $table->foreignId('catering_menu_id')->nullable()->constrained('catering_menus')->nullOnDelete();
            $table->json('catering_snapshot')->nullable();
            $table->unsignedBigInteger('venue_fee_poisha');
            $table->string('venue_fee_source', 60)->default('base_fee');
            $table->unsignedBigInteger('decoration_fee_poisha')->default(0);
            $table->unsignedBigInteger('catering_fee_poisha')->default(0);
            $table->unsignedBigInteger('extras_fee_poisha')->default(0);
            $table->unsignedBigInteger('admin_fee_poisha')->default(0);
            $table->unsignedBigInteger('discount_poisha')->default(0);
            $table->unsignedBigInteger('grand_total_poisha');
            $table->string('quote_hash', 64);
            $table->string('payment_status', 20)->default('unpaid')->index(); // unpaid | partial | paid | refunded
            $table->bigInteger('amount_paid_poisha')->default(0);
            $table->foreignId('created_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('reviewed_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('booking_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->constrained('bookings')->cascadeOnDelete();
            $table->string('item_type', 40);
            $table->string('title');
            $table->unsignedInteger('quantity')->default(1);
            $table->bigInteger('unit_price_poisha');
            $table->bigInteger('total_price_poisha');
            $table->json('meta_json')->nullable();
            $table->timestamps();
        });

        Schema::create('booking_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->constrained('bookings')->cascadeOnDelete();
            $table->string('payment_type', 20)->default('payment'); // payment | refund
            $table->unsignedBigInteger('amount_poisha');
            $table->string('payment_method', 40);
            $table->string('reference', 120)->nullable();
            $table->text('notes')->nullable();
            $table->dateTime('paid_at');
            $table->foreignId('recorded_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('booking_payments');
        Schema::dropIfExists('booking_items');
        Schema::dropIfExists('bookings');
    }
};
