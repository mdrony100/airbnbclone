<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web routes
|--------------------------------------------------------------------------
|
| Laravel serves the Vue single-page application. Every non-API URL renders
| the same shell (resources/views/app.blade.php) and Vue Router takes over on
| the client. API endpoints live in routes/api.php under the /api prefix.
|
*/

Route::get('/', fn () => view('app'));

Route::fallback(fn () => view('app'));
