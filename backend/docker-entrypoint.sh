#!/bin/sh
set -e

PORT="${PORT:-10000}"

# Render assigns a dynamic port. Update Apache listen/vhost before starting.
if [ -n "$PORT" ]; then
  sed -ri "s/^Listen .*/Listen ${PORT}/" /etc/apache2/ports.conf
  sed -ri "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf
fi

# Ensure runtime writable directories exist (volume mounts may override image layers).
mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache 2>/dev/null || true

exec "$@"