<?php

return [

    'default' => env('DB_CONNECTION', 'sqlsrv'),

    'connections' => [

        'sqlsrv' => [
            'driver'                  => 'sqlsrv',
            'host'                    => env('DB_HOST', 'localhost'),
            'port'                    => env('DB_PORT', '1433'),
            'database'                => env('DB_DATABASE', 'ecommerce'),
            'username'                => env('DB_USERNAME', 'sa'),
            'password'                => env('DB_PASSWORD', ''),
            'charset'                 => 'utf8',
            'prefix'                  => '',
            'prefix_indexes'          => true,
            // ── Fix: trust the self-signed certificate on local MSSQL ──
            'encrypt'                 => 'yes',
            'trust_server_certificate' => true,
        ],

    ],

    'migrations' => 'migrations',

    'redis' => [
        'client' => env('REDIS_CLIENT', 'phpredis'),
        'default' => [
            'host'     => env('REDIS_HOST', '127.0.0.1'),
            'password' => env('REDIS_PASSWORD', null),
            'port'     => env('REDIS_PORT', '6379'),
            'database' => env('REDIS_DB', '0'),
        ],
    ],

];
