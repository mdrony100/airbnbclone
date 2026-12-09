<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('destinations', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->string('state');
            $table->text('blurb');
            $table->string('photo', 500);
            $table->unsignedInteger('sort')->default(0);
            $table->timestamps();
        });

        Schema::create('properties', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('slug')->unique();
            $table->string('host_user_id', 40)->nullable()->index();
            $table->string('title');
            $table->string('type', 20);
            $table->text('summary');
            $table->json('description');
            $table->string('city');
            $table->string('state');
            $table->string('state_code', 4);
            $table->string('region', 20);
            $table->string('address_line')->nullable();
            $table->string('zip', 12)->nullable();
            $table->decimal('lat', 10, 6);
            $table->decimal('lng', 10, 6);
            $table->unsignedInteger('price_per_night');
            $table->unsignedInteger('cleaning_fee')->default(0);
            $table->decimal('rating', 3, 2)->default(0);
            $table->unsignedInteger('review_count')->default(0);
            $table->unsignedSmallInteger('guests')->default(2);
            $table->unsignedSmallInteger('bedrooms')->default(1);
            $table->unsignedSmallInteger('beds')->default(1);
            $table->decimal('baths', 3, 1)->default(1);
            $table->json('amenities');
            $table->json('house_rules');
            $table->json('photos');
            $table->json('host');
            $table->unsignedTinyInteger('cover_index')->default(0);
            $table->boolean('featured')->default(false);
            $table->json('collections');
            $table->unsignedSmallInteger('min_stay')->default(1);
            $table->string('policy', 12)->default('moderate');
            $table->string('status', 12)->default('published')->index();
            $table->text('rejection_reason')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
        });

        Schema::create('blocked_dates', function (Blueprint $table) {
            $table->id();
            $table->string('property_id', 64);
            $table->date('date');
            $table->unique(['property_id', 'date']);
            $table->foreign('property_id')->references('id')->on('properties')->cascadeOnDelete();
        });

        Schema::create('bookings', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('code', 20)->unique();
            $table->string('property_id', 64)->index();
            $table->string('guest_user_id', 40)->nullable()->index();
            $table->string('host_user_id', 40)->nullable()->index();
            $table->date('check_in');
            $table->date('check_out');
            $table->unsignedSmallInteger('guests');
            $table->string('first_name');
            $table->string('last_name');
            $table->string('email');
            $table->string('phone')->nullable();
            $table->text('message')->nullable();
            $table->unsignedSmallInteger('nights');
            $table->unsignedInteger('nightly');
            $table->unsignedInteger('cleaning');
            $table->unsignedInteger('platform');
            $table->unsignedInteger('tax');
            $table->unsignedInteger('total');
            $table->string('status', 12)->default('processing');
            $table->string('payment_status', 12)->default('pending');
            $table->string('policy', 12)->default('moderate');
            $table->text('failure_reason')->nullable();
            $table->timestamp('canceled_at')->nullable();
            $table->unsignedInteger('refund_amount')->nullable();
            $table->string('reservation_code', 20)->nullable();
            $table->timestamps();
        });

        Schema::create('reviews', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('property_id', 64)->nullable()->index();
            $table->string('reservation_code', 20)->nullable()->index();
            $table->string('listing_id', 64)->nullable();
            $table->string('guest_id', 40)->nullable();
            $table->string('guest_name');
            $table->string('initials', 4)->nullable();
            $table->unsignedTinyInteger('rating');
            $table->text('text');
            $table->string('at', 40)->nullable();
            $table->boolean('demo')->default(false);
            $table->text('host_reply')->nullable();
            $table->string('host_replied_at', 40)->nullable();
            $table->text('guest_response')->nullable();
            $table->timestamps();
        });

        Schema::create('wishlists', function (Blueprint $table) {
            $table->id();
            $table->string('user_id', 40)->index();
            $table->string('property_id', 64)->index();
            $table->unique(['user_id', 'property_id']);
            $table->timestamps();
        });

        Schema::create('conversations', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('reservation_code', 20)->nullable();
            $table->string('listing_id', 64)->nullable();
            $table->string('property_id', 64)->nullable();
            $table->string('guest_id', 40)->index();
            $table->string('host_id', 40)->index();
            $table->string('guest_name');
            $table->string('host_name');
            $table->timestamps();
        });

        Schema::create('messages', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('conversation_id', 64)->index();
            $table->string('sender', 10)->default('guest');
            $table->string('sender_id', 40)->nullable();
            $table->string('author_name');
            $table->text('body');
            $table->boolean('read_by_guest')->default(false);
            $table->boolean('read_by_host')->default(false);
            $table->timestamps();
            $table->foreign('conversation_id')->references('id')->on('conversations')->cascadeOnDelete();
        });

        Schema::create('payouts', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('user_id', 40)->index();
            $table->string('reservation_code', 20);
            $table->string('property_title');
            $table->date('date');
            $table->unsignedInteger('gross');
            $table->unsignedInteger('platform_fee');
            $table->unsignedInteger('refunds')->default(0);
            $table->integer('net');
            $table->string('status', 12)->default('completed');
            $table->string('method')->nullable();
            $table->timestamps();
        });

        Schema::create('app_notifications', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('user_id', 40)->index();
            $table->string('kind', 12)->default('system');
            $table->string('title');
            $table->text('body')->nullable();
            $table->string('at', 40)->nullable();
            $table->boolean('read')->default(false);
            $table->string('href')->nullable();
            $table->timestamps();
        });

        Schema::create('tickets', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('user_id', 40)->index();
            $table->string('subject');
            $table->text('body');
            $table->string('status', 12)->default('open');
            $table->text('reply')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['tickets', 'app_notifications', 'payouts', 'messages', 'conversations', 'wishlists', 'reviews', 'bookings', 'blocked_dates', 'properties', 'destinations'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
