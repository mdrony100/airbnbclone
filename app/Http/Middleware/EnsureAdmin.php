<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Restricts a route group to accounts whose role is `admin`. */
class EnsureAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || $user->role !== 'admin' || $user->status !== 'active') {
            return response()->json(['message' => 'This area is restricted to administrators.'], 403);
        }

        return $next($request);
    }
}
