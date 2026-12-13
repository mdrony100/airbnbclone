<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->string('payment_method', 24)->nullable()->after('payment_status');
            $table->string('payment_provider_id', 191)->nullable()->after('payment_method')->index();
            $table->string('payment_transaction_id', 191)->nullable()->after('payment_provider_id');
            $table->timestamp('paid_at')->nullable()->after('payment_transaction_id');
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex(['payment_provider_id']);
            $table->dropColumn([
                'payment_method',
                'payment_provider_id',
                'payment_transaction_id',
                'paid_at',
            ]);
        });
    }
};
