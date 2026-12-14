<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('properties', 'ical_token')) {
            Schema::table('properties', function (Blueprint $table) {
                $table->string('ical_token', 64)->nullable()->unique()->after('status');
            });
        }

        Schema::create('property_ical_feeds', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('property_id')->index();
            $table->string('name', 120);
            $table->string('url', 500);
            $table->timestamp('last_synced_at')->nullable();
            $table->string('last_status', 20)->default('pending'); // pending | ok | error
            $table->string('last_error', 255)->nullable();
            $table->unsignedInteger('imported_count')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('property_ical_feeds');

        if (Schema::hasColumn('properties', 'ical_token')) {
            Schema::table('properties', function (Blueprint $table) {
                $table->dropUnique(['ical_token']);
                $table->dropColumn('ical_token');
            });
        }
    }
};
