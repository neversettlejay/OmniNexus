#!/bin/bash

# ==============================================================================
# OmniNexus Marketplace - Master Boot Script (Native Mode)
# ==============================================================================
# This script physically executes your raw server commands natively without 
# burying them inside Docker containers.
# ==============================================================================

echo -e "\n\033[1;36m=================================================================\033[0m"
echo -e "\033[1;36mBooting OmniNexus Natively...\033[0m"
echo -e "\033[1;36m=================================================================\033[0m"

# Ensure we're in the right directory
cd "$(dirname "$0")" || exit

# Essential Databases and Headless CMS MUST run via Docker to avoid local pollution
echo -e "\033[1;34m➜ Starting Drupal CMS & Databases via Docker (sudo docker compose up)...\033[0m"
# Utilizing sudo to bypass the Docker Unix Socket permission denied error
sudo docker compose up -d mssql mysql drupal

# Wait for databases to initialize
sleep 3

# ---------------------------------------------------------
# 1. Start Laravel Auth API (Background Process)
# ---------------------------------------------------------
echo -e "\033[1;34m➜ Starting Laravel Auth API (php artisan serve)...\033[0m"
cd backend/laravel-auth
php artisan serve --port=8000 &
LARAVEL_PID=$!
cd ../../

# ---------------------------------------------------------
# 2. Start C# Commerce Engine (Background Process)
# ---------------------------------------------------------
echo -e "\033[1;34m➜ Starting C# Commerce API (dotnet run)...\033[0m"
cd backend/CommerceApi
ASPNETCORE_ENVIRONMENT=Development dotnet run &
CSHARP_PID=$!
cd ../../

# ---------------------------------------------------------
# 3. Start React Frontend (Background Process)
# ---------------------------------------------------------
echo -e "\033[1;34m➜ Starting React Storefront (npm run dev)...\033[0m"
cd frontend/react-frontend
npm run dev &
REACT_PID=$!
cd ../../

# ---------------------------------------------------------
# Cleanup Hook - Stop all servers if the user presses Ctrl+C
# ---------------------------------------------------------
cleanup() {
    echo -e "\n\n\033[1;31mStopping all OmniNexus Internal Servers...\033[0m"
    kill $LARAVEL_PID 2>/dev/null
    kill $CSHARP_PID 2>/dev/null
    kill $REACT_PID 2>/dev/null
    exit 0
}
trap cleanup SIGINT SIGTERM

echo -e "\n\033[1;36m=================================================================\033[0m"
echo -e "\033[1;32m✔ All Native Servers are booting in the background!\033[0m"
echo -e "\033[1;33m🌐 React Front-End: http://localhost:5173\033[0m"
echo -e "\033[1;35m⚙️ Laravel API:     http://localhost:8000\033[0m"
echo -e "\033[1;35m⚙️ C# Commerce API: http://localhost:5000\033[0m"
echo -e "\033[1;36m📝 Drupal CMS:      http://localhost:9000/admin/content\033[0m"
echo -e "\033[1;36m=================================================================\033[0m"
echo -e "Press \033[1;31mCtrl + C\033[0m at any time to instantly kill the 3 native servers."
echo -e "(Note: Drupal & Databases will stay running in the Docker daemon background)."
echo -e "Logs will output directly to this console..."

# Wait keeps the script running so you see logs, until you press Ctrl+C
wait $LARAVEL_PID $CSHARP_PID $REACT_PID
