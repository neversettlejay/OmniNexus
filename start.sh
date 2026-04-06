#!/bin/bash

# ==============================================================================
# OmniNexus Marketplace - Master Boot Script
# ==============================================================================
# This script orchestrates the Docker Compose environment for all 6 containers:
# React Frontend, Laravel Auth, C# Commerce API, Drupal CMS, MySQL & MSSQL.
# ==============================================================================

# Print styled console messages
print_header() {
    echo -e "\n\033[1;36m=================================================================\033[0m"
    echo -e "\033[1;36m$1\033[0m"
    echo -e "\033[1;36m=================================================================\033[0m"
}

print_success() {
    echo -e "\033[1;32m✔ $1\033[0m"
}

print_info() {
    echo -e "\033[1;34m➜ $1\033[0m"
}

# Ensure we're in the right directory
cd "$(dirname "$0")" || exit

print_header "Booting OmniNexus Ecosystem"

print_info "Stopping any previously hanging or orphaned containers..."
docker compose down

print_info "Rebuilding and starting all Docker services in Detached Mode..."
# Build without cache on first run if you added massive dependencies, 
# but normal --build is fast enough for day-to-day.
docker compose up --build -d

# Wait a brief moment for the routers to map
sleep 3

print_header "OmniNexus is Live!"

echo -e "\033[1;33m🌐 Front-End / Web Applications\033[0m"
echo -e "  React Marketplace : \033[4;34mhttp://localhost:5173\033[0m"
echo -e "  Drupal Admin CMS  : \033[4;34mhttp://localhost:9000/admin/content\033[0m"
echo -e ""
echo -e "\033[1;33m⚙️  Back-End APIs (Internal & Proxy)\033[0m"
echo -e "  Laravel Auth API  : \033[4;35mhttp://localhost:8000\033[0m"
echo -e "  C# Commerce API   : \033[4;35mhttp://localhost:5000\033[0m"
echo -e ""
echo -e "\033[1;33m📦 Databases (Exposed natively)\033[0m"
echo -e "  MSSQL Server      : \033[4;32mlocalhost:1433\033[0m (sa / 746589@MSSQL)"
echo -e "  MySQL Server      : \033[4;32mlocalhost:3306\033[0m (drupal / drupalpass)"
echo -e ""
echo -e "\033[1;33m☁️  Third-Party Developer Dashboards\033[0m"
echo -e "  Stripe Payments   : \033[4;36mhttps://dashboard.stripe.com/acct_1TIctU0wYbM7aasz/test/dashboard\033[0m"
echo -e "  Purolator Console : \033[4;36mhttps://ship.purolator.com/developer/dashboard\033[0m"
echo -e "\n\033[1;36m=================================================================\033[0m"
echo -e "To view live logs at any time, run: \033[1m docker compose logs -f \033[0m"
echo -e "=================================================================\n"
