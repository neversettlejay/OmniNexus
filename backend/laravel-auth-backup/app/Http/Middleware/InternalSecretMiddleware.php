<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/**
 * Validates the X-Internal-Secret header on internal C#→Laravel webhook calls.
 * This endpoint is NOT protected by JWT.
 */
class InternalSecretMiddleware
{
    public function handle(Request $request, Closure $next): mixed
    {
        $expected = config('app.internal_secret');
        $provided = $request->header('X-Internal-Secret');

        if (!$expected || !hash_equals($expected, (string) $provided)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Forbidden — invalid internal secret',
                'data'    => null,
            ], 403);
        }

        return $next($request);
    }
}
