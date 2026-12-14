<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_pages', function (Blueprint $table) {
            $table->string('slug', 80)->primary();
            $table->string('nav_group', 24)->default('company'); // hosting | company
            $table->string('menu_label', 80);
            $table->string('path', 120);
            $table->string('eyebrow', 80)->nullable();
            $table->string('title', 160);
            $table->text('lead')->nullable();
            $table->string('updated_label', 60)->nullable();
            $table->json('sections')->nullable();
            $table->unsignedInteger('sort')->default(0);
            $table->string('status', 16)->default('published'); // published | hidden
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_pages');
    }
};
