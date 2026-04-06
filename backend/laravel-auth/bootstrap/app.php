<?php

use App\Http\Middleware\InternalSecretMiddleware;
use App\Http\Middleware\RoleMiddleware;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        apiPrefix: 'api',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // Register middleware aliases used in routes/api.php
        $middleware->alias([
            'role'            => RoleMiddleware::class,
            'internal.secret' => InternalSecretMiddleware::class,
        ]);

        // API middleware group — stateless
        $middleware->api(remove: [
            \Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse::class,
            \Illuminate\Session\Middleware\StartSession::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // Return JSON for all exceptions in API context
        $exceptions->render(function (\Throwable $e, \Illuminate\Http\Request $request) {
            if ($request->expectsJson() || str_starts_with($request->path(), 'api/')) {
                $status = method_exists($e, 'getStatusCode') ? $e->getStatusCode() : 500;
                return response()->json([
                    'status'  => 'error',
                    'message' => $e->getMessage() ?: 'Server error',
                    'data'    => null,
                ], $status);
            }
        });
    })->create();
