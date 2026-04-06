<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class InternalSecretMiddleware
{
    public function handle(Request $request, Closure $next): mixed
    {
        $secret   = config('app.internal_secret');
        $provided = $request->header('X-Internal-Secret');

        if (!$secret || $provided !== $secret) {
            return response()->json(['status' => 'error', 'message' => 'Forbidden'], 403);
        }

        return $next($request);
    }
}
