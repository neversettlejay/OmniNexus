#!/bin/bash
# Waits for MSSQL to be ready, then runs the schema
set -e

echo "⏳ Waiting for MSSQL to be ready..."
for i in $(seq 1 30); do
    /opt/mssql-tools18/bin/sqlcmd \
        -S localhost -U sa -P "$SA_PASSWORD" \
        -Q "SELECT 1" -No &>/dev/null && break
    echo "  Attempt $i/30 — MSSQL not ready yet..."
    sleep 3
done

echo "✅ MSSQL is ready. Running schema..."
/opt/mssql-tools18/bin/sqlcmd \
    -S localhost -U sa -P "$SA_PASSWORD" \
    -i /docker-entrypoint-initdb.d/schema.sql -No

echo "✅ Schema applied successfully."
