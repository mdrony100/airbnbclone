<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->text('bio')->nullable();
            $table->string('address_line')->nullable();
            $table->string('city')->nullable();
            $table->string('state', 60)->nullable();
            $table->string('postal_code', 20)->nullable();
            $table->string('country', 60)->default('United States');
            $table->date('date_of_birth')->nullable();
            $table->string('language', 10)->default('en');
            $table->string('currency', 3)->default('USD');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['bio', 'address_line', 'city', 'state', 'postal_code', 'country', 'date_of_birth', 'language', 'currency']);
        });
    }
};
