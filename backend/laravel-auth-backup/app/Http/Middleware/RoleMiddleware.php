<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class RoleMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  string|array  $roles  required role(s)
     */
    public function handle(Request $request, Closure $next, string ...$roles): mixed
    {
        $user = auth()->user();

        if (!$user) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Unauthenticated',
                'data'    => null,
            ], 401);
        }

        // Developers always pass
        if ($user->role === 'developer') {
            return $next($request);
        }

        if (!in_array($user->role, $roles, true)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Forbidden — insufficient role',
                'data'    => null,
            ], 403);
        }

        return $next($request);
    }
}
