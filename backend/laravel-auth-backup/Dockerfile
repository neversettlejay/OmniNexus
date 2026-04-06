FROM php:8.2-cli

# ── System dependencies ─────────────────────────────────────
RUN apt-get update && apt-get install -y \
    git curl libxml2-dev unzip libzip-dev zip gnupg2 \
    && apt-get clean

# ── MSSQL ODBC driver (for sqlsrv/pdo_sqlsrv) ───────────────
RUN curl https://packages.microsoft.com/keys/microsoft.asc | apt-key add - \
    && curl https://packages.microsoft.com/config/debian/11/prod.list \
        > /etc/apt/sources.list.d/mssql-release.list \
    && apt-get update \
    && ACCEPT_EULA=Y apt-get install -y msodbcsql18 mssql-tools18 unixodbc-dev \
    && apt-get clean

# ── PHP extensions ───────────────────────────────────────────
RUN pecl install sqlsrv pdo_sqlsrv \
    && docker-php-ext-enable sqlsrv pdo_sqlsrv \
    && docker-php-ext-install zip

# ── Composer ─────────────────────────────────────────────────
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# ── Step 1: Scaffold a fresh Laravel 11 project ─────────────
RUN composer create-project laravel/laravel:^11.0 . \
    --no-interaction --prefer-dist --no-scripts

# ── Step 2: Install additional packages ─────────────────────
RUN composer require \
    tymon/jwt-auth:^2.1 \
    doctrine/dbal:^3.0 \
    --no-interaction

# ── Step 3: Copy OUR custom source files on top ─────────────
#    This overwrites the scaffolded files with our custom code.
COPY app/         ./app/
COPY bootstrap/   ./bootstrap/
COPY config/      ./config/
COPY routes/      ./routes/
COPY .env         ./.env

# ── Step 4: Publish JWT and generate keys ───────────────────
RUN php artisan vendor:publish \
    --provider="Tymon\JWTAuth\Providers\LaravelServiceProvider" \
    --force

RUN php artisan key:generate --force
RUN php artisan jwt:secret --force

EXPOSE 8000

CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000"]
