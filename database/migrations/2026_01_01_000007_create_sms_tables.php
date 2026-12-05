<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sms_settings', function (Blueprint $table) {
            $table->id();
            $table->string('provider', 40)->default('bulksmsbd');
            $table->boolean('test_mode')->default(true);
            $table->boolean('master_enabled')->default(false);
            $table->boolean('customer_on_submit_enabled')->default(true);
            $table->boolean('admin_on_submit_enabled')->default(true);
            $table->boolean('customer_on_confirm_enabled')->default(true);
            $table->text('api_key_encrypted')->nullable();
            $table->string('sender_id', 60)->nullable();
            $table->string('api_base_url')->default('https://bulksmsbd.net/api/smsapi');
            $table->json('admin_numbers')->nullable();
            $table->json('templates')->nullable();
            $table->timestamps();
        });

        Schema::create('sms_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->nullable()->constrained('bookings')->nullOnDelete();
            $table->string('recipient_type', 20); // customer | admin | test
            $table->string('recipient_phone', 30);
            $table->string('event_key', 60);
            $table->text('message_body');
            $table->string('provider', 40)->default('bulksmsbd');
            $table->boolean('is_test_mode')->default(true);
            $table->string('status', 20)->default('queued')->index(); // queued | accepted | failed
            $table->string('provider_response_code', 40)->nullable();
            $table->string('provider_message_id', 120)->nullable();
            $table->text('provider_response_raw')->nullable();
            $table->unsignedTinyInteger('attempts')->default(0);
            $table->text('error_message')->nullable();
            $table->dateTime('sent_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sms_logs');
        Schema::dropIfExists('sms_settings');
    }
};
