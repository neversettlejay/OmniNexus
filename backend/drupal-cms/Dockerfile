FROM drupal:10

# Install composer dependencies if needed
RUN apt-get update && apt-get install -y git unzip && rm -rf /var/lib/apt/lists/*

# Copy custom services.yml for CORS (will be overridden by volume mount in docker-compose)
COPY web/sites/default/services.yml /opt/drupal/web/sites/default/services.yml

EXPOSE 80
